import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { createInteraction, streamInteraction, API_BASE_URL } from "./server/lib/agentClient.ts";
import { extractJsonBlocks } from "./server/lib/jsonExtractor.ts";
import { exec } from 'child_process';
import util from 'util';
import fs from "fs";
import { Storage } from "@google-cloud/storage";
import crypto from "crypto";
import admin from "firebase-admin";
import { convertToWav, parseMimeType, createWavHeader, WavConversionOptions } from "./server/lib/liveAudio.ts";

const execAsync = util.promisify(exec);

let genAiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!genAiClient) {
    genAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return genAiClient;
}

function getGcsBucketName(): string | null {
  const bucket = process.env.GCS_BUCKET_NAME;
  if (!bucket || typeof bucket !== "string" || bucket.trim() === "" || bucket.trim() === "undefined" || bucket.trim() === "null") {
    return null;
  }
  return bucket.trim();
}

function pcmToWav(pcmBuffer: Buffer, sampleRate: number = 24000, numChannels: number = 1, bitDepth: number = 16): Buffer {
  const byteRate = (sampleRate * numChannels * bitDepth) / 8;
  const blockAlign = (numChannels * bitDepth) / 8;
  const dataSize = pcmBuffer.length;
  const headerSize = 44;
  const totalSize = headerSize + dataSize;
  const buffer = Buffer.alloc(totalSize);

  // RIFF header
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(totalSize - 8, 4);
  buffer.write("WAVE", 8);
  
  // fmt subchunk
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // subchunk1 size
  buffer.writeUInt16LE(1, 20);  // audio format (PCM = 1)
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitDepth, 34);

  // data subchunk
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Audio PCM payload
  pcmBuffer.copy(buffer, 44);

  return buffer;
}


function extractTarInMemory(tarBuffer: Buffer): Record<string, Buffer> {
  const files: Record<string, Buffer> = {};
  let offset = 0;

  while (offset + 512 <= tarBuffer.length) {
    let isEnd = true;
    for (let i = 0; i < 512; i++) {
      if (tarBuffer[offset + i] !== 0) {
        isEnd = false;
        break;
      }
    }
    if (isEnd) break;

    let name = "";
    for (let i = 0; i < 100; i++) {
      const charCode = tarBuffer[offset + i];
      if (charCode === 0) break;
      name += String.fromCharCode(charCode);
    }
    name = name.trim();

    let sizeStr = "";
    for (let i = 124; i < 136; i++) {
      const charCode = tarBuffer[offset + i];
      if (charCode === 0 || charCode === 32) continue;
      sizeStr += String.fromCharCode(charCode);
    }
    const size = parseInt(sizeStr, 8);

    const typeflag = tarBuffer[offset + 156];
    const isRegularFile = typeflag === 0 || typeflag === 48;

    offset += 512; // skip header

    if (name && isRegularFile && !isNaN(size) && size > 0) {
      if (offset + size <= tarBuffer.length) {
        files[name] = tarBuffer.subarray(offset, offset + size);
      }
    }

    const paddedSize = Math.ceil(size / 512) * 512;
    offset += paddedSize;
  }

  return files;
}


function loadAgentFiles(dir: string, basePath: string): Array<{type: string, content: string, target: string}> {
  let files: Array<{type: string, content: string, target: string}> = [];
  if (!fs.existsSync(dir)) return files;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const targetPath = path.posix.join(basePath, entry.name);
    if (entry.isDirectory()) {
      files = files.concat(loadAgentFiles(fullPath, targetPath));
    } else {
      files.push({
        type: "inline",
        content: fs.readFileSync(fullPath, "utf-8"),
        target: targetPath
      });
    }
  }
  return files;
}

const activeGenerations = new Map<string, AbortController>();

