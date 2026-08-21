import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bot, Sparkles, Mic, Sliders, X, Check, Volume2, ShieldCheck, Zap, Cpu, 
  VolumeX, Play, RotateCcw, Radio, Gauge, Music, Headphones
} from 'lucide-react';
import { GeminiModelOption, GeminiVoiceOption, RadioAgentProfile } from '../types';

interface AgentSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  hostVoice: string;
  onSelectHostVoice: (voice: string) => void;
  hostPitch?: number;
  onSelectHostPitch?: (pitch: number) => void;
  hostSpeed?: number;
  onSelectHostSpeed?: (speed: number) => void;
  callerVoice: string;
  onSelectCallerVoice: (voice: string) => void;
  callerPitch?: number;
  onSelectCallerPitch?: (pitch: number) => void;
  callerSpeed?: number;
  onSelectCallerSpeed?: (speed: number) => void;
  hostPersona: string;
  onChangeHostPersona: (persona: string) => void;
  callerPersona: string;
  onChangeCallerPersona: (persona: string) => void;
  customInstructions: string;
  onChangeCustomInstructions: (inst: string) => void;
  onApplyProfile: (profile: RadioAgentProfile) => void;
  isAutoGenerating: boolean;
  onAutoGenerateProfile: () => void;
}

export const AVAILABLE_FREE_MODELS: GeminiModelOption[] = [
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash Lite',
    description: 'Blitzschnell für rasante Ideenfindung, Spontanität & ultra-niedrige Antwortlatenz (0 € Kosten)',
    badge: '100% Free Lite',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-3.1-flash-lite',
    name: 'Gemini 3.1 Flash Lite',
    description: 'Hoher Durchsatz für schnelle Textgenerierung, Echtzeit-Prompt-Verarbeitung & 0 € Budget',
    badge: '100% Free Lite',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-3.7-flash',
    name: 'Gemini 3.7 Flash',
    description: 'Modernstes Flaggschiff: Höchste Kreativität, multimodales Reasoning & komplexe Show-Skripte',
    badge: '100% Free Flagship',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-flash-latest',
    name: 'Gemini Flash (Latest)',
    description: 'Verweist automatisch auf die jeweils aktuellste stabile Flash-Version von Google DeepMind',
    badge: '100% Free Latest',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-flash-lite-latest',
    name: 'Gemini Flash Lite (Latest)',
    description: 'Alias für das neueste leichtgewichtige Flash-Lite Modell',
    badge: '100% Free Lite',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-3.6-flash',
    name: 'Gemini 3.6 Flash',
    description: 'Ausbalanciertes Allround-Modell für abwechslungsreiche Dialoge & Szenen',
    badge: '100% Free Flash',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-3.5-flash',
    name: 'Gemini 3.5 Flash',
    description: 'Solides Arbeitspferd für strukturierte Radio-Gliederungen und Skripte',
    badge: '100% Free Flash',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    description: 'Bewährtes Modell mit großem 1M-Kontextfenster für lange Radiosendungen',
    badge: '100% Free Standard',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-2.5-flash-lite',
    name: 'Gemini 2.5 Flash Lite',
    description: 'Kompaktes Modell mit minimalem Ressourcenbedarf',
    badge: '100% Free Lite',
    isFree: true,
    category: 'text'
  }
];

export const AVAILABLE_TEXT_MODELS: GeminiModelOption[] = [
  {
    id: 'gemini-3.7-flash',
    name: 'Gemini 3.7 Flash',
    description: 'Modernstes Flaggschiff: Höchste Kreativität, multimodales Reasoning & komplexe Show-Skripte',
    badge: 'Empfohlen (Free)',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-flash-latest',
    name: 'Gemini Flash (Latest)',
    description: 'Verweist automatisch auf die jeweils aktuellste stabile Flash-Version von Google DeepMind',
    badge: 'Latest (Free)',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash Lite',
    description: 'Blitzschnell für rasante Ideenfindung, Spontanität & ultra-niedrige Antwortlatenz',
    badge: 'Fast & Lite (Free)',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-flash-lite-latest',
    name: 'Gemini Flash Lite (Latest)',
    description: 'Alias für das neueste leichtgewichtige Flash-Lite Modell',
    badge: 'Lite (Free)',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-3.1-flash-lite',
    name: 'Gemini 3.1 Flash Lite',
    description: 'Hoher Durchsatz für schnelle Textgenerierung und Echtzeit-Prompt-Verarbeitung',
    badge: 'Lite (Free)',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-3.6-flash',
    name: 'Gemini 3.6 Flash',
    description: 'Ausbalanciertes Allround-Modell für abwechslungsreiche Dialoge & Szenen',
    badge: 'Flash (Free)',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-3.5-flash',
    name: 'Gemini 3.5 Flash',
    description: 'Solides Arbeitspferd für strukturierte Radio-Gliederungen und Skripte',
    badge: 'Flash (Free)',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    description: 'Bewährtes Modell mit großem 1M-Kontextfenster für lange Radiosendungen',
    badge: 'Standard (Free)',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-2.5-flash-lite',
    name: 'Gemini 2.5 Flash Lite',
    description: 'Kompaktes Modell mit minimalem Ressourcenbedarf',
    badge: 'Lite (Free)',
    isFree: true,
    category: 'text'
  },
  {
    id: 'gemini-3.1-pro-preview',
    name: 'Gemini 3.1 Pro Preview',
    description: 'Maximale Denktiefe & komplexe philosophische Abhandlungen für Experten-Talks',
    badge: 'Pro Tier',
    isFree: false,
    category: 'text'
  },
  {
    id: 'gemini-pro-latest',
    name: 'Gemini Pro (Latest)',
    description: 'Aktuellste Pro-Version für anspruchsvollste Redaktionsinhalte',
    badge: 'Pro Tier',
    isFree: false,
    category: 'text'
  }
];

