import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sliders, X, Check, Volume2, Mic, Bot, Sparkles, UserCheck, 
  Cpu, Flame, Play, RotateCcw, ShieldCheck, MessageSquare, Phone, 
Loader2, Wand2 } from 'lucide-react';
import { LiveDebateSpeaker, GeminiVoiceOption, GeminiModelOption } from '../types';
import { AVAILABLE_GERMAN_STUDIO_VOICES, AVAILABLE_TEXT_MODELS, AVAILABLE_VOICE_MODELS, AVAILABLE_MODELS } from './AgentSettingsModal';

interface LiveDebateSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  topic: string;
  speakerA: LiveDebateSpeaker;
  onUpdateSpeakerA: (speaker: LiveDebateSpeaker) => void;
  speakerB: LiveDebateSpeaker;
  onUpdateSpeakerB: (speaker: LiveDebateSpeaker) => void;
  speakerC: LiveDebateSpeaker;
  onUpdateSpeakerC: (speaker: LiveDebateSpeaker) => void;
  producerVoice: string;
  onUpdateProducerVoice: (voice: string) => void;
  producerName: string;
  onUpdateProducerName: (name: string) => void;
  selectedModel: string;
  onUpdateModel: (model: string) => void;
  temperature: number;
  onUpdateTemperature: (temp: number) => void;
  pauseDuration: number;
  onUpdatePauseDuration: (ms: number) => void;
}

export const PRESET_GUESTS: Array<Omit<LiveDebateSpeaker, 'role' | 'score'>> = [
  {
    name: "Dr. Sarah Weiss",
    voice: "Aoede",
    persona: "KI-Ethikerin & Sicherheitsforscherin am Oxford AI Ethics Lab",
    avatar: "👩‍🔬",
    studio: "Studio Oxford · AI Ethics Institute",
    stance: "Fordert strikte regulatorische Leitplanken, Transparenz und unabhängige Sicherheitsaudits für autonome Systeme.",
    systemPrompt: "Bringe fundierte ethische und regulatorische Argumente ein. Kritisiere blinden Technologie-Optimismus sachlich aber bestimmt.",
    enabled: true
  },
  {
    name: "Hacker Kalle",
    voice: "Fenrir",
    persona: "Chaos Computer Club Veteran, Assembler-Nerd & Open-Source-Aktivist",
    avatar: "💻",
    studio: "Studio Berlin · C-Base Hackerspace",
    stance: "Verteidigt radikale Transparenz, Do-It-Yourself-Hardware und das Recht auf freie Code-Inspektion ohne DRM.",
    systemPrompt: "Sprich wie ein alter C-Base Hacker. Nutze Begriffe wie Reverse Engineering, Assembler, Lötstation und Kernel-Patch.",
    enabled: true
  },
  {
    name: "Felix von Braun",
    voice: "Orpheus",
    persona: "Venture Capitalist & Tech-Investor aus dem Silicon Valley",
    avatar: "📈",
    studio: "Studio San Francisco · Sand Hill Road",
    stance: "Argumentiert rein marktwirtschaftlich: Geschwindigkeit, Disruption und Skalierung schlagen jedes Bedenkenträgertum.",
    systemPrompt: "Nutze Business- und VC-Begriffe. Betone Marktdruck, Unicorns, Return on Investment und Wettbewerbsvorteile.",
    enabled: true
  },
  {
    name: "Prof. Thomas Thorne",
    voice: "Charon",
    persona: "Emeritierter Philosophie-Professor für Erkenntnistheorie (Uni Heidelberg)",
    avatar: "🧘",
    studio: "Studio Heidelberg · Philosophisches Seminar",
    stance: "Hinterfragt ontologische Grundannahmen: Was bedeutet Verstand, wenn Symbole nur statistisch kombiniert werden?",
    systemPrompt: "Argumentiere socratic und dialektisch. Nutze Vergleiche zu Kant, Wittgenstein, Turing und Searle.",
    enabled: true
  },
  {
    name: "Maya Chen",
    voice: "Zephyr",
    persona: "Digital Artist, Game Designerin & Cyberpunk-Kulturschaffende",
    avatar: "🎨",
    studio: "Studio Tokyo / Hamburg · Digital Arts Hub",
    stance: "Kämpft für Künstler-Urheberrechte und die Erhaltung der menschlichen Seele im Zeitalter der generativen Massenproduktion.",
    systemPrompt: "Betone die menschliche Empathie, kreativen Schmerz und künstlerische Autorenschaft gegenüber seelenlosem Output.",
    enabled: true
  },
  {
    name: "Dr. Alexander Falk",
    voice: "Leda",
    persona: "Richter & Experte für europäisches IT- und Datenschutzrecht",
    avatar: "⚖️",
    studio: "Studio Karlsruhe · Bundesgerichtshof Umfeld",
    stance: "Beleuchtet Haftungsfragen, DSGVO, AI Act und juristische Verantwortlichkeit bei KI-Fehlern.",
    systemPrompt: "Argumentiere juristisch präzise. Frage nach der Haftungskette: Wer zahlt bei Fehlern und wer haftet für Schäden?",
    enabled: true
  }
];

