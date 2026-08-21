const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Remove import
content = content.replace("import { MOCK_SHOW, transformShow } from './data';", "import { transformShow } from './data';");

// 2. Fix array merges
content = content.replace("const merged = [...userShows, ...transformedShows, MOCK_SHOW];", "const merged = [...userShows, ...transformedShows];");
content = content.replace("const merged = [...userShows, MOCK_SHOW];", "const merged = [...userShows];");

// 3. Fix generatedShow type
content = content.replace("let generatedShow: typeof MOCK_SHOW | null = null;", "let generatedShow: RadioShow | null = null;");

// 4. Fix selectShow type
content = content.replace("const selectShow = (show: typeof MOCK_SHOW) => {", "const selectShow = (show: RadioShow) => {");

// 5. Fix delete fallback
content = content.replace("setTimeout(() => setSelectedShow(MOCK_SHOW), 0);", "setTimeout(() => setSelectedShow(null), 0);\n          setTimeout(() => setView('home'), 0);");

// Write back
fs.writeFileSync('src/App.tsx', content);