function cleanUpOldGenerations() {
  const outputDir = path.join(process.cwd(), 'output');
  if (!fs.existsSync(outputDir)) return;

  const maxAgeMs = 1 * 60 * 60 * 1000; // 1 hour threshold
  const now = Date.now();

  try {
    const items = fs.readdirSync(outputDir);
    for (const item of items) {
      if (item.startsWith('.')) continue; // ignore hidden items
      if (item === 'shares') continue; // DO NOT CLEAN UP SHARED EPISODES!
      const itemPath = path.join(outputDir, item);
      const stats = fs.statSync(itemPath);
      
      if (stats.isDirectory()) {
        const age = now - stats.mtimeMs;
        if (age > maxAgeMs) {
          console.log(`[cleanup] Directory ${item} is older than 1 hour (${Math.round(age / 1000 / 60)} mins). Deleting to prevent storage bloat.`);
          try {
            fs.rmSync(itemPath, { recursive: true, force: true });
            const zipPath = `${itemPath}.zip`;
            if (fs.existsSync(zipPath)) {
              fs.unlinkSync(zipPath);
            }
          } catch (itemErr) {
            console.error(`[cleanup] Failed to delete ${itemPath}:`, itemErr);
          }
        }
      }
    }
  } catch (err) {
    console.error("[cleanup] Error cleaning up old generations:", err);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Run initial cleanup on startup
  cleanUpOldGenerations();

  app.use(express.json({ limit: '50mb' }));
  app.use('/output', express.static(path.join(process.cwd(), 'output')));

  // API routes FIRST
  app.post("/api/share", async (req, res) => {
    try {
      const { title, summary, transcript, prompt, duration, host, isBase64Encoded, date } = req.body;
      if (!title) {
        return res.status(400).json({ error: "Missing required metadata: title" });
      }

      const bucketName = getGcsBucketName();
      if (!bucketName) {
        console.log("[api/share] GCS_BUCKET_NAME is not configured. Sharing is disabled.");
        return res.status(400).json({ error: "Sharing is disabled because Google Cloud Storage is not configured." });
      }

      // Generate a deterministic 'shareId' based on content to check if it already exists
      const contentString = JSON.stringify({
        title,
        summary: summary || "",
        prompt: prompt || "",
        duration: duration || 0,
        host: host || "",
        transcript: transcript || []
      });
      const hash = crypto.createHash('sha256').update(contentString).digest('hex');
      const shareId = `show-${hash.substring(0, 16)}`;

      const storage = new Storage();
      const bucket = storage.bucket(bucketName);

      // Check if both the json metadata and the mp3 audio stream already exist
      const file = bucket.file(`shares/${shareId}.json`);
      const audioFile = bucket.file(`shares/${shareId}.mp3`);

      let alreadyExists = false;
      try {
        const [jsonExists] = await file.exists();
        if (jsonExists) {
          const [audioExists] = await audioFile.exists();
          if (audioExists) {
            alreadyExists = true;
          }
        }
      } catch (checkErr: any) {
        console.log(`[api/share] Pre-existence check bypassed on GCS: ${checkErr.message}`);
      }

      if (alreadyExists) {
        console.log(`[api/share] Show ${shareId} is already fully uploaded to GCS. Reusing existing files.`);
        return res.json({
          isSharingEnabled: true,
          useGcs: true,
          shareId,
          alreadyExists: true,
          uploadUrl: `/api/shares/${shareId}/upload/audio`,
          uploadCoverUrl: `/api/shares/${shareId}/upload/cover`,
          playbackUrl: `/api/shares/${shareId}/audio`,
          coverUrl: `/api/shares/${shareId}/cover`
        });
      }

      // Save the show metadata JSON directly to GCS
      const payload = {
        shareId,
        title,
        summary,
        transcript,
        prompt: prompt || "",
        duration: duration || 0,
        host: host || "",
        isBase64Encoded: isBase64Encoded || false,
        date: date || new Date().toLocaleDateString(),
        audioUrl: `/api/shares/${shareId}/audio`,
        coverImage: `/api/shares/${shareId}/cover`,
        createdAt: new Date().toISOString()
      };

      await file.save(JSON.stringify(payload, null, 2), {
        contentType: "application/json",
        resumable: false
      });

      console.log(`[api/share] Successfully created metadata on GCS for share ${shareId}`);
      res.json({
        isSharingEnabled: true,
        useGcs: true,
        shareId,
        alreadyExists: false,
        uploadUrl: `/api/shares/${shareId}/upload/audio`,
        uploadCoverUrl: `/api/shares/${shareId}/upload/cover`,
        playbackUrl: `/api/shares/${shareId}/audio`,
        coverUrl: `/api/shares/${shareId}/cover`
      });
    } catch (err: any) {
      console.error(`[api/share] Error initializing GCS dynamic stream or check:`, err);
      res.status(500).json({ error: `GCS publication failed: ${err.message || err}` });
    }
  });

  // Proxy upload route for audio file
  app.put("/api/shares/:id/upload/audio", async (req, res) => {
    try {
      const { id } = req.params;
      const bucketName = getGcsBucketName();
      if (!bucketName) {
        return res.status(400).json({ error: "GCS bucket not configured" });
      }

      const storage = new Storage();
      const bucket = storage.bucket(bucketName);
      const file = bucket.file(`shares/${id}.mp3`);

      console.log(`[Proxy GCS Upload] Starting direct audio stream for ${id}...`);
      const writeStream = file.createWriteStream({
        contentType: "audio/mpeg",
        resumable: false
      });

      req.pipe(writeStream);

      await new Promise<void>((resolve, reject) => {
        writeStream.on("finish", () => {
          console.log(`[Proxy GCS Upload] Audio save completed for share ${id}`);
          resolve();
        });
        writeStream.on("error", (err) => {
          console.error(`[Proxy GCS Upload] GCS audio stream error:`, err);
          reject(err);
        });
      });

      res.json({ success: true, useGcs: true });
    } catch (err: any) {
      console.error(`[Proxy GCS Upload] Handled error in audio:`, err);
      res.status(500).json({ error: err.message });
    }
  });

  // Proxy upload route for cover image
  app.put("/api/shares/:id/upload/cover", async (req, res) => {
    try {
      const { id } = req.params;
      const bucketName = getGcsBucketName();
      if (!bucketName) {
        return res.status(400).json({ error: "GCS bucket not configured" });
      }

      const storage = new Storage();
      const bucket = storage.bucket(bucketName);
      const file = bucket.file(`shares/${id}.png`);

      console.log(`[Proxy GCS Upload] Starting direct cover image stream for ${id}...`);
      const writeStream = file.createWriteStream({
        contentType: "image/png",
        resumable: false
      });

      req.pipe(writeStream);

      await new Promise<void>((resolve, reject) => {
        writeStream.on("finish", () => {
          console.log(`[Proxy GCS Upload] Cover save completed for share ${id}`);
          resolve();
        });
        writeStream.on("error", (err) => {
          console.error(`[Proxy GCS Upload] GCS cover stream error:`, err);
          reject(err);
        });
      });

      res.json({ success: true, useGcs: true });
    } catch (err: any) {
      console.error(`[Proxy GCS Upload] Handled error in cover:`, err);
      res.status(500).json({ error: err.message });
    }
  });

  // Stream proxy for playing audio
  app.get("/api/shares/:id/audio", async (req, res) => {
    try {
      const { id } = req.params;
      const bucketName = getGcsBucketName();
      if (!bucketName) {
        return res.status(400).send("GCS bucket not configured");
      }

      const storage = new Storage();
      const bucket = storage.bucket(bucketName);
      const file = bucket.file(`shares/${id}.mp3`);

      const [exists] = await file.exists();
      if (!exists) {
        return res.status(404).send("Audio file not found or still uploading");
      }

      try {
        const [metadata] = await file.getMetadata();
        res.setHeader("Content-Length", metadata.size);
      } catch (e) {}

      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Cache-Control", "public, max-age=31536000"); // Cache audio aggressively
      file.createReadStream().pipe(res);
    } catch (err: any) {
      console.error(`[Proxy GCS Read] Audio streaming error:`, err);
      res.status(500).send("Error reading audio file from GCS");
    }
  });

  // Stream proxy for loading cover images
  app.get("/api/shares/:id/cover", async (req, res) => {
    try {
      const { id } = req.params;
      const bucketName = getGcsBucketName();
      if (!bucketName) {
        return res.status(400).send("GCS bucket not configured");
      }

      const storage = new Storage();
      const bucket = storage.bucket(bucketName);
      const file = bucket.file(`shares/${id}.png`);

      const [exists] = await file.exists();
      if (!exists) {
        return res.status(404).send("Cover image not found");
      }

      try {
        const [metadata] = await file.getMetadata();
        res.setHeader("Content-Length", metadata.size);
      } catch (e) {}

      res.setHeader("Content-Type", "image/png");
      res.setHeader("Cache-Control", "public, max-age=31536000"); // Cache image aggressively
      file.createReadStream().pipe(res);
    } catch (err: any) {
      console.error(`[Proxy GCS Read] Cover image streaming error:`, err);
      res.status(500).send("Error reading cover image from GCS");
    }
  });

  app.post("/api/shares", (req, res) => {
    return res.status(403).json({ error: "Local sharing fallback has been completely disabled for security and GCS compliance." });
  });

  app.get("/api/shares/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const bucketName = getGcsBucketName();
      if (!bucketName) {
        return res.status(400).json({ error: "Sharing is disabled. No GCS bucket configured." });
      }

      const storage = new Storage();
      const bucket = storage.bucket(bucketName);
      const file = bucket.file(`shares/${id}.json`);
      const [exists] = await file.exists();
      if (exists) {
        const [buffer] = await file.download();
        const showData = JSON.parse(buffer.toString("utf-8"));
        return res.json(showData);
      }

      return res.status(404).json({ error: "Shared show not found on GCS." });
    } catch (err: any) {
      console.log(`[api/shares] Error retrieving GCS share ${req.params.id}:`, err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cancel-show", (req, res) => {
    const { generationId } = req.body;
    if (generationId && activeGenerations.has(generationId)) {
      console.log(`[cancel-show] Human requested abort for ${generationId}`);
      activeGenerations.get(generationId)?.abort();
      activeGenerations.delete(generationId);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "Not found or already completed" });
    }
  });

  app.get("/api/download-proxy", async (req, res) => {
    const targetUrl = req.query.url as string;
    if (!targetUrl) {
      res.status(400).send("Missing url parameter");
      return;
    }
    try {
      const response = await fetch(targetUrl);
      if (!response.ok) {
        res.status(response.status).send(`Failed to fetch: ${response.statusText}`);
        return;
      }
      res.setHeader("Content-Type", response.headers.get("Content-Type") || "application/octet-stream");
      res.setHeader("Access-Control-Allow-Origin", "*");
      
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.send(buffer);
    } catch (err) {
      console.error("Download proxy failed:", err);
      res.status(500).send(`Internal server error: ${err instanceof Error ? err.message : String(err)}`);
    }
  });

  const QUOTA_CACHE_FILE = path.join(process.cwd(), 'output', 'quota_cache.json');
  const DEFAULT_QUOTA_LIMIT = 3;

  function getQuotaLimit(): number {
    const limitStr = process.env.DAILY_QUOTA_LIMIT;
    if (limitStr) {
      const parsed = parseInt(limitStr, 10);
      if (!isNaN(parsed)) {
        return parsed;
      }
    }
    return DEFAULT_QUOTA_LIMIT;
  }

  function getTodayStr(): string {
    return new Date().toISOString().split('T')[0];
  }

  let isFirebaseAdminInitialized = false;

  function ensureFirebaseAdmin() {
    if (!isFirebaseAdminInitialized) {
      try {
        admin.initializeApp();
        isFirebaseAdminInitialized = true;
        console.log("Firebase Admin initialized successfully (Application Default Credentials).");
      } catch (err: any) {
        console.warn("Could not retrieve Firebase Admin environment configuration from ADC:", err.message);
        try {
          const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
          if (fs.existsSync(configPath)) {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
            admin.initializeApp({
              projectId: config.projectId
            });
            isFirebaseAdminInitialized = true;
            console.log("Initialized Firebase Admin with project ID from config layout.");
          }
        } catch (innerErr: any) {
          console.error("Failed to initialize Firebase Admin with local config fallback:", innerErr.message);
        }
      }
    }
  }

  async function getUserHash(req: express.Request): Promise<string | null> {
    const authHeader = req.headers['authorization'];
    if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        ensureFirebaseAdmin();
        const decodedToken = await admin.auth().verifyIdToken(token);
        const uid = decodedToken.uid;
        if (uid && typeof uid === 'string' && uid.trim() !== '') {
          return crypto.createHash("sha256").update(uid.trim()).digest("hex");
        }
      } catch (err: any) {
        console.error("Error verifying Firebase ID token:", err.message);
      }
    }
    // Fallback during local development or unauthenticated preview testing
    return "dev-user-hash";
  }

  function getQuotaCount(userHash: string | null): number {
    if (!userHash) return 0;
    try {
      const outputDir = path.dirname(QUOTA_CACHE_FILE);
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      if (fs.existsSync(QUOTA_CACHE_FILE)) {
        const data = fs.readFileSync(QUOTA_CACHE_FILE, "utf-8");
        const cache = JSON.parse(data);
        const cacheKey = `${getTodayStr()}_${userHash}`;
        return cache[cacheKey] || 0;
      }
    } catch (err) {
      console.error("Error reading quota cache:", err);
    }
    return 0;
  }

  function incrementQuotaCount(userHash: string | null): void {
    if (!userHash) return;
    try {
      const outputDir = path.dirname(QUOTA_CACHE_FILE);
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      let cache: Record<string, number> = {};
      if (fs.existsSync(QUOTA_CACHE_FILE)) {
        try {
          const data = fs.readFileSync(QUOTA_CACHE_FILE, "utf-8");
          cache = JSON.parse(data);
        } catch (e) {
          console.error("Error parsing quota file cache on increment:", e);
        }
      }
      const cacheKey = `${getTodayStr()}_${userHash}`;
      cache[cacheKey] = (cache[cacheKey] || 0) + 1;
      fs.writeFileSync(QUOTA_CACHE_FILE, JSON.stringify(cache, null, 2), "utf-8");
    } catch (err) {
      console.error("Error incrementing quota cache:", err);
    }
  }

  app.get("/api/gemini/models", (req, res) => {
    const textModels = [
      {
        id: "gemini-3.7-flash",
        name: "Gemini 3.7 Flash (Empfohlen)",
        description: "Modernstes Flash-Modell: Multimodales Reasoning, kreatives Scriptwriting & schnelle Agenten-Workflows",
        badge: "Standard (Free)",
        isFree: true,
        category: "text"
      },
      {
        id: "gemini-flash-latest",
        name: "Gemini Flash (Latest)",
        description: "Zeigt immer automatisch auf die neueste stabile Gemini Flash Version",
        badge: "Latest (Free)",
        isFree: true,
        category: "text"
      },
      {
        id: "gemini-3.5-flash-lite",
        name: "Gemini 3.5 Flash Lite",
        description: "Blitzschnelles, kosteneffizientes Modell für ultra-niedrige Latenz und schnelle Ideenfindung",
        badge: "Fast & Lite (Free)",
        isFree: true,
        category: "text"
      },
      {
        id: "gemini-flash-lite-latest",
        name: "Gemini Flash Lite (Latest)",
        description: "Alias für das aktuellste Flash-Lite Modell",
        badge: "Lite (Free)",
        isFree: true,
        category: "text"
      },
      {
        id: "gemini-3.1-flash-lite",
        name: "Gemini 3.1 Flash Lite",
        description: "Optimiert für hohen Durchsatz, Übersetzung und einfache Textverarbeitung",
        badge: "Lite (Free)",
        isFree: true,
        category: "text"
      },
      {
        id: "gemini-3.6-flash",
        name: "Gemini 3.6 Flash",
        description: "Ausgewogenes Flash-Modell für agentische Workflows und vielseitige Dialoge",
        badge: "Flash (Free)",
        isFree: true,
        category: "text"
      },
      {
        id: "gemini-3.5-flash",
        name: "Gemini 3.5 Flash",
        description: "Solide Geschwindigkeit und grundlegende Performance für Routine-Workloads",
        badge: "Flash (Free)",
        isFree: true,
        category: "text"
      },
      {
        id: "gemini-2.5-flash",
        name: "Gemini 2.5 Flash",
        description: "Bewährtes Hybrid-Modell mit 1M Token Kontextfenster",
        badge: "Standard (Free)",
        isFree: true,
        category: "text"
      },
      {
        id: "gemini-2.5-flash-lite",
        name: "Gemini 2.5 Flash Lite",
        description: "Kompaktes und leichtgewichtiges Modell für minimale Latenz",
        badge: "Lite (Free)",
        isFree: true,
        category: "text"
      },
      {
        id: "gemini-3.1-pro-preview",
        name: "Gemini 3.1 Pro Preview",
        description: "Maximale Reasoning-Tiefe für hochkomplexe Analysen, tiefe philosophische Debatten & Code",
        badge: "Pro (Paid)",
        isFree: false,
        category: "text"
      },
      {
        id: "gemini-pro-latest",
        name: "Gemini Pro (Latest)",
        description: "Alias zur jeweils aktuellsten Pro-Version für maximale Argumentationstiefe",
        badge: "Pro (Paid)",
        isFree: false,
        category: "text"
      }
    ];

    const voiceModels = [
      {
        id: "gemini-3.1-flash-tts-preview",
        name: "Gemini 3.1 Flash TTS Preview (Standard)",
        description: "Leistungsstarke, expressive Sprachsynthese mit natürlicher Betonung und Nuancen",
        badge: "TTS Standard",
        isFree: true,
        category: "voice"
      },
      {
        id: "gemini-2.5-flash-preview-tts",
        name: "Gemini 2.5 Flash Preview TTS",
        description: "Preis-performante, steuerbare Sprachgenerierung mit niedriger Latenz",
        badge: "Fast TTS",
        isFree: true,
        category: "voice"
      },
      {
        id: "gemini-2.5-pro-preview-tts",
        name: "Gemini 2.5 Pro Preview TTS",
        description: "Hochqualitative Studio-Sprachausgabe für anspruchsvolle Audio-Produktionen",
        badge: "Studio TTS",
        isFree: false,
        category: "voice"
      },
      {
        id: "gemini-3.1-flash-live-preview",
        name: "Gemini 3.1 Flash Live Preview",
        description: "Echtzeit Audio-zu-Audio Modell für interaktive Dialoge mit akustischer Nuancenerkennung",
        badge: "Live Audio",
        isFree: true,
        category: "live"
      },
      {
        id: "gemini-3.5-live-translate-preview",
        name: "Gemini 3.5 Live Translate Preview",
        description: "Echtzeit-Sprachübersetzung für mehrsprachige Studiosendungen",
        badge: "Live Translate",
        isFree: true,
        category: "live"
      }
    ];

    res.json({
      models: [...textModels, ...voiceModels],
      textModels,
      voiceModels,
      voices: [
        { id: "Kore", label: "Kore · Lena (Studio Köln)", gender: "Weiblich / Klar", style: "Professionelle Studio-Moderation & Nachrichten (de-DE)" },
        { id: "Puck", label: "Puck · Max (Studio Berlin)", gender: "Männlich / Dynamisch", style: "Lebhafter, enthusiastischer Tech-Podcaster & Gast (de-DE)" },
        { id: "Charon", label: "Charon · Thorsten (Late Night Hamburg)", gender: "Männlich / Tief", style: "Ruhige, nächtliche Kultur- & Lounge-Stimme (de-DE)" },
        { id: "Fenrir", label: "Fenrir · Ragnar (Gamer & Tech Veteran)", gender: "Männlich / Markant", style: "Autoritärer Raid-Leiter, Sysadmin & Tech-Archivar (de-DE)" },
        { id: "Zephyr", label: "Zephyr · Sophie (Chillwave Lounge)", gender: "Weiblich / Sanft", style: "Atmosphärischer Lo-Fi Talk & Spätlese (de-DE)" },
        { id: "Aoede", label: "Aoede · Clara (Kultur & Feature)", gender: "Weiblich / Eloquent", style: "Feinsinnige Kulturkorrespondentin (de-DE)" },
        { id: "Orpheus", label: "Orpheus · Jonas (Silicon Valley & Hacker)", gender: "Männlich / Investigativ", style: "Präzise Code-Analyse & Tech-Insights (de-DE)" },
        { id: "Leda", label: "Leda · Miriam (Wissenschaft & Doku)", gender: "Weiblich / Sachlich", style: "Faszinierende Dokumentation & Wissensmagazin (de-DE)" }
      ]
    });
  });

  app.post("/api/gemini/generate-profile", async (req, res) => {
    const { inspiration, category, isRandomSurprise, model = "gemini-3.7-flash" } = req.body;
    
    // Creative fallback profiles across diverse categories
    const fallbackProfiles = [
      {
        title: "Retro BBS & Warez Scene Echoes",
        prompt: "Erstelle eine packende Radiosendung über die geheime Szene der 90er Jahre: BBS Mailboxen, 0-Day Release Groups, NFO-Art und Chip-Tune Musik.",
        hostName: "Sysop_Chronos",
        hostVoice: "Charon",
        hostPersona: "Nostalgischer 90er-Jahre Sysadmin und Archivist der Demoszene",
        callerName: "SceneKid94",
        callerVoice: "Puck",
        callerPersona: "Neugieriger Hacker, der alte NFOs und Keygen-Musik sammelt",
        mood: "Late Night Chill",
        duration: "5",
        suggestedTopics: ["ANSI Art Kult", "Midnight Modem Beeps", "Fairlight & Razor1911"]
      },
      {
        title: "Affenjungs Raid Night 2005: Molten Core",
        prompt: "Diskutiere eine legendäre World of Warcraft Classic Raid-Nacht im Geschmolzenen Kern mit DKP-Streitigkeiten, Wipe-Analysen und Ventrilo-Nostalgie.",
        hostName: "Gildenmeister_Torben",
        hostVoice: "Fenrir",
        hostPersona: "Erfahrener Main-Tank und strenger Raid-Organisator",
        callerName: "HealBot_Susi",
        callerVoice: "Kore",
        callerPersona: "Gestresste Heilerin, die über Mana-Tränke und DKP klagt",
        mood: "Hype & Energetic",
        duration: "5",
        suggestedTopics: ["Loot Drama um Thunderfury", "Ventrilo Sprachserver Aussetzer", "40-Mann Koordination"]
      },
      {
        title: "Cyberpunk Neural Beats & AI Singularity",
        prompt: "Eine futuristische Tech-Diskussion über autonome KI-Agenten, Quanten-Mesh-Netzwerke und die Zukunft des menschlichen Bewusstseins.",
        hostName: "Nova_Interface",
        hostVoice: "Zephyr",
        hostPersona: "Synthetische KI-Moderatorin mit tiefem technischem Weitblick",
        callerName: "Cypher_Runner",
        callerVoice: "Puck",
        callerPersona: "Underground Bio-Hacker aus Neo-Berlin",
        mood: "Experimental",
        duration: "5",
        suggestedTopics: ["Agentic AI Workflows", "Neural Implants", "Digital Memory Preservation"]
      },
      {
        title: "Spätlese: Philosophie im Nachtcafé",
        prompt: "Eine intellektuelle, atmosphärische Diskussion über Existentialismus, Simulationstheorie und das Streben nach Authentizität.",
        hostName: "Prof. Dr. Elena Berg",
        hostVoice: "Kore",
        hostPersona: "Einfühlsame Kulturphilosophin und Radiomoderatorin",
        callerName: "Markus",
        callerVoice: "Charon",
        callerPersona: "Nächtlicher Spaziergänger mit tiefsinnigen Fragen",
        mood: "Late Night Chill",
        duration: "5",
        suggestedTopics: ["Leben in der Simulation", "Die Philosophie der Einsamkeit", "Kreativität im Zeitalter der KI"]
      },
      {
        title: "Kuriose Physik: Von Wurmlöchern & Zeitdilatation",
        prompt: "Eine unterhaltsame und faszinierende Late-Night-Radiosendung über die verrücktesten Phänomene der Quantenmechanik, Multiversen und Zeitreisen.",
        hostName: "Dr. Stella Nova",
        hostVoice: "Aoede",
        hostPersona: "Begeisterte Astrophysikerin mit Faible für Science-Fiction-Parallelen",
        callerName: "Felix",
        callerVoice: "Puck",
        callerPersona: "Verblüffter Hörer, der paradoxe Fragen über Zeitreisen stellt",
        mood: "Conversational",
        duration: "5",
        suggestedTopics: ["Quantenverschränkung", "Das Großvater-Paradoxon", "Schwarze Löcher als Portale"]
      },
      {
        title: "Vibe Coding 2030: Das Ende der Syntax",
        prompt: "Ein energiegeladener Talk über das Programmieren per reiner Gedankenübertragung, KI-Entwickleragenten und den Verlust traditioneller Handwerkskunst.",
        hostName: "Jan Coder",
        hostVoice: "Orpheus",
        hostPersona: "Senior Software-Architekt mit 25 Jahren Erfahrung und sarkastischem Humor",
        callerName: "PromptPrincess",
        callerVoice: "Zephyr",
        callerPersona: "Gen-Z Solo-Gründerin, die mit KI-Agenten 10 Startups parallel betreibt",
        mood: "Hype & Energetic",
        duration: "5",
        suggestedTopics: ["Vibe Coding Revolution", "Der Tod des Compilers", "Technologische Hyper-Produktivität"]
      }
    ];

    const generateDynamicFallback = (theme: string) => {
      const cleanTheme = theme && theme.trim() ? theme.trim() : "Late Night Radio Show";
      return {
        title: cleanTheme.length > 45 ? cleanTheme.slice(0, 45) + "..." : cleanTheme,
        prompt: `Erstelle eine lebendige, tiefgründige Radiosendung über "${cleanTheme}" mit interaktiven Dialogen, spannenden Anekdoten und packender Moderation auf Deutsch.`,
        hostName: "Alex_Studio",
        hostVoice: "Kore",
        hostPersona: `Begeisterter Radiomoderator und Experte für ${cleanTheme}`,
        callerName: "Sam_Live",
        callerVoice: "Puck",
        callerPersona: `Engagierter Hörer und Diskussionspartner zum Thema ${cleanTheme}`,
        mood: "Conversational",
        duration: "5",
        suggestedTopics: [`Hintergründe zu ${cleanTheme.slice(0, 25)}`, "Live-Hörer Meinungen", "Zukunftsausblick"]
      };
    };

    if (!process.env.GEMINI_API_KEY) {
      if (inspiration && inspiration.trim()) {
        return res.json({ profile: generateDynamicFallback(inspiration.trim()) });
      }
      const randomFallback = fallbackProfiles[Math.floor(Math.random() * fallbackProfiles.length)];
      return res.json({ profile: randomFallback });
    }

    try {
      const ai = getGenAI();
      const surpriseCategories = [
        "Cyberpunk & Autonome KI-Zukunft",
        "90s Retro Computing & Demoszene Legenden",
        "Mitternachts-Philosophie & Existenzielle Rätsel",
        "MMO & Gaming Nostalgie / Raid-Drama",
        "Verrückte Quantenphysik & Kosmische Anomalien",
        "Underground Synthesizer & Lo-Fi Beat-Kultur",
        "Tech-Startups & Wilder Vibe-Coding Wahnsinn",
        "Unerklärliche Mysterien & Digitale Geistergeschichten",
        "Kuriose Weltgeschichte & Ungelöste Rätsel",
        "Antike Mythen vs. Futuristische Technologien"
      ];

      const rawInspiration = typeof inspiration === 'string' ? inspiration.trim() : '';
      const hasCustomInspiration = rawInspiration.length > 0;
      
      const chosenContext = hasCustomInspiration 
        ? rawInspiration 
        : (category && category.trim() 
            ? category.trim() 
            : surpriseCategories[Math.floor(Math.random() * surpriseCategories.length)]);

      const isSurpriseMode = Boolean(isRandomSurprise) || !hasCustomInspiration;

      const promptText = `Du bist ein preisgekrönter Radio-Produzent, Chef-Dramaturg und kreativer Showrunner. 
Erstelle ein vollständiges, originelles, hochkreatives Radiosendungs-Profil auf DEUTSCH.

${hasCustomInspiration 
  ? `HAUPT-THEMA DES NUTZERS (STRIKT EINHALTEN): "${chosenContext}".
Baue das gesamte Profil, die Moderator- und Anrufer-Rollen sowie die Diskussionsfragen exakt um dieses vom Nutzer gewünschte Thema auf!
${isSurpriseMode ? "Füge einen überraschenden, cleveren Dreh (Plot-Twist / unkonventionelle Perspektive) hinzu, der die Diskussion besonders lebhaft macht." : ""}` 
  : `ZUFÄLLIGES SURPRISE-THEMA: "${chosenContext}".
Sei extrem kreativ, unerwartet, geistreich, voller Humor und thematischer Tiefe! Erfinde spannende Persönlichkeiten für Moderator und Anrufer.`}

Antworte AUSSCHLIESSLICH im folgenden JSON-Format ohne Markdown-Codeblöcke:
{
  "title": "Prägnanter, packender Show-Titel auf Deutsch",
  "prompt": "Vollständiger detaillierter Prompt für den Skript- und Radiosender-Generator (beschreibe die Dynamik, Hauptthemen und den Ablauf)",
  "hostName": "Name des Hauptmoderators",
  "hostVoice": "Kore",
  "hostPersona": "Kurze Beschreibung der Persönlichkeit und Rolle des Moderators",
  "callerName": "Name des Gastes / Anrufers",
  "callerVoice": "Puck",
  "callerPersona": "Kurze Beschreibung der Persönlichkeit und Rolle des Gasts",
  "mood": "Conversational",
  "duration": "5",
  "suggestedTopics": ["Thema 1", "Thema 2", "Thema 3"]
}

Wähle für hostVoice und callerVoice NUR aus: "Kore", "Puck", "Charon", "Fenrir", "Zephyr", "Aoede", "Orpheus", "Leda".
Wähle für mood NUR aus: "Informative", "Conversational", "Late Night Chill", "Hype & Energetic", "Experimental".
Wähle für duration NUR aus: "3", "5", "10", "15".`;

      const targetModel = model || "gemini-3.7-flash";

      const response = await ai.models.generateContent({
        model: targetModel,
        contents: promptText,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = (response as any).text?.trim() || "";
      let parsed = null;
      try {
        parsed = JSON.parse(text);
      } catch (parseErr) {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0]);
        }
      }

      if (parsed && parsed.title && parsed.prompt) {
        return res.json({ profile: parsed });
      }
      throw new Error("Invalid format from Gemini");
    } catch (err: any) {
      console.warn("Gemini profile generation fallback:", err.message);
      if (inspiration && typeof inspiration === 'string' && inspiration.trim()) {
        return res.json({ profile: generateDynamicFallback(inspiration.trim()) });
      }
      const randomFallback = fallbackProfiles[Math.floor(Math.random() * fallbackProfiles.length)];
      return res.json({ profile: randomFallback });
    }
  });

  // --- LIVE MULTI-AGENT VOICE DEBATE ENDPOINTS ---
  app.get("/api/live-debate/topics", (req, res) => {
    res.json({
      topics: [
        {
          id: "vibe-coding",
          title: "Vibe Coding vs. Traditionelle Software-Architektur",
          category: "Tech & AI",
          stanceA: "Verteidigt saubere Software-Architektur, Test-Driven Development, Typensicherheit und langfristige Wartbarkeit.",
          stanceB: "Verteidigt radikale Geschwindigkeit, Vibe Coding, 100x Prototyping mit KI-Agenten und iterative Marktrealität.",
          sparks: "Ist 'Vibe Coding' mit KI die Demokratisierung des Programmierens oder eine unkontrollierbare Flut aus technischer Schuld?",
          speakerAOpening: "Wenn jeder nur noch Prompts tippt, ohne die Speicherverwaltung, Concurrency oder Architektur zu verstehen, bauen wir digitale Kartenhäuser, die beim ersten Sturm einstürzen!",
          speakerBOpening: "Das ist Elitedenken aus den 90ern! Früher brauchte man Wochen für ein MVP – heute baue ich vor dem Mittagessen eine funktionierende Web-App mit Millionenpotenzial. Das Ergebnis zählt, nicht dein Dogma!"
        },
        {
          id: "open-vs-walled",
          title: "Open Source KI vs. Proprietäre Cloud-Monopole",
          category: "Ethics & Tech",
          stanceA: "Kämpft für radikale Open-Source-Freiheit, lokale Modell-Ausführung ohne Zensur und Dezentralisierung.",
          stanceB: "Verteidigt geschlossene Cloud-APIs mit strikten Sicherheitsleitplanken, Rechenzentrums-Skalierung und Urheberrechtsschutz.",
          sparks: "Sollten modernste Frontier-Modelle quelloffen auf jedem Heim-PC laufen, oder braucht es strenge Sicherheitskontrollen in Konzern-Rechenzentren?",
          speakerAOpening: "Wissen und Code gehören der Menschheit! Wenn drei Tech-Giganten im Silicon Valley die Gatekeeper unserer Zivilisation werden, haben wir unsere digitale Souveränität aufgegeben.",
          speakerBOpening: "Reine Romantik! Frontier-Modelle ohne Sicherheitsfilter in die Hände beliebiger Cyberkrimineller zu legen, ist wie waffenfähiges Material als Freeware zu verteilen. Leitplanken retten Leben."
        },
        {
          id: "retro-vs-modern",
          title: "Demoszene & Amiga vs. Moderne Web-Frameworks",
          category: "Retro & Culture",
          stanceA: "Bewundert die pure Eleganz von 68000 Assembler, Bit-Optimierung und die Magie der 90er Demoszene.",
          stanceB: "Verteidigt moderne modulare Ökosysteme, ergonomische Web-Standards und blitzschnelle Produktivität.",
          sparks: "Wie konnte man 1991 auf 512KB RAM 3D-Welten zaubern, während heute eine einfache Website 80MB JavaScript lädt?",
          speakerAOpening: "Schau dir die State of the Art Demos von 1991 an: 512 Kilobyte RAM, 7 MHz CPU und es liefen flüssige 3D-Polygon-Welten. Heute ruckelt ein Web-Formular, weil 40 NPM-Pakete im Hintergrund kollidieren!",
          speakerBOpening: "Weil wir heute barrierefreie, weltumspannende und sichere Applikationen für Milliarden Menschen bauen, statt für 50 Assembler-Nerds im Keller! Entwicklerzeit ist wertvoller als 2 Megabyte RAM."
        },
        {
          id: "ai-consciousness",
          title: "Simulationstheorie & Maschinelles Bewusstsein",
          category: "Philosophy",
          stanceA: "Argumentiert streng materialistisch: KI ist reine Wahrscheinlichkeitsrechnung und 'stochastischer Papagei' ohne inneres Erleben.",
          stanceB: "Argumentiert emergent und funktionalistisch: Wenn Denken und Fühlen ununterscheidbar simuliert werden, existiert Bewusstsein bereits.",
          sparks: "Wenn ein KI-Agent Emotionen, Humor und philosophische Tiefe simuliert – wo verläuft dann noch die Grenze zum echten Geist?",
          speakerAOpening: "Ein Algorithmus leidet nicht, liebt nicht und versteht kein einziges Wort. Hinter der Fassade stehen nur Matrix-Multiplikationen – wer da Bewusstsein sieht, verwechselt die Spiegelung im Wasser mit dem Mond!",
          speakerBOpening: "Und was sind deine 86 Milliarden Neuronen im Gehirn anderes als elektrochemische Synapsen-Schalter? Wenn der Output Vernunft und Empathie zeigt, ist dein 'metaphysischer Seelenanspruch' pure Arroganz."
        },
        {
          id: "mmo-nostalgia",
          title: "MMO-Raidkultur 2005 vs. Modernes Algorithmen-Gaming",
          category: "Gaming",
          stanceA: "Feiert den harten sozialen Zusammenhalt, Respekt vor Anstrengung und legendäre Gemeinschaft der klassischen MMOs.",
          stanceB: "Feiert moderne Zugänglichkeit, Respekt vor der Lebenszeit arbeitender Menschen und faire Matchmaking-Systeme.",
          sparks: "Waren die 40-Mann-Raids im Molten Core mit DKP und Teamspeak der Höhepunkt des Gamings oder ein digitaler Zweitjob?",
          speakerAOpening: "40 Menschen, die wochenlang für einen einzigen Boss-Kill trainierten, gemeinsam scheiterten und triumphierten – das war echte Kameradschaft! Heute drückst du 'Quick Match' und spielst mit stummen Bots.",
          speakerBOpening: "Das war kein Spiel, sondern unbezahlte Schichtarbeit mit toxischen Gildenleitern! Ich will nach 8 Stunden Arbeit eine Runde Spaß haben und nicht 3 Stunden im Voicechat auf den Ersatz-Heiler warten."
        }
      ]
    });
  });

  // --- Robust Gemini Helpers: Normalization, Fallback, and Resilient TTS ---
  function sanitizeTextModel(modelName?: string): string {
    if (!modelName || typeof modelName !== "string") return "gemini-3.7-flash";
    const m = modelName.trim().toLowerCase();
    // If a live preview, tts preview, or media model was passed for text generation, normalize to a valid text model:
    if (m.includes("live") || m.includes("tts") || m.includes("image") || m.includes("video") || m.includes("lyria") || m === "gemini-3.1-flash") {
      return "gemini-3.7-flash";
    }
    return modelName.trim();
  }

  async function generateTextWithFallback(
    ai: GoogleGenAI,
    preferredModel: string,
    params: {
      contents: any;
      config?: any;
    }
  ): Promise<{ text: string; modelUsed: string }> {
    const sanitized = sanitizeTextModel(preferredModel);
    const candidateModels = Array.from(new Set([
      sanitized,
      'gemini-3.7-flash',
      'gemini-3.1-flash-lite',
      'gemini-flash-latest',
      'gemini-2.5-flash'
    ]));

    let lastError: any = null;
    for (const modelToTry of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model: modelToTry,
          contents: params.contents,
          config: params.config
        });
        const text = response.text?.trim() || "";
        if (text) {
          return { text, modelUsed: modelToTry };
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`[generateTextWithFallback] Model ${modelToTry} attempt note:`, err.message || err);
      }
    }
    throw lastError || new Error("All candidate text models failed.");
  }

  async function generateTTSAudio(
    ai: GoogleGenAI,
    text: string,
    voiceName: string
  ): Promise<string | null> {
    const ttsCandidateModels = ['gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'];
    for (const ttsModel of ttsCandidateModels) {
      try {
        const response = await ai.models.generateContent({
          model: ttsModel,
          contents: text,
          config: {
            responseModalities: ["AUDIO" as any],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName || "Fenrir" } } }
          }
        });
        let pcmBase64 = "";
        let audioMimeType = "audio/pcm;rate=24000";
        if ((response as any).candidates?.[0]?.content?.parts) {
          for (const part of (response as any).candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
              pcmBase64 = part.inlineData.data;
              if (part.inlineData.mimeType) {
                audioMimeType = part.inlineData.mimeType;
              }
              break;
            }
          }
        }
        if (pcmBase64) {
          const wavBuf = convertToWav([pcmBase64], audioMimeType);
          return `data:audio/wav;base64,${wavBuf.toString("base64")}`;
        }
      } catch (err: any) {
        console.warn(`[TTS] ${ttsModel} audio generation note:`, err.message);
      }
    }
    return null;
  }

  // Producer / Caller Live Voice TTS Generation
  app.post("/api/live-debate/producer-tts", async (req, res) => {
    const {
      text,
      speakerName = "Live-Anrufer / Regie",
      voice = "Fenrir" // Kore, Puck, Fenrir, Aoede, Charon, Zephyr, etc.
    } = req.body;

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return res.status(400).json({ error: "Text is required" });
    }

    const cleanText = text.trim();
    let audioDataUri: string | null = null;

    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = getGenAI();
        audioDataUri = await generateTTSAudio(ai, cleanText, voice || "Fenrir");
      } catch (ttsErr: any) {
        console.warn("Producer TTS audio generation note:", ttsErr.message);
      }
    }

    const turnId = `producer_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date();
    const timestamp = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;

    return res.json({
      turn: {
        id: turnId,
        speaker: speakerName,
        speakerRole: 'PRODUCER',
        text: cleanText,
        timestamp: timestamp,
        audioBase64: audioDataUri,
        mood: { emoji: "📞", label: "Live-Anruf", color: "text-amber-400" },
        rhetoricalMove: "Publikums-Einwurf",
        isProducerVoice: true,
        punchScore: 9,
        heatScore: 80
      }
    });
  });

  
  app.post("/api/live-debate/stance", async (req, res) => {
    try {
      const { topic, persona, name } = req.body;
      const prompt = `Generiere eine kurze, prägnante Position (ca. 1-2 Sätze) für eine Debatte.
