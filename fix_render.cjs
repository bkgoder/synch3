const fs = require('fs');
let lines = fs.readFileSync('src/App.tsx', 'utf8').split('\n');

for (let i = 2400; i < 2420; i++) {
  if (lines[i].includes('  return (')) {
    lines.splice(i, 0, '  if (!selectedShow) return <div className="min-h-screen bg-black" />;', '');
    break;
  }
}

fs.writeFileSync('src/App.tsx', lines.join('\n'));
