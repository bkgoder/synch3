import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { TranscriptLine } from '../types';

interface WaveformProps {
  transcript: TranscriptLine[];
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
}

export function Waveform({ transcript = [], currentTime, duration = 0, onSeek }: WaveformProps) {
  const bars = 80;
  const progress = currentTime / (duration || 1);
  
  const heights = useMemo(() => {
    // We want a reproducible pseudo-random look
    const random = (seed: number) => {
      const x = Math.sin(seed++) * 10000;
      return x - Math.floor(x);
    };

    const safeTranscript = transcript || [];

    return Array.from({ length: bars }).map((_, i) => {
      const timeAtBar = (i / bars) * (duration || 0);
      const line = safeTranscript.find(l => timeAtBar >= l.start && timeAtBar <= l.end);
      
      const isSpeaking = !!line;
      const r = random(i * 10);
      
      if (isSpeaking) {
        return 40 + (r * 60); // 40% to 100% height when speaking
      } else {
        return 10 + (r * 20); // 10% to 30% when silent
      }
    });
  }, [transcript, duration, bars]);

  return (
    <div className="flex-1 h-8 md:h-12 relative group/timeline flex items-center justify-between gap-[2px] cursor-pointer">
      <input
        type="range"
        min="0"
        max={duration}
        value={currentTime}
        onChange={(e) => onSeek(Number(e.target.value))}
        className="absolute inset-0 opacity-0 z-10 cursor-pointer w-full h-full"
      />
      {heights.map((h, i) => {
        const isPast = (i / bars) <= progress;
        return (
          <div key={i} className="flex-1 h-full flex items-center justify-center pointer-events-none">
            <motion.div
              className={`w-full rounded-full transition-colors duration-200 ${isPast ? 'bg-io-blue shadow-[0_0_8px_rgba(66,133,244,0.6)]' : 'bg-white/20'}`}
              style={{ height: `${h}%` }}
              animate={isPast && Math.abs((i / bars) - progress) < (2/bars) ? {
                scaleY: [1, 1.2, 1],
              } : {}}
            />
          </div>
        );
      })}
    </div>
  );
}
