import React, { useState } from 'react';
import { Search, X, Database, ChevronRight, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const WIKI_DB = [
  { id: 1, title: 'BBS Era (Bulletin Board Systems)', category: 'Warez History', content: 'In den 1980er und frühen 90er Jahren waren BBS die primäre Quelle für Software-Verteilung. Nutzer wählten sich mit Modems direkt ein, um Dateien auszutauschen.' },
  { id: 2, title: 'The Scene & NFO Files', category: 'Warez History', content: 'Release Groups begannen, ihre Veröffentlichungen mit NFO-Dateien zu markieren. Diese enthielten ASCII-Art und Grüße an andere Gruppen, was zu einer eigenen digitalen Subkultur führte.' },
  { id: 3, title: 'IRC (Internet Relay Chat)', category: 'Warez History', content: 'Mit dem Aufkommen des Internets verlagerte sich die Scene auf IRC. XDCC-Bots und FTP-Server (Topsites) wurden zum Standard für Hochgeschwindigkeits-Transfers.' },
  { id: 4, title: 'WoW Vanilla (2004-2006)', category: 'Guild History', content: 'Die Anfänge der Gilde. 40-Spieler-Raids wie Molten Core und Blackwing Lair erforderten enorme Organisation über Ventrilo und frühe DKP-Systeme.' },
  { id: 5, title: 'Der große Gilden-Split (2007)', category: 'Guild History', content: 'Während The Burning Crusade führte die Reduzierung der Raidgröße auf 25 Spieler zu enormen Spannungen und schließlich zur Teilung der Kern-Gilde.' },
  { id: 6, title: 'Teamspeak & Ventrilo Drama', category: 'Guild History', content: 'Legendäre Wipes und Ausraster im Voice-Chat wurden oft als MP3 aufgenommen und im internen Forum geteilt. "Mehr DoTs!" wurde zum Meme.' },
];

export function WikiSearch({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');

  const results = query.trim() === '' 
    ? [] 
    : WIKI_DB.filter(item => 
        item.title.toLowerCase().includes(query.toLowerCase()) || 
        item.content.toLowerCase().includes(query.toLowerCase()) ||
        item.category.toLowerCase().includes(query.toLowerCase())
      );

  return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="absolute inset-0 z-50 bg-black/90 backdrop-blur-xl flex flex-col"
    >
      <div className="h-16 border-b border-white/10 flex items-center px-6 gap-4 bg-white/[0.02]">
        <Database className="w-5 h-5 text-io-blue shrink-0" />
        <input 
          type="text" 
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Warez Wiki & Gilden-Geschichte durchsuchen..."
          className="flex-1 bg-transparent border-none outline-none text-white font-mono text-sm placeholder-white/30"
        />
        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white">
          <XCircle className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {query.trim() === '' ? (
          <div className="flex flex-col items-center justify-center h-full text-white/30 font-mono text-xs">
            <Search className="w-8 h-8 mb-4 opacity-50" />
            <p>Gebe einen Suchbegriff ein, um die Datenbank zu durchsuchen.</p>
          </div>
        ) : results.length > 0 ? (
          <div className="max-w-3xl mx-auto space-y-4">
            {results.map(res => (
              <div key={res.id} className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-io-blue/30 transition-colors">
                <div className="text-[10px] font-bold uppercase tracking-widest text-io-blue mb-2">{res.category}</div>
                <div className="text-lg font-bold text-white mb-2">{res.title}</div>
                <p className="text-sm text-white/70 leading-relaxed font-sans">{res.content}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-white/50 font-mono text-xs">
            <p>Keine Ergebnisse für "{query}" gefunden.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
