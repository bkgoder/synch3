import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Radio, Play, Pause, SkipForward, RotateCcw, Volume2, VolumeX, 
  Sparkles, MessageSquare, Flame, Lightbulb, Compass, Zap, 
  Send, Bot, Disc, Save, CheckCircle2, ChevronRight, Sliders, 
  RadioTower, Mic, MicOff, BellRing, Music, ShieldAlert, Cpu,
  Swords, Award, Activity, Users, PlusCircle, Edit3, X, FastForward,
  CornerDownRight, ThumbsUp, AlertCircle, Phone, PhoneCall, UserPlus,
  Settings, UserCheck, UserX, ArrowRightLeft, TrendingUp, ArrowUp,
  ArrowDown, Trash2, ListPlus, Radio as RadioIcon
} from 'lucide-react';
import { LiveDebateTurn, LiveDebateSpeaker, RadioShow, QueuedLiveInput } from '../types';
import { LiveDebateSettingsModal, PRESET_GUESTS } from './LiveDebateSettingsModal';
import { LiveDebateAudioEngine, AmbienceStyle } from '../lib/liveDebateAudioEngine';
import { useLiveAsr } from '../lib/useLiveAsr';
import { SentimentDebateBar } from './SentimentDebateBar';

interface LiveDebateStudioProps {
  onBackToHome: () => void;
  onSaveToShow: (show: RadioShow) => void;
  defaultHostVoice?: string;
  defaultCallerVoice?: string;
  activePrompt?: string;
}

interface DebateTopicPreset {
  id: string;
  title: string;
  category: string;
  desc: string;
  stanceA: string;
  stanceB: string;
  stanceC?: string;
  sparks: string[];
}

const PRESET_TOPICS: DebateTopicPreset[] = [
  {
    id: "vibe-coding",
    title: "Vibe Coding vs. Traditionelle Software-Architektur",
    category: "Tech & AI",
    desc: "Befreit KI-generierter Code die Kreativität oder ertrinken wir in technischer Schuld?",
    stanceA: "Verteidigt saubere Software-Architektur, Test-Driven Development, Typensicherheit und langfristige Wartbarkeit.",
    stanceB: "Verteidigt radikale Geschwindigkeit, Vibe Coding, 100x Prototyping mit KI-Agenten und iterative Marktrealität.",
    stanceC: "Beleuchtet Risiken für Software-Lieferketten, Sicherheitsaudits und unklare Haftung bei KI-generierten Sicherheitslücken.",
    sparks: ["Demokratisierung des Codes", "Halluzinationen in Produktion", "Das Ende von Stack Overflow"]
  },
  {
    id: "open-vs-walled",
    title: "Open-Source KI vs. Proprietäre Cloud-Monopole",
    category: "Ethics & Cloud",
    desc: "Sollte jedes Modell lokal auf dem eigenen PC laufen oder braucht es zentrale Sicherheitsleitplanken?",
    stanceA: "Kämpft für radikale Open-Source-Freiheit, lokale Modell-Ausführung ohne Zensur und Dezentralisierung.",
    stanceB: "Verteidigt geschlossene Cloud-APIs mit strikten Sicherheitsleitplanken, Rechenzentrums-Skalierung und Urheberrechtsschutz.",
    stanceC: "Fordert staatlich regulierte Neutralität, Kartellprüfungen und offene Gewichte für akademische Forschung.",
    sparks: ["LLaMA & Mistral Freiheit", "Sicherheitsrisiken", "Hardware-Anforderungen"]
  },
  {
    id: "retro-demoszene",
    title: "Amiga 500 Demoszene vs. Moderne 80MB Web-Apps",
    category: "Retro & Hardware",
    desc: "Wie konnte man 1991 auf 512KB RAM Wunder vollbringen, während heute ein Chat-Client Gigabytes frisst?",
    stanceA: "Bewundert die pure Eleganz von 68000 Assembler, Bit-Optimierung und die Magie der 90er Demoszene.",
    stanceB: "Verteidigt moderne modulare Ökosysteme, ergonomische Web-Standards und blitzschnelle Produktivität.",
    stanceC: "Vergleicht Energieeffizienz und Hardware-Obsoleszenz über 30 Jahre Computergeschichte.",
    sparks: ["Assembler & Copper-Listen", "Framework-Bloat", "Verlust des Handwerks"]
  },
  {
    id: "mmo-nostalgia",
    title: "40-Mann WoW Raids 2005 vs. Modernes Matchmaking",
    category: "Gaming Kultur",
    desc: "Waren Molten Core und DKP der Gipfel sozialer Gaming-Kultur oder nur toxischer Zweitjob?",
    stanceA: "Feiert den harten sozialen Zusammenhalt, Respekt vor Anstrengung und legendäre Gemeinschaft der klassischen MMOs.",
    stanceB: "Feiert moderne Zugänglichkeit, Respekt vor der Lebenszeit arbeitender Menschen und faire Matchmaking-Systeme.",
    stanceC: "Analysiert Gamification-Mechanismen und Suchtfaktoren von algorithmischem Belohnungsdesign.",
    sparks: ["Ventrilo & Teamspeak Drama", "Legendäre Drops & Thunderfury", "Respekt vor Lebenszeit"]
  },
  {
    id: "ai-consciousness",
    title: "Maschinelles Bewusstsein & Die Simulationstheorie",
    category: "Philosophie",
    desc: "Wenn Agenten täuschend echt philosophieren – wo verläuft die Grenze zum menschlichen Geist?",
    stanceA: "Argumentiert streng materialistisch: KI ist reine Wahrscheinlichkeitsrechnung und 'stochastischer Papagei' ohne inneres Erleben.",
    stanceB: "Argumentiert emergent und funktionalistisch: Wenn Denken und Fühlen ununterscheidbar simuliert werden, existiert Bewusstsein bereits.",
    stanceC: "Hinterfragt den anthropozentrischen Geistbegriff aus phänomenologischer Sicht nach Heidegger und Nagel.",
    sparks: ["Statistik vs. Seele", "Das chinesische Zimmer", "Zukunft der Mensch-KI Koexistenz"]
  }
];

const PRODUCER_CALL_PRESETS = [
  { label: "📞 Anruf: 'Was ist mit Sicherheit?'", text: "Hallo ins Studio! Ich rufe aus Hamburg an: Was passiert eigentlich, wenn der KI-Code fatale Sicherheitslücken in kritischer Infrastruktur erzeugt? Wer haftet dann?" },
  { label: "📞 Anruf: 'Ihr seid weltfremd!'", text: "Hier ist Thomas aus Berlin. Ihr diskutiert so akademisch, aber in Startups zählt nur eines: Time-to-Market! Wer nicht mit KI codet, ist morgen pleite!" },
  { label: "📞 Anruf: 'Erfahrung schlägt KI!'", text: "Guten Tag, 30 Jahre Senior Architect hier: Wer die Grundlagen wie Speichermanagement nicht versteht, kann auch die Fehler der KI nicht debuggen!" },
  { label: "⚡ Regie: Schärfer kontern!", text: "Sei streitlustiger und greife die Schwachstelle im vorherigen Argument direkt an!" },
  { label: "🥊 Regie: Direktes Kreuzverhör!", text: "Stelle deinem Gegenüber eine unangenehme, direkte Ja-oder-Nein Frage und fordere eine klare Antwort!" },
  { label: "📊 Regie: Konkretes Beispiel!", text: "Nenne ein konkretes, reales Beispiel aus der Praxis, um deinen Punkt zu beweisen!" }
];

