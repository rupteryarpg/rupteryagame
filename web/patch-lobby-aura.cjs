const fs=require('node:fs');
const file='src/lobby/lobby-brisa.js';let s=fs.readFileSync(file,'utf8');
const a="from './lobby-vfx.js';",b="from './lobby-aura.js';";
if(s.split(a).length!==2)throw Error('Unexpected lobby VFX import');
s=s.replace(a,b);fs.writeFileSync(file,s);
console.log('[Lobby Aura] New rising golden threads and independent meadow breeze active.');