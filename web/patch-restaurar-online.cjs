
const fs=require('node:fs');
for(const p of ['src/main.js','src/lobby/personagens.js','src/lobby/lobby.js']){
 let s=fs.readFileSync(p,'utf8');
 if(s.includes("const rpLabStorage=")){
  const n=s.split('\n');const i=n.findIndex(l=>l.startsWith('const rpLabStorage=')&&l.includes('rp-lab-v2:'));if(i<0)throw Error('Lab storage wrapper not found '+p);
  n.splice(i,1);s=n.join('\n').replace(/\brpLabStorage\b/g,'localStorage');
 }
 if(p==='src/main.js'){
  function once(a,b,label){if(s.split(a).length!==2)throw Error(label+': ponto nao unico');s=s.replace(a,()=>b)}
  once('const REDE_LOCAL = true;','const REDE_LOCAL = false;','rede Supabase');
  once("import {criarModMenu} from './mod-menu.js';\n",'','retirar import mod');
  once("import './loja-teste.css';\n",'','retirar CSS mod');
  once('let rpGoldInfinito=false;','const rpGoldInfinito=false;','ouro infinito desabilitado');
  const lines=s.split('\n'),matches=lines.map((l,i)=>({l,i})).filter(x=>x.l.includes('criarModMenu({itens:ITENS'));
  if(matches.length!==1)throw Error('Chamada do Mod Menu inesperada');
  const line=matches[0].l;
  if(!line.trim().startsWith('criarModMenu(')||!line.trim().endsWith('});'))throw Error('Limites do Mod Menu inesperados');
  lines.splice(matches[0].i,1);s=lines.join('\n');
  for(const id of ['bNivel','bRecarga']){
   const re=new RegExp("^.*?\\$\\('#"+id+"'\\)\\.addEventListener\\('click'.*$",'m');
   if(!re.test(s))throw Error('Botao debug ausente '+id);
   s=s.replace(re,"{const b=document.getElementById('"+id+"');if(b){b.disabled=true;b.hidden=true;b.style.display='none';}}");
  }
  // Avoid keeping the old exposed no-cooldown setter available in the public version.
  s=s.replace('semRecarga:v => semRecarga = v','semRecarga:()=>false');
  // Eliminate any test-mode persistence hooks: the actual account adapter is installed next.
  if(/rp-lab-v2:|rpLabStorage|criarModMenu\s*\(|rpGoldInfinito\s*=\s*!/.test(s))throw Error('Codigo de laboratorio residual');
 }
 fs.writeFileSync(p,s);
}
console.log('ONLINE RELEASE: rede real; saves originais; Mod Menu fora da versao online; controles de teste desativados.');