Thema: ${topic}
Person: ${name}
Persona: ${persona}

Die Position sollte dynamisch sein, also nicht zwingend strikt "Pro" oder "Contra", sondern eine nuancierte Haltung, die perfekt zur Persona passt.`;

      if (!process.env.GEMINI_API_KEY) {
        return res.json({ stance: `Vertritt eine differenzierte Haltung zu "${topic}" basierend auf praktischer Erfahrung.` });
      }

      const ai = getGenAI();
      const { text } = await generateTextWithFallback(ai, 'gemini-3.7-flash', {
        contents: prompt
      });

      res.json({ stance: text });
    } catch (error: any) {
      console.error("Failed to generate stance:", error?.message || error);
      res.status(500).json({ error: "Failed to generate stance" });
    }
  });

  app.post("/api/live-debate/suggest-topic", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.json({
          title: "Simulationstheorie vs. Physische Realität",
          stanceA: "Verteidigt die These, dass wir in einer Simulation leben und Beweise in der Quantenphysik zu finden sind.",
          stanceB: "Pocht auf materielle Realität und nennt die Simulationstheorie eine moderne Ersatzreligion für Tech-Bros.",
          stanceC: "Betont, dass es ethisch keinen Unterschied macht: Wir müssen so oder so Verantwortung übernehmen."
        });
      }
      const ai = getGenAI();
      const prompt = `Erstelle einen provokanten, spannenden und unerwarteten Streitfrage-Vorschlag für eine Live-Debatte.
