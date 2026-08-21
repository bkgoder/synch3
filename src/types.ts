export interface RawTranscriptLine {
  timecode: string; // "MM:SS"
  speaker: string;
  text: string;
}

export interface RawRadioShow {
  show_title: string;
  show_duration: string; // "MM:SS"
  two_sentence_summary: string;
  date_of_generation: string;
  timecoded_transcript: RawTranscriptLine[];
  coverImage?: string;
  audioUrl?: string;
  notesUrl?: string;
}

export interface TranscriptLine {
  start: number;
  end: number;
  text: string;
  speaker: string;
}

export interface RadioShow {
  title: string;
  duration: number;
  summary: string;
  date: string;
  host: string;
  coverImage: string;
  audioUrl: string;
  notesUrl?: string;
  transcript: TranscriptLine[];
  shareId?: string;
  shareUrl?: string;
  isUserGenerated?: boolean;
}

export interface GeminiModelOption {
  id: string;
  name: string;
  description: string;
  badge: string;
  isFree: boolean;
  category?: 'text' | 'voice' | 'live' | string;
}

export interface GeminiVoiceOption {
  id: string;
  label: string;
  name?: string;
  gender: string;
  style: string;
  language?: string;
  isGermanStudio?: boolean;
  sampleText?: string;
  tone?: string;
}

export interface CharacterVoiceSettings {
  voice: string;
  pitch: number; // 0.7 to 1.3 (1.0 default)
  speed: number; // 0.75 to 1.5 (1.0 default)
}

export interface RadioAgentProfile {
  title?: string;
  prompt?: string;
  hostName?: string;
  hostVoice?: string;
  hostPitch?: number;
  hostSpeed?: number;
  hostPersona?: string;
  callerName?: string;
  callerVoice?: string;
  callerPitch?: number;
  callerSpeed?: number;
  callerPersona?: string;
  mood?: string;
  duration?: string;
  suggestedTopics?: string[];
}

export interface LiveDebateMood {
  emoji: string;
  label: string;
  color: string;
  bg?: string;
  border?: string;
}

export interface LiveDebateTurn {
  id: string;
  speaker: string;
  speakerRole: 'A' | 'B' | 'C' | 'PRODUCER' | string;
  text: string;
  timestamp: string;
  audioUrl?: string;
  audioBase64?: string;
  mood?: LiveDebateMood;
  rhetoricalMove?: string;
  punchScore?: number; // 1-10 impact rating
  heatScore?: number; // 1-100 current debate intensity
  opinionStatus?: string;
  quotedPhrase?: string; // what phrase from opponent they attacked
  producerPromptRef?: string;
  isProducerVoice?: boolean;
}

export interface LiveDebateSpeaker {
  name: string;
  voice: string;
  persona: string;
  avatar: string;
  studio: string;
  role: 'A' | 'B' | 'C' | 'PRODUCER';
  stance?: string; // e.g. "Pro Vibe Coding" vs "Contra Vibe Coding"
  systemPrompt?: string; // Custom agent directive / prompt override
  score?: number; // accumulated audience debate score
  enabled?: boolean;
}

export interface QueuedLiveInput {
  id: string;
  text: string;
  sender: string;
  timestamp: string;
  type: 'audience_feedback' | 'producer_prompt' | 'fact_check' | 'sharp_question' | 'topic_nudge';
  isVoiceCaller?: boolean;
}

