
const fs=require('node:fs'),p='patch-network-health.cjs';let s=fs.readFileSync(p,'utf8');
const a="function once(a,b,desc){if(s.split(a).length!==2)throw Error(desc+': trecho nao localizado ou duplicado');s=s.replace(a,b);}";
const b="function once(a,b,desc){if(s.split(a).length!==2){const t=a.trimStart();if(t!==a&&s.split(t).length===2){a=t;b=b.trimStart();}else throw Error(desc+': trecho nao localizado ou duplicado');}s=s.replace(a,()=>b);}";
if(s.split(a).length!==2)throw Error('repair: funcao once ausente');
s=s.replace(a,()=>b);fs.writeFileSync(p,s);