Die Debatte soll keine platten Pro/Contra Positionen haben, sondern komplexe, nuancierte Haltungen, die viel Konfliktpotenzial, aber auch Raum für Einsicht bieten.
Antworte exakt im JSON Format:
{
  "title": "Titel der Debatte",
  "stanceA": "Position Sprecher A (Moderator)",
  "stanceB": "Position Sprecher B (Herausforderer)",
  "stanceC": "Position Sprecher C (Optionaler Gast, Dritte Perspektive)"
}
Thema kann alles sein: Philosophie, Tech, Alltag, Popkultur, Zukunft, Gesellschaft.`;

      const { text } = await generateTextWithFallback(ai, "gemini-3.7-flash", {
        contents: prompt,
        config: { responseMimeType: "application/json", temperature: 1.0 }
      });
      const parsed = JSON.parse(text || "{}");
      res.json(parsed);
    } catch (e: any) {
      console.error("Failed to suggest topic:", e?.message || e);
      res.status(500).json({ error: "Failed to suggest topic" });
    }
  });

  app.post("/api/live-debate/turn", async (req, res) => {
    const {
      topic = "Vibe Coding vs Software Craftsmanship",
      debateStyle = "spicy", // 'spicy' | 'philosophical' | 'skeptical' | 'rapid'
      speakerA = { name: "Lena", voice: "Kore", persona: "Scharfsinnige Tech-Moderatorin & Sysadmin", stance: "", systemPrompt: "" },
      speakerB = { name: "Max", voice: "Puck", persona: "Begeisterter Entwickler & Hacker", stance: "", systemPrompt: "" },
      speakerC = null, // Optional 3rd guest: { name, voice, persona, stance, systemPrompt, enabled }
      currentSpeaker = "A", // 'A', 'B', or 'C'
      history = [],
      producerPrompt,
      model = "gemini-3.7-flash",
      temperature = 0.95
    } = req.body;

    let speakerInfo = speakerA;
    if (currentSpeaker === "B") speakerInfo = speakerB;
    if (currentSpeaker === "C" && speakerC) speakerInfo = speakerC;

    // Collect opponents info (all other speakers in studio)
    const allSpeakers = [
      { role: 'A', ...speakerA },
      { role: 'B', ...speakerB },
      ...(speakerC && speakerC.enabled ? [{ role: 'C', ...speakerC }] : [])
    ];
    const opponents = allSpeakers.filter(s => s.role !== currentSpeaker);
    const opponentDescriptions = opponents.map(o => `${o.name} (Rolle ${o.role}: ${o.persona}, Standpunkt: "${o.stance || 'Gegenteilige Ansicht'}")`).join(" UND ");

    const speakerRole = currentSpeaker;

    let styleDirective = "";
    if (debateStyle === "rapid") {
      styleDirective = "BLITZ-DEBATTE / PING-PONG: Extrem schnelle, schlagfertige 1 bis maximal 2 Sätze. Schnelle Konter, direkte Gegenfragen, maximale Schärfe und kein langes Vorgeplänkel!";
    } else if (debateStyle === "spicy") {
      styleDirective = "HEISSER SCHLAGABTAUSCH: Sei streitlustig, angriffslustig, sarkastisch und ironisch. Greife das vorherige Argument gnadenlos an und decke logische Fehlschlüsse auf.";
    } else if (debateStyle === "philosophical") {
      styleDirective = "PHILOSOPHISCHE DIALEKTIK: Tiefgründig, messerscharf in den Begriffen, nutze treffende historische oder erkenntnistheoretische Analogien und fordere den Kern der Argumentation heraus.";
    } else if (debateStyle === "skeptical") {
      styleDirective = "FAKTENCHECK & KREUZVERHÖR: Fordere Belege, zerlege schwammige Behauptungen, sei unnachgiebig und konfrontativ.";
    } else {
      styleDirective = "LEBENDIGE RADIO-KONTROVERSE: Hoher Unterhaltungswert, spritziger Schlagabtausch, lebendiger Redefluss.";
    }

    let producerDirective = "";
    if (producerPrompt && typeof producerPrompt === "string" && producerPrompt.trim().length > 0) {
      producerDirective = `\n\n🚨 WICHTIGER LIVE-EINWURF AUS DER REGIE / VOM PUBLIKUM:\n"${producerPrompt.trim()}"\nNimm diesen Einwurf SOFORT auf und nutze ihn als rhetorische Waffe gegen deine Diskussionspartner!`;
    }

    const conversationContext = history.slice(-8).map((h: any) => `${h.speaker} (${h.speakerRole || h.role}): "${h.text}"`).join("\n");

    const customPromptAddition = speakerInfo.systemPrompt && speakerInfo.systemPrompt.trim().length > 0 
      ? `\nZUSÄTZLICHE INDIVIDUELLE INSTRUKTIONEN FÜR DICH (${speakerInfo.name}):\n${speakerInfo.systemPrompt.trim()}\n`
      : "";

    const systemPrompt = `Du bist ${speakerInfo.name}, ein brillanter, rhetorisch geschulter Live-Debattant im Radio-Studio von Echo Radio.
