
const fs=require('node:fs'),p='patch-remote-state.cjs';
const linhas=fs.readFileSync(p,'utf8').split('\n');
const index=linhas.findIndex(l=>l.includes(',"alvo da bola de fogo");'));
if(index<0)throw Error('ancora Q ausente');
linhas[index]="inFn('function lancarFogo(alvo)','function gelo()',q=>{const i=q.indexOf('  agendar(');if(i<0||!q.includes('let p =')&&!q.includes('let p='))throw Error('projetil Q sem alvo');return q.slice(0,i)+'  rpAnotarAlvo(p);\\n'+q.slice(i);});";
fs.writeFileSync(p,linhas.join('\n'));
