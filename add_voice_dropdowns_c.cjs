const fs = require('fs');
let content = fs.readFileSync('src/components/LiveDebateSettingsModal.tsx', 'utf8');

const speakerCInsertion = `                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Avatar Emoji & Studio-Ort</label>`;

// It will now have 2 occurrences of the insertion because we replaced 2 of the 3.
const parts = content.split(speakerCInsertion);
if (parts.length === 2) {
  const newSpeakerCFields = `                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Stimme (Voice Profile)</label>
                  <select
                    value={localC.voice}
                    onChange={(e) => setLocalC({ ...localC, voice: e.target.value })}
                    className="w-full bg-black/50 border border-white/15 focus:border-purple-400 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none appearance-none"
                  >
                    {AVAILABLE_GERMAN_STUDIO_VOICES.map(v => (
                      <option key={v.id} value={v.id}>{v.label} ({v.gender})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1.5">Avatar Emoji & Studio-Ort</label>`;
  
  content = parts[0] + newSpeakerCFields + parts[1];
  fs.writeFileSync('src/components/LiveDebateSettingsModal.tsx', content);
  console.log("Added Voice dropdowns for Speaker C");
} else {
  console.log("C parts: " + parts.length);
}
