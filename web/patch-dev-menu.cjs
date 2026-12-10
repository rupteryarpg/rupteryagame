
const fs=require('node:fs');
const p='src/main.js',a='src/online/account.js',m='src/mod-menu.js';
let s=fs.readFileSync(p,'utf8'),account=fs.readFileSync(a,'utf8'),menu=fs.readFileSync(m,'utf8');
function once(t,x,y){if(t.split(x).length!==2)throw Error('DEV anchor missing or repeated: '+x.slice(0,100));return t.replace(x,()=>y)}
// A fresh authenticated user lookup, not user-editable metadata, local storage or a URL flag.
account += "\nexport async function rpVerificarDev(){try{const {data,error}=await client.auth.getUser();return !error&&data?.user?.app_metadata?.rupterya_dev===true;}catch{return false;}}\n";
s="import {rpVerificarDev} from './online/account.js';\nimport {criarModMenu} from './mod-menu.js';\nimport './loja-teste.css';\n"+s;
s=once(s,'const rpGoldInfinito=false;','let rpGoldInfinito=false, rpDevAutorizado=false;');
s=once(s,"$('#load').style.display = 'none';", "$('#load').style.display = 'none';\n  rpVerificarDev().then(ok=>{if(!ok)return;rpDevAutorizado=true;rpInstalarDev();}).catch(()=>{});");
s += "\nfunction rpInstalarDev(){\n if(!rpDevAutorizado)return;\n}\n"; // actual installation must be inside game scope, not outside boot closure
s=s.replace("\nfunction rpInstalarDev(){\n if(!rpDevAutorizado)return;\n}\n","");
const install = [
"async function rpPermitirDev(){const ok=await rpVerificarDev();if(!ok){rpDevAutorizado=false;rpGoldInfinito=false;semRecarga=false;}return ok&&rpDevAutorizado;}",
"function rpInstalarDev(){",
" if(!rpDevAutorizado)return;",
" criarModMenu({itens:ITENS,classes:HEROIS,rar:RAR,tipos:TIPO,classe:()=>heroi.nome,save:()=>SAVE,ativo:()=>rpDevAutorizado&&PERFIL_ATUAL!==null&&H.vivo&&!lobbyPersonagens?.visivel(),ic,fmt:fmtSt,detalhe:rpItemCombate,pegar:async id=>{if(!await rpPermitirDev())return false;const ok=pegar(id,1);marcarInv();salvar(true);return ok;},ouro:()=>rpGoldInfinito,alternarOuro:async()=>{if(!await rpPermitirDev())return false;rpGoldInfinito=!rpGoldInfinito;if(rpGoldInfinito)SAVE.ouro=Math.max(1000000000,SAVE.ouro);salvar(true);$('#ouroN').textContent=rpGoldInfinito?'∞':SAVE.ouro;return rpGoldInfinito;},nivel:async()=>{if(!await rpPermitirDev())return;const nv=SAVE.nivel[heroi.nome];ganharXP(precisa(nv.lv)-nv.xp);salvar(true);},recarga:async()=>{if(!await rpPermitirDev())return false;semRecarga=!semRecarga;return semRecarga;},semRecarga:()=>semRecarga,parar:()=>{alternarAuto(false);pararTudo();},foco:()=>canvas.focus()});",
"}"
].join('\n');
s=once(s,'function acertarHeroi(alvo, e, n = e.danoAtaque ?? e.T.dano) {',install+'\nfunction acertarHeroi(alvo, e, n = e.danoAtaque ?? e.T.dano) {');
menu=once(menu,"!itens[id].bestiario&&(!classe||","(!classe||");
menu=once(menu,"btn.textContent='MOD MENU'","btn.textContent='DEV MENU'");
menu=menu.replaceAll("MOD MENU","DEV MENU").replaceAll("LABORATÓRIO LOCAL","CONTA DE DESENVOLVEDOR").replaceAll("Mod Menu","Dev Menu");
menu=once(menu,'<button id="rpGearClose">Fechar</button>','<button id="rpDevLevel">+1 nível</button><button id="rpDevCooldown">Sem recarga: OFF</button><button id="rpGearClose">Fechar</button>');
menu=once(menu,"b.onclick=()=>{if(!api.ativo())return;const ok=api.pegar(id);","b.onclick=async()=>{if(!api.ativo())return;const ok=await api.pegar(id);");
menu=once(menu,"el('rpGoldToggle').onclick=()=>{api.alternarOuro();render()};","el('rpGoldToggle').onclick=async()=>{await api.alternarOuro();render()};el('rpDevLevel').onclick=async()=>{if(api.ativo())await api.nivel();render();};el('rpDevCooldown').onclick=async()=>{if(!api.ativo())return;const on=await api.recarga();el('rpDevCooldown').textContent='Sem recarga: '+(on?'ON':'OFF');el('rpDevCooldown').classList.toggle('on',on);};");
fs.writeFileSync(p,s);fs.writeFileSync(a,account);fs.writeFileSync(m,menu);
console.log('DEV MENU: verified Auth app_metadata; server check before each operation; online accounts preserved.');
