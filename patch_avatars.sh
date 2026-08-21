#!/bin/bash
cat << 'INNER_EOF' > src/components/SpeakerAvatars.tsx
import React, { useMemo, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TranscriptLine } from '../types';

interface SpeakerAvatarsProps {
  transcript: TranscriptLine[];
  currentTime: number;
}

export function SpeakerAvatars({ transcript, currentTime }: SpeakerAvatarsProps) {
  const currentLine = transcript.find(line => currentTime >= line.start && currentTime < line.end);
  const currentSpeaker = currentLine?.speaker || '';
  
  const isSpeakerA = currentSpeaker.toLowerCase().includes('host') ||
                     currentSpeaker.toLowerCase().includes('paul') ||
                     currentSpeaker.toLowerCase().includes('alice') ||
                     currentSpeaker.toLowerCase().includes('one') ||
                     (!currentSpeaker && transcript.indexOf(currentLine!) % 2 === 0);
                     
  const isSpeakerB = currentSpeaker && !isSpeakerA;

  // Infer mood/emoji from text
  const [moodEmojiA, setMoodEmojiA] = useState<string | null>(null);
  const [moodEmojiB, setMoodEmojiB] = useState<string | null>(null);

  useEffect(() => {
    if (!currentLine) {
      setMoodEmojiA(null);
      setMoodEmojiB(null);
      return;
    }
    
    const text = currentLine.text.toLowerCase();
    let emoji = '💬';
    
    if (text.includes('haha') || text.includes('lol') || text.includes('lachen')) emoji = '😂';
    else if (text.includes('!') && text.includes('wipe')) emoji = '😡';
    else if (text.includes('!') && text.includes('dkp')) emoji = '🤬';
    else if (text.includes('?')) emoji = '🤔';
    else if (text.includes('ernst') || text.includes('drama')) emoji = '😐';
    else if (text.includes('!')) emoji = '😲';
    else if (text.includes('warez') || text.includes('scene')) emoji = '👾';
    else if (text.includes('wow') || text.includes('raid')) emoji = '⚔️';

    if (isSpeakerA) {
      setMoodEmojiA(emoji);
      setMoodEmojiB(null);
    } else if (isSpeakerB) {
      setMoodEmojiB(emoji);
      setMoodEmojiA(null);
    }
  }, [currentLine, isSpeakerA, isSpeakerB]);

  return (
    <div className="flex items-center justify-center gap-8 mb-6 mt-4">
      <div className="flex flex-col items-center gap-2 relative">
        <AnimatePresence>
          {moodEmojiA && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5, y: 10, x: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0, x: -20 }}
              exit={{ opacity: 0, scale: 0.5, y: 10, x: -10 }}
              className="absolute -top-6 -left-2 bg-white/10 backdrop-blur-md rounded-full w-8 h-8 flex items-center justify-center border border-white/20 shadow-lg z-10 text-sm"
            >
              {moodEmojiA}
            </motion.div>
          )}
        </AnimatePresence>
        <div className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ${isSpeakerA ? 'bg-io-blue' : 'bg-white/10'}`}>
          {isSpeakerA && (
            <motion.div
              layoutId="speaking-ring-a"
              className="absolute inset-0 rounded-full border-4 border-white opacity-50"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1.2, opacity: 0 }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            />
          )}
          <span className="text-2xl">🎙️</span>
        </div>
        <span className={`text-xs font-bold uppercase tracking-wider ${isSpeakerA ? 'text-io-blue' : 'text-white/40'}`}>
          Gastgeber
        </span>
        <span className={`text-[10px] uppercase font-mono ${isSpeakerA ? 'text-white/80' : 'text-transparent'}`}>
          (Sprechend)
        </span>
      </div>

      <div className="flex flex-col items-center gap-2 relative">
        <AnimatePresence>
          {moodEmojiB && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5, y: 10, x: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0, x: 20 }}
              exit={{ opacity: 0, scale: 0.5, y: 10, x: 10 }}
              className="absolute -top-6 -right-2 bg-white/10 backdrop-blur-md rounded-full w-8 h-8 flex items-center justify-center border border-white/20 shadow-lg z-10 text-sm"
            >
              {moodEmojiB}
            </motion.div>
          )}
        </AnimatePresence>
        <div className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ${isSpeakerB ? 'bg-io-green' : 'bg-white/10'}`}>
          {isSpeakerB && (
            <motion.div
              layoutId="speaking-ring-b"
              className="absolute inset-0 rounded-full border-4 border-white opacity-50"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1.2, opacity: 0 }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            />
          )}
          <span className="text-2xl">📞</span>
        </div>
        <span className={`text-xs font-bold uppercase tracking-wider ${isSpeakerB ? 'text-io-green' : 'text-white/40'}`}>
          Anrufer
        </span>
        <span className={`text-[10px] uppercase font-mono ${isSpeakerB ? 'text-white/80' : 'text-transparent'}`}>
          (Sprechend)
        </span>
      </div>
    </div>
  );
}
INNER_EOF
