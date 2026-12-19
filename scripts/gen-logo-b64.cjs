const fs = require('fs');
const path = require('path');

const logoPath = path.join(__dirname, '../public/logo.jpg');
const b64 = fs.readFileSync(logoPath).toString('base64');
const content = `export const LOGO_NEUROLABS_BASE64 = 'data:image/jpeg;base64,${b64}';\n`;

const outPath = path.join(__dirname, '../src/assets/logoBase64.ts');
fs.writeFileSync(outPath, content, 'utf-8');
console.log('src/assets/logoBase64.ts written successfully, characters:', content.length);
