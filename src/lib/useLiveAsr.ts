import { useState, useRef, useEffect, useCallback } from 'react';

export interface UseLiveAsrOptions {
  language?: string;
  onTranscriptChange?: (text: string, isFinal: boolean) => void;
  onFinalTranscript?: (text: string) => void;
}

export function useLiveAsr(options: UseLiveAsrOptions = {}) {
  const { language = 'de-DE', onTranscriptChange, onFinalTranscript } = options;

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [isProcessingAsr, setIsProcessingAsr] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // References for Web Speech API & MediaRecorder
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Stop all audio & recognition cleanly
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch (e) {}
      audioContextRef.current = null;
    }

    setIsListening(false);
    setAudioLevel(0);
  }, []);

  // Send recorded audio to Gemini ASR backend
  const transcribeWithGemini = async (audioBlob: Blob): Promise<string> => {
    setIsProcessingAsr(true);
    try {
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onloadend = () => {
          const res = reader.result as string;
          resolve(res);
        };
        reader.onerror = reject;
      });
      reader.readAsDataURL(audioBlob);
      const dataUri = await base64Promise;

      const res = await fetch('/api/gemini/asr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: dataUri,
          mimeType: audioBlob.type || 'audio/webm',
          language: language.split('-')[0]
        })
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return (data.text || '').trim();
    } catch (err: any) {
      console.warn('Gemini ASR fallback note:', err);
      return '';
    } finally {
      setIsProcessingAsr(false);
    }
  };

  // Start live listening with dual Web Speech API + Gemini ASR recording
  const startListening = useCallback(async () => {
    setError(null);
    setTranscript('');
    setInterimTranscript('');
    audioChunksRef.current = [];

    // 1. Check microphone access & initialize audio level meter
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Audio Level Analyser for visual feedback
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const checkVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
        animFrameRef.current = requestAnimationFrame(checkVolume);
      };
      checkVolume();

      // Setup MediaRecorder for Gemini ASR
      try {
        let mime = 'audio/webm';
        if (!MediaRecorder.isTypeSupported('audio/webm')) {
          if (MediaRecorder.isTypeSupported('audio/mp4')) mime = 'audio/mp4';
          else mime = '';
        }
        const mediaRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            audioChunksRef.current.push(e.data);
          }
        };

        mediaRecorder.onstop = async () => {
          if (audioChunksRef.current.length > 0) {
            const blob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType || 'audio/webm' });
            // If Web Speech API produced nothing or very short, invoke Gemini ASR
            if (!recognitionRef.current || !transcript) {
              const geminiText = await transcribeWithGemini(blob);
              if (geminiText) {
                setTranscript(geminiText);
                if (onFinalTranscript) onFinalTranscript(geminiText);
                if (onTranscriptChange) onTranscriptChange(geminiText, true);
              }
            }
          }
        };

        mediaRecorder.start(250); // Slice every 250ms
      } catch (recErr) {
        console.warn('MediaRecorder init fallback:', recErr);
      }

      // 2. Setup Web Speech API for real-time live streaming transcription
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.lang = language;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        let accumulatedFinal = '';

        recognition.onresult = (event: any) => {
          let currentInterim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const text = res[0].transcript;
            if (res.isFinal) {
              accumulatedFinal += (accumulatedFinal ? ' ' : '') + text.trim();
            } else {
              currentInterim += text;
            }
          }

          const fullCurrentText = (accumulatedFinal + (currentInterim ? ' ' + currentInterim : '')).trim();
          setTranscript(accumulatedFinal);
          setInterimTranscript(currentInterim);

          if (onTranscriptChange) {
            onTranscriptChange(fullCurrentText, false);
          }
        };

        recognition.onerror = (e: any) => {
          console.warn('SpeechRecognition error:', e.error);
          if (e.error === 'not-allowed') {
            setError('Mikrofon-Zugriff verweigert.');
          }
        };

        recognition.onend = () => {
          if (accumulatedFinal) {
            if (onFinalTranscript) onFinalTranscript(accumulatedFinal);
            if (onTranscriptChange) onTranscriptChange(accumulatedFinal, true);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      }

      setIsListening(true);
    } catch (err: any) {
      console.error('Failed to access microphone for ASR:', err);
      setError('Mikrofon konnte nicht aktiviert werden.');
      stopListening();
    }
  }, [language, onTranscriptChange, onFinalTranscript, stopListening]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    isListening,
    transcript,
    interimTranscript,
    audioLevel,
    isProcessingAsr,
    error,
    startListening,
    stopListening
  };
}