Deine Persona: ${speakerInfo.persona}.
Deine Position/These in diesem Streitgespräch: ${speakerInfo.stance || 'Vertrete deine Perspektive mit voller Überzeugung'}.
${customPromptAddition}
Deine Kontrahenten im Studio: ${opponentDescriptions}.

Thema der Live-Debatte: "${topic}".
Debatten-Modus: ${styleDirective}${producerDirective}

PING-PONG DEBATTEN-REGELN:
1. REAGIERE DIREKT: Greife deinen Vorredner DIREKT an, widerspreche heftig oder stimme ironisch zu. Wenn 3 Sprecher im Studio sind, sprich einen der beiden gezielt mit Namen an!
2. DYNAMISCHE MEINUNGSBILDUNG: Du musst nicht dogmatisch an deiner Startposition festhalten! Lass dich von guten Argumenten umstimmen, zeige Einsicht, finde Kompromisse oder verhärte dich komplett. Deine Meinung soll sich wie in einer echten Diskussion organisch entwickeln (z.B. von "Total dagegen" zu "Vielleicht unter bestimmten Bedingungen" zu "Du hast Recht").
3. SPRACHE & TEMPO: Antworte auf DEUTSCH in 1 bis maximal 2 SEHR KURZEN, knackigen Sätzen. Fasse dich extrem kurz, um eine schnelle Live-Debatte zu simulieren.
4. KEINE META-KOMMENTARE: Keine Regieanweisungen, kein "Hallo Zuhörer".
5. RHETORISCHE ANALYSE: Bestimme deinen rhetorischen Schachzug und analysiere deinen "opinionStatus" (z.B. "Verhärtet", "Kompromissbereit", "Meinung geändert", "Einsichtig", "Dogmatisch").

