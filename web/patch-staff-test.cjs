
const fs=require('node:fs'),p='src/main.js',a='src/online/account.js',m='src/mod-menu.js';
let s=fs.readFileSync(p,'utf8'),acc=fs.readFileSync(a,'utf8'),menu=fs.readFileSync(m,'utf8');
function once(t,x,y){if(t.split(x).length!==2)throw Error('staff anchor '+x.slice(0,100));return t.replace(x,()=>y)}
acc=once(acc,"const TABLE='rupterya_account_saves';","const TABLE='rupterya_test_account_saves';");
acc=once(acc,"storageKey:'rupterya-auth-v1'","storageKey:'rupterya-staff-test-auth-v1'");
acc=once(acc,"data?.user?.app_metadata?.rupterya_dev===true","(data?.user?.app_metadata?.rupterya_dev===true||data?.user?.app_metadata?.rupterya_moderator===true)");
s="import {xpParaNivel,NIVEL_MAX_TESTE} from './combate/nivel-teste.js';\n"+s;
s=once(s,'const REDE_LOCAL = false;','const REDE_LOCAL = true;');
s=once(s,"nivel:async()=>{if(!await rpPermitirDev())return;const nv=SAVE.nivel[heroi.nome];ganharXP(precisa(nv.lv)-nv.xp);salvar(true);}","nivelAtual:()=>heroi?SAVE.nivel[heroi.nome]?.lv||1:1,nivel:async alvo=>{const personagem=heroi,save=SAVE,perfil=PERFIL_ATUAL;if(!personagem||perfil===null||!await rpPermitirDev()||heroi!==personagem||SAVE!==save||PERFIL_ATUAL!==perfil||!H.vivo||lobbyPersonagens?.visivel())return {ok:false,msg:'Entre com um personagem autorizado.'};const nv=SAVE.nivel[personagem.nome];const n=Number(alvo),xp=xpParaNivel(nv.lv,nv.xp,n,precisa);if(xp===null)return {ok:false,msg:'Escolha um nível acima do atual e até '+NIVEL_MAX_TESTE+'.'};ganharXP(xp);salvar(true);return {ok:true,msg:personagem.nome+' agora está no nível '+SAVE.nivel[personagem.nome].lv+'.'};}");
menu=once(menu,'<button id="rpDevLevel">+1 nível</button>','<button id="rpDevLevelOne">+1 nível</button>');
menu=once(menu,'<nav id="rpGearTabs"','<div class="rp-gear-filters rp-staff-level"><strong id="rpDevCurrent">Nível atual</strong><label for="rpDevTarget">Nível desejado</label><input id="rpDevTarget" type="number" min="2" max="100" step="1" value="50" style="width:70px;flex:none;min-width:0"><button id="rpDevLevel">Aplicar nível</button><button data-rp-level="10">10</button><button data-rp-level="25">25</button><button data-rp-level="50">50</button><button data-rp-level="75">75</button><button data-rp-level="100">100</button></div><nav id="rpGearTabs"');
menu=once(menu,"el('rpGearSaldo').textContent=","el('rpDevCurrent').textContent='Nível atual: '+api.nivelAtual();el('rpGearSaldo').textContent=");
menu=once(menu,"el('rpDevLevel').onclick=async()=>{if(api.ativo())await api.nivel();render();};","let rpNivelOcupado=false;const rpAplicarNivel=async n=>{if(!api.ativo()||rpNivelOcupado)return;rpNivelOcupado=true;try{const r=await api.nivel(n);el('rpGearMsg').textContent=r.msg;render();}finally{rpNivelOcupado=false;}};el('rpDevLevel').onclick=()=>rpAplicarNivel(Number(el('rpDevTarget').value));el('rpDevLevelOne').onclick=()=>rpAplicarNivel(api.nivelAtual()+1);for(const b of modal.querySelectorAll('[data-rp-level]'))b.onclick=()=>{el('rpDevTarget').value=b.dataset.rpLevel;};");
menu=menu.replaceAll("CONTA DE DESENVOLVEDOR","AMBIENTE DE TESTES · EQUIPE");
fs.writeFileSync(p,s);fs.writeFileSync(a,acc);fs.writeFileSync(m,menu);
fs.appendFileSync('src/loja-teste.css','\n.rp-staff-level{border:1px solid #96733c;padding:9px;border-radius:6px;background:#29271d}.rp-staff-level strong{color:#efd49a}.rp-staff-level label{font-size:12px}\n');
console.log('STAFF TEST: saves separados, autorizacao DEV ou moderador, rede local e nivel selecionavel ate 100.');
