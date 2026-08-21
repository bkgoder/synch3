const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf8');

content = content.replace(
  "import { RadioAgentProfile } from './types';", 
  "import { RadioAgentProfile, RadioShow } from './types';"
);

fs.writeFileSync('src/App.tsx', content);
