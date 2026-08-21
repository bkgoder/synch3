const fs = require('fs');

const voicesRaw = `
Achernar
Current
Soft
Higher pitch

Achird
Friendly
Lower middle pitch

Algenib
Gravelly
Lower pitch

Algieba
Smooth
Lower pitch

Alnilam
Firm
Lower middle pitch

Aoede
Breezy
Middle pitch

Autonoe
Bright
Middle pitch

Callirrhoe
Easy-going
Middle pitch

Charon
Informative
Lower pitch

Despina
Smooth
Middle pitch

Enceladus
Breathy
Lower pitch

Erinome
Clear
Middle pitch

Fenrir
Excitable
Lower middle pitch

Gacrux
Mature
Middle pitch

Iapetus
Clear
Lower middle pitch

Kore
Firm
Middle pitch

Laomedeia
Upbeat
Higher pitch

Leda
Youthful
Higher pitch

Orus
Firm
Lower middle pitch

Puck
Upbeat
Middle pitch

Pulcherrima
Forward
Middle pitch

Rasalgethi
Informative
Middle pitch

Sadachbia
Lively
Lower pitch

Sadaltager
Knowledgeable
Middle pitch

Schedar
Even
Lower middle pitch

Sulafat
Warm
Middle pitch

Umbriel
Easy-going
Lower middle pitch

Vindemiatrix
Gentle
Middle pitch

Zephyr
Bright
Higher pitch

Zubenelgenubi
Casual
Lower middle pitch
`;

const blocks = voicesRaw.trim().split('\n\n');
const result = [];

for (const block of blocks) {
  const lines = block.split('\n');
  if (lines.length >= 3) {
    const id = lines[0].trim();
    // Some entries have 4 lines, some have 3.
    // e.g. Achernar -> Current, Soft, Higher pitch
    // Achird -> Friendly, Lower middle pitch
    let tone = lines.slice(1).map(l => l.trim()).join(', ');
    
    result.push({
      id: id,
      label: id,
      name: id + ' (AI Studio)',
      gender: 'Neutral',
      style: tone,
      language: 'English',
      isGermanStudio: false,
      sampleText: 'Hello, this is a sample text for the ' + id + ' voice.',
      tone: tone
    });
  }
}

console.log(JSON.stringify(result, null, 2));
