
const fs=require('node:fs'),p='src/online/account.js';let s=fs.readFileSync(p,'utf8');
if(s.includes('escolherSalvamento'))throw Error('Patch de recuperacao ja aplicado');
s="import { escolherSalvamento } from './account-recovery.js';\n"+s;
const a=s.indexOf('  if(draft&&draft.revision===revision');
const b=s.indexOf('\n }catch{}',a);
if(a<0||b<0||!s.slice(a,b).includes("window.confirm('Existe um progresso não sincronizado"))throw Error('Bloco de recuperacao nao localizado');
s=s.slice(0,a)+
"  const escolha=escolherSalvamento(row,draft);\n"+
"  state=escolha.state;dirty=escolha.dirty;\n"+
"  if(escolha.action==='clear')nativeStorage.removeItem(backupKey());\n"+
"  if(escolha.action==='archive'){\n"+
"   nativeStorage.setItem(backupKey()+':conflito:'+draft.revision+':'+Date.now(),JSON.stringify(draft));\n"+
"   nativeStorage.removeItem(backupKey());\n"+
"  }"+s.slice(b);
fs.writeFileSync(p,s);
console.log('Recuperacao automatica sem popup: OK');
