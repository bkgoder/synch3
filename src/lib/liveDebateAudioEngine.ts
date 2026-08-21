// Persistent Master Web Audio Engine for LiveDebateStudio
// Synchronizes Gemini TTS voice stream and generative background radio studio ambience/music
// with zero audio loss during agent switches and dynamic auto-ducking.

export type AmbienceStyle = 'radio_broadcast' | 'cyberpunk' | 'lofi_lounge' | 'studio_tone' | 'off';

export class LiveDebateAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  // Ambience Generator Nodes
  private ambienceNodes: {
    oscillators: OscillatorNode[];
    gains: GainNode[];
    filters: BiquadFilterNode[];
    intervalId?: any;
  } | null = null;

  private currentVoiceSource: AudioBufferSourceNode | null = null;
  private isVoicePlaying = false;
  private isMuted = false;
  private masterVolume = 1.0;
  private ambienceVolume = 0.35;
  private duckedAmbienceLevel = 0.08;
  private currentStyle: AmbienceStyle = 'radio_broadcast';

  constructor() {
    // Lazy initialized on first user interaction to comply with browser autoplay policies
  }

  public getAudioContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.initAudioGraph();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch((err) => console.warn('AudioContext resume failed:', err));
    }
    return this.ctx;
  }

  private initAudioGraph() {
    if (!this.ctx) return;

    // Master Gain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime);

    // Analyser Node for Spectrum Visualizer
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 64;
    this.analyser.smoothingTimeConstant = 0.8;

    // Connect Master -> Analyser -> Destination
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    // Voice Channel Gain
    this.voiceGain = this.ctx.createGain();
    this.voiceGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
    this.voiceGain.connect(this.masterGain);

    // Ambience / Radio Bed Channel Gain
    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.setValueAtTime(this.ambienceVolume, this.ctx.currentTime);
    this.ambienceGain.connect(this.masterGain);
  }

  public startAmbience(style: AmbienceStyle = this.currentStyle) {
    this.currentStyle = style;
    if (style === 'off') {
      this.stopAmbience();
      return;
    }

    const ctx = this.getAudioContext();
    this.stopAmbience();

    if (!this.ambienceGain) {
      this.initAudioGraph();
    }

    const now = ctx.currentTime;
    const oscs: OscillatorNode[] = [];
    const gains: GainNode[] = [];
    const filters: BiquadFilterNode[] = [];

    if (style === 'radio_broadcast') {
      // Warm Radio Broadcast Bed: Ambient minor 9th / jazz chords + subtle sub-bass pulse
      const chords = [
        [130.81, 164.81, 196.00, 246.94], // C3, E3, G3, B3 (Cmaj7)
        [110.00, 130.81, 164.81, 196.00], // A2, C3, E3, G3 (Am7)
        [146.83, 174.61, 220.00, 261.63], // D3, F3, A3, C4 (Dm7)
        [98.00, 123.47, 146.83, 174.61],  // G2, B2, D3, F3 (G7)
      ];

      // Master lowpass filter for warm broadcast analog radio sound
      const masterFilter = ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.setValueAtTime(650, now);
      masterFilter.connect(this.ambienceGain!);
      filters.push(masterFilter);

      // 4 Chord Voice Oscillators
      const voiceGains: GainNode[] = [];
      for (let i = 0; i < 4; i++) {
        const osc = ctx.createOscillator();
        const vGain = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(chords[0][i], now);
        vGain.gain.setValueAtTime(0.06 / (i + 1), now);
        osc.connect(vGain);
        vGain.connect(masterFilter);
        osc.start();
        oscs.push(osc);
        voiceGains.push(vGain);
      }

      // Sub-bass warm drone
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(55, now);
      subGain.gain.setValueAtTime(0.08, now);
      subOsc.connect(subGain);
      subGain.connect(this.ambienceGain!);
      subOsc.start();
      oscs.push(subOsc);
      gains.push(subGain);

      // Chord progression progression timer (every 4.5s)
      let chordIndex = 0;
      const intervalId = setInterval(() => {
        if (!this.ctx || this.ctx.state === 'closed') return;
        chordIndex = (chordIndex + 1) % chords.length;
        const currentChord = chords[chordIndex];
        const transitionTime = this.ctx.currentTime;
        for (let i = 0; i < 4; i++) {
          if (oscs[i]) {
            oscs[i].frequency.setTargetAtTime(currentChord[i], transitionTime, 0.6);
          }
        }
      }, 4500);

      this.ambienceNodes = { oscillators: oscs, gains: [...gains, ...voiceGains], filters, intervalId };

    } else if (style === 'cyberpunk') {
      // Tech atmosphere: Dark low drone + saw wave resonant filter sweep
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, now);
      filter.Q.setValueAtTime(4.0, now);
      filter.connect(this.ambienceGain!);
      filters.push(filter);

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const droneGain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(65.41, now); // C2
      osc2.frequency.setValueAtTime(130.81, now); // C3
      droneGain.gain.setValueAtTime(0.07, now);

      osc1.connect(droneGain);
      osc2.connect(droneGain);
      droneGain.connect(filter);

      osc1.start();
      osc2.start();
      oscs.push(osc1, osc2);
      gains.push(droneGain);

      // Subtle LFO for breathing filter sweep
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.2, now);
      lfoGain.gain.setValueAtTime(160, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      oscs.push(lfo);

      this.ambienceNodes = { oscillators: oscs, gains, filters };

    } else if (style === 'lofi_lounge') {
      // Lo-Fi Lounge: Smooth electric piano vibe
      const chords = [
        [174.61, 220.00, 261.63, 329.63], // Fmaj7
        [164.81, 207.65, 246.94, 311.13], // Em7
        [146.83, 174.61, 220.00, 261.63], // Dm7
        [196.00, 246.94, 293.66, 349.23], // G7
      ];

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(500, now);
      filter.connect(this.ambienceGain!);
      filters.push(filter);

      for (let i = 0; i < 4; i++) {
        const osc = ctx.createOscillator();
        const vGain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(chords[0][i], now);
        vGain.gain.setValueAtTime(0.04, now);
        osc.connect(vGain);
        vGain.connect(filter);
        osc.start();
        oscs.push(osc);
        gains.push(vGain);
      }

      let chordIndex = 0;
      const intervalId = setInterval(() => {
        if (!this.ctx || this.ctx.state === 'closed') return;
        chordIndex = (chordIndex + 1) % chords.length;
        const cur = chords[chordIndex];
        const t = this.ctx.currentTime;
        for (let i = 0; i < 4; i++) {
          if (oscs[i]) oscs[i].frequency.setTargetAtTime(cur[i], t, 0.4);
        }
      }, 4000);

      this.ambienceNodes = { oscillators: oscs, gains, filters, intervalId };

    } else if (style === 'studio_tone') {
      // Studio room tone & subtle microphone hum
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(50, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(90, now);
      gain.gain.setValueAtTime(0.05, now);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ambienceGain!);
      osc.start();
      oscs.push(osc);
      gains.push(gain);
      filters.push(filter);

      this.ambienceNodes = { oscillators: oscs, gains, filters };
    }

    // Set initial gain depending on whether voice is playing or in transition
    this.duckAmbience(this.isVoicePlaying);
  }

  public stopAmbience() {
    if (this.ambienceNodes) {
      if (this.ambienceNodes.intervalId) {
        clearInterval(this.ambienceNodes.intervalId);
      }
      this.ambienceNodes.oscillators.forEach(osc => {
        try {
          osc.stop();
          osc.disconnect();
        } catch (e) {}
      });
      this.ambienceNodes.gains.forEach(g => {
        try { g.disconnect(); } catch (e) {}
      });
      this.ambienceNodes.filters.forEach(f => {
        try { f.disconnect(); } catch (e) {}
      });
      this.ambienceNodes = null;
    }
  }

  // Dynamic auto-ducking: Voice speech ducks background bed; turn gaps gently swell background bed
  public duckAmbience(isDucked: boolean) {
    if (!this.ambienceGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    const targetGain = isDucked ? this.duckedAmbienceLevel * this.ambienceVolume : this.ambienceVolume;
    const rampDuration = isDucked ? 0.12 : 0.45;
    this.ambienceGain.gain.setTargetAtTime(targetGain, now, rampDuration);
  }

  // Play Gemini TTS base64 Audio directly through the Web Audio graph
  public async playVoiceAudio(
    base64OrDataUri: string,
    onEnded?: () => void,
    onError?: (error: any) => void
  ): Promise<() => void> {
    const ctx = this.getAudioContext();

    // Stop any existing voice source smoothly
    this.stopCurrentVoice();

    try {
      // Decode base64 to ArrayBuffer
      let base64 = base64OrDataUri;
      if (base64.startsWith('data:')) {
        const commaIndex = base64.indexOf(',');
        if (commaIndex !== -1) {
          base64 = base64.substring(commaIndex + 1);
        }
      }

      const binaryString = atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const audioBuffer = await ctx.decodeAudioData(bytes.buffer);
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;

      // Connect to voice channel -> master gain -> analyser -> destination
      if (!this.voiceGain) this.initAudioGraph();
      source.connect(this.voiceGain!);

      this.currentVoiceSource = source;
      this.isVoicePlaying = true;

      // Duck background ambience immediately for crisp speech
      this.duckAmbience(true);

      let endedCalled = false;
      const handleEnd = () => {
        if (endedCalled) return;
        endedCalled = true;
        this.isVoicePlaying = false;
        this.currentVoiceSource = null;
        // Swell ambience smoothly back up for the transition gap
        this.duckAmbience(false);
        if (onEnded) onEnded();
      };

      source.onended = handleEnd;
      source.start();

      return () => {
        handleEnd();
        try {
          source.stop();
          source.disconnect();
        } catch (e) {}
      };
    } catch (err) {
      console.warn('LiveDebateAudioEngine: Failed to decode/play audioBuffer, falling back:', err);
      this.isVoicePlaying = false;
      this.duckAmbience(false);
      if (onError) onError(err);
      return () => {};
    }
  }

  public stopCurrentVoice() {
    if (this.currentVoiceSource) {
      try {
        this.currentVoiceSource.stop();
        this.currentVoiceSource.disconnect();
      } catch (e) {}
      this.currentVoiceSource = null;
      this.isVoicePlaying = false;
      this.duckAmbience(false);
    }
  }

  public isSpeaking(): boolean {
    return this.isVoicePlaying;
  }

  // Play crisp studio sound effects
  public playSoundEffect(type: 'bell' | 'buzzer' | 'gong' | 'jingle' | 'intercom' | 'crowd_cheer' | 'phone_ring') {
    try {
      const ctx = this.getAudioContext();
      const now = ctx.currentTime;

      if (type === 'bell') {
        [1200, 1500, 2400].forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
          osc.connect(gain);
          gain.connect(this.masterGain || ctx.destination);
          osc.start(now);
          osc.stop(now + 1.6);
        });
      } else if (type === 'buzzer') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.setValueAtTime(110, now + 0.15);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(this.masterGain || ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (type === 'intercom') {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.frequency.setValueAtTime(880, now);
        osc2.frequency.setValueAtTime(1320, now + 0.08);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.masterGain || ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.08);
        osc2.start(now + 0.08);
        osc2.stop(now + 0.3);
      } else if (type === 'phone_ring') {
        [440, 480].forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
          osc.connect(gain);
          gain.connect(this.masterGain || ctx.destination);
          osc.start(now);
          osc.stop(now + 0.65);
        });
      } else if (type === 'crowd_cheer') {
        const bufferSize = ctx.sampleRate * 1.5;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.65));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1100, now);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain || ctx.destination);
        noise.start(now);
      } else if (type === 'jingle') {
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const startTime = now + idx * 0.08;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, startTime);
          gain.gain.setValueAtTime(0.18, startTime);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.5);
          osc.connect(gain);
          gain.connect(this.masterGain || ctx.destination);
          osc.start(startTime);
          osc.stop(startTime + 0.5);
        });
      }
    } catch (e) {
      console.warn('Audio effect error:', e);
    }
  }

  // Get spectrum byte frequency data for Visualizer Canvas
  public getFrequencyData(array: Uint8Array) {
    if (this.analyser) {
      this.analyser.getByteFrequencyData(array);
    } else {
      array.fill(0);
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : this.masterVolume, this.ctx.currentTime);
    }
  }

  public setMasterVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
  }

  public setAmbienceVolume(vol: number) {
    this.ambienceVolume = Math.max(0, Math.min(1, vol));
    this.duckAmbience(this.isVoicePlaying);
  }

  public destroy() {
    this.stopCurrentVoice();
    this.stopAmbience();
    if (this.ctx && this.ctx.state !== 'closed') {
      try {
        this.ctx.close();
      } catch (e) {}
    }
    this.ctx = null;
  }
}
