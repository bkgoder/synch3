import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { X, Play, Download, Settings2, Mic, Code, List, FileAudio } from 'lucide-react';
import { createWavFile } from '../lib/wavEncoder';
import { Waveform } from './Waveform';

interface NeuralAudioStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTranscript?: string;
}

export const NeuralAudioStudioModal: React.FC<NeuralAudioStudioModalProps> = ({ isOpen, onClose, initialTranscript }) => {
  const [activeTab, setActiveTab] = useState<'editor' | 'code'>('editor');
  const [script, setScript] = useState(initialTranscript || 'Max: Willkommen im Podcast!\nLena: Danke, ich freue mich hier zu sein.');
  const [isGenerating, setIsGenerating] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  
  if (!isOpen) return null;

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const response = await fetch('/api/tts-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script })
      });
      const data = await response.json();
      if (data.pcmBase64) {
        const binaryString = window.atob(data.pcmBase64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const wavBlob = createWavFile(bytes, 24000);
        setAudioBlob(wavBlob);
      }
    } catch (e) {
      console.error('TTS Generation error', e);
    }
    setIsGenerating(false);
  };

  const handleDownload = () => {
    if (!audioBlob) return;
    const url = URL.createObjectURL(audioBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'out.wav';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-[#0f0f13] border border-white/10 rounded-3xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
      >
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <div className="flex items-center gap-2 text-white">
            <Mic className="w-5 h-5 text-indigo-400" />
            <h2 className="font-bold text-lg">Neural Audio Studio</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 text-white/50 hover:text-white transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* Left panel */}
          <div className="w-full md:w-1/2 p-4 border-r border-white/10 flex flex-col">
            <div className="flex gap-2 mb-4">
               <button onClick={() => setActiveTab('editor')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${activeTab === 'editor' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-white/5 text-white/50 hover:text-white'}`}>
                 <List className="w-3.5 h-3.5" /> Script Editor
               </button>
               <button onClick={() => setActiveTab('code')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${activeTab === 'code' ? 'bg-amber-500/20 text-amber-300' : 'bg-white/5 text-white/50 hover:text-white'}`}>
                 <Code className="w-3.5 h-3.5" /> SDK Code
               </button>
            </div>
            
            {activeTab === 'editor' ? (
              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                className="flex-1 bg-black/50 border border-white/10 rounded-xl p-4 text-sm text-white font-mono resize-none focus:outline-none focus:border-indigo-500/50"
                placeholder="Speaker: Text..."
              />
            ) : (
              <div className="flex-1 bg-black/50 border border-white/10 rounded-xl p-4 overflow-y-auto text-xs text-white/70 font-mono whitespace-pre-wrap select-all">
{`import { GoogleGenAI } from '@google/genai';
import * as fs from 'fs';

const ai = new GoogleGenAI();

const response = await ai.models.generateContent({
  model: 'gemini-3.1-flash-tts-preview',
  contents: 'Deine generierte Konversation hier...',
  config: { responseMimeType: 'audio/pcm' }
});

const pcmData = response.data; // Binary PCM
// Convert to WAV and save using wavEncoder...`}
              </div>
            )}
            
            <button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="mt-4 w-full py-3 bg-indigo-500 hover:bg-indigo-400 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {isGenerating ? 'Generating Audio...' : <><Settings2 className="w-4 h-4" /> Generate Audio Stream</>}
            </button>
          </div>

          {/* Right panel */}
          <div className="w-full md:w-1/2 p-4 flex flex-col justify-center items-center bg-black/20">
            {audioBlob ? (
              <div className="w-full space-y-6 flex flex-col items-center">
                <div className="w-24 h-24 rounded-full bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
                  <FileAudio className="w-10 h-10 text-indigo-400" />
                </div>
                <div className="w-full max-w-sm">
                  <Waveform transcript={[{start:0, end:10, text:"", speaker:""}]} currentTime={isPlaying ? currentTime : 0} duration={10} onSeek={() => {}} />
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => {
                      if (audioRef.current) {
                        if (isPlaying) audioRef.current.pause();
                        else audioRef.current.play();
                        setIsPlaying(!isPlaying);
                      }
                    }}
                    className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform"
                  >
                    <Play className="w-5 h-5 ml-1" />
                  </button>
                  <button 
                    onClick={handleDownload}
                    className="px-6 py-3 rounded-full bg-indigo-500 hover:bg-indigo-400 text-white font-bold flex items-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4" /> Download .WAV
                  </button>
                </div>
                <audio 
                  ref={audioRef} 
                  src={URL.createObjectURL(audioBlob)} 
                  onEnded={() => setIsPlaying(false)}
                  className="hidden" 
                />
              </div>
            ) : (
              <div className="text-center text-white/40 space-y-3">
                <Mic className="w-12 h-12 mx-auto opacity-20" />
                <p className="text-sm font-medium">No audio generated yet.</p>
                <p className="text-xs">Click generate to build a multi-speaker PCM stream.</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
