set -e;
VERCEL= npm test;
npm ci --prefix servidor/teste --ignore-scripts --no-audit --no-fund;
node servidor/teste/monge-chi.cjs;
node servidor/teste/mecanicas.cjs;
npm install --prefix /tmp/qa --no-audit --no-fund --ignore-scripts @sparticuz/chromium@158.0.1;
export NODE_PATH="$PWD/servidor/teste/node_modules";
CHROMIUM_PATH=$(node --input-type=module -e 'import C from "/tmp/qa/node_modules/@sparticuz/chromium/build/index.js";
console.log(await C.executablePath())');
export CHROMIUM_PATH;
export LD_LIBRARY_PATH="/tmp/al2023/lib:$LD_LIBRARY_PATH";
export FONTCONFIG_PATH=/tmp/fonts;

cp servidor/catalogo.sql /tmp/prev.sql;
npm run catalogo;
node -e "const fs=require('fs'); require('assert')(fs.readFileSync('/tmp/prev.sql').equals(fs.readFileSync('servidor/catalogo.sql')))";
npm run build
