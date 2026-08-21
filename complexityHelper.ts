export const getComplexityBadge = (show: any) => {
  if (!show || !show.transcript) return { level: 1, label: 'Kompakt', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
  
  const turns = show.transcript.length;
  const speakers = new Set(show.transcript.map((t: any) => t.speaker)).size;
  const duration = show.duration || 0;
  
  if (turns > 30 || duration > 300) {
    return { level: 4, label: 'Deep Dive Level 4/4', color: 'bg-rose-500/20 text-rose-300 border-rose-500/30' };
  } else if (turns > 20 || duration > 180) {
    return { level: 3, label: 'Advanced Level 3/4', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' };
  } else if (turns > 10 || duration > 90) {
    return { level: 2, label: 'Standard Level 2/4', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' };
  } else {
    return { level: 1, label: 'Kompakt Level 1/4', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
  }
};
