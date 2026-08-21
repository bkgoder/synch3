import React from 'react';
import { motion } from 'motion/react';
import { TrendingUp, Users, ShieldCheck, ArrowRightLeft, Sparkles, CheckCircle, Scale } from 'lucide-react';

export interface SentimentDebateBarProps {
  converted: number; // Percentage of listeners whose minds were swayed/converted (0-100)
  entrenched: number; // Percentage of listeners holding firm/entrenched in their initial stance (0-100)
  speakerAName?: string;
  speakerBName?: string;
  className?: string;
}

export function SentimentDebateBar({
  converted,
  entrenched,
  speakerAName = "Host / Pro",
  speakerBName = "Gast / Contra",
  className = ""
}: SentimentDebateBarProps) {
  // Clamp values cleanly between 0 and 100
  const safeConverted = Math.min(100, Math.max(0, Math.round(converted)));
  const safeEntrenched = Math.min(100, Math.max(0, Math.round(entrenched)));
  
  // Calculate undecided/neutral listeners margin
  const neutral = Math.max(0, 100 - safeConverted - safeEntrenched);

  // Dynamic status text depending on momentum
  const isConvertedLeading = safeConverted > safeEntrenched;
  const isHighEntrenchment = safeEntrenched > 60;

  return (
    <div 
      id="sentiment-debate-bar" 
      className={`rounded-2xl bg-black/40 border border-white/10 p-3.5 backdrop-blur-md flex flex-col gap-2.5 shadow-xl ${className}`}
    >
      {/* Header Info */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
            <Scale className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white/90">Publikums-Sentiment & Meinungswandel</span>
              <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-white/10 text-white/70">
                LIVE
              </span>
            </div>
            <p className="text-[10px] text-white/50 leading-none mt-0.5">
              Dynamische Erfassung von Überzeugung (Converted) vs. Verhärtung (Entrenched)
            </p>
          </div>
        </div>

        {/* Live Momentum Badge */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/[0.04] border border-white/10 text-[10px] font-mono font-bold">
          {isConvertedLeading ? (
            <span className="text-emerald-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              <span>Überzeugungs-Dynamik</span>
            </span>
          ) : isHighEntrenchment ? (
            <span className="text-amber-400 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-amber-400" />
              <span>Polarisiert</span>
            </span>
          ) : (
            <span className="text-blue-400 flex items-center gap-1">
              <ArrowRightLeft className="w-3 h-3 text-blue-400" />
              <span>Ausgeglichen</span>
            </span>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-3 gap-2 text-center pt-1">
        {/* Converted Metric */}
        <div 
          id="sentiment-converted-indicator"
          className="p-2 rounded-xl bg-gradient-to-b from-blue-500/10 to-indigo-500/5 border border-blue-500/20 flex flex-col items-center justify-center"
        >
          <div className="flex items-center gap-1 text-[10px] font-bold text-blue-400 uppercase tracking-wider">
            <CheckCircle className="w-3 h-3" />
            <span>Converted</span>
          </div>
          <div className="text-lg font-black text-white mt-0.5 tracking-tight font-mono">
            {safeConverted}%
          </div>
          <span className="text-[8px] text-blue-300/70 font-medium">Meinung geändert</span>
        </div>

        {/* Neutral / Undecided Metric */}
        <div 
          id="sentiment-neutral-indicator"
          className="p-2 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col items-center justify-center"
        >
          <div className="flex items-center gap-1 text-[10px] font-bold text-white/50 uppercase tracking-wider">
            <Users className="w-3 h-3" />
            <span>Neutral</span>
          </div>
          <div className="text-lg font-black text-white/80 mt-0.5 tracking-tight font-mono">
            {neutral}%
          </div>
          <span className="text-[8px] text-white/40 font-medium">Noch unentschieden</span>
        </div>

        {/* Entrenched Metric */}
        <div 
          id="sentiment-entrenched-indicator"
          className="p-2 rounded-xl bg-gradient-to-b from-rose-500/10 to-amber-500/5 border border-rose-500/20 flex flex-col items-center justify-center"
        >
          <div className="flex items-center gap-1 text-[10px] font-bold text-rose-400 uppercase tracking-wider">
            <ShieldCheck className="w-3 h-3" />
            <span>Entrenched</span>
          </div>
          <div className="text-lg font-black text-white mt-0.5 tracking-tight font-mono">
            {safeEntrenched}%
          </div>
          <span className="text-[8px] text-rose-300/70 font-medium">Standpunkt verhärtet</span>
        </div>
      </div>

      {/* Visual Tri-Segment Bar */}
      <div className="space-y-1">
        <div className="relative h-3.5 w-full bg-white/10 rounded-full overflow-hidden flex p-0.5 border border-white/10 shadow-inner">
          {/* Converted segment */}
          <motion.div
            className="h-full rounded-l-full bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400 relative overflow-hidden"
            initial={false}
            animate={{ width: `${safeConverted}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <div className="absolute inset-0 bg-white/20 opacity-30 animate-pulse" />
          </motion.div>

          {/* Neutral segment */}
          <motion.div
            className="h-full bg-white/15"
            initial={false}
            animate={{ width: `${neutral}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />

          {/* Entrenched segment */}
          <motion.div
            className="h-full rounded-r-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 relative overflow-hidden"
            initial={false}
            animate={{ width: `${safeEntrenched}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <div className="absolute inset-0 bg-white/20 opacity-30 animate-pulse" />
          </motion.div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between text-[9px] font-mono text-white/50 px-1">
          <span className="text-blue-300">
            ← {speakerAName}: Überzeugend
          </span>
          <span className="text-rose-300">
            {speakerBName}: Widerstand →
          </span>
        </div>
      </div>
    </div>
  );
}
