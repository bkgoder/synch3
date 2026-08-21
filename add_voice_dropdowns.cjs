const fs = require('fs');
let content = fs.readFileSync('src/components/LiveDebateSettingsModal.tsx', 'utf8');

const speakerAInsertion = `                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Avatar Emoji & Studio-Ort</label>`;

const newSpeakerAFields = `                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Stimme (Voice Profile)</label>
                  <select
                    value={localA.voice}
                    onChange={(e) => setLocalA({ ...localA, voice: e.target.value })}
                    className="w-full bg-black/50 border border-white/15 focus:border-blue-400 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none appearance-none"
                  >
                    {AVAILABLE_GERMAN_STUDIO_VOICES.map(v => (
                      <option key={v.id} value={v.id}>{v.label} ({v.gender})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Avatar Emoji & Studio-Ort</label>`;

const speakerBInsertion = `                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Avatar Emoji & Studio-Ort</label>`;

const newSpeakerBFields = `                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Stimme (Voice Profile)</label>
                  <select
                    value={localB.voice}
                    onChange={(e) => setLocalB({ ...localB, voice: e.target.value })}
                    className="w-full bg-black/50 border border-white/15 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none appearance-none"
                  >
                    {AVAILABLE_GERMAN_STUDIO_VOICES.map(v => (
                      <option key={v.id} value={v.id}>{v.label} ({v.gender})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Avatar Emoji & Studio-Ort</label>`;

// Be careful to only replace the second occurrence for speaker B, and first for speaker A.
// Actually, let's just do it by replacing the block but with careful matching.
// I will split by the insertion text.
const parts = content.split(speakerAInsertion);
if (parts.length === 4) { // usually 3 speakers have this field A, B, C
  content = parts[0] + newSpeakerAFields + parts[1] + newSpeakerBFields + parts[2] + speakerAInsertion + parts[3]; // leave C alone, or do C too?
  fs.writeFileSync('src/components/LiveDebateSettingsModal.tsx', content);
  console.log("Added Voice dropdowns for Speaker A and B");
} else {
  console.log("Could not find insertion points. Parts length: " + parts.length);
}