export const AVAILABLE_VOICE_MODELS: GeminiModelOption[] = [
  {
    id: 'gemini-3.1-flash-tts-preview',
    name: 'Gemini 3.1 Flash TTS Preview',
    description: 'Standard TTS: Expressive Betonung, Emotionen & lebendige Studio-Intonation',
    badge: 'TTS Standard (Free)',
    isFree: true,
    category: 'voice'
  },
  {
    id: 'gemini-2.5-flash-preview-tts',
    name: 'Gemini 2.5 Flash Preview TTS',
    description: 'Preis-performante Sprachsynthese mit extrem niedriger Latenz für On-Air Sendungen',
    badge: 'Fast TTS (Free)',
    isFree: true,
    category: 'voice'
  },
  {
    id: 'gemini-2.5-pro-preview-tts',
    name: 'Gemini 2.5 Pro Preview TTS',
    description: 'High-Fidelity Studio-Qualität für professionelle Audio-Produktionen',
    badge: 'Studio Pro TTS',
    isFree: false,
    category: 'voice'
  },
  {
    id: 'gemini-3.1-flash-live-preview',
    name: 'Gemini 3.1 Flash Live Preview',
    description: 'Real-time Audio-zu-Audio Live-Stream für direkte interaktive Debatten',
    badge: 'Live Audio (Free)',
    isFree: true,
    category: 'live'
  },
  {
    id: 'gemini-3.5-live-translate-preview',
    name: 'Gemini 3.5 Live Translate Preview',
    description: 'Echtzeit-Sprachübersetzung für multilinguale Studiosendungen',
    badge: 'Live Translate (Free)',
    isFree: true,
    category: 'live'
  }
];

export const AVAILABLE_MODELS: GeminiModelOption[] = [
  ...AVAILABLE_TEXT_MODELS,
  ...AVAILABLE_VOICE_MODELS
];

export const AVAILABLE_GERMAN_STUDIO_VOICES: GeminiVoiceOption[] = [
  {
    id: 'Achernar',
    label: 'Achernar',
    name: 'Achernar Voice',
    gender: 'Neutral',
    style: 'Current, Soft, Higher pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Achernar voice.',
    tone: 'Current, Soft, Higher pitch'
  },
  {
    id: 'Achird',
    label: 'Achird',
    name: 'Achird Voice',
    gender: 'Neutral',
    style: 'Friendly, Lower middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Achird voice.',
    tone: 'Friendly, Lower middle pitch'
  },
  {
    id: 'Algenib',
    label: 'Algenib',
    name: 'Algenib Voice',
    gender: 'Neutral',
    style: 'Gravelly, Lower pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Algenib voice.',
    tone: 'Gravelly, Lower pitch'
  },
  {
    id: 'Algieba',
    label: 'Algieba',
    name: 'Algieba Voice',
    gender: 'Neutral',
    style: 'Smooth, Lower pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Algieba voice.',
    tone: 'Smooth, Lower pitch'
  },
  {
    id: 'Alnilam',
    label: 'Alnilam',
    name: 'Alnilam Voice',
    gender: 'Neutral',
    style: 'Firm, Lower middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Alnilam voice.',
    tone: 'Firm, Lower middle pitch'
  },
  {
    id: 'Aoede',
    label: 'Aoede',
    name: 'Aoede Voice',
    gender: 'Neutral',
    style: 'Breezy, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Aoede voice.',
    tone: 'Breezy, Middle pitch'
  },
  {
    id: 'Autonoe',
    label: 'Autonoe',
    name: 'Autonoe Voice',
    gender: 'Neutral',
    style: 'Bright, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Autonoe voice.',
    tone: 'Bright, Middle pitch'
  },
  {
    id: 'Callirrhoe',
    label: 'Callirrhoe',
    name: 'Callirrhoe Voice',
    gender: 'Neutral',
    style: 'Easy-going, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Callirrhoe voice.',
    tone: 'Easy-going, Middle pitch'
  },
  {
    id: 'Charon',
    label: 'Charon',
    name: 'Charon Voice',
    gender: 'Neutral',
    style: 'Informative, Lower pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Charon voice.',
    tone: 'Informative, Lower pitch'
  },
  {
    id: 'Despina',
    label: 'Despina',
    name: 'Despina Voice',
    gender: 'Neutral',
    style: 'Smooth, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Despina voice.',
    tone: 'Smooth, Middle pitch'
  },
  {
    id: 'Enceladus',
    label: 'Enceladus',
    name: 'Enceladus Voice',
    gender: 'Neutral',
    style: 'Breathy, Lower pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Enceladus voice.',
    tone: 'Breathy, Lower pitch'
  },
  {
    id: 'Erinome',
    label: 'Erinome',
    name: 'Erinome Voice',
    gender: 'Neutral',
    style: 'Clear, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Erinome voice.',
    tone: 'Clear, Middle pitch'
  },
  {
    id: 'Fenrir',
    label: 'Fenrir',
    name: 'Fenrir Voice',
    gender: 'Neutral',
    style: 'Excitable, Lower middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Fenrir voice.',
    tone: 'Excitable, Lower middle pitch'
  },
  {
    id: 'Gacrux',
    label: 'Gacrux',
    name: 'Gacrux Voice',
    gender: 'Neutral',
    style: 'Mature, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Gacrux voice.',
    tone: 'Mature, Middle pitch'
  },
  {
    id: 'Iapetus',
    label: 'Iapetus',
    name: 'Iapetus Voice',
    gender: 'Neutral',
    style: 'Clear, Lower middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Iapetus voice.',
    tone: 'Clear, Lower middle pitch'
  },
  {
    id: 'Kore',
    label: 'Kore',
    name: 'Kore Voice',
    gender: 'Neutral',
    style: 'Firm, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Kore voice.',
    tone: 'Firm, Middle pitch'
  },
  {
    id: 'Laomedeia',
    label: 'Laomedeia',
    name: 'Laomedeia Voice',
    gender: 'Neutral',
    style: 'Upbeat, Higher pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Laomedeia voice.',
    tone: 'Upbeat, Higher pitch'
  },
  {
    id: 'Leda',
    label: 'Leda',
    name: 'Leda Voice',
    gender: 'Neutral',
    style: 'Youthful, Higher pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Leda voice.',
    tone: 'Youthful, Higher pitch'
  },
  {
    id: 'Orus',
    label: 'Orus',
    name: 'Orus Voice',
    gender: 'Neutral',
    style: 'Firm, Lower middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Orus voice.',
    tone: 'Firm, Lower middle pitch'
  },
  {
    id: 'Puck',
    label: 'Puck',
    name: 'Puck Voice',
    gender: 'Neutral',
    style: 'Upbeat, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Puck voice.',
    tone: 'Upbeat, Middle pitch'
  },
  {
    id: 'Pulcherrima',
    label: 'Pulcherrima',
    name: 'Pulcherrima Voice',
    gender: 'Neutral',
    style: 'Forward, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Pulcherrima voice.',
    tone: 'Forward, Middle pitch'
  },
  {
    id: 'Rasalgethi',
    label: 'Rasalgethi',
    name: 'Rasalgethi Voice',
    gender: 'Neutral',
    style: 'Informative, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Rasalgethi voice.',
    tone: 'Informative, Middle pitch'
  },
  {
    id: 'Sadachbia',
    label: 'Sadachbia',
    name: 'Sadachbia Voice',
    gender: 'Neutral',
    style: 'Lively, Lower pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Sadachbia voice.',
    tone: 'Lively, Lower pitch'
  },
  {
    id: 'Sadaltager',
    label: 'Sadaltager',
    name: 'Sadaltager Voice',
    gender: 'Neutral',
    style: 'Knowledgeable, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Sadaltager voice.',
    tone: 'Knowledgeable, Middle pitch'
  },
  {
    id: 'Schedar',
    label: 'Schedar',
    name: 'Schedar Voice',
    gender: 'Neutral',
    style: 'Even, Lower middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Schedar voice.',
    tone: 'Even, Lower middle pitch'
  },
  {
    id: 'Sulafat',
    label: 'Sulafat',
    name: 'Sulafat Voice',
    gender: 'Neutral',
    style: 'Warm, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Sulafat voice.',
    tone: 'Warm, Middle pitch'
  },
  {
    id: 'Umbriel',
    label: 'Umbriel',
    name: 'Umbriel Voice',
    gender: 'Neutral',
    style: 'Easy-going, Lower middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Umbriel voice.',
    tone: 'Easy-going, Lower middle pitch'
  },
  {
    id: 'Vindemiatrix',
    label: 'Vindemiatrix',
    name: 'Vindemiatrix Voice',
    gender: 'Neutral',
    style: 'Gentle, Middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Vindemiatrix voice.',
    tone: 'Gentle, Middle pitch'
  },
  {
    id: 'Zephyr',
    label: 'Zephyr',
    name: 'Zephyr Voice',
    gender: 'Neutral',
    style: 'Bright, Higher pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Zephyr voice.',
    tone: 'Bright, Higher pitch'
  },
  {
    id: 'Zubenelgenubi',
    label: 'Zubenelgenubi',
    name: 'Zubenelgenubi Voice',
    gender: 'Neutral',
    style: 'Casual, Lower middle pitch',
    language: 'English',
    isGermanStudio: false,
    sampleText: 'Hello, this is a sample text for the Zubenelgenubi voice.',
    tone: 'Casual, Lower middle pitch'
  }
];