export function LiveDebateSettingsModal({
  isOpen,
  onClose,
  topic,
  speakerA,
  onUpdateSpeakerA,
  speakerB,
  onUpdateSpeakerB,
  speakerC,
  onUpdateSpeakerC,
  producerVoice,
  onUpdateProducerVoice,
  producerName,
  onUpdateProducerName,
  selectedModel,
  onUpdateModel,
  temperature,
  onUpdateTemperature,
  pauseDuration,
  onUpdatePauseDuration
}: LiveDebateSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'A' | 'B' | 'C' | 'PRODUCER' | 'ENGINE'>('A');

  // Local draft states
  const [localA, setLocalA] = useState<LiveDebateSpeaker>(speakerA);
  const [localB, setLocalB] = useState<LiveDebateSpeaker>(speakerB);
  const [localC, setLocalC] = useState<LiveDebateSpeaker>(speakerC);
  const [localProdVoice, setLocalProdVoice] = useState<string>(producerVoice);
  const [localProdName, setLocalProdName] = useState<string>(producerName);
  const [localModel, setLocalModel] = useState<string>(selectedModel);
  const [localTemp, setLocalTemp] = useState<number>(temperature);
  const [localPause, setLocalPause] = useState<number>(pauseDuration);

  const [isGeneratingStanceA, setIsGeneratingStanceA] = useState(false);
  const [isGeneratingStanceB, setIsGeneratingStanceB] = useState(false);
  const [isGeneratingStanceC, setIsGeneratingStanceC] = useState(false);

  const generateStance = async (speaker: LiveDebateSpeaker, setGenerating: (b: boolean) => void, updateStance: (s: string) => void) => {
    setGenerating(true);
    try {
      const response = await fetch('/api/live-debate/stance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          persona: speaker.persona,
          name: speaker.name
        })
      });
      if (response.ok) {
        const data = await response.json();
        updateStance(data.stance);
      }
    } catch (e) {
      console.error("Failed to generate stance", e);
    } finally {
      setGenerating(false);
    }
  };

  const [previewAudio, setPreviewAudio] = useState<HTMLAudioElement | null>(null);

  // Sync draft when opened
  React.useEffect(() => {
    if (isOpen) {
      setLocalA(speakerA);
      setLocalB(speakerB);
      setLocalC(speakerC);
      setLocalProdVoice(producerVoice);
      setLocalProdName(producerName);
      setLocalModel(selectedModel);
      setLocalTemp(temperature);
      setLocalPause(pauseDuration);
    }
  }, [isOpen, speakerA, speakerB, speakerC, producerVoice, producerName, selectedModel, temperature, pauseDuration]);

  if (!isOpen) return null;

  const handleSaveAndApply = () => {
    onUpdateSpeakerA(localA);
    onUpdateSpeakerB(localB);
    onUpdateSpeakerC(localC);
    onUpdateProducerVoice(localProdVoice);
    onUpdateProducerName(localProdName);
    onUpdateModel(localModel);
    onUpdateTemperature(localTemp);
    onUpdatePauseDuration(localPause);
    onClose();
  };

  const handleResetDefaults = () => {
    setLocalA({
      name: "Lena",
      voice: "Kore",
      persona: "Scharfsinnige Tech-Moderatorin & Sysadmin (Studio Köln)",
      avatar: "🎙️",
      studio: "Studio Köln · WDR Funkhaus",
      role: "A",
      stance: "Verteidigt saubere Software-Architektur, Test-Driven Development und Typensicherheit.",
      systemPrompt: "Sei angriffslustig, präzise und decke logische Fehler deines Gegenübers gnadenlos auf.",
      score: 50
    });

    setLocalB({
      name: "Max",
      voice: "Puck",
      persona: "Begeisterter Entwickler, Hacker & Podcaster (Studio Berlin)",
      avatar: "📞",
      studio: "Studio Berlin · Kreuzberg Labs",
      role: "B",
      stance: "Verteidigt radikale Geschwindigkeit, Vibe Coding und 100x Prototyping mit KI.",
      systemPrompt: "Antworte mit jugendlicher Energie, Witz und schlagkräftigen Beispielen aus der Praxis.",
      score: 50
    });

    setLocalC({
      name: "Dr. Sarah Weiss",
      voice: "Aoede",
      persona: "KI-Ethikerin & Sicherheitsforscherin am Oxford AI Ethics Lab",
      avatar: "👩‍🔬",
      studio: "Studio Oxford · AI Ethics Institute",
      role: "C",
      stance: "Fordert strikte regulatorische Leitplanken und unabhängige Sicherheitsaudits.",
      systemPrompt: "Bringe fundierte ethische und wissenschaftliche Perspektiven ein.",
      score: 50,
      enabled: false
    });

    setLocalProdVoice("Fenrir");
    setLocalProdName("Live-Anrufer / Regie");
    setLocalModel("gemini-3.7-flash");
    setLocalTemp(0.95);
    setLocalPause(400);
  };

  const handleSelectPresetGuest = (preset: typeof PRESET_GUESTS[0]) => {
    setLocalC({
      ...preset,
      role: 'C',
      score: 50,
      enabled: true
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-[#0e0e12] border border-white/15 rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden font-sans text-white"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-black/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base md:text-lg font-black text-white flex items-center gap-2">
                Live Studio & Agenten-Einstellungen
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-white/60 font-normal">
                  Gemini Voice & Prompt Studio
                </span>
              </h2>
              <p className="text-xs text-white/50">
                Passe Stimmen, Persönlichkeiten, Standpunkte und System-Prompts aller Debatten-Teilnehmer an.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-6 pt-3 pb-2 border-b border-white/10 bg-black/20 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab('A')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'A' ? 'bg-io-blue text-white shadow-lg font-black' : 'text-white/60 hover:text-white hover:bg-white/5'}`}
          >
            <span>{localA.avatar}</span>
            <span>Sprecher A ({localA.name})</span>
            <span className="text-[9px] font-mono opacity-75">[{localA.voice}]</span>
          </button>

          <button
            onClick={() => setActiveTab('B')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'B' ? 'bg-io-green text-white shadow-lg font-black' : 'text-white/60 hover:text-white hover:bg-white/5'}`}
          >
            <span>{localB.avatar}</span>
            <span>Sprecher B ({localB.name})</span>
            <span className="text-[9px] font-mono opacity-75">[{localB.voice}]</span>
          </button>

          <button
            onClick={() => setActiveTab('C')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'C' ? 'bg-purple-500 text-white shadow-lg font-black' : 'text-white/60 hover:text-white hover:bg-white/5'}`}
          >
            <span>{localC.avatar}</span>
            <span>Gast C ({localC.name})</span>
            <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded ${localC.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-white/40'}`}>
              {localC.enabled ? 'Aktiv' : 'Inaktiv'}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('PRODUCER')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'PRODUCER' ? 'bg-amber-400 text-black shadow-lg font-black' : 'text-white/60 hover:text-white hover:bg-white/5'}`}
          >
            <Phone  className="w-3.5 h-3.5" />
            <span>Anrufer / Regie TTS</span>
          </button>

          <button
            onClick={() => setActiveTab('ENGINE')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'ENGINE' ? 'bg-white/20 text-white font-black' : 'text-white/60 hover:text-white hover:bg-white/5'}`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>KI-Modell & Tempo</span>
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* TAB A: SPRECHER A (LENA) */}
          {activeTab === 'A' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-200 text-xs flex items-center justify-between">
                <span className="font-bold">🎙️ Sprecher A: Hauptmoderatorin / Position A</span>
                <span className="font-mono text-[11px] text-blue-400">Rolle: Studio Host</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Name des Sprechers</label>
                  <input
                    type="text"
                    value={localA.name}
                    onChange={(e) => setLocalA({ ...localA, name: e.target.value })}
                    className="w-full bg-black/50 border border-white/15 focus:border-blue-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Stimme (Voice Profile)</label>
                  <select
                    value={localA.voice}
                    onChange={(e) => setLocalA({ ...localA, voice: e.target.value })}
                    className="w-full bg-black/50 border border-white/15 focus:border-blue-400 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none appearance-none"
                  >
                    {AVAILABLE_GERMAN_STUDIO_VOICES.map(v => (
                      <option key={v.id} value={v.id}>{v.label} ({v.gender})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Avatar Emoji & Studio-Ort</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={localA.avatar}
                      onChange={(e) => setLocalA({ ...localA, avatar: e.target.value })}
                      className="w-16 text-center bg-black/50 border border-white/15 focus:border-blue-400 rounded-xl px-2 py-2.5 text-sm text-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={localA.studio}
                      onChange={(e) => setLocalA({ ...localA, studio: e.target.value })}
                      placeholder="z.B. Studio Köln · WDR Funkhaus"
                      className="flex-1 bg-black/50 border border-white/15 focus:border-blue-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Gemini Voice Selector */}
              <div>
                <label className="text-xs font-bold text-white/70 block mb-1.5 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-blue-400" />
                  Gemini TTS Studio-Stimme für {localA.name}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {AVAILABLE_GERMAN_STUDIO_VOICES.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setLocalA({ ...localA, voice: v.id })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${localA.voice === v.id ? 'bg-blue-500/20 border-blue-400 text-white shadow-md' : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white hover:bg-white/[0.06]'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-xs text-white">{v.label}</span>
                        {localA.voice === v.id && <Check className="w-3.5 h-3.5 text-blue-400" />}
                      </div>
                      <p className="text-[10px] text-white/50 mt-0.5 truncate">{v.gender}</p>
                      <p className="text-[9px] text-white/30 truncate">{v.name}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Persona */}
              <div>
                <label className="text-xs font-bold text-white/70 block mb-1.5">Persönlichkeit & Hintergrund</label>
                <input
                  type="text"
                  value={localA.persona}
                  onChange={(e) => setLocalA({ ...localA, persona: e.target.value })}
                  placeholder="z.B. Scharfsinnige Tech-Moderatorin, Sysadmin und Verfechterin von Code-Qualität"
                  className="w-full bg-black/50 border border-white/15 focus:border-blue-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                />
              </div>

              {/* Stance */}
              <div>
                
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-blue-400 block">Debatten-Standpunkt / These</label>
                  <button
                    type="button"
                    onClick={() => generateStance(localA, setIsGeneratingStanceA, (s) => setLocalA({ ...localA, stance: s }))}
                    disabled={isGeneratingStanceA}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 text-[10px] transition-colors"
                  >
                    {isGeneratingStanceA ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                    KI Vorschlag
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={localA.stance || ""}
                  onChange={(e) => setLocalA({ ...localA, stance: e.target.value })}
                  placeholder="Welche Position vertritt diese Person im Streitgespräch?"
                  className="w-full bg-black/50 border border-white/15 focus:border-blue-400 rounded-xl p-3 text-xs text-white placeholder:text-white/30 focus:outline-none"
                />
              </div>

              {/* Custom System Prompt Override */}
              <div>
                <label className="text-xs font-bold text-amber-300 block mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Individueller System-Prompt & Regie-Instruktionen für {localA.name}
                </label>
                <textarea
                  rows={3}
                  value={localA.systemPrompt || ""}
                  onChange={(e) => setLocalA({ ...localA, systemPrompt: e.target.value })}
                  placeholder="Zusätzliche Spezial-Anweisungen an die KI (z.B. 'Verwende oft Analogien aus der Luftfahrt, sei schlagfertig, hinterfrage jede Statistik')..."
                  className="w-full bg-black/50 border border-amber-400/30 focus:border-amber-400 rounded-xl p-3 text-xs text-white placeholder:text-white/30 focus:outline-none font-mono"
                />
                <p className="text-[10px] text-white/40 mt-1">
                  Wird direkt in den System-Prompt des Gemini-Modells für jeden Konter dieser Rolle injiziert.
                </p>
              </div>
            </div>
          )}

          {/* TAB B: SPRECHER B (MAX) */}
          {activeTab === 'B' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-xs flex items-center justify-between">
                <span className="font-bold">🎧 Sprecher B: Hauptdebattant / Position B</span>
                <span className="font-mono text-[11px] text-emerald-400">Rolle: Studio Co-Host / Challenger</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Name des Sprechers</label>
                  <input
                    type="text"
                    value={localB.name}
                    onChange={(e) => setLocalB({ ...localB, name: e.target.value })}
                    className="w-full bg-black/50 border border-white/15 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Stimme (Voice Profile)</label>
                  <select
                    value={localB.voice}
                    onChange={(e) => setLocalB({ ...localB, voice: e.target.value })}
                    className="w-full bg-black/50 border border-white/15 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none appearance-none"
                  >
                    {AVAILABLE_GERMAN_STUDIO_VOICES.map(v => (
                      <option key={v.id} value={v.id}>{v.label} ({v.gender})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Avatar Emoji & Studio-Ort</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={localB.avatar}
                      onChange={(e) => setLocalB({ ...localB, avatar: e.target.value })}
                      className="w-16 text-center bg-black/50 border border-white/15 focus:border-emerald-400 rounded-xl px-2 py-2.5 text-sm text-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={localB.studio}
                      onChange={(e) => setLocalB({ ...localB, studio: e.target.value })}
                      placeholder="z.B. Studio Berlin · Kreuzberg Labs"
                      className="flex-1 bg-black/50 border border-white/15 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Gemini Voice Selector */}
              <div>
                <label className="text-xs font-bold text-white/70 block mb-1.5 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  Gemini TTS Studio-Stimme für {localB.name}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {AVAILABLE_GERMAN_STUDIO_VOICES.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setLocalB({ ...localB, voice: v.id })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${localB.voice === v.id ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-md' : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white hover:bg-white/[0.06]'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-xs text-white">{v.label}</span>
                        {localB.voice === v.id && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <p className="text-[10px] text-white/50 mt-0.5 truncate">{v.gender}</p>
                      <p className="text-[9px] text-white/30 truncate">{v.name}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Persona */}
              <div>
                <label className="text-xs font-bold text-white/70 block mb-1.5">Persönlichkeit & Hintergrund</label>
                <input
                  type="text"
                  value={localB.persona}
                  onChange={(e) => setLocalB({ ...localB, persona: e.target.value })}
                  placeholder="z.B. Begeisterter Entwickler, Hacker & Podcaster, Fan von Speed & Disruption"
                  className="w-full bg-black/50 border border-white/15 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                />
              </div>

              {/* Stance */}
              <div>
                
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-emerald-400 block">Debatten-Standpunkt / These</label>
                  <button
                    type="button"
                    onClick={() => generateStance(localB, setIsGeneratingStanceB, (s) => setLocalB({ ...localB, stance: s }))}
                    disabled={isGeneratingStanceB}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 text-[10px] transition-colors"
                  >
                    {isGeneratingStanceB ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                    KI Vorschlag
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={localB.stance || ""}
                  onChange={(e) => setLocalB({ ...localB, stance: e.target.value })}
                  placeholder="Welche Position vertritt diese Person im Streitgespräch?"
                  className="w-full bg-black/50 border border-white/15 focus:border-emerald-400 rounded-xl p-3 text-xs text-white placeholder:text-white/30 focus:outline-none"
                />
              </div>

              {/* Custom System Prompt Override */}
              <div>
                <label className="text-xs font-bold text-amber-300 block mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Individueller System-Prompt & Regie-Instruktionen für {localB.name}
                </label>
                <textarea
                  rows={3}
                  value={localB.systemPrompt || ""}
                  onChange={(e) => setLocalB({ ...localB, systemPrompt: e.target.value })}
                  placeholder="Zusätzliche Spezial-Anweisungen an die KI (z.B. 'Sei voller Enthusiasmus, nutze modernen Tech-Slang, argumentiere empirisch mit schnellen Releases')..."
                  className="w-full bg-black/50 border border-amber-400/30 focus:border-amber-400 rounded-xl p-3 text-xs text-white placeholder:text-white/30 focus:outline-none font-mono"
                />
              </div>
            </div>
          )}

          {/* TAB C: GAST C (DRITTER LIVE TALKER) */}
          {activeTab === 'C' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-200 text-xs flex items-center justify-between">
                <div>
                  <span className="font-bold block">👩‍🔬 Gast C: Dritter Live-Debattant & Experte</span>
                  <span className="text-[10px] text-purple-300">Bringt eine unabhängige dritte Perspektive oder Expertenmeinung ein.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setLocalC({ ...localC, enabled: !localC.enabled })}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${localC.enabled ? 'bg-purple-500 text-white shadow-lg' : 'bg-white/10 text-white/60 hover:text-white'}`}
                >
                  {localC.enabled ? '✓ Im Studio zugeschaltet' : '+ Jetzt zuschalten'}
                </button>
              </div>

              {/* Quick Preset Guest Profiles */}
              <div>
                <label className="text-xs font-bold text-white/70 block mb-1.5">
                  Vorkonfigurierten Gast aus dem Studio-Roster wählen
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PRESET_GUESTS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectPresetGuest(preset)}
                      className="p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-left transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="text-base">{preset.avatar}</span>
                        <span className="font-bold text-xs text-white group-hover:text-amber-300 truncate">{preset.name}</span>
                      </div>
                      <p className="text-[9px] text-white/40 mt-1 truncate">{preset.persona}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Name des Gastes</label>
                  <input
                    type="text"
                    value={localC.name}
                    onChange={(e) => setLocalC({ ...localC, name: e.target.value })}
                    className="w-full bg-black/50 border border-white/15 focus:border-purple-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                  />
                </div>

                <div>
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Stimme (Voice Profile)</label>
                  <select
                    value={localC.voice}
                    onChange={(e) => setLocalC({ ...localC, voice: e.target.value })}
                    className="w-full bg-black/50 border border-white/15 focus:border-purple-400 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none appearance-none"
                  >
                    {AVAILABLE_GERMAN_STUDIO_VOICES.map(v => (
                      <option key={v.id} value={v.id}>{v.label} ({v.gender})</option>
                    ))}
                  </select>
                </div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Avatar Emoji & Studio-Ort</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={localC.avatar}
                      onChange={(e) => setLocalC({ ...localC, avatar: e.target.value })}
                      className="w-16 text-center bg-black/50 border border-white/15 focus:border-purple-400 rounded-xl px-2 py-2.5 text-sm text-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={localC.studio}
                      onChange={(e) => setLocalC({ ...localC, studio: e.target.value })}
                      placeholder="z.B. Studio Oxford · AI Ethics Lab"
                      className="flex-1 bg-black/50 border border-white/15 focus:border-purple-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Gemini Voice Selector for Gast C */}
              <div>
                <label className="text-xs font-bold text-white/70 block mb-1.5 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-purple-400" />
                  Gemini TTS Stimme für Gast C
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {AVAILABLE_GERMAN_STUDIO_VOICES.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setLocalC({ ...localC, voice: v.id })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${localC.voice === v.id ? 'bg-purple-500/20 border-purple-400 text-white shadow-md' : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white hover:bg-white/[0.06]'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-xs text-white">{v.label}</span>
                        {localC.voice === v.id && <Check className="w-3.5 h-3.5 text-purple-400" />}
                      </div>
                      <p className="text-[10px] text-white/50 mt-0.5 truncate">{v.gender}</p>
                      <p className="text-[9px] text-white/30 truncate">{v.name}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Persona */}
              <div>
                <label className="text-xs font-bold text-white/70 block mb-1.5">Persönlichkeit & Expertise</label>
                <input
                  type="text"
                  value={localC.persona}
                  onChange={(e) => setLocalC({ ...localC, persona: e.target.value })}
                  placeholder="z.B. KI-Ethikerin, Sicherheitsforscherin und Beraterin für ethische Standards"
                  className="w-full bg-black/50 border border-white/15 focus:border-purple-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                />
              </div>

              {/* Stance */}
              <div>
                <label className="text-xs font-bold text-purple-400 block mb-1.5">Standpunkt / Perspektive von Gast C</label>
                <textarea
                  rows={2}
                  value={localC.stance || ""}
                  onChange={(e) => setLocalC({ ...localC, stance: e.target.value })}
                  placeholder="Welche unabhängige dritte Haltung vertritt dieser Gast?"
                  className="w-full bg-black/50 border border-white/15 focus:border-purple-400 rounded-xl p-3 text-xs text-white placeholder:text-white/30 focus:outline-none"
                />
              </div>

              {/* System Prompt Override */}
              <div>
                <label className="text-xs font-bold text-amber-300 block mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  System-Prompt & Verhaltens-Regeln für Gast C
                </label>
                <textarea
                  rows={3}
                  value={localC.systemPrompt || ""}
                  onChange={(e) => setLocalC({ ...localC, systemPrompt: e.target.value })}
                  placeholder="z.B. Greife beide Diskussionspartner an und weise auf ethische Lücken hin..."
                  className="w-full bg-black/50 border border-amber-400/30 focus:border-amber-400 rounded-xl p-3 text-xs text-white placeholder:text-white/30 focus:outline-none font-mono"
                />
              </div>
            </div>
          )}

          {/* TAB PRODUCER: ANRUFER & REGIE TTS */}
          {activeTab === 'PRODUCER' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs">
                <span className="font-bold block mb-0.5">📞 Benutzer-Sprachausgabe (Live Anrufer / Regie Mikrofon)</span>
                Wenn du im Studio Text schreibst und auf "Als Live-Anrufer sprechen" klickst, wird deine Nachricht mit dieser Gemini TTS-Stimme vertont und live ins Studio übertragen!
              </div>

              <div>
                <label className="text-xs font-bold text-white/70 block mb-1.5">Anrufer / Regie Display-Name</label>
                <input
                  type="text"
                  value={localProdName}
                  onChange={(e) => setLocalProdName(e.target.value)}
                  placeholder="z.B. Live-Anrufer aus Hamburg / Regie"
                  className="w-full bg-black/50 border border-white/15 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-white/70 block mb-1.5 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                  Gemini TTS Stimme für deinen Anruf
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {AVAILABLE_GERMAN_STUDIO_VOICES.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setLocalProdVoice(v.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${localProdVoice === v.id ? 'bg-amber-400/20 border-amber-400 text-white shadow-md' : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white hover:bg-white/[0.06]'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-xs text-white">{v.label}</span>
                        {localProdVoice === v.id && <Check className="w-3.5 h-3.5 text-amber-400" />}
                      </div>
                      <p className="text-[10px] text-white/50 mt-0.5 truncate">{v.gender}</p>
                      <p className="text-[9px] text-white/30 truncate">{v.name}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB ENGINE: KI-MODELL & PARAMETER */}
          {activeTab === 'ENGINE' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-white/70 block mb-2">
                  Google Gemini Modell für Dialog-Synthese (Text & Argumentation)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {AVAILABLE_TEXT_MODELS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setLocalModel(m.id)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${localModel === m.id ? 'bg-white/15 border-white text-white shadow-lg' : 'bg-white/[0.02] border-white/10 text-white/60 hover:text-white hover:bg-white/[0.05]'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-white">{m.name}</span>
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-white/10 text-white/80 font-bold">
                          {m.badge}
                        </span>
                      </div>
                      <p className="text-[10px] text-white/50 mt-1 leading-snug">{m.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Temperature Slider */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-white/80 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    Debatten-Schärfe & Kreativität (Temperature)
                  </span>
                  <span className="font-mono text-amber-400">{localTemp}</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="1.0"
                  step="0.05"
                  value={localTemp}
                  onChange={(e) => setLocalTemp(parseFloat(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="flex justify-between text-[9px] font-mono text-white/40">
                  <span>0.5 (Streng sachlich)</span>
                  <span>0.85 (Lebendig)</span>
                  <span>1.0 (Maximale Schärfe & Spontanität)</span>
                </div>
              </div>

              {/* Ping-Pong Pause */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-white/80">Reaktionszeit zwischen Kontern (Ping-Pong Pause)</span>
                  <span className="font-mono text-blue-400">{localPause} ms</span>
                </div>
                <input
                  type="range"
                  min="100"
                  max="2000"
                  step="50"
                  value={localPause}
                  onChange={(e) => setLocalPause(parseInt(e.target.value, 10))}
                  className="w-full accent-blue-400 cursor-pointer"
                />
                <div className="flex justify-between text-[9px] font-mono text-white/40">
                  <span>100ms (Ultra-Rapid)</span>
                  <span>400ms (Standard Ping-Pong)</span>
                  <span>2000ms (Bedacht)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between bg-black/40 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Standardwerte wiederherstellen</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-white/70 hover:text-white cursor-pointer transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSaveAndApply}
              className="px-5 py-2 rounded-xl text-xs font-extrabold bg-amber-400 hover:bg-amber-300 text-black shadow-lg cursor-pointer transition-all active:scale-95 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Einstellungen Speichern & Anwenden</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