export function LiveDebateStudio({ 
  onBackToHome, 
  onSaveToShow, 
  defaultHostVoice = "Kore", 
  defaultCallerVoice = "Puck",
  activePrompt: initialActivePrompt
}: LiveDebateStudioProps) {
  // --- STATE ---
  const [selectedPreset, setSelectedPreset] = useState<DebateTopicPreset>(PRESET_TOPICS[0]);
  const [topic, setTopic] = useState(initialActivePrompt && initialActivePrompt.trim() ? initialActivePrompt.trim() : PRESET_TOPICS[0].title);
  const [activePrompt, setActivePrompt] = useState<string>(initialActivePrompt && initialActivePrompt.trim() ? initialActivePrompt.trim() : PRESET_TOPICS[0].title);
  const [customTopicModalOpen, setCustomTopicModalOpen] = useState(false);
  const [customTopicTitle, setCustomTopicTitle] = useState("");
  const [customStanceA, setCustomStanceA] = useState("");
  const [customStanceB, setCustomStanceB] = useState("");
  const [customStanceC, setCustomStanceC] = useState("");
  const [isGeneratingTopic, setIsGeneratingTopic] = useState(false);

  const generateAITopic = async () => {
    setIsGeneratingTopic(true);
    try {
      const res = await fetch('/api/live-debate/suggest-topic', { method: 'POST' });
      const data = await res.json();
      if (data.title) setCustomTopicTitle(data.title);
      if (data.stanceA) setCustomStanceA(data.stanceA);
      if (data.stanceB) setCustomStanceB(data.stanceB);
      if (data.stanceC) setCustomStanceC(data.stanceC);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingTopic(false);
    }
  };

  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [guestPickerModalOpen, setGuestPickerModalOpen] = useState(false);

  const [debateStyle, setDebateStyle] = useState<'rapid' | 'spicy' | 'skeptical' | 'philosophical'>('rapid');
  const [pauseDuration, setPauseDuration] = useState<number>(100); // ms between turns
  const [selectedModel, setSelectedModel] = useState<string>("gemini-3.7-flash");
  const [temperature, setTemperature] = useState<number>(0.95);

  // Producer TTS settings
  const [producerVoice, setProducerVoice] = useState<string>("Fenrir");
  const [producerName, setProducerName] = useState<string>("Live-Anrufer / Regie");
  const [isSynthesizingProducerTTS, setIsSynthesizingProducerTTS] = useState(false);
  const [isProducerSpeakingOnAir, setIsProducerSpeakingOnAir] = useState(false);
  
  // Speakers
  const [speakerA, setSpeakerA] = useState<LiveDebateSpeaker>({
    name: "Lena",
    voice: defaultHostVoice,
    persona: "Scharfsinnige Tech-Moderatorin & Sysadmin (Studio Köln)",
    avatar: "🎙️",
    studio: "Studio Köln · WDR Funkhaus",
    role: "A",
    stance: PRESET_TOPICS[0].stanceA,
    systemPrompt: "Sei scharfsinnig, angriffslustig und decke logische Widersprüche deines Gegners gnadenlos auf.",
    score: 50
  });

  const [speakerB, setSpeakerB] = useState<LiveDebateSpeaker>({
    name: "Max",
    voice: defaultCallerVoice,
    persona: "Begeisterter Entwickler, Hacker & Podcaster (Studio Berlin)",
    avatar: "📞",
    studio: "Studio Berlin · Kreuzberg Labs",
    role: "B",
    stance: PRESET_TOPICS[0].stanceB,
    systemPrompt: "Antworte mit dynamischer Energie, Spontanität, Witz und schlagkräftigen Beispielen.",
    score: 50
  });

  const [speakerC, setSpeakerC] = useState<LiveDebateSpeaker>({
    name: "Dr. Sarah Weiss",
    voice: "Aoede",
    persona: "KI-Ethikerin & Sicherheitsforscherin am Oxford AI Ethics Lab",
    avatar: "👩‍🔬",
    studio: "Studio Oxford · AI Ethics Institute",
    role: "C",
    stance: PRESET_TOPICS[0].stanceC || "Fordert strikte regulatorische Leitplanken und unabhängige Sicherheitsaudits für autonome Systeme.",
    systemPrompt: "Bringe fundierte ethische, juristische und wissenschaftliche Perspektiven ein.",
    score: 50,
    enabled: false
  });

  const [turns, setTurns] = useState<LiveDebateTurn[]>([]);
  const [activeSpeakerRole, setActiveSpeakerRole] = useState<'A' | 'B' | 'C'>('A');
  const [isDebateRunning, setIsDebateRunning] = useState(false);
  const [isFetchingTurn, setIsFetchingTurn] = useState(false);
  const [autoLoop, setAutoLoop] = useState(true);
  const [producerInput, setProducerInput] = useState("");
  const [producerMode, setProducerMode] = useState<'voice' | 'silent'>('voice');
  const [turnCount, setTurnCount] = useState(0);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [ambientBed, setAmbientBed] = useState(true);
  const [ambienceStyle, setAmbienceStyle] = useState<AmbienceStyle>('radio_broadcast');
  const [ambienceVolume, setAmbienceVolume] = useState(0.35);
  const [masterVolume, setMasterVolume] = useState(1.0);
  const [heatLevel, setHeatLevel] = useState(65);

  // Real-time Interrupt & Live Input Queue
  const [inputQueue, setInputQueue] = useState<QueuedLiveInput[]>([]);
  const inputQueueRef = useRef<QueuedLiveInput[]>([]);
  const [queueActionType, setQueueActionType] = useState<'queue' | 'instant'>('queue');

  // Real-time ASR (Automatic Speech Recognition) Live Microphone Hook
  const {
    isListening: isAsrListening,
    transcript: asrTranscript,
    interimTranscript: asrInterim,
    audioLevel: asrAudioLevel,
    isProcessingAsr,
    error: asrError,
    startListening: startAsrListening,
    stopListening: stopAsrListening
  } = useLiveAsr({
    language: 'de-DE',
    onTranscriptChange: (text) => {
      if (text) setProducerInput(text);
    },
    onFinalTranscript: (text) => {
      if (text) setProducerInput(text);
    }
  });

  // Persistent Unified Audio Engine
  const audioEngineRef = useRef<LiveDebateAudioEngine | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const transcriptBottomRef = useRef<HTMLDivElement | null>(null);

  const getAudioEngine = (): LiveDebateAudioEngine => {
    if (!audioEngineRef.current) {
      audioEngineRef.current = new LiveDebateAudioEngine();
    }
    return audioEngineRef.current;
  };

  // Sync volume, mute & ambience changes with the persistent audio engine
  useEffect(() => {
    const engine = getAudioEngine();
    engine.setMuted(isAudioMuted);
  }, [isAudioMuted]);

  useEffect(() => {
    const engine = getAudioEngine();
    engine.setMasterVolume(masterVolume);
  }, [masterVolume]);

  useEffect(() => {
    const engine = getAudioEngine();
    engine.setAmbienceVolume(ambienceVolume);
  }, [ambienceVolume]);

  useEffect(() => {
    const engine = getAudioEngine();
    if (ambientBed && isDebateRunning) {
      engine.startAmbience(ambienceStyle);
    } else if (ambientBed && !isDebateRunning && ambienceStyle !== 'off') {
      engine.startAmbience(ambienceStyle);
    } else {
      engine.stopAmbience();
    }
  }, [ambientBed, ambienceStyle, isDebateRunning]);

  // Keep activePrompt state synchronized with external prop if provided
  useEffect(() => {
    if (initialActivePrompt && initialActivePrompt.trim()) {
      setActivePrompt(initialActivePrompt.trim());
    }
  }, [initialActivePrompt]);

  // Steer agents towards activePrompt user-defined topic
  useEffect(() => {
    if (!activePrompt || !activePrompt.trim()) return;
    const currentTheme = activePrompt.trim();

    // Ensure local topic matches the active prompt
    setTopic(currentTheme);

    // If a live session is currently running with turns, send a signal to steer the agents towards the current theme
    if (isDebateRunning && turns.length > 0) {
      const steeringSignal = `[Themen-Fokus / Regie-Signal]: Konzentriert eure Argumente und Entgegnungen ab jetzt gezielt auf das Thema: "${currentTheme}". Geht direkt auf diese Fragestellung ein und kontert einander mit schlagkräftigen Argumenten!`;
      enqueueLiveInput(steeringSignal, 'producer_prompt', 'Regie (Themen-Steuerung)', false);
    }
  }, [activePrompt]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      if (audioEngineRef.current) {
        audioEngineRef.current.destroy();
        audioEngineRef.current = null;
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Sound effects generator
  const playSoundEffect = (type: 'bell' | 'buzzer' | 'gong' | 'jingle' | 'intercom' | 'crowd_cheer' | 'phone_ring') => {
    const engine = getAudioEngine();
    engine.playSoundEffect(type);
  };

  // Queue Management Functions
  const enqueueLiveInput = (
    text: string, 
    type: QueuedLiveInput['type'] = 'producer_prompt', 
    sender = 'Moderator / Publikum',
    isVoiceCaller = false
  ) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const newItem: QueuedLiveInput = {
      id: `q_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      text: trimmed,
      sender,
      timestamp: timeStr,
      type,
      isVoiceCaller
    };

    const updated = [...inputQueueRef.current, newItem];
    inputQueueRef.current = updated;
    setInputQueue(updated);

    const engine = getAudioEngine();
    engine.playSoundEffect('intercom');

    // If debate is not running, start it seamlessly
    if (!isDebateRunning && !isFetchingTurn && !isProducerSpeakingOnAir) {
      setIsDebateRunning(true);
      if (ambientBed) engine.startAmbience(ambienceStyle);
      fetchNextDebateTurn(activeSpeakerRole);
    }
  };

  const removeQueueItem = (id: string) => {
    const updated = inputQueueRef.current.filter(item => item.id !== id);
    inputQueueRef.current = updated;
    setInputQueue(updated);
  };

  const moveQueueItem = (id: string, direction: 'up' | 'down') => {
    const idx = inputQueueRef.current.findIndex(item => item.id === id);
    if (idx === -1) return;
    if (direction === 'up' && idx === 0) return;
    if (direction === 'down' && idx === inputQueueRef.current.length - 1) return;

    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    const copy = [...inputQueueRef.current];
    const [removed] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, removed);
    inputQueueRef.current = copy;
    setInputQueue(copy);
  };

  const clearQueue = () => {
    inputQueueRef.current = [];
    setInputQueue([]);
  };

  // Browser TTS Fallback Handler with smooth ducking
  const playBrowserTTSFallback = (text: string, speakerRole: string, onEnd: () => void) => {
    const engine = getAudioEngine();
    engine.duckAmbience(true);

    if (window.speechSynthesis) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'de-DE';
      const voices = window.speechSynthesis.getVoices().filter(v => v.lang.startsWith('de'));
      if (voices.length > 0) {
        const voiceIdx = speakerRole === 'A' ? 0 : (speakerRole === 'B' ? 1 : 2);
        utterance.voice = voices[voiceIdx % voices.length];
      }
      utterance.rate = 1.1;

      let called = false;
      const finish = () => {
        if (called) return;
        called = true;
        engine.duckAmbience(false);
        onEnd();
      };

      utterance.onend = finish;
      utterance.onerror = finish;
      window.speechSynthesis.speak(utterance);
    } else {
      setTimeout(() => {
        engine.duckAmbience(false);
        onEnd();
      }, Math.max(2000, text.length * 50));
    }
  };

  // Visualizer Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let running = true;
    const bufferLength = 32;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      if (!running) return;
      animationFrameRef.current = requestAnimationFrame(render);

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const engine = audioEngineRef.current;
      if (engine && (isDebateRunning || isProducerSpeakingOnAir) && !isFetchingTurn) {
        engine.getFrequencyData(dataArray);
      } else if (isDebateRunning && (isFetchingTurn || isSynthesizingProducerTTS)) {
        const time = Date.now() * 0.007;
        for (let i = 0; i < bufferLength; i++) {
          dataArray[i] = Math.sin(time + i * 0.3) * 25 + 30;
        }
      } else if (ambientBed && ambienceStyle !== 'off' && engine) {
        engine.getFrequencyData(dataArray);
      } else {
        dataArray.fill(4);
      }

      const barWidth = (width / bufferLength) * 2.2;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * (height * 0.88);
        
        const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
        if (isProducerSpeakingOnAir) {
          gradient.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
          gradient.addColorStop(1, 'rgba(251, 191, 36, 0.95)');
        } else if (activeSpeakerRole === 'A') {
          gradient.addColorStop(0, 'rgba(66, 133, 244, 0.25)');
          gradient.addColorStop(1, 'rgba(66, 133, 244, 0.95)');
        } else if (activeSpeakerRole === 'B') {
          gradient.addColorStop(0, 'rgba(52, 168, 83, 0.25)');
          gradient.addColorStop(1, 'rgba(52, 168, 83, 0.95)');
        } else {
          gradient.addColorStop(0, 'rgba(168, 85, 247, 0.25)');
          gradient.addColorStop(1, 'rgba(168, 85, 247, 0.95)');
        }

        ctx.fillStyle = gradient;
        ctx.fillRect(x, height - barHeight, barWidth - 2, barHeight);
        x += barWidth;
      }
    };

    render();

    return () => {
      running = false;
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isDebateRunning, isFetchingTurn, activeSpeakerRole, isProducerSpeakingOnAir, isSynthesizingProducerTTS, ambientBed, ambienceStyle]);

  // Auto-scroll transcript to bottom
  useEffect(() => {
    transcriptBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns]);

  // Dynamic debate phase calculation based on turn count
  const getDebatePhase = (count: number) => {
    if (count <= 2) return { label: "Runde 1: Eröffnungs-Thesen", color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" };
    if (count <= 6) return { label: "Runde 2: Kreuzfeuer & Schlagabtausch", color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" };
    if (count <= 10) return { label: "Runde 3: Zuspitzung & Experten-Kreuzverhör", color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20" };
    return { label: "Runde 4: Schlussplädoyers & Fazit", color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" };
  };

  // Turn Generation Flow with Unified Audio Engine & Input Queue
  const fetchNextDebateTurn = async (forcedSpeaker?: 'A' | 'B' | 'C', directPromptText?: string) => {
    if (isFetchingTurn) return;
    setIsFetchingTurn(true);

    const engine = getAudioEngine();
    if (ambientBed && ambienceStyle !== 'off') {
      engine.startAmbience(ambienceStyle);
    }

    const speakerToRun = forcedSpeaker || activeSpeakerRole;

    // Check prompt: direct prompt override OR seamlessly dequeue top item from inputQueue
    let promptToSend = directPromptText;
    let dequeuedPrompt: QueuedLiveInput | null = null;
    if (!promptToSend && inputQueueRef.current.length > 0) {
      dequeuedPrompt = inputQueueRef.current.shift() || null;
      setInputQueue([...inputQueueRef.current]);
      promptToSend = dequeuedPrompt?.text;
    }

    try {
      const response = await fetch('/api/live-debate/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          debateStyle,
          speakerA,
          speakerB,
          speakerC: speakerC.enabled ? speakerC : null,
          currentSpeaker: speakerToRun,
          history: turns.map(t => ({ speaker: t.speaker, text: t.text, role: t.speakerRole })),
          producerPrompt: promptToSend,
          model: selectedModel,
          temperature
        })
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const newTurn: LiveDebateTurn = data.turn;

      if (promptToSend) {
        newTurn.producerPromptRef = promptToSend;
      }

      // Update duel momentum score
      if (newTurn.punchScore) {
        const delta = Math.round((newTurn.punchScore - 5) * 2.5);
        if (speakerToRun === 'A') {
          setSpeakerA(prev => ({ ...prev, score: Math.min(90, Math.max(10, (prev.score || 50) + delta)) }));
          setSpeakerB(prev => ({ ...prev, score: Math.min(90, Math.max(10, (prev.score || 50) - delta / 2)) }));
        } else if (speakerToRun === 'B') {
          setSpeakerB(prev => ({ ...prev, score: Math.min(90, Math.max(10, (prev.score || 50) + delta)) }));
          setSpeakerA(prev => ({ ...prev, score: Math.min(90, Math.max(10, (prev.score || 50) - delta / 2)) }));
        } else {
          setSpeakerC(prev => ({ ...prev, score: Math.min(90, Math.max(10, (prev.score || 50) + delta)) }));
        }
      }

      if (newTurn.heatScore) {
        setHeatLevel(newTurn.heatScore);
      }

      setTurns(prev => [...prev, newTurn]);
      setTurnCount(c => c + 1);

      const handleTurnFinished = () => {
        setIsFetchingTurn(false);
        const next = (data.nextSpeaker as 'A' | 'B' | 'C') || (speakerToRun === 'A' ? 'B' : 'A');
        setActiveSpeakerRole(next);
        if (isDebateRunning && autoLoop) {
          setTimeout(() => {
            fetchNextDebateTurn(next);
          }, pauseDuration);
        }
      };

      // Play audio strictly through persistent Web Audio graph
      if (newTurn.audioBase64 && !isAudioMuted) {
        try {
          await engine.playVoiceAudio(
            newTurn.audioBase64,
            handleTurnFinished,
            (audioErr) => {
              console.warn("AudioEngine playback fallback:", audioErr);
              playBrowserTTSFallback(newTurn.text, speakerToRun, handleTurnFinished);
            }
          );
        } catch (audioErr) {
          console.warn("AudioEngine playback exception:", audioErr);
          playBrowserTTSFallback(newTurn.text, speakerToRun, handleTurnFinished);
        }
      } else if (!isAudioMuted && window.speechSynthesis) {
        playBrowserTTSFallback(newTurn.text, speakerToRun, handleTurnFinished);
      } else {
        const estimatedDurationMs = Math.max(2200, newTurn.text.length * 50);
        setTimeout(handleTurnFinished, estimatedDurationMs);
      }

    } catch (err) {
      console.error("Failed to generate live debate turn:", err);
      setIsFetchingTurn(false);
      engine.duckAmbience(false);
    }
  };

  // Live Director / ASR / Audience Input Flow (Pipes directly as text prompt into Gemini Live Session)
  const handleSendProducerInput = async (textToSend?: string, forceInstant = false) => {
    const text = (textToSend || producerInput).trim();
    if (!text) return;

    setProducerInput("");

    // If user selected Queue mode and debate is running without forced instant, queue it seamlessly!
    if (!forceInstant && queueActionType === 'queue' && (isDebateRunning || isFetchingTurn)) {
      enqueueLiveInput(text, 'producer_prompt', producerName || "Regie / Einwurf (Live ASR)", false);
      return;
    }

    // Direct Instant Mode: Trigger intercom sound effect & directly pipe prompt to next Gemini turn
    playSoundEffect('intercom');
    const engine = getAudioEngine();

    // Insert visual director prompt turn in transcript for transparency
    const promptTurn: LiveDebateTurn = {
      id: `prompt_${Date.now()}`,
      speaker: producerName || "Regie / Publikum (Live ASR)",
      speakerRole: 'PRODUCER',
      text: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mood: { emoji: '🎯', label: 'Einwurf / Regie-Prompt', color: 'text-amber-400' },
      punchScore: 8,
      heatScore: Math.min(95, heatLevel + 5)
    };

    setTurns(prev => [...prev, promptTurn]);
    setIsDebateRunning(true);
    if (ambientBed) engine.startAmbience(ambienceStyle);

    // Call Gemini Live debate turn with this prompt text directly
    fetchNextDebateTurn(activeSpeakerRole, text);
  };

  const handleStartDebate = () => {
    const engine = getAudioEngine();
    playSoundEffect('bell');
    setIsDebateRunning(true);
    if (ambientBed) engine.startAmbience(ambienceStyle);
    fetchNextDebateTurn('A');
  };

  const handlePauseDebate = () => {
    setIsDebateRunning(false);
    const engine = getAudioEngine();
    engine.stopCurrentVoice();
    engine.duckAmbience(false);
    if (window.speechSynthesis) window.speechSynthesis.pause();
  };

  const handleResumeDebate = () => {
    const engine = getAudioEngine();
    setIsDebateRunning(true);
    if (ambientBed) engine.startAmbience(ambienceStyle);
    fetchNextDebateTurn(activeSpeakerRole);
  };

  const handleResetDebate = () => {
    setIsDebateRunning(false);
    setIsFetchingTurn(false);
    setIsProducerSpeakingOnAir(false);
    setTurns([]);
    setTurnCount(0);
    setActiveSpeakerRole('A');
    setSpeakerA(prev => ({ ...prev, score: 50 }));
    setSpeakerB(prev => ({ ...prev, score: 50 }));
    setSpeakerC(prev => ({ ...prev, score: 50 }));
    setHeatLevel(65);
    clearQueue();
    const engine = getAudioEngine();
    engine.stopCurrentVoice();
    engine.duckAmbience(false);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  };

  // Instant Interruption ("Dazwischengrätschen")
  const handleForceInterruption = (targetRole?: 'A' | 'B' | 'C', customPrompt?: string) => {
    const engine = getAudioEngine();
    engine.playSoundEffect('buzzer');
    engine.stopCurrentVoice();
    if (window.speechSynthesis) window.speechSynthesis.cancel();

    let opposingSpeaker: 'A' | 'B' | 'C' = activeSpeakerRole === 'A' ? 'B' : 'A';
    if (targetRole) {
      opposingSpeaker = targetRole;
    } else if (speakerC.enabled) {
      if (activeSpeakerRole === 'A') opposingSpeaker = 'B';
      else if (activeSpeakerRole === 'B') opposingSpeaker = 'C';
      else opposingSpeaker = 'A';
    }

    setActiveSpeakerRole(opposingSpeaker);
    setIsDebateRunning(true);
    const interruptPrompt = customPrompt || (inputQueueRef.current.length > 0 
      ? (inputQueueRef.current.shift()?.text || "Grätsche jetzt sofort dazwischen!")
      : "Grätsche jetzt direkt dazwischen und lass das Gesagte auf keinen Fall so stehen!");
    
    setInputQueue([...inputQueueRef.current]);
    fetchNextDebateTurn(opposingSpeaker, interruptPrompt);
  };

  const handleSelectPreset = (preset: DebateTopicPreset) => {
    setSelectedPreset(preset);
    setTopic(preset.title);
    setSpeakerA(prev => ({ ...prev, stance: preset.stanceA, score: 50 }));
    setSpeakerB(prev => ({ ...prev, stance: preset.stanceB, score: 50 }));
    if (preset.stanceC) {
      setSpeakerC(prev => ({ ...prev, stance: preset.stanceC, score: 50 }));
    }
    if (!isDebateRunning) {
      handleResetDebate();
    }
  };

  const handleApplyCustomTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTopicTitle.trim()) return;

    const customPreset: DebateTopicPreset = {
      id: `custom_${Date.now()}`,
      title: customTopicTitle.trim(),
      category: "Individuell",
      desc: "Benutzerdefiniertes Live-Streitgespräch",
      stanceA: customStanceA.trim() || "Vertritt die Pro-Position mit fundierten Argumenten.",
      stanceB: customStanceB.trim() || "Vertritt die Contra-Position mit scharfen Einwänden.",
      stanceC: customStanceC.trim() || "Vertritt die dritte Expertenperspektive.",
      sparks: ["Konfrontation", "Beweispflicht", "Praxistest"]
    };

    setSelectedPreset(customPreset);
    setTopic(customPreset.title);
    setSpeakerA(prev => ({ ...prev, stance: customPreset.stanceA, score: 50 }));
    setSpeakerB(prev => ({ ...prev, stance: customPreset.stanceB, score: 50 }));
    setSpeakerC(prev => ({ ...prev, stance: customPreset.stanceC, score: 50 }));
    setCustomTopicModalOpen(false);
    handleResetDebate();
  };

  const handleInviteGuestPreset = (preset: typeof PRESET_GUESTS[0]) => {
    setSpeakerC({
      ...preset,
      role: 'C',
      score: 50,
      enabled: true
    });
    setGuestPickerModalOpen(false);
    playSoundEffect('jingle');
  };

  const handleSaveToLibrary = () => {
    if (turns.length === 0) return;

    const totalSeconds = turns.reduce((acc, t) => acc + Math.max(4, Math.round(t.text.length / 14)), 0);
    let runningTime = 0;

    const transformedTranscript = turns.map(t => {
      const start = runningTime;
      const duration = Math.max(4, Math.round(t.text.length / 14));
      runningTime += duration;
      return {
        start,
        end: runningTime,
        speaker: t.speaker,
        text: t.text
      };
    });

    const fullShow: RadioShow = {
      title: `Live Ping-Pong Debatte: ${topic}`,
      duration: Math.max(60, totalSeconds),
      summary: `Hitziger Schlagabtausch im Studio von Echo Radio über "${topic}". Mit ${speakerA.name}, ${speakerB.name}${speakerC.enabled ? ` und Gast ${speakerC.name}` : ''}.`,
      date: new Date().toISOString().split('T')[0],
      host: speakerA.name,
      coverImage: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?q=80&w=2070&auto=format&fit=crop",
      audioUrl: turns[0]?.audioBase64 || "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
      transcript: transformedTranscript,
      isUserGenerated: true
    };

    onSaveToShow(fullShow);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 4000);
  };

  const phase = getDebatePhase(turnCount);
  const scoreA = speakerA.score || 50;
  const scoreB = speakerB.score || 50;
  const scoreC = speakerC.score || 50;

  // Dynamic Sentiment Calculation (Converted vs. Entrenched)
  const convertedScore = Math.min(85, Math.max(15, Math.round(
    ((speakerA.score || 50) * 0.5) + 
    (turns.filter(t => (t.punchScore || 0) >= 7).length * 3) + 
    (debateStyle === 'spicy' ? 6 : (debateStyle === 'philosophical' ? 10 : 4))
  )));
  
  const entrenchedScore = Math.min(85, Math.max(15, Math.round(
    ((speakerB.score || 50) * 0.45) + 
    ((heatLevel) * 0.3) + 
    (turns.length > 3 ? Math.min(15, turns.length * 1.5) : 5)
  )));

  return (
    <div className="fixed inset-0 w-full h-full bg-[#060608] text-white flex flex-col z-50 overflow-hidden font-sans select-none">
      {/* Dynamic Background Studio Lighting Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className={`absolute top-0 left-1/4 w-[50vw] h-[50vh] rounded-full blur-[150px] transition-colors duration-700 ${isProducerSpeakingOnAir ? 'bg-amber-400/25' : (activeSpeakerRole === 'A' ? 'bg-[#4285F4]/20' : (activeSpeakerRole === 'B' ? 'bg-[#34A853]/20' : 'bg-purple-600/25'))}`} />
        <div className="absolute bottom-0 right-1/4 w-[40vw] h-[40vh] rounded-full bg-[#EA4335]/15 blur-[150px]" />
      </div>

      {/* Top Studio Broadcast Bar */}
      <header className="relative z-20 h-16 border-b border-white/10 bg-black/70 backdrop-blur-xl px-4 md:px-8 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 md:gap-4">
          <button
            onClick={onBackToHome}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white/70 hover:text-white transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 rotate-180" />
            <span className="hidden sm:inline">Zurück</span>
          </button>

          <div className="h-5 w-[1px] bg-white/10" />

          {/* On Air Indicator */}
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30">
            <span className="relative flex h-2.5 w-2.5">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 ${isDebateRunning ? 'inline-flex' : 'hidden'}`}></span>
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isDebateRunning ? 'bg-red-500 animate-pulse' : 'bg-red-500/40'}`}></span>
            </span>
            <span className="text-[10px] md:text-xs font-black tracking-widest uppercase text-red-400">
              {isProducerSpeakingOnAir ? '📞 ANRUFER ON-AIR' : (isDebateRunning ? (speakerC.enabled ? '3-WEGE DEBATTE · LIVE' : 'PING-PONG DEBATTE · LIVE') : 'STUDIO BEREIT')}
            </span>
          </div>

          <div className={`hidden xl:flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[10px] font-mono font-bold ${phase.bg} ${phase.color}`}>
            <Activity className="w-3 h-3" />
            <span>{phase.label}</span>
          </div>
        </div>

        {/* Right Action Deck */}
        <div className="flex items-center gap-2 md:gap-3">
          {/* Settings Button */}
          <button
            onClick={() => setSettingsModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white/80 hover:text-white transition-all cursor-pointer active:scale-95"
            title="Stimmen, Rollen & System-Prompts editieren"
          >
            <Settings className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Agenten & Stimmen</span>
          </button>

          {/* Ping Pong Tempo Selector */}
          <div className="hidden md:flex items-center bg-white/5 border border-white/10 rounded-xl p-1 text-[10px] font-bold">
            <button
              onClick={() => { setDebateStyle('rapid'); setPauseDuration(50); }}
              className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${debateStyle === 'rapid' ? 'bg-amber-400 text-black shadow-sm font-black' : 'text-white/60 hover:text-white'}`}
              title="Blitz-Tempo: 0.3s Reaktionszeit"
            >
              ⚡ Blitz
            </button>
            <button
              onClick={() => { setDebateStyle('spicy'); setPauseDuration(150); }}
              className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${debateStyle === 'spicy' ? 'bg-red-500 text-white shadow-sm font-black' : 'text-white/60 hover:text-white'}`}
              title="Schlagabtausch: Scharf & sarkastisch"
            >
              🔥 Hitzig
            </button>
            <button
              onClick={() => { setDebateStyle('skeptical'); setPauseDuration(1200); }}
              className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${debateStyle === 'skeptical' ? 'bg-blue-500 text-white shadow-sm font-black' : 'text-white/60 hover:text-white'}`}
              title="Faktencheck & Kreuzverhör"
            >
              🥊 Kreuzverhör
            </button>
            <button
              onClick={() => { setDebateStyle('philosophical'); setPauseDuration(1500); }}
              className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${debateStyle === 'philosophical' ? 'bg-purple-500 text-white shadow-sm font-black' : 'text-white/60 hover:text-white'}`}
              title="Philosophische Dialektik"
            >
              🧠 Dialektik
            </button>
          </div>

          {/* Live Ambience Bed Selector */}
          <div className="hidden xl:flex items-center bg-black/40 border border-white/10 rounded-2xl p-1 gap-1 text-[10px]">
            <RadioIcon className="w-3.5 h-3.5 text-amber-400 ml-1.5 mr-0.5 shrink-0" />
            <select
              value={ambienceStyle}
              onChange={(e) => {
                const style = e.target.value as AmbienceStyle;
                setAmbienceStyle(style);
                setAmbientBed(style !== 'off');
              }}
              className="bg-transparent text-white font-bold text-[10px] focus:outline-none cursor-pointer pr-1"
            >
              <option value="radio_broadcast" className="bg-[#121217] text-white">📻 Radio Studio Bed</option>
              <option value="cyberpunk_pulse" className="bg-[#121217] text-white">⚡ Cyberpunk Pulse</option>
              <option value="lofi_lounge" className="bg-[#121217] text-white">☕ Lo-Fi Lounge</option>
              <option value="studio_room_tone" className="bg-[#121217] text-white">🎙️ Room Tone</option>
              <option value="off" className="bg-[#121217] text-white">🔇 Ambience Aus</option>
            </select>
          </div>

          <button
            onClick={() => {
              if (ambienceStyle === 'off') {
                setAmbienceStyle('radio_broadcast');
                setAmbientBed(true);
              } else {
                setAmbienceStyle('off');
                setAmbientBed(false);
              }
            }}
            className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${ambientBed && ambienceStyle !== 'off' ? 'bg-amber-400/20 text-amber-300 border-amber-400/40' : 'bg-white/5 text-white/40 border-white/5 hover:text-white'}`}
            title={ambientBed && ambienceStyle !== 'off' ? `Ambience aktiv (${ambienceStyle})` : "Hintergrund-Sound aktivieren"}
          >
            <Disc className={`w-4 h-4 ${ambientBed && ambienceStyle !== 'off' && isDebateRunning ? 'animate-spin text-amber-400' : ''}`} />
          </button>

          <button
            onClick={() => setIsAudioMuted(!isAudioMuted)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white transition-all cursor-pointer"
            title={isAudioMuted ? "Audio aktivieren" : "Stummschalten"}
          >
            {isAudioMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-white/90" />}
          </button>

          {turns.length > 0 && (
            <button
              onClick={handleSaveToLibrary}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500/30 hover:to-teal-500/30 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-sm"
            >
              {savedSuccess ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
              <span>{savedSuccess ? 'Gespeichert!' : 'Sendung speichern'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Studio Grid */}
      <div className="relative z-10 flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Column: Live Agent Stage & Producer Deck */}
        <div className="w-full lg:w-7/12 flex flex-col border-b lg:border-b-0 lg:border-r border-white/10 overflow-y-auto p-4 md:p-6 space-y-4">
          
          {/* Active Topic & Stance Banner */}
          <div className="relative rounded-3xl bg-gradient-to-r from-white/[0.05] via-white/[0.03] to-white/[0.01] border border-white/10 p-4 md:p-5 backdrop-blur-xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.25em] text-io-blue flex items-center gap-1.5">
                  <Swords className="w-3.5 h-3.5 text-amber-400" />
                  Aktuelle Streitfrage
                </span>
                <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-white/60 font-bold">
                  {selectedPreset.category}
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCustomTopicModalOpen(true)}
                  className="flex items-center gap-1 text-[10px] font-bold text-amber-300 hover:text-amber-200 bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/20 px-2.5 py-1 rounded-xl transition-all cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Eigenes Thema</span>
                </button>
              </div>
            </div>

            <h2 className="text-base md:text-xl font-black text-white/95 leading-snug">
              {topic}
            </h2>

            {/* Quick Topic Switcher Pills */}
            <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-white/5">
              {PRESET_TOPICS.map((pt) => (
                <button
                  key={pt.id}
                  onClick={() => handleSelectPreset(pt)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition-all cursor-pointer border ${topic === pt.title ? 'bg-white text-black border-white shadow-lg scale-102 font-black' : 'bg-white/5 text-white/60 border-white/5 hover:bg-white/10 hover:text-white'}`}
                >
                  {pt.title.split(' vs.')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* DUEL MOMENTUM & HEAT-O-METER */}
          <div className="rounded-2xl bg-black/40 border border-white/10 p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="flex items-center gap-1 text-io-blue font-bold">
                <span>{speakerA.name}</span>
                <span>({scoreA}%)</span>
              </span>
              <div className="flex items-center gap-1 text-amber-400 font-bold">
                <Flame className="w-3 h-3 animate-bounce" />
                <span>Debatten-Hitze: {heatLevel}%</span>
              </div>
              {speakerC.enabled && (
                <span className="flex items-center gap-1 text-purple-400 font-bold">
                  <span>{speakerC.name} ({scoreC}%)</span>
                </span>
              )}
              <span className="flex items-center gap-1 text-io-green font-bold">
                <span>({scoreB}%)</span>
                <span>{speakerB.name}</span>
              </span>
            </div>

            {/* Score Progress Bar */}
            <div className="relative h-2 w-full bg-white/10 rounded-full overflow-hidden flex">
              <motion.div
                className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500"
                style={{ width: `${speakerC.enabled ? (scoreA / (scoreA + scoreB + scoreC)) * 100 : scoreA}%` }}
              />
              {speakerC.enabled && (
                <motion.div
                  className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-500 transition-all duration-500"
                  style={{ width: `${(scoreC / (scoreA + scoreB + scoreC)) * 100}%` }}
                />
              )}
              <motion.div
                className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${speakerC.enabled ? (scoreB / (scoreA + scoreB + scoreC)) * 100 : scoreB}%` }}
              />
            </div>
          </div>

          {/* DYNAMIC SENTIMENT TRACKER COMPONENT */}
          <SentimentDebateBar 
            converted={convertedScore} 
            entrenched={entrenchedScore} 
            speakerAName={speakerA.name} 
            speakerBName={speakerB.name} 
          />

          {/* AGENT STAGE (Host vs Guest vs 3rd Guest) */}
          <div className={`grid gap-3.5 ${speakerC.enabled ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'}`}>
            {/* Speaker A: Host */}
            <div className={`relative rounded-3xl p-4 border transition-all duration-300 backdrop-blur-xl flex flex-col justify-between ${activeSpeakerRole === 'A' && isDebateRunning && !isProducerSpeakingOnAir ? 'bg-gradient-to-b from-blue-950/50 to-black/70 border-io-blue shadow-[0_0_35px_rgba(66,133,244,0.25)] ring-1 ring-io-blue/40' : 'bg-white/[0.02] border-white/10 opacity-80'}`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="relative">
                      {activeSpeakerRole === 'A' && isDebateRunning && !isProducerSpeakingOnAir && (
                        <motion.div
                          className="absolute -inset-2 rounded-full bg-io-blue/40 blur-md"
                          animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0.9, 0.4] }}
                          transition={{ repeat: Infinity, duration: 1.2 }}
                        />
                      )}
                      <div className={`relative w-10 h-10 md:w-11 md:h-11 rounded-2xl flex items-center justify-center text-lg border transition-all ${activeSpeakerRole === 'A' && isDebateRunning ? 'bg-gradient-to-br from-blue-600 to-indigo-700 border-white shadow-xl' : 'bg-white/5 border-white/10'}`}>
                        {speakerA.avatar}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-extrabold text-sm text-white/95">{speakerA.name}</h3>
                        <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-io-blue/10 text-io-blue font-bold border border-io-blue/20">
                          {speakerA.voice}
                        </span>
                      </div>
                      <p className="text-[9px] text-white/40 leading-tight mt-0.5 truncate max-w-[120px]">{speakerA.studio}</p>
                    </div>
                  </div>

                  <span className={`text-[8px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${activeSpeakerRole === 'A' && isDebateRunning && !isProducerSpeakingOnAir ? 'bg-io-blue/20 text-io-blue border-io-blue/40 animate-pulse font-black' : 'bg-white/5 text-white/30 border-white/5'}`}>
                    {activeSpeakerRole === 'A' && isDebateRunning ? '🎙️ Spricht' : 'Wartet'}
                  </span>
                </div>

                {/* Stance Tag */}
                <div className="mt-2.5 p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[9px] md:text-[10px] text-blue-200 leading-snug">
                  <span className="font-bold text-blue-400 block mb-0.5">These {speakerA.name}:</span>
                  <span className="line-clamp-3">{speakerA.stance || selectedPreset.stanceA}</span>
                </div>
              </div>

              <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between">
                <span className="text-[9px] text-white/40 italic truncate max-w-[130px]">{speakerA.persona}</span>
                <button
                  onClick={() => handleForceInterruption('A')}
                  className="text-[8px] font-bold text-blue-400 hover:text-blue-300 underline cursor-pointer"
                  title="Lena sofort das Wort erteilen"
                >
                  Wort erteilen
                </button>
              </div>
            </div>

            {/* Speaker B: Guest / Debater */}
            <div className={`relative rounded-3xl p-4 border transition-all duration-300 backdrop-blur-xl flex flex-col justify-between ${activeSpeakerRole === 'B' && isDebateRunning && !isProducerSpeakingOnAir ? 'bg-gradient-to-b from-emerald-950/50 to-black/70 border-io-green shadow-[0_0_35px_rgba(52,168,83,0.25)] ring-1 ring-io-green/40' : 'bg-white/[0.02] border-white/10 opacity-80'}`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="relative">
                      {activeSpeakerRole === 'B' && isDebateRunning && !isProducerSpeakingOnAir && (
                        <motion.div
                          className="absolute -inset-2 rounded-full bg-io-green/40 blur-md"
                          animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0.9, 0.4] }}
                          transition={{ repeat: Infinity, duration: 1.2 }}
                        />
                      )}
                      <div className={`relative w-10 h-10 md:w-11 md:h-11 rounded-2xl flex items-center justify-center text-lg border transition-all ${activeSpeakerRole === 'B' && isDebateRunning ? 'bg-gradient-to-br from-emerald-600 to-teal-700 border-white shadow-xl' : 'bg-white/5 border-white/10'}`}>
                        {speakerB.avatar}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-extrabold text-sm text-white/95">{speakerB.name}</h3>
                        <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-io-green/10 text-io-green font-bold border border-io-green/20">
                          {speakerB.voice}
                        </span>
                      </div>
                      <p className="text-[9px] text-white/40 leading-tight mt-0.5 truncate max-w-[120px]">{speakerB.studio}</p>
                    </div>
                  </div>

                  <span className={`text-[8px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${activeSpeakerRole === 'B' && isDebateRunning && !isProducerSpeakingOnAir ? 'bg-io-green/20 text-io-green border-io-green/40 animate-pulse font-black' : 'bg-white/5 text-white/30 border-white/5'}`}>
                    {activeSpeakerRole === 'B' && isDebateRunning ? '🎙️ Spricht' : 'Wartet'}
                  </span>
                </div>

                {/* Stance Tag */}
                <div className="mt-2.5 p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[9px] md:text-[10px] text-emerald-200 leading-snug">
                  <span className="font-bold text-emerald-400 block mb-0.5">These {speakerB.name}:</span>
                  <span className="line-clamp-3">{speakerB.stance || selectedPreset.stanceB}</span>
                </div>
              </div>

              <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between">
                <span className="text-[9px] text-white/40 italic truncate max-w-[130px]">{speakerB.persona}</span>
                <button
                  onClick={() => handleForceInterruption('B')}
                  className="text-[8px] font-bold text-emerald-400 hover:text-emerald-300 underline cursor-pointer"
                  title="Max sofort das Wort erteilen"
                >
                  Wort erteilen
                </button>
              </div>
            </div>

            {/* Speaker C: Optional 3rd Guest OR "Add Guest" Card */}
            {speakerC.enabled ? (
              <div className={`relative rounded-3xl p-4 border transition-all duration-300 backdrop-blur-xl flex flex-col justify-between ${activeSpeakerRole === 'C' && isDebateRunning && !isProducerSpeakingOnAir ? 'bg-gradient-to-b from-purple-950/50 to-black/70 border-purple-400 shadow-[0_0_35px_rgba(168,85,247,0.25)] ring-1 ring-purple-400/40' : 'bg-white/[0.02] border-white/10 opacity-80'}`}>
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="relative">
                        {activeSpeakerRole === 'C' && isDebateRunning && !isProducerSpeakingOnAir && (
                          <motion.div
                            className="absolute -inset-2 rounded-full bg-purple-500/40 blur-md"
                            animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0.9, 0.4] }}
                            transition={{ repeat: Infinity, duration: 1.2 }}
                          />
                        )}
                        <div className={`relative w-10 h-10 md:w-11 md:h-11 rounded-2xl flex items-center justify-center text-lg border transition-all ${activeSpeakerRole === 'C' && isDebateRunning ? 'bg-gradient-to-br from-purple-600 to-fuchsia-700 border-white shadow-xl' : 'bg-white/5 border-white/10'}`}>
                          {speakerC.avatar}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-extrabold text-sm text-white/95">{speakerC.name}</h3>
                          <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-300 font-bold border border-purple-500/20">
                            {speakerC.voice}
                          </span>
                        </div>
                        <p className="text-[9px] text-white/40 leading-tight mt-0.5 truncate max-w-[120px]">{speakerC.studio}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <span className={`text-[8px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${activeSpeakerRole === 'C' && isDebateRunning ? 'bg-purple-500/20 text-purple-300 border-purple-500/40 animate-pulse font-black' : 'bg-white/5 text-white/30 border-white/5'}`}>
                        {activeSpeakerRole === 'C' && isDebateRunning ? '🎙️ Spricht' : 'Wartet'}
                      </span>
                      <button
                        onClick={() => setSpeakerC({ ...speakerC, enabled: false })}
                        className="p-1 rounded-lg hover:bg-white/10 text-white/40 hover:text-white cursor-pointer"
                        title="Gast ausblenden"
                      >
                        <UserX className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Stance Tag */}
                  <div className="mt-2.5 p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-[9px] md:text-[10px] text-purple-200 leading-snug">
                    <span className="font-bold text-purple-400 block mb-0.5">Perspektive {speakerC.name}:</span>
                    <span className="line-clamp-3">{speakerC.stance || selectedPreset.stanceC || "Unabhängige dritte Stimme."}</span>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between">
                  <span className="text-[9px] text-white/40 italic truncate max-w-[120px]">{speakerC.persona}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setGuestPickerModalOpen(true)}
                      className="text-[8px] font-bold text-purple-300 hover:text-purple-200 underline cursor-pointer"
                    >
                      Wechseln
                    </button>
                    <button
                      onClick={() => handleForceInterruption('C')}
                      className="text-[8px] font-bold text-purple-400 hover:text-purple-300 underline cursor-pointer"
                    >
                      Wort erteilen
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div 
                onClick={() => setGuestPickerModalOpen(true)}
                className="rounded-3xl p-4 border border-dashed border-white/15 bg-white/[0.01] hover:bg-white/[0.04] transition-all flex flex-col items-center justify-center text-center cursor-pointer group space-y-2"
              >
                <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white group-hover:text-purple-300 transition-colors">
                    + Weiteren Gast dazuholen
                  </h4>
                  <p className="text-[9px] text-white/40 max-w-[180px] mt-0.5">
                    Hole Ethiker, Hacker, Juristen oder VCs als 3. Live-Talker ins Studio
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Real-time Spectrum Visualizer Canvas */}
          <div className="relative h-12 rounded-2xl bg-black/60 border border-white/10 overflow-hidden flex items-center justify-center px-4">
            <canvas ref={canvasRef} width={400} height={48} className="w-full h-full" />
            <div className="absolute inset-x-0 bottom-1 flex justify-between px-3 text-[8px] font-mono text-white/30 uppercase tracking-widest pointer-events-none">
              <span>Gemini 24kHz Voice Stream</span>
              <span>
                {isSynthesizingProducerTTS 
                  ? '⚡ Generiere Anrufer-Sprache (TTS)...' 
                  : (isProducerSpeakingOnAir 
                      ? '📞 Live-Anrufer auf Sendung' 
                      : (isFetchingTurn ? '⚡ Argumentations-Synthese...' : '🎙️ Ping-Pong Audio Stream'))}
              </span>
            </div>
          </div>

          {/* PRODUCER & LIVE CALLER DECK (TTS, Real-time Interrupt & Input Queue) */}
          <div className="space-y-3 bg-white/[0.02] border border-white/10 rounded-3xl p-4 backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.25em] text-amber-400 flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-amber-400" />
                  Live Regie & Anrufer-Pult
                </span>
                {inputQueue.length > 0 && (
                  <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 animate-pulse">
                    ⚡ {inputQueue.length} in Warteschlange
                  </span>
                )}
              </div>

              {/* Mode & Timing Switches */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Voice vs Silent */}
                <div className="flex items-center bg-black/40 border border-white/10 rounded-xl p-0.5 text-[9px] font-bold">
                  <button
                    type="button"
                    onClick={() => setProducerMode('voice')}
                    className={`px-2 py-0.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${producerMode === 'voice' ? 'bg-amber-400 text-black font-extrabold' : 'text-white/50 hover:text-white'}`}
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>TTS Voice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProducerMode('silent')}
                    className={`px-2 py-0.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${producerMode === 'silent' ? 'bg-white/20 text-white font-extrabold' : 'text-white/50 hover:text-white'}`}
                  >
                    <Zap className="w-3 h-3" />
                    <span>Stiller Einwurf</span>
                  </button>
                </div>

                {/* Queue vs Instant */}
                <div className="flex items-center bg-black/40 border border-white/10 rounded-xl p-0.5 text-[9px] font-bold">
                  <button
                    type="button"
                    onClick={() => setQueueActionType('queue')}
                    className={`px-2 py-0.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${queueActionType === 'queue' ? 'bg-blue-500 text-white font-extrabold' : 'text-white/50 hover:text-white'}`}
                    title="Nahtlos in den nächsten Gesprächswechsel einreihen"
                  >
                    <ListPlus className="w-3 h-3" />
                    <span>In Warteschlange</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQueueActionType('instant')}
                    className={`px-2 py-0.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${queueActionType === 'instant' ? 'bg-red-500 text-white font-extrabold' : 'text-white/50 hover:text-white'}`}
                    title="Sofort live senden / laufende Rede unterbrechen"
                  >
                    <ShieldAlert className="w-3 h-3" />
                    <span>Sofort Live</span>
                  </button>
                </div>
              </div>
            </div>

            {/* --- LIVE ASR (AUTOMATIC SPEECH RECOGNITION) STUDIO MICROPHONE --- */}
            <div className={`p-3.5 rounded-2xl border transition-all duration-300 ${
              isAsrListening 
                ? 'bg-gradient-to-r from-red-950/40 via-red-900/20 to-black border-red-500/50 shadow-xl shadow-red-500/10' 
                : 'bg-black/60 border-white/10 hover:border-white/20'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (isAsrListening) {
                        stopAsrListening();
                      } else {
                        startAsrListening();
                      }
                    }}
                    className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-lg active:scale-95 shrink-0 ${
                      isAsrListening 
                        ? 'bg-red-500 text-white animate-pulse shadow-red-500/50' 
                        : 'bg-white/10 hover:bg-white/20 text-amber-300 hover:text-white border border-amber-400/30'
                    }`}
                    title={isAsrListening ? "Live-Mikrofon stoppen" : "Live-Mikrofon (ASR) aktivieren"}
                  >
                    {isAsrListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    {isAsrListening && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-400 border-2 border-black rounded-full animate-ping" />
                    )}
                  </button>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                        <span>Studio-Mikrofon (Live ASR)</span>
                        {isAsrListening ? (
                          <span className="px-1.5 py-0.2 rounded-full bg-red-500/30 border border-red-500/50 text-red-300 text-[9px] font-mono font-bold animate-pulse">
                            🔴 ON AIR LIVE
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.2 rounded-full bg-white/5 border border-white/10 text-white/50 text-[9px] font-mono">
                            BEREIT
                          </span>
                        )}
                      </span>
                    </div>
                    <p className="text-[10px] text-white/50">
                      {isAsrListening 
                        ? "Sprich direkt ins Mikrofon – deine Rede wird in Echtzeit transkribiert & analysiert..." 
                        : "Klicke auf das Mikrofon, um live per Stimme ins Streitgespräch einzugreifen."}
                    </p>
                  </div>
                </div>

                {/* Live VU Meter & ASR Status */}
                {isAsrListening && (
                  <div className="flex items-center gap-2 shrink-0 bg-black/40 px-3 py-1.5 rounded-xl border border-red-500/30">
                    <span className="text-[9px] font-mono text-red-300 font-bold">Pegel:</span>
                    <div className="flex items-center gap-0.5 h-4 w-20 bg-white/5 rounded p-0.5">
                      {[...Array(10)].map((_, i) => (
                        <div
                          key={i}
                          className={`flex-1 h-full rounded-xs transition-all duration-75 ${
                            (asrAudioLevel / 10) > i
                              ? (i > 7 ? 'bg-red-400' : (i > 4 ? 'bg-amber-400' : 'bg-emerald-400'))
                              : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Real-time ASR Transcription Preview & Actions */}
              {isAsrListening && (
                <div className="mt-3 space-y-2.5">
                  <div className="p-2.5 rounded-xl bg-black/80 border border-red-500/30 text-xs font-mono min-h-[48px] flex items-center">
                    {producerInput || asrTranscript || asrInterim ? (
                      <p className="text-white leading-relaxed">
                        <span className="text-amber-300 font-bold font-sans">"{producerInput || asrTranscript || asrInterim}"</span>
                        <span className="inline-block w-1.5 h-3 bg-red-400 ml-1 animate-pulse" />
                      </p>
                    ) : (
                      <p className="text-white/40 italic text-[11px] flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-red-400 animate-spin" />
                        <span>Höre zu... Sprich jetzt deinen Einwand oder deine Frage...</span>
                      </p>
                    )}
                  </div>

                  {asrError && (
                    <div className="text-[10px] text-red-400 bg-red-500/10 p-2 rounded-lg border border-red-500/20 flex items-center gap-1.5">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{asrError}</span>
                    </div>
                  )}

                  {/* Direct Speech Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Pipe ASR Transcript directly into Gemini Live Turn */}
                    <button
                      type="button"
                      disabled={!(producerInput || asrTranscript || asrInterim) || isFetchingTurn}
                      onClick={() => {
                        const txt = (producerInput || asrTranscript || asrInterim).trim();
                        if (txt) {
                          stopAsrListening();
                          handleSendProducerInput(txt, true);
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-400 hover:to-rose-500 text-white font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-red-500/20 active:scale-95 cursor-pointer disabled:opacity-40 transition-all"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>🔴 An KI-Agenten übergeben (Direkt-Prompt)</span>
                    </button>

                    {/* Instant Interrupt ("Dazwischengrätschen") */}
                    <button
                      type="button"
                      disabled={!(producerInput || asrTranscript || asrInterim)}
                      onClick={() => {
                        const txt = (producerInput || asrTranscript || asrInterim).trim();
                        if (txt) {
                          stopAsrListening();
                          handleForceInterruption(undefined, txt);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 hover:text-white font-bold text-[11px] flex items-center gap-1.5 active:scale-95 cursor-pointer disabled:opacity-40 transition-all"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-300" />
                      <span>⚡ Sofort Dazwischengrätschen</span>
                    </button>

                    {/* Queue */}
                    <button
                      type="button"
                      disabled={!(producerInput || asrTranscript || asrInterim)}
                      onClick={() => {
                        const txt = (producerInput || asrTranscript || asrInterim).trim();
                        if (txt) {
                          stopAsrListening();
                          enqueueLiveInput(txt, 'producer_prompt', producerName || "Live-Stimme (ASR)", false);
                          setProducerInput("");
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/30 text-blue-200 font-bold text-[11px] flex items-center gap-1.5 active:scale-95 cursor-pointer disabled:opacity-40 transition-all"
                    >
                      <ListPlus className="w-3.5 h-3.5" />
                      <span>In Warteschlange</span>
                    </button>

                    {/* Stop & Discard */}
                    <button
                      type="button"
                      onClick={() => {
                        stopAsrListening();
                        setProducerInput("");
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/50 hover:text-white text-[10px] ml-auto cursor-pointer"
                    >
                      Abbrechen
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Prompt/Interruption Presets */}
            <div className="space-y-1">
              <div className="text-[9px] font-mono text-white/40 flex items-center justify-between">
                <span>⚡ Schnelleinwürfe für nächsten Turn:</span>
                <span className="text-[8px] text-amber-300/80">Klick = Direkt in Warteschlange</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRODUCER_CALL_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      if (queueActionType === 'instant') {
                        handleSendProducerInput(preset.text, true);
                      } else {
                        enqueueLiveInput(preset.text, 'producer_prompt', preset.label, false);
                      }
                    }}
                    disabled={isFetchingTurn}
                    className="px-2.5 py-1 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/20 text-amber-300 text-[10px] font-bold transition-all hover:scale-102 active:scale-95 cursor-pointer disabled:opacity-30 flex items-center gap-1"
                  >
                    <span>+</span>
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Input Bar */}
            <form 
              onSubmit={(e) => { 
                e.preventDefault(); 
                handleSendProducerInput(undefined, queueActionType === 'instant'); 
              }} 
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <input
                  type="text"
                  value={producerInput}
                  onChange={(e) => setProducerInput(e.target.value)}
                  placeholder={
                    queueActionType === 'queue'
                      ? "Prompt/Einwurf für nächsten Turn einreihen (fließt direkt in Gemini Argumentation ein)..." 
                      : "SOFORT Regie-Prompt an aktuellen Sprecher senden (ohne Tonabbruch)..."
                  }
                  className="w-full bg-black/60 border border-white/15 focus:border-amber-400/60 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-white/30 focus:outline-none transition-colors"
                />
              </div>

              {/* Quick Mic Toggle in input bar */}
              <button
                type="button"
                onClick={() => {
                  if (isAsrListening) stopAsrListening();
                  else startAsrListening();
                }}
                className={`p-2 rounded-xl border transition-all cursor-pointer shrink-0 ${
                  isAsrListening 
                    ? 'bg-red-500 border-red-400 text-white animate-pulse' 
                    : 'bg-white/5 hover:bg-white/10 border-white/10 text-white/60 hover:text-white'
                }`}
                title={isAsrListening ? "ASR Mikrofon stoppen" : "Per ASR Spracheingabe sprechen"}
              >
                {isAsrListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                type="submit"
                disabled={!producerInput.trim() || isFetchingTurn}
                className={`px-3.5 py-2 font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0 shadow-md ${
                  queueActionType === 'queue'
                    ? 'bg-blue-500 hover:bg-blue-400 text-white disabled:opacity-30'
                    : 'bg-amber-400 hover:bg-amber-300 text-black disabled:opacity-30'
                }`}
              >
                {queueActionType === 'queue' ? (
                  <>
                    <ListPlus className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Einreihen</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sofort Live</span>
                  </>
                )}
              </button>
            </form>

            {/* LIVE INTERRUPT & INPUT QUEUE LIST */}
            <div className="bg-black/50 border border-white/10 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-white/70 font-bold flex items-center gap-1.5">
                  <Activity className="w-3 h-3 text-blue-400" />
                  Echtzeit-Warteschlange für nächste Gesprächsrunden:
                </span>
                {inputQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={clearQueue}
                    className="text-[9px] text-red-400 hover:text-red-300 font-bold underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                    Warteschlange leeren
                  </button>
                )}
              </div>

              {inputQueue.length === 0 ? (
                <div className="text-[10px] text-white/40 italic py-1 flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400/60 shrink-0" />
                  <span>Warteschlange bereit – Eingaben werden nahtlos beim nächsten Agenten-Wechsel verarbeitet ohne Tonaussetzer.</span>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  <AnimatePresence>
                    {inputQueue.map((item, index) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold shrink-0 ${
                            index === 0 ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30' : 'bg-white/10 text-white/60'
                          }`}>
                            #{index + 1} {index === 0 ? 'Als nächstes' : 'Folgt'}
                          </span>
                          <span className="text-[10px] text-white/50 shrink-0 font-mono">[{item.sender}]</span>
                          <span className="text-white/90 truncate font-sans text-[11px]">"{item.text}"</span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {/* Force instant interrupt with this specific queued item */}
                          <button
                            type="button"
                            onClick={() => {
                              removeQueueItem(item.id);
                              handleForceInterruption(undefined, item.text);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 text-[9px] font-bold border border-red-500/30 flex items-center gap-1 transition-all cursor-pointer"
                            title="Sofort dazwischengrätschen mit diesem Einwurf"
                          >
                            <Zap className="w-2.5 h-2.5" />
                            <span>Sofort</span>
                          </button>

                          {/* Reorder Up/Down */}
                          {index > 0 && (
                            <button
                              type="button"
                              onClick={() => moveQueueItem(item.id, 'up')}
                              className="p-1 rounded bg-white/5 hover:bg-white/10 text-white/60 hover:text-white cursor-pointer"
                              title="Nach oben verschieben"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                          )}
                          {index < inputQueue.length - 1 && (
                            <button
                              type="button"
                              onClick={() => moveQueueItem(item.id, 'down')}
                              className="p-1 rounded bg-white/5 hover:bg-white/10 text-white/60 hover:text-white cursor-pointer"
                              title="Nach unten verschieben"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => removeQueueItem(item.id)}
                            className="p-1 rounded hover:bg-red-500/20 text-white/40 hover:text-red-300 cursor-pointer"
                            title="Aus Warteschlange entfernen"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {isProducerSpeakingOnAir && (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-mono animate-pulse">
                <PhoneCall className="w-4 h-4 text-amber-400 animate-bounce" />
                <span>🔴 DEIN LIVE-ANRUF WIRD IM STUDIO GESENDET – Die Agenten hören zu...</span>
              </div>
            )}
          </div>

          {/* ACTION CONTROLS & INTERRUPTIONS */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              {!isDebateRunning ? (
                <button
                  onClick={handleStartDebate}
                  className="px-6 py-3 bg-white hover:bg-neutral-200 text-black font-extrabold text-xs tracking-wider uppercase rounded-2xl flex items-center gap-2 shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current text-black" />
                  <span>Debatte Starten</span>
                </button>
              ) : (
                <button
                  onClick={handlePauseDebate}
                  className="px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold text-xs tracking-wider uppercase rounded-2xl flex items-center gap-2 transition-all cursor-pointer active:scale-95"
                >
                  <Pause className="w-4 h-4 fill-current" />
                  <span>Pausieren</span>
                </button>
              )}

              {/* Instant Interruption Button */}
              {isDebateRunning && (
                <button
                  onClick={() => handleForceInterruption()}
                  className="px-4 py-3 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 font-extrabold text-xs rounded-2xl flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 animate-pulse"
                  title="Sofort unterbrechen und Gegenangriff erzwingen!"
                >
                  <ShieldAlert className="w-4 h-4 text-red-400" />
                  <span>Dazwischengrätschen!</span>
                </button>
              )}

              <button
                onClick={() => {
                  let next: 'A' | 'B' | 'C' = activeSpeakerRole === 'A' ? 'B' : 'A';
                  if (speakerC.enabled) {
                    if (activeSpeakerRole === 'A') next = 'B';
                    else if (activeSpeakerRole === 'B') next = 'C';
                    else next = 'A';
                  }
                  fetchNextDebateTurn(next);
                }}
                disabled={isFetchingTurn}
                className="px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-xs rounded-2xl flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-40"
                title="Nächsten Konter erzwingen"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Nächster Konter</span>
              </button>

              <button
                onClick={handleResetDebate}
                className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white/50 hover:text-white rounded-2xl transition-all cursor-pointer active:scale-95"
                title="Debatte zurücksetzen"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Sound FX Triggers */}
            <div className="flex items-center gap-1.5 bg-white/5 border border-white/5 p-1 rounded-2xl">
              <button
                onClick={() => playSoundEffect('bell')}
                className="px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-[10px] font-bold text-white/70 hover:text-white transition-colors cursor-pointer"
                title="Gong / Runden-Glocke"
              >
                🔔 Glocke
              </button>
              <button
                onClick={() => playSoundEffect('crowd_cheer')}
                className="px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-[10px] font-bold text-white/70 hover:text-white transition-colors cursor-pointer"
                title="Applaus einspielen"
              >
                👏 Applaus
              </button>
              <button
                onClick={() => playSoundEffect('buzzer')}
                className="px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-[10px] font-bold text-white/70 hover:text-white transition-colors cursor-pointer"
                title="Einspruch Buzzer"
              >
                🚨 Buzzer
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Streaming Studio Transcript */}
        <div className="w-full lg:w-5/12 flex flex-col bg-black/50 overflow-hidden">
          <div className="h-12 border-b border-white/10 px-4 md:px-6 flex items-center justify-between bg-black/40 shrink-0">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-io-blue" />
              <span className="text-xs font-black uppercase tracking-wider text-white/90">
                Live Transkript ({speakerC.enabled ? '3 Stimmen + Anrufer' : 'Ping-Pong + Anrufer'})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-white/60">
                {turns.length} Beiträge
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 font-sans">
            {turns.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-white/30 space-y-3">
                <Swords className="w-10 h-10 text-white/20 animate-bounce" />
                <p className="text-xs max-w-xs leading-relaxed">
                  Klicke auf <strong>"Debatte Starten"</strong> oder sprich über das Anrufer-Mikrofon ins Studio, um das Live-Streitgespräch zu beginnen.
                </p>
              </div>
            ) : (
              <AnimatePresence>
                {turns.map((turn, i) => {
                  const isA = turn.speakerRole === 'A';
                  const isB = turn.speakerRole === 'B';
                  const isC = turn.speakerRole === 'C';
                  const isProd = turn.speakerRole === 'PRODUCER';

                  return (
                    <motion.div
                      key={turn.id || i}
                      initial={{ opacity: 0, y: 10, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className={`flex flex-col space-y-1.5 ${isProd ? 'items-center my-2' : (isA ? 'items-start' : (isB ? 'items-end' : 'items-center'))}`}
                    >
                      <div className="flex items-center gap-2 px-1 text-[10px] font-mono text-white/40">
                        <span className={`font-bold ${isProd ? 'text-amber-400' : (isA ? 'text-io-blue' : (isB ? 'text-io-green' : 'text-purple-400'))}`}>
                          {turn.speaker}
                        </span>
                        <span>·</span>
                        <span>{turn.timestamp}</span>
                        {turn.rhetoricalMove && (
                          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold ${isProd ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20' : (isA ? 'bg-blue-500/10 text-blue-300 border border-blue-500/20' : (isB ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20' : 'bg-purple-500/10 text-purple-300 border border-purple-500/20'))}`}>
                            ⚡ {turn.rhetoricalMove}
                          </span>
                        )}
                        {turn.punchScore && !isProd && (
                          <span className="text-[9px] font-bold text-amber-400 bg-amber-400/10 px-1 py-0.5 rounded">
                            🥊 {turn.punchScore}/10
                          </span>
                        )}
                        {turn.opinionStatus && !isProd && (
                          <span className="text-[9px] font-bold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded flex items-center gap-1">
                            <TrendingUp className="w-2.5 h-2.5" />
                            {turn.opinionStatus}
                          </span>
                        )}
                      </div>

                      {turn.producerPromptRef && (
                        <div className="text-[9px] font-mono text-amber-300/90 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-xl max-w-[88%]">
                          🚨 Reagiert auf Einwurf: "{turn.producerPromptRef}"
                        </div>
                      )}

                      <div className={`p-3.5 rounded-2xl max-w-[92%] text-xs md:text-sm leading-relaxed border backdrop-blur-md ${isProd ? 'bg-amber-950/40 border-amber-500/40 text-amber-100 shadow-lg ring-1 ring-amber-400/30' : (isA ? 'bg-blue-950/40 border-blue-500/30 text-blue-50 rounded-tl-sm shadow-md' : (isB ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-50 rounded-tr-sm shadow-md' : 'bg-purple-950/40 border-purple-500/30 text-purple-50 shadow-md'))}`}>
                        {turn.text}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}

            {isFetchingTurn && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2 p-3 rounded-2xl bg-white/5 border border-white/5 text-white/60 text-xs font-mono"
              >
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-io-blue animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-io-green animate-bounce delay-75" />
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce delay-150" />
                </div>
                <span>{activeSpeakerRole === 'A' ? speakerA.name : (activeSpeakerRole === 'B' ? speakerB.name : speakerC.name)} formuliert Erwiderung...</span>
              </motion.div>
            )}

            <div ref={transcriptBottomRef} />
          </div>
        </div>
      </div>

      {/* LIVE DEBATE SETTINGS MODAL */}
      <LiveDebateSettingsModal
        isOpen={settingsModalOpen}
        topic={topic}
        onClose={() => setSettingsModalOpen(false)}
        speakerA={speakerA}
        onUpdateSpeakerA={setSpeakerA}
        speakerB={speakerB}
        onUpdateSpeakerB={setSpeakerB}
        speakerC={speakerC}
        onUpdateSpeakerC={setSpeakerC}
        producerVoice={producerVoice}
        onUpdateProducerVoice={setProducerVoice}
        producerName={producerName}
        onUpdateProducerName={setProducerName}
        selectedModel={selectedModel}
        onUpdateModel={setSelectedModel}
        temperature={temperature}
        onUpdateTemperature={setTemperature}
        pauseDuration={pauseDuration}
        onUpdatePauseDuration={setPauseDuration}
      />

      {/* GUEST PICKER QUICK MODAL */}
      {guestPickerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#121217] border border-white/15 rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-4 font-sans"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-purple-400" />
                Weiteren Gast live ins Studio schalten
              </h3>
              <button
                onClick={() => setGuestPickerModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/50 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-white/60">
              Wähle einen Gast-Talker mit eigener Stimme und Expertise, der sich als dritte Stimme in die Debatte zwischen {speakerA.name} und {speakerB.name} einklinkt:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto">
              {PRESET_GUESTS.map((guest, idx) => (
                <button
                  key={idx}
                  onClick={() => handleInviteGuestPreset(guest)}
                  className="p-3 rounded-2xl bg-white/[0.03] hover:bg-purple-500/20 border border-white/10 hover:border-purple-400 text-left transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{guest.avatar}</span>
                      <span className="font-bold text-xs text-white group-hover:text-purple-300">{guest.name}</span>
                    </div>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold">
                      {guest.voice}
                    </span>
                  </div>
                  <p className="text-[10px] text-white/50 mt-1 line-clamp-2">{guest.persona}</p>
                </button>
              ))}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-white/5">
              <button
                type="button"
                onClick={() => {
                  setGuestPickerModalOpen(false);
                  setSettingsModalOpen(true);
                }}
                className="text-xs text-purple-400 hover:text-purple-300 font-bold underline cursor-pointer"
              >
                Eigenen Gast konfigurieren ⚙️
              </button>
              <button
                type="button"
                onClick={() => setGuestPickerModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-white/70 hover:text-white cursor-pointer"
              >
                Schließen
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* CUSTOM TOPIC MODAL */}
      {customTopicModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#121217] border border-white/15 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-amber-400" />
                  Eigenes Thema
                </h3>
                <button
                  type="button"
                  onClick={generateAITopic}
                  disabled={isGeneratingTopic}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 text-indigo-300 text-[10px] font-bold transition-all disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  {isGeneratingTopic ? "Generiere..." : "KI-Vorschlag"}
                </button>
              </div>
              <button
                onClick={() => setCustomTopicModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/50 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApplyCustomTopic} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-white/70 block mb-1">
                  Streitfrage / Thema
                </label>
                <input
                  type="text"
                  required
                  placeholder="z.B. Remote Work vs. Büro-Präsenzpflicht"
                  value={customTopicTitle}
                  onChange={(e) => setCustomTopicTitle(e.target.value)}
                  className="w-full bg-black/50 border border-white/15 focus:border-amber-400 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-white/30 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-blue-400 block mb-1">
                  Haltung von {speakerA.name}
                </label>
                <textarea
                  rows={2}
                  placeholder="Verteidigt volle Flexibilität, Vertrauensarbeitszeit und globale Talentpools."
                  value={customStanceA}
                  onChange={(e) => setCustomStanceA(e.target.value)}
                  className="w-full bg-black/50 border border-white/15 focus:border-blue-400 rounded-xl p-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-emerald-400 block mb-1">
                  Haltung von {speakerB.name}
                </label>
                <textarea
                  rows={2}
                  placeholder="Verteidigt spontane Flurgespräche, Teamzusammenhalt und kreative Kollaboration vor Ort."
                  value={customStanceB}
                  onChange={(e) => setCustomStanceB(e.target.value)}
                  className="w-full bg-black/50 border border-white/15 focus:border-emerald-400 rounded-xl p-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                />
              </div>

              {speakerC.enabled && (
                <div>
                  <label className="text-[11px] font-bold text-purple-400 block mb-1">
                    Position von Gast {speakerC.name} (Stance C)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Beleuchtet juristische Arbeitszeitgesetze und mentale Gesundheit."
                    value={customStanceC}
                    onChange={(e) => setCustomStanceC(e.target.value)}
                    className="w-full bg-black/50 border border-white/15 focus:border-purple-400 rounded-xl p-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCustomTopicModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-white/70 hover:text-white cursor-pointer"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-extrabold bg-amber-400 hover:bg-amber-300 text-black shadow-lg cursor-pointer"
                >
                  Thema Aktivieren & Debatte Laden
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
