
const fs=require('node:fs'),path=require('node:path');
const files=['src/main.js','src/lobby/personagens.js','src/lobby/lobby.js'];
let changes=0;
for(const p of files){
 let s=fs.readFileSync(p,'utf8');
 const matches=[...s.matchAll(/\blocalStorage\b/g)].length;
 if(matches){
  s="import { gameStorage } from '"+(p==='src/main.js'?'./online/account.js':'../online/account.js')+"';\n"+s.replace(/\blocalStorage\b/g,'gameStorage');
  changes+=matches;
 }
 if(p==='src/main.js'){
  const target='function gravar() {';
  if(s.split(target).length!==2)throw Error('Nao foi localizada a funcao de salvamento');
  s=s.replace(target,'window.rpFlushGame = () => gravar();\n'+target);
 }
 fs.writeFileSync(p,s);
}
if(changes<5)throw Error('Poucos pontos de armazenamento encontrados');
const html='index.html';let s=fs.readFileSync(html,'utf8');
if(!s.includes('src="./src/main.js"'))throw Error('Entrada principal nao localizada');
s=s.replace('src="./src/main.js"','src="./src/online/account.js"');
s=s.replace('if(!window.__jogo){','if(!window.__jogo&&!document.getElementById("rpAccountGate")){');
fs.writeFileSync(html,s);
console.log('Armazenamento por conta integrado: '+changes+' referencias.');