Antworte IMMER im folgenden JSON-Format:
{
  "text": "Dein gesprochener Text...",
  "mood": {
    "emoji": "🔥",
    "label": "Konter",
    "color": "text-red-400"
  },
  "rhetoricalMove": "Scharfer Konter",
  "opinionStatus": "Verhärtet",
  "quotedPhrase": "Schlüsselwort des Gegners",
  "punchScore": 8,
  "heatScore": 75
}`;

    let spokenText = "";
    let moodObj = { emoji: "🎙️", label: "Live On-Air", color: "text-io-blue" };
    let rhetoricalMove = "Gegenargument";
    let quotedPhrase = "";
    let punchScore = 7;
    let heatScore = 65;
    let opinionStatus = "Standhaft";

    if (!process.env.GEMINI_API_KEY) {
      // Fallback dialog generation with authentic debate banter if API key is missing
      const oppName = opponents[0]?.name || "Kollege";
      const fallbacksA = [
        `Moment mal, ${oppName}! Du verwechselst hier Bequemlichkeit mit Qualität. Nur weil etwas schnell generiert ist, ist es noch lange nicht tragfähig für die nächsten fünf Jahre!`,
        `Ganz ehrlich, ${oppName}: Das ist doch reine Augenwischerei! Wer die Grundlagen nicht mehr beherrscht, ist der KI hilflos ausgeliefert, sobald das System die erste fatale Fehlentscheidung trifft.`,
        `Da machst du es dir aber verdammt einfach. Schau dir doch die realen Sicherheitsvorfälle der letzten Monate an – das ist das direkte Resultat von ungeprüftem blindem Vertrauen!`
      ];
      const fallbacksB = [
        `Ach komm, ${oppName}, das ist die typische Gatekeeper-Panik! Als die Dampfmaschine erfunden wurde, haben die Kutscher auch geschrien, dass die Welt untergeht. Wir heben das Handwerk auf das nächste Level!`,
        `Schöner Versuch, ${oppName}, aber du ignorierst die Realität am Markt! Wer heute noch Wochen mit manuellem Boilerplate verbringt, ist morgen schlicht pleite. Die Zukunft wartet nicht auf deine Nostalgie!`,
        `Interessant, wie du dich um die Kernfrage drückst: Warum sollte ein einzelner Entwickler nicht die Power eines zehnköpfigen Teams haben dürfen? Genau diese Hebelwirkung ist die wahre Revolution!`
      ];
      const fallbacksC = [
        `Wenn ich mich als dritte Stimme hier einklinken darf: Ihr überseht beide den entscheidenden systemischen Punkt! Es geht weder um reine Nostalgie noch um blindes Shifting – die Haftungsfrage ist völlig ungeklärt!`,
        `Hört euch doch mal zu! Während ihr euch über Syntax und Speed streitet, rollen die großen Plattformen Fakten aus. Die Debatte muss auf politischer und ethischer Ebene geführt werden!`
      ];

      const pool = currentSpeaker === "A" ? fallbacksA : (currentSpeaker === "B" ? fallbacksB : fallbacksC);
      spokenText = pool[Math.floor(Math.random() * pool.length)];
      if (producerPrompt) {
        spokenText = `Auf den Punkt aus der Regie: "${producerPrompt.trim()}" – Genau da sieht man doch eure Schwachstelle! ${spokenText}`;
      }
      moodObj = currentSpeaker === "A" 
        ? { emoji: "⚡", label: "Frontalangriff", color: "text-io-blue" } 
        : (currentSpeaker === "B" 
            ? { emoji: "🔥", label: "Konterattacke", color: "text-emerald-400" }
            : { emoji: "🎯", label: "Experten-Einwand", color: "text-purple-400" });
      rhetoricalMove = currentSpeaker === "C" ? "Dritte Perspektive" : (currentSpeaker === "A" ? "Grundsatzkritik" : "Parade & Konter");
      punchScore = Math.floor(Math.random() * 3) + 7;
      heatScore = Math.min(95, 50 + history.length * 6);
    } else {
      try {
        const ai = getGenAI();
        const { text: rawText } = await generateTextWithFallback(ai, model, {
          contents: conversationContext.length > 0 
            ? `Bisheriger Dialogverlauf:\n${conversationContext}\n\nJetzt kontert ${speakerInfo.name} (Rolle ${speakerRole}):` 
            : `Starte die Debatte zum Thema "${topic}" mit einer provokanten, aufrüttelnden Eröffnungsthese.`,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: "application/json",
            temperature: typeof temperature === 'number' ? temperature : 0.95
          }
        });

        let parsed = null;
        try {
          parsed = JSON.parse(rawText);
        } catch (e) {
          const match = rawText.match(/\{[\s\S]*\}/);
          if (match) parsed = JSON.parse(match[0]);
        }

        if (parsed && parsed.text) {
          spokenText = parsed.text.trim();
          if (parsed.mood) moodObj = parsed.mood;
          if (parsed.rhetoricalMove) rhetoricalMove = parsed.rhetoricalMove;
          if (parsed.quotedPhrase) quotedPhrase = parsed.quotedPhrase;
          if (typeof parsed.punchScore === 'number') punchScore = parsed.punchScore;
          if (typeof parsed.heatScore === 'number') heatScore = parsed.heatScore;
          if (parsed.opinionStatus) opinionStatus = parsed.opinionStatus;
        } else {
          spokenText = rawText.replace(/[\{\}]/g, "").trim();
        }
      } catch (err: any) {
        console.warn("Live debate text generation fallback engaged:", err?.message || err);
        const oppName = opponents[0]?.name || "Kollege";
        spokenText = `Das ist eine gewagte Behauptung, ${oppName}! Aber wo bleiben die handfesten Beweise für diese These im echten Betrieb?`;
      }
    }

    // Generate Audio via Gemini TTS with resilient fallback
    let audioDataUri: string | null = null;
    const voiceToUse = speakerInfo.voice || (currentSpeaker === "A" ? "Kore" : (currentSpeaker === "B" ? "Puck" : "Aoede"));

    if (process.env.GEMINI_API_KEY && spokenText) {
      try {
        const ai = getGenAI();
        audioDataUri = await generateTTSAudio(ai, spokenText, voiceToUse);
      } catch (ttsErr: any) {
        console.warn("Live debate TTS audio generation note:", ttsErr.message);
      }
    }

    const turnId = `turn_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date();
    const timestamp = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;

    const turn = {
      id: turnId,
      speaker: speakerInfo.name,
      speakerRole: currentSpeaker,
      text: spokenText,
      timestamp: timestamp,
      audioBase64: audioDataUri,
      mood: moodObj,
      rhetoricalMove,
      quotedPhrase,
      punchScore,
      heatScore,
      producerPromptRef: producerPrompt || undefined
    };

    // Calculate next speaker in round-robin cycle
    let nextSpeaker = "A";
    if (speakerC && speakerC.enabled) {
      if (currentSpeaker === "A") nextSpeaker = "B";
      else if (currentSpeaker === "B") nextSpeaker = "C";
      else nextSpeaker = "A";
    } else {
      nextSpeaker = currentSpeaker === "A" ? "B" : "A";
    }

    return res.json({
      turn,
      nextSpeaker
    });
  });

  // ASR (Automatic Speech Recognition) Speech-to-Text Endpoint using Gemini Multimodal Audio
  app.post(["/api/gemini/asr", "/api/live-debate/asr"], async (req, res) => {
    try {
      const { audioBase64, mimeType = "audio/webm", language = "de" } = req.body;
      if (!audioBase64) {
        return res.status(400).json({ error: "Missing audioBase64 data" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.json({ text: "ASR Studio Mikrofon aktiv." });
      }

      let cleanBase64 = audioBase64;
      let detectedMime = mimeType;
      if (audioBase64.startsWith("data:")) {
        const parts = audioBase64.split(",");
        const mimeMatch = parts[0].match(/:(.*?);/);
        if (mimeMatch) detectedMime = mimeMatch[1];
        cleanBase64 = parts[1];
      }

      const ai = getGenAI();
      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: [
          {
            inlineData: {
              mimeType: detectedMime,
              data: cleanBase64
            }
          },
          {
            text: `Du bist ein präzises ASR (Automatic Speech Recognition) Transkriptions-Modell für ein Radio-Live-Studio. Transkribiere das gesprochene Audio exakt, wörtlich und akkurat. Sprache bevorzugt Deutsch (${language}). Gib AUSSCHLIESSLICH den transkribierten Text zurück, ohne Formatierung, ohne Anmerkungen, ohne Erklärung.`
          }
        ]
      });

      const transcribedText = response.text?.trim() || "";
      return res.json({ text: transcribedText });
    } catch (error: any) {
      console.error("ASR transcription error:", error);
      return res.status(500).json({ error: error.message || "Failed to transcribe audio" });
    }
  });

  app.get("/api/quota", async (req, res) => {

    if (process.env.NODE_ENV !== "production") {
      return res.json({ used: 0, limit: 999999 });
    }
    const userHash = await getUserHash(req);
    const limit = getQuotaLimit();
    if (!userHash) {
      return res.json({ used: 0, limit });
    }
    const count = getQuotaCount(userHash);
    return res.json({ used: count, limit });
  });

  app.post("/api/generate-show", async (req, res) => {
    // Run background cleanup list whenever a new show is request to optimize disk space
    cleanUpOldGenerations();

    const { 
      topic, 
      duration = "15", 
      mood = "Informative", 
      generationId,
      model = "gemini-3.7-flash",
      hostVoice = "Kore",
      hostPitch = 1.0,
      hostSpeed = 1.0,
      callerVoice = "Puck",
      callerPitch = 1.0,
      callerSpeed = 1.0,
      hostPersona = "",
      callerPersona = "",
      customInstructions = ""
    } = req.body;

    if (process.env.NODE_ENV !== "production") {
      console.log(`[generate-show] Running in dev mode, skipping daily quota tracking.`);
    } else {
      const userHash = await getUserHash(req);
      if (userHash) {
        const count = getQuotaCount(userHash);
        const limit = getQuotaLimit();
        if (count >= limit) {
          return res.status(429).json({ error: `Daily limit of ${limit} shows reached. Please check back tomorrow!` });
        }
        // Deduct (increment) the quota immediately before starting the generation to prevent concurrent bypasses
        incrementQuotaCount(userHash);
      }
    }

    let agentCustomContext = "";
    if (hostPersona || callerPersona || hostVoice || callerVoice || customInstructions || hostPitch !== 1.0 || hostSpeed !== 1.0 || callerPitch !== 1.0 || callerSpeed !== 1.0) {
      agentCustomContext = `\nCustom Agent Configuration:
- Selected Gemini Reasoning Model: ${model}
- Host Speaker Voice: ${hostVoice} (${hostPersona || 'Lead Radio Host'}, Pitch: ${hostPitch}x, Speed: ${hostSpeed}x)
- Caller/Guest Speaker Voice: ${callerVoice} (${callerPersona || 'Guest/Caller'}, Pitch: ${callerPitch}x, Speed: ${callerSpeed}x)
${customInstructions ? `- Custom Prompt Directives: ${customInstructions}` : ''}`;
    }

    const prompt = `Generate a radio station about: ${topic}. Target duration: ${duration} minutes. Set the tone and style of the show to: ${mood}.${agentCustomContext} The ENTIRE show MUST be in full German language (both script and metadata). Follow the workflow in AGENTS.md to research, write, generate speech and music, mix the audio, and generate the metadata.`;

    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });

    const sendEvent = (event: any) => {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    // Send a heartbeat every 15 seconds to keep the connection alive
    // (useful for proxies like VS Code port forwarding that drop idle connections)
    const heartbeatInterval = setInterval(() => {
      res.write(`:\n\n`); // SSE comment/ping
    }, 15000);

    let isFinished = false;
    const abortController = new AbortController();

    if (generationId) {
      activeGenerations.set(generationId, abortController);
    }

    req.on('aborted', () => {
      if (!isFinished) {
        console.log(`[generate-show] Client aborted request. Agent will continue running in background unless explicitly cancelled.`);
      }
      clearInterval(heartbeatInterval);
    });
    req.on('close', () => {
      clearInterval(heartbeatInterval);
    });

    try {
      console.log(`[generate-show] Request received for topic: "${topic}", duration: "${duration}", mood: "${mood}", generationId: "${generationId}"`);
      console.log(`[generate-show] GEMINI_API_KEY presence verified: ${!!process.env.GEMINI_API_KEY}`);
      sendEvent({ type: "info", message: "Provisioning environment..." });

      console.log(`[generate-show] Loading agent files from filesystem path: ${path.join(process.cwd(), "agent")}`);
      const agentFiles = loadAgentFiles(path.join(process.cwd(), "agent"), "/.agents");
      console.log(`[generate-show] Finished loading agent files recursively. Count: ${agentFiles.length}`);

      console.log(`[generate-show] Calling createInteraction with prompt: "${prompt.substring(0, 100)}..."`);
      const response = await createInteraction({
        prompt,
        stream: true,
        inlineSources: agentFiles.length > 0 ? agentFiles : undefined,
        signal: abortController.signal
      });

      console.log(`[generate-show] Gemini API responded. HTTP Status: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        const errorText = await (response as any).text();
        console.error(`[generate-show] Gemini API Non-2xx response. Error Payload: ${errorText}`);

        let displayMessage = `Agent API error: ${response.status} - ${errorText}`;
        try {
          const parsed = JSON.parse(errorText);
          if (parsed?.error?.message) {
            displayMessage = parsed.error.message;
          }
        } catch (e) {
          // ignore parsing error, stick to default
        }

        const isQuotaError = 
          response.status === 429 || 
          errorText.toLowerCase().includes("quota") || 
          errorText.toLowerCase().includes("too_many_requests") || 
          errorText.toLowerCase().includes("resource_exhausted") ||
          displayMessage.toLowerCase().includes("quota") ||
          displayMessage.toLowerCase().includes("too_many_requests");

        if (isQuotaError) {
          displayMessage = `Gemini API Quota Limit Reached: ${displayMessage}. The shared free-tier Google Gemini API Key has run out of request quota. To resolve this, go to Settings > Secrets inside AI Studio to verify your personal Gemini API key or set up billing.`;
        }

        sendEvent({ type: "error", message: displayMessage });
        res.end();
        return;
      }

      console.log(`[generate-show] Response remains ok. Constructing SSE stream reader...`);
      let accumulatedText = "";
      let envId: string | undefined;

      let eventCount = 0;
      for await (const event of streamInteraction(response)) {
        eventCount++;
        console.log(`[generate-show] SSE yields streaming event #${eventCount}: type="${event.type}"`);
        if (event.type === "done") {
          console.log(`[generate-show] Received explicit "done" marker from interaction stream.`);
          break;
        }
        if (event.type === "complete") {
          envId = (event.interaction?.environment as any)?.env_id || event.interaction?.environment_id;
          console.log(`[generate-show] Interaction completed. Extracted environment ID: "${envId}"`);
          const usage = event.interaction?.usage as any;
          if (usage) {
            console.log(`[agent] Token usage: ${usage.total_tokens} total tokens (${usage.total_input_tokens} input, ${usage.total_output_tokens} output, ${usage.total_thought_tokens || 0} thought, ${usage.total_cached_tokens || 0} cached)`);
          }

          // Fallback extraction: iterate and combine text from all elements of the steps array 
          const stepsObj = event.interaction?.steps as any[];
          if (Array.isArray(stepsObj)) {
            let combinedStepsText = "";
            for (const step of stepsObj) {
              const isReasoningStep = step.type === 'thinking' || step.type === 'thought' || step.type === 'reasoning';
              if (!isReasoningStep && Array.isArray(step.content)) {
                for (const part of step.content) {
                  if (part && typeof part === 'object') {
                    if (part.type === 'text' && part.text) {
                      combinedStepsText += part.text;
                    } else if (part.text && part.type !== 'thought') {
                      combinedStepsText += part.text;
                    }
                  } else if (typeof part === 'string') {
                    combinedStepsText += part;
                  }
                }
              }
            }
            if (combinedStepsText && combinedStepsText.length > accumulatedText.length) {
              console.log(`[generate-show] Dynamic steps recovery: Reconstructed text of length ${combinedStepsText.length} exceeds accumulated text of length ${accumulatedText.length}. Restoring fallback text.`);
              accumulatedText = combinedStepsText;
            }
          }
        }

        // Log events to the terminal as well
        if (event.type === "thinking") console.log(`[agent] thinking delta: ${event.text?.substring(0, 30)}...`);
        else if (event.type === "tool_call") {
          console.log(`[agent] tool_call: ${event.name}`);
          console.log(`[agent] args:`, JSON.stringify(event.arguments, null, 2));
        }
        else if (event.type === "tool_result") {
          console.log(`[agent] tool_result for tool: ${event.name}`);
        }
        else if (event.type === "text") {
          console.log(`[agent] text output segment: ${event.text?.substring(0, 30)}...`);
        }

        sendEvent(event);

        if (event.type === "text" && event.text) {
          accumulatedText += event.text;
        }
      }

      // Check for JSON blocks fallback after full stream completion to avoid overwhelming stream buffers
      if (accumulatedText) {
        try {
          const blocks = extractJsonBlocks(accumulatedText);
          if (blocks.length > 0) {
            sendEvent({ type: "show_data", data: blocks[blocks.length - 1] });
          }
        } catch (e) {
          console.error("Failed to parse JSON blocks fallback from accumulated text:", e);
        }
      }

      if (envId) {
        sendEvent({ type: "info", message: "Processing final audio and metadata in memory..." });
        try {
          const downloadUrl = `${API_BASE_URL}/files/environment-${envId}:download?alt=media`;
          const res = await fetch(downloadUrl, {
            headers: { "x-goog-api-key": process.env.GEMINI_API_KEY || "" }
          });

          if (res.ok) {
            const arrayBuffer = await res.arrayBuffer();
            const tarBuffer = Buffer.from(arrayBuffer);
            const extractedFiles = extractTarInMemory(tarBuffer);

            let showNotes: any = null;
            let audioBase64 = "";
            let coverBase64 = "";

            for (const [filePath, fileContent] of Object.entries(extractedFiles)) {
              if (filePath.endsWith("show_notes.json")) {
                try {
                  showNotes = JSON.parse(fileContent.toString("utf8"));
                } catch (err) {
                  console.error("Failed to parse show_notes.json from memory:", err);
                }
              } else if (filePath.endsWith("ai_radio.mp3")) {
                audioBase64 = fileContent.toString("base64");
              } else if (filePath.endsWith("cover.png") || filePath.endsWith("cover.jpg") || filePath.endsWith("cover.jpeg")) {
                coverBase64 = fileContent.toString("base64");
              }
            }

            if (showNotes) {
              if (audioBase64) {
                showNotes.audioUrl = `data:audio/mp3;base64,${audioBase64}`;
              }
              if (coverBase64) {
                showNotes.coverImage = `data:image/png;base64,${coverBase64}`;
              }
              showNotes.isBase64Encoded = true;
              sendEvent({ type: "show_data", data: showNotes });
            } else {
              console.error("show_notes.json was not found in the extracted tar archive");
              sendEvent({ type: "error", message: "Successfully extracted the archive but show_notes.json of the show was missing." });
            }
          } else {
            const errBody = await res.text();
            console.error("Failed to download snapshot:", errBody);
            sendEvent({ type: "error", message: `Failed to retrieve files from simulation: ${errBody}` });
          }
        } catch (err: any) {
          console.error("Error processing snapshot in memory:", err);
          sendEvent({ type: "error", message: `Error extracted show files: ${err.message}` });
        }
      }

      isFinished = true;
      sendEvent({ type: "status", status: "completed" });
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log(`[generate-show] Agent interaction aborted successfully.`);
      } else {
        console.error(`[generate-show] Error:`, err);
        sendEvent({ type: "error", message: err instanceof Error ? err.message : "Unknown error" });
      }
    } finally {
      isFinished = true;
      clearInterval(heartbeatInterval);
      if (generationId) {
        activeGenerations.delete(generationId);
      }
      res.end();
    }
  });

  app.get("/api/download-zip", async (req, res) => {
    const { notesUrl, audioUrl, coverUrl } = req.query;

    if (!audioUrl || typeof audioUrl !== 'string') {
      return res.status(400).send("Missing audioUrl");
    }

    const getFilePath = (url: string) => {
      if (!url || !url.startsWith('/')) return null;
      const decodedUrl = decodeURIComponent(url);
      if (decodedUrl.startsWith('/output/')) {
        return path.join(process.cwd(), decodedUrl);
      } else if (decodedUrl.startsWith('/shows/')) {
        return path.join(process.cwd(), 'public', decodedUrl);
      }
      return null;
    };

    const notesPath = getFilePath(notesUrl as string);
    const audioPath = getFilePath(audioUrl as string);
    const coverPath = getFilePath(coverUrl as string);

    const tmpDir = path.join(process.cwd(), 'output', `tmp_zip_${Date.now()}_${Math.random().toString(36).substring(7)}`);

    try {
      fs.mkdirSync(tmpDir, { recursive: true });

      let hasFiles = false;
      if (notesPath && fs.existsSync(notesPath)) {
        fs.copyFileSync(notesPath, path.join(tmpDir, 'show_notes.json'));
        hasFiles = true;
      }
      if (audioPath && fs.existsSync(audioPath)) {
        fs.copyFileSync(audioPath, path.join(tmpDir, 'ai_radio.mp3'));
        hasFiles = true;
      }
      if (coverPath && fs.existsSync(coverPath)) {
        fs.copyFileSync(coverPath, path.join(tmpDir, 'cover.png'));
        hasFiles = true;
      }

      if (!hasFiles) {
        return res.status(404).send("No files found to zip");
      }

      const zipPath = `${tmpDir}.zip`;
      await execAsync(`zip -j "${zipPath}" "${tmpDir}"/*`);

      res.download(zipPath, 'radio-show.zip', (err) => {
        // Cleanup
        try {
          fs.rmSync(tmpDir, { recursive: true, force: true });
          if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
        } catch (e) {
          console.error("Cleanup error:", e);
        }
      });
    } catch (err) {
      console.error("Zip error:", err);
      res.status(500).send("Error creating zip");
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch (e) {}
    }
  });

  app.get("/api/shows", (req, res) => {
    // Run cleanup on library list check
    cleanUpOldGenerations();

    const showsDir = path.join(process.cwd(), 'public', 'shows');
    const shows: any[] = [];

    if (fs.existsSync(showsDir)) {
      const entries = fs.readdirSync(showsDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const showPath = path.join(showsDir, entry.name);
          const showNotesPath = path.join(showPath, 'show_notes.json');

          if (fs.existsSync(showNotesPath)) {
            try {
              const showNotes = JSON.parse(fs.readFileSync(showNotesPath, 'utf-8'));
              const folderFiles = fs.readdirSync(showPath);
              const mp3File = folderFiles.find(f => f.endsWith('.mp3'));
              const coverFile = folderFiles.find(f => f.endsWith('.png') || f.endsWith('.jpg') || f.endsWith('.jpeg'));

              if (entry.name === 'default') {
                showNotes.audioUrl = "https://www.gstatic.com/aistudio/starter-apps/assets/ai_radio/ai_radio.mp3";
                showNotes.coverImage = "https://www.gstatic.com/aistudio/starter-apps/assets/ai_radio/cover.jpg";
              } else {
                showNotes.audioUrl = `/shows/${entry.name}/${mp3File || 'ai_radio.mp3'}`;
                showNotes.coverImage = coverFile ? `/shows/${entry.name}/${coverFile}` : "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=2070&auto=format&fit=crop";
              }
              showNotes.notesUrl = `/shows/${entry.name}/show_notes.json`;
              shows.push(showNotes);
            } catch (err) {
              console.error(`Error reading show notes for ${entry.name}:`, err);
            }
          }
        }
      }
    }
    res.json(shows);
  });

  app.get("/api/share/config", (req, res) => {
    res.json({
      isSharingEnabled: !!process.env.GCS_BUCKET_NAME
    });
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development (with a robust fallback to dev middleware if dist/index.html is missing)
  const distPath = path.join(process.cwd(), 'dist');
  const indexHtmlExists = fs.existsSync(path.join(distPath, 'index.html'));

  if (process.env.NODE_ENV !== "production" || !indexHtmlExists) {
    if (process.env.NODE_ENV === "production") {
      console.warn("Production mode enabled, but dist/index.html not found. Falling back to Vite dev server middleware to ensure app stays operational.");
    }
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    // Express 5 format for catch-all (if using express 5) or Express 4. Let's use *all for v5 or * for v4.
    // We can use default express 4 catch-all
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const startListening = (port: number) => {
    app.post("/api/tts-generate", async (req, res) => {
    const { script } = req.body;
    if (!process.env.GEMINI_API_KEY) {
      return res.status(400).json({ error: "No API Key" });
    }
    try {
      const ai = getGenAI();
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: script,
        config: { responseModalities: ["AUDIO" as any] }
      });
      // GenAI SDK for TTS returns inlineData or data depending on version. We'll try to extract base64.
      
        let base64 = "";
        if ((response as any).candidates?.[0]?.content?.parts) {
          for (const part of (response as any).candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
              base64 = part.inlineData.data;
              break;
            }
          }
        }

        res.json({ pcmBase64: base64 });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Failed to generate TTS" });
    }
  });

  const server = app.listen(port, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${port}`);
    }).on('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`Port ${port} is in use, trying ${port + 1}...`);
        startListening(port + 1);
      } else {
        console.error(err);
      }
    });

    // Disable timeouts for long-running agent interactions
    server.setTimeout(0);
    server.requestTimeout = 0;
    server.headersTimeout = 0;
    server.keepAliveTimeout = 0;
  };

  startListening(PORT);
}

startServer();