export function AgentSettingsModal({
  isOpen,
  onClose,
  selectedModel,
  onSelectModel,
  hostVoice,
  onSelectHostVoice,
  hostPitch = 1.0,
  onSelectHostPitch,
  hostSpeed = 1.0,
  onSelectHostSpeed,
  callerVoice,
  onSelectCallerVoice,
  callerPitch = 1.0,
  onSelectCallerPitch,
  callerSpeed = 1.0,
  onSelectCallerSpeed,
  hostPersona,
  onChangeHostPersona,
  callerPersona,
  onChangeCallerPersona,
  customInstructions,
  onChangeCustomInstructions,
  onApplyProfile,
  isAutoGenerating,
  onAutoGenerateProfile
}: AgentSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'models' | 'voices' | 'tuning' | 'personas' | 'presets'>('voices');
  const [modelCategoryFilter, setModelCategoryFilter] = useState<'free' | 'text' | 'voice' | 'all'>('free');
  const [useFreeTierOnly, setUseFreeTierOnly] = useState<boolean>(true);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);

  // When useFreeTierOnly toggle changes, auto-switch to a free model if current is paid
  const handleToggleFreeTier = (enabled: boolean) => {
    setUseFreeTierOnly(enabled);
    if (enabled) {
      setModelCategoryFilter('free');
      if (!AVAILABLE_FREE_MODELS.some(m => m.id === selectedModel)) {
        onSelectModel('gemini-3.5-flash-lite');
      }
    }
  };

  // Stop any speaking audio on unmount/close
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isOpen]);

  const handlePreviewVoice = (voiceId: string, customText?: string, pitch: number = 1.0, rate: number = 1.0) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    window.speechSynthesis.cancel();
    setPlayingVoiceId(voiceId);

    const voiceData = AVAILABLE_GERMAN_STUDIO_VOICES.find(v => v.id === voiceId);
    const textToSpeak = customText || voiceData?.sampleText || "Hallo, dies ist eine Test-Sprachausgabe für Echo Radio.";

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'de-DE';
    utterance.pitch = Math.max(0.5, Math.min(2.0, pitch));
    utterance.rate = Math.max(0.5, Math.min(2.0, rate));

    const voices = window.speechSynthesis.getVoices();
    const deVoices = voices.filter(v => v.lang.startsWith('de'));
    if (deVoices.length > 0) {
      const isFemale = ['Kore', 'Zephyr', 'Aoede', 'Leda'].includes(voiceId);
      const matched = deVoices.find(v => 
        isFemale 
          ? (v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('hedda') || v.name.toLowerCase().includes('marlene') || v.name.toLowerCase().includes('katja') || v.name.toLowerCase().includes('anna'))
          : (v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('stefan') || v.name.toLowerCase().includes('hans') || v.name.toLowerCase().includes('markus') || v.name.toLowerCase().includes('martin'))
      );
      utterance.voice = matched || deVoices[0];
    }

    utterance.onend = () => {
      setPlayingVoiceId(null);
    };

    utterance.onerror = () => {
      setPlayingVoiceId(null);
    };

    window.speechSynthesis.speak(utterance);
  };

  const handleStopPreview = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingVoiceId(null);
  };

  if (!isOpen) return null;

  const currentHostVoiceData = AVAILABLE_GERMAN_STUDIO_VOICES.find(v => v.id === hostVoice) || AVAILABLE_GERMAN_STUDIO_VOICES[0];
  const currentCallerVoiceData = AVAILABLE_GERMAN_STUDIO_VOICES.find(v => v.id === callerVoice) || AVAILABLE_GERMAN_STUDIO_VOICES[1];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-2xl animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-[#0c0c0c] border border-white/15 rounded-3xl max-w-4xl w-full overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.9)] flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-io-blue/15 border border-io-blue/30 flex items-center justify-center text-io-blue shadow-inner">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm md:text-base font-black text-white uppercase tracking-wider">
                  KI-Studio & Stimmen-Regie
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-io-green/20 text-io-green border border-io-green/30">
                  Real German Studio TTS
                </span>
              </div>
              <p className="text-[11px] text-white/50">
                Wähle deutsche Studio-Sprecher, Gemini Modelle und passe Tonhöhe & Sprechtempo individuell an
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              handleStopPreview();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/10 px-4 sm:px-6 bg-black/40 gap-1 sm:gap-2 overflow-x-auto terminal-scrollbar">
          <button
            onClick={() => setActiveTab('voices')}
            className={`py-3 px-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'voices'
                ? 'border-io-green text-io-green'
                : 'border-transparent text-white/50 hover:text-white'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>Deutsche Stimmen</span>
          </button>

          <button
            onClick={() => setActiveTab('tuning')}
            className={`py-3 px-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'tuning'
                ? 'border-io-yellow text-io-yellow'
                : 'border-transparent text-white/50 hover:text-white'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>Pitch & Tempo (Regie)</span>
          </button>

          <button
            onClick={() => setActiveTab('models')}
            className={`py-3 px-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'models'
                ? 'border-io-blue text-io-blue'
                : 'border-transparent text-white/50 hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Gemini Modelle</span>
          </button>

          <button
            onClick={() => setActiveTab('personas')}
            className={`py-3 px-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'personas'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-white/50 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Charaktere</span>
          </button>

          <button
            onClick={() => setActiveTab('presets')}
            className={`py-3 px-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'presets'
                ? 'border-pink-400 text-pink-400'
                : 'border-transparent text-white/50 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Presets & Zauberstab</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 terminal-scrollbar">
          
          {/* TAB: VOICES */}
          {activeTab === 'voices' && (
            <div className="space-y-6">
              {/* Host Voice Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-io-blue uppercase tracking-wider">
                    <Mic className="w-4 h-4" />
                    <span>Hauptmoderator (Sprecher 1 / Host)</span>
                  </div>
                  <span className="text-[10px] text-white/40 font-mono">
                    Aktiv: <strong className="text-white">{currentHostVoiceData.label}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {AVAILABLE_GERMAN_STUDIO_VOICES.map((v) => {
                    const isSelected = hostVoice === v.id;
                    const isPlaying = playingVoiceId === `host-${v.id}`;
                    return (
                      <div
                        key={`host-voice-${v.id}`}
                        onClick={() => onSelectHostVoice(v.id)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative group flex flex-col justify-between ${
                          isSelected
                            ? 'bg-io-blue/15 border-io-blue shadow-[0_0_15px_rgba(66,133,244,0.2)] scale-[1.01]'
                            : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07] hover:border-white/20'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-extrabold text-xs text-white group-hover:text-io-blue transition-colors">
                              {v.label}
                            </span>
                            {isSelected ? (
                              <div className="w-4 h-4 rounded-full bg-io-blue text-white flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </div>
                            ) : (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-white/40 font-mono">
                                de-DE
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-bold text-white/80">{v.name}</div>
                          <div className="text-[10px] text-white/50 mb-2">{v.gender}</div>
                          <div className="text-[9px] text-white/40 italic leading-snug line-clamp-2 mb-3">
                            "{v.style}"
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isPlaying) {
                                handleStopPreview();
                              } else {
                                handlePreviewVoice(`host-${v.id}`, v.sampleText, hostPitch, hostSpeed);
                              }
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                              isPlaying
                                ? 'bg-io-blue text-white shadow-md animate-pulse'
                                : 'bg-white/10 text-white/80 hover:bg-io-blue/20 hover:text-io-blue'
                            }`}
                          >
                            {isPlaying ? (
                              <>
                                <VolumeX className="w-2.5 h-2.5" />
                                <span>Stopp</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-2.5 h-2.5 fill-current" />
                                <span>Hörprobe</span>
                              </>
                            )}
                          </button>

                          <span className="text-[8px] text-white/30 font-mono uppercase">Studio AI</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Caller Voice Section */}
              <div className="space-y-3 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-io-green uppercase tracking-wider">
                    <Volume2 className="w-4 h-4" />
                    <span>Gast / Anrufer (Sprecher 2 / Caller)</span>
                  </div>
                  <span className="text-[10px] text-white/40 font-mono">
                    Aktiv: <strong className="text-white">{currentCallerVoiceData.label}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {AVAILABLE_GERMAN_STUDIO_VOICES.map((v) => {
                    const isSelected = callerVoice === v.id;
                    const isPlaying = playingVoiceId === `caller-${v.id}`;
                    return (
                      <div
                        key={`caller-voice-${v.id}`}
                        onClick={() => onSelectCallerVoice(v.id)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative group flex flex-col justify-between ${
                          isSelected
                            ? 'bg-io-green/15 border-io-green shadow-[0_0_15px_rgba(52,168,83,0.2)] scale-[1.01]'
                            : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07] hover:border-white/20'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-extrabold text-xs text-white group-hover:text-io-green transition-colors">
                              {v.label}
                            </span>
                            {isSelected ? (
                              <div className="w-4 h-4 rounded-full bg-io-green text-white flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </div>
                            ) : (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-white/40 font-mono">
                                de-DE
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-bold text-white/80">{v.name}</div>
                          <div className="text-[10px] text-white/50 mb-2">{v.gender}</div>
                          <div className="text-[9px] text-white/40 italic leading-snug line-clamp-2 mb-3">
                            "{v.style}"
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isPlaying) {
                                handleStopPreview();
                              } else {
                                handlePreviewVoice(`caller-${v.id}`, v.sampleText, callerPitch, callerSpeed);
                              }
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                              isPlaying
                                ? 'bg-io-green text-white shadow-md animate-pulse'
                                : 'bg-white/10 text-white/80 hover:bg-io-green/20 hover:text-io-green'
                            }`}
                          >
                            {isPlaying ? (
                              <>
                                <VolumeX className="w-2.5 h-2.5" />
                                <span>Stopp</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-2.5 h-2.5 fill-current" />
                                <span>Hörprobe</span>
                              </>
                            )}
                          </button>

                          <span className="text-[8px] text-white/30 font-mono uppercase">Studio AI</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB: TUNING (PITCH & SPEED ADJUSTMENT) */}
          {activeTab === 'tuning' && (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-orange-500/10 border border-yellow-500/20 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-yellow-400 font-extrabold text-xs uppercase tracking-wider">
                    <Gauge className="w-4 h-4" />
                    <span>Akustische Feinabstimmung & Tonregie</span>
                  </div>
                  <p className="text-xs text-white/70">
                    Modifiziere Tonhöhe (Pitch) und Sprechgeschwindigkeit (Tempo) für jede Figur getrennt. Klicke auf "Live-Test", um das Ergebnis sofort anzuhören.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (onSelectHostPitch) onSelectHostPitch(1.0);
                      if (onSelectHostSpeed) onSelectHostSpeed(1.0);
                      if (onSelectCallerPitch) onSelectCallerPitch(1.0);
                      if (onSelectCallerSpeed) onSelectCallerSpeed(1.0);
                    }}
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Standard (1.0x)</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Host Voice Parameter Box */}
                <div className="p-5 rounded-2xl bg-white/[0.03] border border-io-blue/30 space-y-5 shadow-lg relative">
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-io-blue" />
                      <span className="font-extrabold text-sm text-white">
                        Hauptmoderator: {currentHostVoiceData.label}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-io-blue font-bold px-2 py-0.5 rounded bg-io-blue/10 border border-io-blue/20">
                      Sprecher 1
                    </span>
                  </div>

                  {/* Pitch Slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white/80 flex items-center gap-1.5">
                        <Music className="w-3.5 h-3.5 text-io-blue" />
                        <span>Tonhöhe (Pitch):</span>
                      </span>
                      <span className="font-mono font-bold text-io-blue bg-black/40 px-2 py-0.5 rounded border border-white/5">
                        {hostPitch.toFixed(2)}x {hostPitch === 1.0 ? '(Neutral)' : hostPitch > 1.0 ? '(Höher)' : '(Tiefer)'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.70"
                      max="1.30"
                      step="0.05"
                      value={hostPitch}
                      onChange={(e) => onSelectHostPitch && onSelectHostPitch(parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-io-blue"
                    />
                    <div className="flex justify-between text-[9px] font-mono text-white/30">
                      <span>0.70x (Sonor / Tief)</span>
                      <span>1.0x (Original)</span>
                      <span>1.30x (Hell / Hoch)</span>
                    </div>
                  </div>

                  {/* Speed Slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white/80 flex items-center gap-1.5">
                        <Gauge className="w-3.5 h-3.5 text-io-blue" />
                        <span>Sprechtempo (Speed):</span>
                      </span>
                      <span className="font-mono font-bold text-io-blue bg-black/40 px-2 py-0.5 rounded border border-white/5">
                        {hostSpeed.toFixed(2)}x {hostSpeed === 1.0 ? '(Normal)' : hostSpeed > 1.0 ? '(Schnell)' : '(Ruhig)'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.75"
                      max="1.40"
                      step="0.05"
                      value={hostSpeed}
                      onChange={(e) => onSelectHostSpeed && onSelectHostSpeed(parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-io-blue"
                    />
                    <div className="flex justify-between text-[9px] font-mono text-white/30">
                      <span>0.75x (Gemächlich)</span>
                      <span>1.0x (Studio)</span>
                      <span>1.40x (Aufgeregt)</span>
                    </div>
                  </div>

                  {/* Test Button */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => handlePreviewVoice('host-tuning', currentHostVoiceData.sampleText, hostPitch, hostSpeed)}
                      className="w-full py-2.5 rounded-xl bg-io-blue/20 hover:bg-io-blue/30 border border-io-blue/40 text-io-blue hover:text-white font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 shadow-sm"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Host Stimme mit diesen Werten testen</span>
                    </button>
                  </div>
                </div>

                {/* Caller Voice Parameter Box */}
                <div className="p-5 rounded-2xl bg-white/[0.03] border border-io-green/30 space-y-5 shadow-lg relative">
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-io-green" />
                      <span className="font-extrabold text-sm text-white">
                        Gast / Anrufer: {currentCallerVoiceData.label}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-io-green font-bold px-2 py-0.5 rounded bg-io-green/10 border border-io-green/20">
                      Sprecher 2
                    </span>
                  </div>

                  {/* Pitch Slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white/80 flex items-center gap-1.5">
                        <Music className="w-3.5 h-3.5 text-io-green" />
                        <span>Tonhöhe (Pitch):</span>
                      </span>
                      <span className="font-mono font-bold text-io-green bg-black/40 px-2 py-0.5 rounded border border-white/5">
                        {callerPitch.toFixed(2)}x {callerPitch === 1.0 ? '(Neutral)' : callerPitch > 1.0 ? '(Höher)' : '(Tiefer)'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.70"
                      max="1.30"
                      step="0.05"
                      value={callerPitch}
                      onChange={(e) => onSelectCallerPitch && onSelectCallerPitch(parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-io-green"
                    />
                    <div className="flex justify-between text-[9px] font-mono text-white/30">
                      <span>0.70x (Sonor / Tief)</span>
                      <span>1.0x (Original)</span>
                      <span>1.30x (Hell / Hoch)</span>
                    </div>
                  </div>

                  {/* Speed Slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white/80 flex items-center gap-1.5">
                        <Gauge className="w-3.5 h-3.5 text-io-green" />
                        <span>Sprechtempo (Speed):</span>
                      </span>
                      <span className="font-mono font-bold text-io-green bg-black/40 px-2 py-0.5 rounded border border-white/5">
                        {callerSpeed.toFixed(2)}x {callerSpeed === 1.0 ? '(Normal)' : callerSpeed > 1.0 ? '(Schnell)' : '(Ruhig)'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.75"
                      max="1.40"
                      step="0.05"
                      value={callerSpeed}
                      onChange={(e) => onSelectCallerSpeed && onSelectCallerSpeed(parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-io-green"
                    />
                    <div className="flex justify-between text-[9px] font-mono text-white/30">
                      <span>0.75x (Gemächlich)</span>
                      <span>1.0x (Studio)</span>
                      <span>1.40x (Aufgeregt)</span>
                    </div>
                  </div>

                  {/* Test Button */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => handlePreviewVoice('caller-tuning', currentCallerVoiceData.sampleText, callerPitch, callerSpeed)}
                      className="w-full py-2.5 rounded-xl bg-io-green/20 hover:bg-io-green/30 border border-io-green/40 text-io-green hover:text-white font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 shadow-sm"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Gast Stimme mit diesen Werten testen</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: MODELS */}
          {activeTab === 'models' && (
            <div className="space-y-4">
              {/* Header with Title & Free Tier Master Toggle */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-io-blue" />
                    <span>Gemini KI-Modelle & Engine-Auswahl</span>
                  </h3>
                  <p className="text-[11px] text-white/50">
                    Wähle dein bevorzugtes Modell für Textgenerierung, Ideenfindung & Skripte oder aktiviere den 100% Free Tier Modus.
                  </p>
                </div>

                {/* Master 'Use Free Tier' Toggle */}
                <div className="flex items-center gap-3 bg-black/60 border border-emerald-500/30 px-3.5 py-2 rounded-2xl shrink-0 shadow-lg shadow-emerald-950/20">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${useFreeTierOnly ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-white/20'}`} />
                    <div>
                      <span className="text-xs font-black text-white block">Use Free Tier</span>
                      <span className="text-[9px] text-emerald-400 font-mono font-bold block">0 € API-Kosten</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleFreeTier(!useFreeTierOnly)}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                      useFreeTierOnly ? 'bg-emerald-500 justify-end' : 'bg-white/20 justify-start'
                    }`}
                    title={useFreeTierOnly ? 'Free Tier aktiv: Filtert auf 100% kostenlose Modelle' : 'Alle Modelle inkl. Paid Pro anzeigen'}
                  >
                    <motion.div
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className="bg-white w-4 h-4 rounded-full shadow-md"
                    />
                  </button>
                </div>
              </div>

              {/* Sub-Filter Tabs */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-white/50 font-mono">
                  {useFreeTierOnly ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Free Tier aktiviert: Filtert & hebt kostengünstige Modelle hervor
                    </span>
                  ) : (
                    <span>Alle Gemini-Modelle verfügbar</span>
                  )}
                </span>

                {/* Filter Pills */}
                <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setModelCategoryFilter('free');
                      setUseFreeTierOnly(true);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                      modelCategoryFilter === 'free'
                        ? 'bg-emerald-500 text-black font-black shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                        : 'text-emerald-400 hover:text-white'
                    }`}
                  >
                    <span>🟢 Free Models</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-black/20 font-mono">
                      {AVAILABLE_FREE_MODELS.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModelCategoryFilter('text');
                      setUseFreeTierOnly(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      modelCategoryFilter === 'text'
                        ? 'bg-io-blue text-white shadow-sm'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    💡 Text ({AVAILABLE_TEXT_MODELS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModelCategoryFilter('voice');
                      setUseFreeTierOnly(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      modelCategoryFilter === 'voice'
                        ? 'bg-io-green text-black font-extrabold shadow-sm'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    🎙️ Voice ({AVAILABLE_VOICE_MODELS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModelCategoryFilter('all');
                      setUseFreeTierOnly(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      modelCategoryFilter === 'all'
                        ? 'bg-white/20 text-white shadow-sm'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    Alle ({AVAILABLE_MODELS.length})
                  </button>
                </div>
              </div>

              {/* Dedicated Free Models Spotlight Banner */}
              <div className={`p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-emerald-900/20 to-teal-950/30 border text-white space-y-3 shadow-inner transition-all ${
                useFreeTierOnly ? 'border-emerald-500/50 ring-1 ring-emerald-500/30' : 'border-emerald-500/20'
              }`}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-2">
                        <span>100% Kostenlose Modelle (Free Tier - 0 €)</span>
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold">
                          0€ Kosten-Garantie
                        </span>
                      </h4>
                      <p className="text-[11px] text-white/70">
                        Diese Modelle verursachen im Google AI Studio Free Tier <strong>keinerlei API-Kosten</strong>.
                      </p>
                    </div>
                  </div>

                  {/* Active selection status badge */}
                  <div className="flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-lg bg-black/40 border border-white/10 shrink-0 font-mono">
                    <span className="text-white/50">Aktiv:</span>
                    <strong className="text-white">{selectedModel}</strong>
                    {AVAILABLE_FREE_MODELS.some(m => m.id === selectedModel) ? (
                      <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                        <Check className="w-3 h-3 stroke-[3]" /> (Free)
                      </span>
                    ) : (
                      <span className="text-amber-400 font-bold">(Paid Pro)</span>
                    )}
                  </div>
                </div>

                {/* Quick Free Model Recommendation Cards (Gemini 3.5 Flash Lite & Gemini 3.1 Flash Lite) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectModel('gemini-3.5-flash-lite');
                      setUseFreeTierOnly(true);
                      setModelCategoryFilter('free');
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 relative overflow-hidden group ${
                      selectedModel === 'gemini-3.5-flash-lite'
                        ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400/60 shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                        : 'bg-black/40 border-emerald-500/30 hover:bg-emerald-500/15 hover:border-emerald-400/50'
                    }`}
                  >
                    <div className="relative z-10">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-xs font-black text-white group-hover:text-emerald-300 transition-colors">Gemini 3.5 Flash Lite</span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/30 text-emerald-200 font-mono font-bold">
                          ⚡ Ultra-Fast
                        </span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-400/20 text-emerald-300 font-mono font-bold">
                          0 € Free
                        </span>
                      </div>
                      <p className="text-[10px] text-white/70">Geringste Latenz & sofortige Antwortreaktion für spontane Radio-Ideen</p>
                    </div>
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 relative z-10 ${
                      selectedModel === 'gemini-3.5-flash-lite' ? 'bg-emerald-500 border-emerald-500 text-black font-black' : 'border-white/30 text-transparent'
                    }`}>
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectModel('gemini-3.1-flash-lite');
                      setUseFreeTierOnly(true);
                      setModelCategoryFilter('free');
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 relative overflow-hidden group ${
                      selectedModel === 'gemini-3.1-flash-lite'
                        ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400/60 shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                        : 'bg-black/40 border-emerald-500/30 hover:bg-emerald-500/15 hover:border-emerald-400/50'
                    }`}
                  >
                    <div className="relative z-10">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-xs font-black text-white group-hover:text-emerald-300 transition-colors">Gemini 3.1 Flash Lite</span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/30 text-emerald-200 font-mono font-bold">
                          🚀 High Throughput
                        </span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-400/20 text-emerald-300 font-mono font-bold">
                          0 € Free
                        </span>
                      </div>
                      <p className="text-[10px] text-white/70">Sehr hohe Durchsatz-Kapazität bei schnellen Show-Generierungen</p>
                    </div>
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 relative z-10 ${
                      selectedModel === 'gemini-3.1-flash-lite' ? 'bg-emerald-500 border-emerald-500 text-black font-black' : 'border-white/30 text-transparent'
                    }`}>
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  </button>
                </div>
              </div>

              {modelCategoryFilter === 'text' && (
                <div className="p-3 rounded-xl bg-io-blue/10 border border-io-blue/20 text-xs text-white/80 flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-io-blue shrink-0" />
                  <span>
                    <strong>Textmodelle</strong> werden für Show-Prompts, Skript-Synthese, Profil-Generierung und den <strong>„Überrasche mich“ (Surprise Me)</strong> Zufallsgenerator verwendet.
                  </span>
                </div>
              )}

              {modelCategoryFilter === 'voice' && (
                <div className="p-3 rounded-xl bg-io-green/10 border border-io-green/20 text-xs text-white/80 flex items-center gap-2.5">
                  <Volume2 className="w-4 h-4 text-io-green shrink-0" />
                  <span>
                    <strong>Voice & TTS-Modelle</strong> treiben die Audio-Synthese im LiveDebateStudio und die Radiosprecher mit echten deutschen Studio-Stimmen an.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5">
                {(modelCategoryFilter === 'all' 
                  ? AVAILABLE_MODELS 
                  : (modelCategoryFilter === 'free' 
                      ? AVAILABLE_FREE_MODELS 
                      : (modelCategoryFilter === 'text' ? AVAILABLE_TEXT_MODELS : AVAILABLE_VOICE_MODELS))
                ).map((m) => {
                  const isSelected = selectedModel === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => onSelectModel(m.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start justify-between gap-4 ${
                        isSelected
                          ? (m.isFree
                              ? 'bg-emerald-500/15 border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.25)] ring-1 ring-emerald-500/50'
                              : 'bg-io-blue/15 border-io-blue shadow-[0_0_20px_rgba(66,133,244,0.25)] ring-1 ring-io-blue/50')
                          : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07] hover:border-white/20'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-sm text-white">{m.name}</span>
                          <span className={`text-[9px] px-2 py-0.5 rounded font-mono font-bold uppercase ${
                            m.isFree ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}>
                            {m.badge}
                          </span>
                          {m.category === 'voice' ? (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono">
                              🎙️ TTS Audio
                            </span>
                          ) : m.category === 'live' ? (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 border border-pink-500/30 font-mono">
                              ⚡ Realtime Live
                            </span>
                          ) : (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono">
                              💡 Text & KI
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-white/65 leading-relaxed font-sans">{m.description}</p>
                      </div>

                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected 
                          ? (m.isFree ? 'bg-emerald-500 border-emerald-500 text-black' : 'bg-io-blue border-io-blue text-white') 
                          : 'border-white/30 text-transparent'
                      }`}>
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: PERSONAS */}
          {activeTab === 'personas' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-white/70 flex items-center justify-between">
                  <span>Moderator-Persönlichkeit (Gastgeber / Host)</span>
                  <span className="text-[10px] text-io-blue font-mono">Sprecher 1</span>
                </label>
                <input
                  type="text"
                  value={hostPersona}
                  onChange={(e) => onChangeHostPersona(e.target.value)}
                  placeholder="z.B. Nostalgischer 90er Sysadmin & Demoszene Archivar"
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-io-blue"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-white/70 flex items-center justify-between">
                  <span>Gast / Anrufer Persönlichkeit (Caller)</span>
                  <span className="text-[10px] text-io-green font-mono">Sprecher 2</span>
                </label>
                <input
                  type="text"
                  value={callerPersona}
                  onChange={(e) => onChangeCallerPersona(e.target.value)}
                  placeholder="z.B. Heißblütiger WoW Gildenmeister, der über Wipe-Mechaniken klagt"
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-io-green"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-white/70">
                  Zusätzliche Regieanweisungen & Skript-Prompts
                </label>
                <textarea
                  rows={3}
                  value={customInstructions}
                  onChange={(e) => onChangeCustomInstructions(e.target.value)}
                  placeholder="z.B. Baue kleine lustige Wortspiele ein, diskutiere NFO-Art und spiele einen Chiptune-Jingle ab."
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-400 resize-none leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* TAB: PRESETS & AUTO PROFILE */}
          {activeTab === 'presets' && (
            <div className="space-y-6">
              {/* Auto Profile Generator Button */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-900/30 via-indigo-900/30 to-blue-900/30 border border-purple-500/30 flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg">
                <div className="space-y-1 text-center md:text-left">
                  <div className="flex items-center justify-center md:justify-start gap-2 text-pink-400 font-extrabold text-xs uppercase tracking-wider">
                    <Sparkles className="w-4 h-4 animate-spin" />
                    <span>Keine Idee? KI-Profil zaubern</span>
                  </div>
                  <p className="text-xs text-white/70">
                    Gemini generiert sofort eine komplette Show mit Host, Anrufer, deutschen Stimmen, Pitch und Show-Prompt.
                  </p>
                </div>

                <button
                  onClick={onAutoGenerateProfile}
                  disabled={isAutoGenerating}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 hover:opacity-95 active:scale-95 text-white font-extrabold text-xs tracking-wider uppercase flex items-center gap-2 cursor-pointer shadow-lg shadow-purple-900/50 shrink-0"
                >
                  {isAutoGenerating ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Generiere Profil...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>Auto-Profil generieren</span>
                    </>
                  )}
                </button>
              </div>

              {/* Instant Preset Cards */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-white/60 uppercase tracking-wider">
                  Klassische Themen-Presets
                </span>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      onApplyProfile({
                        title: "Retro BBS & Warez Scene Echoes",
                        prompt: "Erstelle eine packende Radiosendung über die geheime Szene der 90er Jahre: BBS Mailboxen, 0-Day Release Groups, NFO-Art und Chip-Tune Musik.",
                        hostName: "Sysop_Chronos",
                        hostVoice: "Charon",
                        hostPitch: 0.95,
                        hostSpeed: 1.0,
                        hostPersona: "Nostalgischer 90er-Jahre Sysadmin und Archivist der Demoszene",
                        callerName: "SceneKid94",
                        callerVoice: "Puck",
                        callerPitch: 1.05,
                        callerSpeed: 1.15,
                        callerPersona: "Neugieriger Hacker, der alte NFOs und Keygen-Musik sammelt",
                        mood: "Late Night Chill",
                        duration: "3"
                      });
                      onClose();
                    }}
                    className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-left transition-all cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                      <span>💾</span>
                      <span>90s BBS & Warez Szene</span>
                    </div>
                    <p className="text-[11px] text-white/60 leading-relaxed">
                      Mailboxen, 0-Day Groups, ANSI-Art und nostalgische Modem-Geräusche. (Charon & Puck)
                    </p>
                  </button>

                  <button
                    onClick={() => {
                      onApplyProfile({
                        title: "Affenjungs Raid Night 2005: Molten Core",
                        prompt: "Diskutiere eine legendäre World of Warcraft Classic Raid-Nacht im Geschmolzenen Kern mit DKP-Streitigkeiten, Wipe-Analysen und Ventrilo-Nostalgie.",
                        hostName: "Gildenmeister_Torben",
                        hostVoice: "Fenrir",
                        hostPitch: 0.90,
                        hostSpeed: 1.05,
                        hostPersona: "Erfahrener Main-Tank und strenger Raid-Organisator",
                        callerName: "HealBot_Susi",
                        callerVoice: "Kore",
                        callerPitch: 1.05,
                        callerSpeed: 1.10,
                        callerPersona: "Gestresste Heilerin, die über Mana-Tränke und DKP klagt",
                        mood: "Hype & Energetic",
                        duration: "5"
                      });
                      onClose();
                    }}
                    className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-left transition-all cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                      <span>⚔️</span>
                      <span>WoW Classic Raid Night</span>
                    </div>
                    <p className="text-[11px] text-white/60 leading-relaxed">
                      Geschmolzener Kern, 40-Mann Koordination, DKP Drama und Boss First Kills. (Fenrir & Kore)
                    </p>
                  </button>

                  <button
                    onClick={() => {
                      onApplyProfile({
                        title: "Cyberpunk Neural Beats & AI Singularity",
                        prompt: "Eine futuristische Tech-Diskussion über autonome KI-Agenten, Quanten-Mesh-Netzwerke und die Zukunft des menschlichen Bewusstseins.",
                        hostName: "Nova_Interface",
                        hostVoice: "Zephyr",
                        hostPitch: 1.0,
                        hostSpeed: 0.95,
                        hostPersona: "Synthetische KI-Moderatorin mit tiefem technischem Weitblick",
                        callerName: "Cypher_Runner",
                        callerVoice: "Orpheus",
                        callerPitch: 1.0,
                        callerSpeed: 1.10,
                        callerPersona: "Underground Bio-Hacker aus Neo-Berlin",
                        mood: "Experimental",
                        duration: "3"
                      });
                      onClose();
                    }}
                    className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-left transition-all cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs">
                      <span>🤖</span>
                      <span>Cyberpunk AI Matrix</span>
                    </div>
                    <p className="text-[11px] text-white/60 leading-relaxed">
                      Autonome Agenten, Neural Interfaces und die Zukunft der Menschheit. (Zephyr & Orpheus)
                    </p>
                  </button>

                  <button
                    onClick={() => {
                      onApplyProfile({
                        title: "Spätlese: Philosophie im Nachtcafé",
                        prompt: "Eine intellektuelle, atmosphärische Diskussion über Existentialismus, Simulationstheorie und das Streben nach Authentizität.",
                        hostName: "Prof. Dr. Elena Berg",
                        hostVoice: "Aoede",
                        hostPitch: 1.0,
                        hostSpeed: 0.95,
                        hostPersona: "Einfühlsame Kulturphilosophin und Radiomoderatorin",
                        callerName: "Markus",
                        callerVoice: "Charon",
                        callerPitch: 0.92,
                        callerSpeed: 0.90,
                        callerPersona: "Nächtlicher Spaziergänger mit tiefsinnigen Fragen",
                        mood: "Late Night Chill",
                        duration: "5"
                      });
                      onClose();
                    }}
                    className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-left transition-all cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-purple-400 font-bold text-xs">
                      <span>☕</span>
                      <span>Philosophie im Nachtcafé</span>
                    </div>
                    <p className="text-[11px] text-white/60 leading-relaxed">
                      Existentialismus, Simulationstheorie und nächtliche Reflexionen. (Aoede & Charon)
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-black/60 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3 text-[11px] text-white/50 font-mono">
            <span>MODERATOR: <strong className="text-io-blue">{currentHostVoiceData.label}</strong> ({hostPitch}x/{hostSpeed}x)</span>
            <span className="opacity-30">·</span>
            <span>GAST: <strong className="text-io-green">{currentCallerVoiceData.label}</strong> ({callerPitch}x/{callerSpeed}x)</span>
          </div>

          <button
            onClick={() => {
              handleStopPreview();
              onClose();
            }}
            className="px-6 py-2 bg-white text-black hover:bg-zinc-200 rounded-xl font-bold text-xs uppercase tracking-wider transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-md"
          >
            Übernehmen & Schließen
          </button>
        </div>
      </motion.div>
    </div>
  );
}
