const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf8');

// Replace single-line console.logs
content = content.replace(/console\.log\([^;]*\);/g, '');

fs.writeFileSync('src/App.tsx', content);
