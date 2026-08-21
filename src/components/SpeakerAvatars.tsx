import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TranscriptLine } from '../types';

interface SpeakerAvatarsProps {
  transcript: TranscriptLine[];
  currentTime: number;
}

interface MoodInfo {
  emoji: string;
  label: string;
  color: string;
  bg: string;
  border: string;
}

export function SpeakerAvatars({ transcript, currentTime }: SpeakerAvatarsProps) {
  const currentLine = transcript.find(line => currentTime >= line.start && currentTime < line.end);
  const currentSpeaker = currentLine?.speaker || '';
  
  const isSpeakerA = currentSpeaker.toLowerCase().includes('host') ||
                     currentSpeaker.toLowerCase().includes('paul') ||
                     currentSpeaker.toLowerCase().includes('alice') ||
                     currentSpeaker.toLowerCase().includes('one') ||
                     currentSpeaker.toLowerCase().includes('sysop') ||
                     currentSpeaker.toLowerCase().includes('torben') ||
                     (!currentSpeaker && transcript.indexOf(currentLine!) % 2 === 0);
                     
  const isSpeakerB = currentSpeaker && !isSpeakerA;

  const [moodA, setMoodA] = useState<MoodInfo | null>(null);
  const [moodB, setMoodB] = useState<MoodInfo | null>(null);

  useEffect(() => {
    if (!currentLine) {
      setMoodA(null);
      setMoodB(null);
      return;
    }
    
    const text = currentLine.text.toLowerCase();
    let mood: MoodInfo = {
      emoji: '💬',
      label: 'Sprechen',
      color: 'text-blue-400',
      bg: 'bg-blue-950/80',
      border: 'border-blue-500/40'
    };
    
    if (text.includes('haha') || text.includes('lol') || text.includes('rofl') || text.includes('lachen') || text.includes('witzig') || text.includes('grins')) {
      mood = { emoji: '😂', label: 'Lachen & Humor', color: 'text-yellow-400', bg: 'bg-yellow-950/90', border: 'border-yellow-500/50' };
    } else if (text.includes('wipe') || (text.includes('!') && (text.includes('tot') || text.includes('aggro') || text.includes('dkp')))) {
      mood = { emoji: '🤬', label: 'Raid Rage / Wipe', color: 'text-red-400', bg: 'bg-red-950/90', border: 'border-red-500/60' };
    } else if (text.includes('loot') || text.includes('drop') || text.includes('epic') || text.includes('legende') || text.includes('gewinn')) {
      mood = { emoji: '💎', label: 'Loot Joy & Euphorie', color: 'text-emerald-400', bg: 'bg-emerald-950/90', border: 'border-emerald-500/50' };
    } else if (text.includes('ernst') || text.includes('drama') || text.includes('problem') || text.includes('kritisch') || text.includes('schwer')) {
      mood = { emoji: '😐', label: 'Ernsthaftigkeit', color: 'text-amber-300', bg: 'bg-amber-950/90', border: 'border-amber-500/50' };
    } else if (text.includes('warez') || text.includes('scene') || text.includes('bbs') || text.includes('nfo') || text.includes('crack') || text.includes('modem')) {
      mood = { emoji: '👾', label: 'Warez & Hacker Vibe', color: 'text-purple-400', bg: 'bg-purple-950/90', border: 'border-purple-500/50' };
    } else if (text.includes('raid') || text.includes('boss') || text.includes('taktik') || text.includes('tank') || text.includes('heiler')) {
      mood = { emoji: '⚔️', label: 'Gilden-Taktik', color: 'text-cyan-400', bg: 'bg-cyan-950/90', border: 'border-cyan-500/50' };
    } else if (text.includes('?') || text.includes('warum') || text.includes('wieso') || text.includes('denkst')) {
      mood = { emoji: '🤔', label: 'Nachdenklich / Frage', color: 'text-indigo-300', bg: 'bg-indigo-950/90', border: 'border-indigo-500/50' };
    } else if (text.includes('!') || text.includes('krass') || text.includes('wahnsinn') || text.includes('omg')) {
      mood = { emoji: '✨', label: 'Begeisterung', color: 'text-pink-400', bg: 'bg-pink-950/90', border: 'border-pink-500/50' };
    }

    if (isSpeakerA) {
      setMoodA(mood);
      setMoodB(null);
    } else if (isSpeakerB) {
      setMoodB(mood);
      setMoodA(null);
    }
  }, [currentLine, isSpeakerA, isSpeakerB]);

  return (
    <div className="flex items-center justify-center gap-10 md:gap-16 mb-4 mt-2 px-4">
      {/* Host Avatar (Speaker A) */}
      <div className="flex flex-col items-center gap-2 relative">
        <AnimatePresence>
          {moodA && isSpeakerA && (
            <motion.div
              initial={{ opacity: 0, scale: 0.7, y: 15, x: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0, x: -15 }}
              exit={{ opacity: 0, scale: 0.7, y: 10, x: -10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className={`absolute -top-12 -left-6 ${moodA.bg} ${moodA.border} border backdrop-blur-xl px-3 py-1.5 rounded-2xl flex items-center gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.6)] z-20 select-none whitespace-nowrap`}
            >
              <span className="text-base animate-bounce">{moodA.emoji}</span>
              <span className={`text-[10px] font-extrabold uppercase tracking-wider ${moodA.color}`}>
                {moodA.label}
              </span>
              {/* Speech bubble tail pointer */}
              <div className={`absolute -bottom-1.5 left-6 w-3 h-3 ${moodA.bg} ${moodA.border} border-r border-b rotate-45 transform`} />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="relative">
          {isSpeakerA && (
            <motion.div
              className="absolute -inset-2 rounded-full bg-gradient-to-r from-[#4285F4] to-[#34A853] opacity-40 blur-md"
              animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.7, 0.3] }}
              transition={{ repeat: Infinity, duration: 1.6 }}
            />
          )}
          <div className={`relative w-18 h-18 md:w-20 md:h-20 rounded-full flex items-center justify-center transition-all duration-300 border-2 ${isSpeakerA ? 'bg-gradient-to-br from-blue-600 to-indigo-800 border-white shadow-[0_0_20px_rgba(66,133,244,0.6)] scale-105' : 'bg-white/5 border-white/10 opacity-70'}`}>
            <span className="text-2xl md:text-3xl">🎙️</span>
          </div>
        </div>

        <div className="flex flex-col items-center">
          <span className={`text-xs font-black uppercase tracking-wider ${isSpeakerA ? 'text-io-blue' : 'text-white/40'}`}>
            Gastgeber
          </span>
          <span className={`text-[9px] uppercase font-mono font-bold tracking-widest ${isSpeakerA ? 'text-emerald-400 animate-pulse' : 'text-transparent'}`}>
            ● ON AIR
          </span>
        </div>
      </div>

      {/* Guest/Caller Avatar (Speaker B) */}
      <div className="flex flex-col items-center gap-2 relative">
        <AnimatePresence>
          {moodB && isSpeakerB && (
            <motion.div
              initial={{ opacity: 0, scale: 0.7, y: 15, x: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0, x: 15 }}
              exit={{ opacity: 0, scale: 0.7, y: 10, x: 10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className={`absolute -top-12 -right-6 ${moodB.bg} ${moodB.border} border backdrop-blur-xl px-3 py-1.5 rounded-2xl flex items-center gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.6)] z-20 select-none whitespace-nowrap`}
            >
              {/* Speech bubble tail pointer */}
              <div className={`absolute -bottom-1.5 right-6 w-3 h-3 ${moodB.bg} ${moodB.border} border-r border-b rotate-45 transform`} />
              <span className={`text-[10px] font-extrabold uppercase tracking-wider ${moodB.color}`}>
                {moodB.label}
              </span>
              <span className="text-base animate-bounce">{moodB.emoji}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="relative">
          {isSpeakerB && (
            <motion.div
              className="absolute -inset-2 rounded-full bg-gradient-to-r from-[#EA4335] to-[#FBBC05] opacity-40 blur-md"
              animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.7, 0.3] }}
              transition={{ repeat: Infinity, duration: 1.6 }}
            />
          )}
          <div className={`relative w-18 h-18 md:w-20 md:h-20 rounded-full flex items-center justify-center transition-all duration-300 border-2 ${isSpeakerB ? 'bg-gradient-to-br from-emerald-600 to-teal-800 border-white shadow-[0_0_20px_rgba(52,168,83,0.6)] scale-105' : 'bg-white/5 border-white/10 opacity-70'}`}>
            <span className="text-2xl md:text-3xl">📞</span>
          </div>
        </div>

        <div className="flex flex-col items-center">
          <span className={`text-xs font-black uppercase tracking-wider ${isSpeakerB ? 'text-io-green' : 'text-white/40'}`}>
            Anrufer / Gast
          </span>
          <span className={`text-[9px] uppercase font-mono font-bold tracking-widest ${isSpeakerB ? 'text-emerald-400 animate-pulse' : 'text-transparent'}`}>
            ● ON AIR
          </span>
        </div>
      </div>
    </div>
  );
}
