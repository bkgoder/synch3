const fs = require('fs');

let content = fs.readFileSync('src/data.ts', 'utf8');

// The RAW_MOCK_SHOW object is from line 35 to 118
// We can just use a regex to strip it
content = content.replace(/export const RAW_MOCK_SHOW: RawRadioShow = \{[\s\S]*?\};\n\nexport const MOCK_SHOW: RadioShow = transformShow\(RAW_MOCK_SHOW\);/g, '');

fs.writeFileSync('src/data.ts', content);
