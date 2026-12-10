
const fs=require('node:fs');
const p='src/main.js';let s=fs.readFileSync(p,'utf8');
function replace(what,next,description){
 const count=s.split(what).length-1;if(count!==1)throw Error(description+': esperado 1 ponto, encontrado '+count);
 s=s.replace(what,next);
}
s="import { custoMana, podeGastarMana, gastarMana, regenerarMana } from './combate/mana.js';\n"+s;

const match=s.match(/const CUSTO = \{[\s\S]*?\};/);
if(!match)throw Error('Tabela de custos ausente');
let count=0;const table=match[0].replace(/([A-Za-z]+:\[\s*)0(?=\s*,)/g,(_,a)=>{count++;return a+'10';});
if(count!==7)throw Error('Esperava sete custos Q iniciais zero, encontrei '+count);
replace(match[0],table,'custos das sete vocacoes');
replace('const custo = semRecarga ? 0 : CUSTO[n][i];','const custo = custoMana(CUSTO,n,i);','custo independente da recarga');
replace('if (custo && H.mana < custo) {','if (!podeGastarMana(H,custo)) {','validacao de mana');
replace('H.mana -= custo;','gastarMana(H,custo,T); atualizarManaHUD();','debito somente em magia bem-sucedida');
replace('(semRecarga || H.mana >= CUSTO[n][i])','podeGastarMana(H,custoMana(CUSTO,n,i))','verificacao automatica');
replace("nv.textContent = fechada ? 'Nível ' + DESBLOQUEIO[i] : '';","nv.textContent = fechada ? String(DESBLOQUEIO[i]) : ''; nv.setAttribute('aria-hidden','true'); el.title = HAB[n][i].nome + ' · '+CUSTO[n][i]+' de mana'+(fechada?' · Desbloqueia no nível '+DESBLOQUEIO[i]:'');",'indicador cadeado e numero');
replace("tbs.forEach((tb, i) => tb.classList.toggle('bloq', !liberada(i, n)));","tbs.forEach((tb,i)=>{const bloqueada=!liberada(i,n);tb.classList.toggle('bloq',bloqueada);tb.dataset.nivelBloqueio=bloqueada?String(DESBLOQUEIO[i]):'';let badge=tb.querySelector('.rp-mobile-lock');if(!badge){badge=document.createElement('span');badge.className='rp-mobile-lock';badge.setAttribute('aria-hidden','true');tb.append(badge);}badge.textContent=bloqueada?String(DESBLOQUEIO[i]):'';badge.hidden=!bloqueada;});",'indicador mobile');
replace('if (H.vivo) H.mana = Math.min(H.manaMax, H.mana + EST.regen * dt);','regenerarMana(H,T,dt,EST.regen,!CFG.inimigos.length);','regeneracao com pausa');
replace(' H.mana = Math.min(H.manaMax, H.mana + H.manaMax * .12 * dt);','', 'remover regeneracao duplicada na cidade');
const hud="function atualizarManaHUD(){const bar=document.getElementById('manaBar'),txt=document.getElementById('manaTxt');if(bar)bar.style.width=(H.manaMax?H.mana/H.manaMax*100:0)+'%';const v=Math.floor(H.mana)+' / '+H.manaMax;if(txt&&txt.textContent!==v)txt.textContent=v;}\n";
replace('function usar(i) {',hud+'function usar(i) {','atualizacao imediata da interface');
fs.writeFileSync(p,s);

