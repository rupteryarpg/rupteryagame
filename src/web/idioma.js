// Idiomas do jogo. O código continua em português; aqui o texto é trocado quando chega à tela (página, dicas e canvas).
// Dicionários: idiomas/<língua>.json, { texto em português: tradução }. Número vira #, o que varia vira {0}, {1}… (ferramentas/idiomas.cjs).
// Em português nada disto roda: sem observador, sem troca, sem arquivo a mais.
(()=>{
'use strict'
const LISTA=[['pt','Português'],['en','English'],['es','Español'],['ru','Русский'],['zh','中文']],CHAVE='rp-idioma',TAG={pt:'pt-BR',en:'en',es:'es',ru:'ru',zh:'zh-CN'};
const raiz=document.documentElement,ARQ=window.RP_IDIOMAS||{/*IDIOMAS*/};
const guardado=()=>{try{return localStorage.getItem(CHAVE)}catch{return null}};
// Quem já jogou neste navegador fica em português até escolher. Navegador novo abre na língua dele, se a tivermos.
function primeira(){
 const g=guardado();if(LISTA.some(l=>l[0]===g))return g;
 try{for(let i=0;i<localStorage.length;i++)if(/^(rp|sb|rupterya|ra|kt|ol)[-_.]/i.test(localStorage.key(i)))return 'pt'}catch{return 'pt'}
 for(const n of navigator.languages||[navigator.language||'']){const c=String(n).slice(0,2).toLowerCase();if(LISTA.some(l=>l[0]===c))return c}
 return 'pt'
}
let lingua='pt',dic=null,vigia=null;const falta=new Set(),nomes=new Set(),inverso=new Map();
// ─── o dicionário na memória ───
const NUM=/\d[\d.,]*\d|\d/g,LETRA=/\p{L}/u,MARCA=/[\uE000-\uEFFF]/g,esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function monta(bruto){
 const exato=new Map(),solto=new Map(),moldes=[];
 for(const [pt,v] of Object.entries(bruto)){
  const t=v===0?pt:v;exato.set(pt,t);const b=pt.toLowerCase();if(!solto.has(b))solto.set(b,t);
  if(/\{\d\}/.test(pt)){const partes=pt.split(/\{\d+\}/),maior=partes.reduce((a,x)=>x.replace(/#/g,'').trim().length>a.length?x.split('#').sort((p,q)=>q.length-p.length)[0]:a,'');
   moldes.push({pt,t,ancora:maior,peso:partes.join('').replace(/[^\p{L}]/gu,'').length,re:null})}
 }
 moldes.sort((a,b)=>b.peso-a.peso||b.pt.length-a.pt.length);
 return {exato,solto,moldes,cache:new Map()}
}
const compila=m=>{let g=0;m.ordem=[];m.re=new RegExp('^'+m.pt.split(/(\{\d+\}|#)/).map(p=>p==='#'?(m.ordem.push('#'),g++,'([\\uE000-\\uEFFF])'):/^\{\d+\}$/.test(p)?(m.ordem.push(p),g++,'(.+?)'):esc(p)).join('')+'$','su')};
// Número escrito à brasileira → do jeito da língua.
function numero(s){
 if(lingua==='es'||!/^\d{1,3}(\.\d{3})+(,\d+)?$|^\d+,\d+$/.test(s))return s;
 const [i,d]=s.split(',');return lingua==='ru'?i.replace(/\./g,'\u00A0')+(d?','+d:''):i.replace(/\./g,',')+(d?'.'+d:'')
}
// Troca # e #1, #2… da tradução pelos números na ordem do português.
const poeNum=(t,ns)=>{let k=0;return t.replace(/#(\d)?/g,(a,n)=>(n?ns[n-1]:ns[k++])??a)};
// s já vem com os números trocados por marcas. Devolve null quando não conhece.
function acha(s,fundo=0){
 const lim=s.trim();if(!lim)return s;if(!LETRA.test(lim.replace(MARCA,'')))return s;
 const pre=s.slice(0,s.indexOf(lim)),pos=s.slice(pre.length+lim.length),volta=x=>x==null?null:pre+x+pos;
 const ns=lim.match(MARCA)||[],k=ns.length?lim.replace(MARCA,'#'):lim;
 let t=dic.exato.get(k);if(t!=null)return volta(poeNum(t,ns));
 // Nome de jogador fica como é (só perde para uma palavra exata da tela: há quem se chame Forja).
 if(nomes.has(lim))return s;
 t=dic.solto.get(k.toLowerCase());if(t!=null){const l=k.replace(/[^\p{L}]/gu,'');if(l.length>1&&l===l.toUpperCase())t=t.toUpperCase();else if(/^\p{Ll}/u.test(l))t=t.charAt(0).toLowerCase()+t.slice(1);else t=t.charAt(0).toUpperCase()+t.slice(1);return volta(poeNum(t,ns))}
 if(fundo>5)return null;
 const parte=(sep,junta=sep)=>{const p=lim.split(sep);let sabe=0;const o=p.map(x=>{const r=acha(x,fundo+1);if(r!=null&&LETRA.test(x))sabe++;return r??x});return sabe?volta(o.join(junta)):null};
 for(const sep of ['\n',' · ',' — '])if(lim.includes(sep)){const r=parte(sep);if(r!=null)return r}
 for(const m of dic.moldes){
  if(m.ancora&&!lim.includes(m.ancora))continue;if(!m.peso)continue;if(!m.re)compila(m);const c=m.re.exec(lim);if(!c)continue;
  const v={},hs=[];let serve=true;m.ordem.forEach((o,i)=>{if(o==='#')hs.push(c[i+1]);else{const r=acha(c[i+1],fundo+1);if(r==null&&m.peso<6&&LETRA.test(c[i+1].replace(MARCA,'')))serve=false;v[o]=r??c[i+1]}});
  if(serve)return volta(poeNum(m.t,hs).replace(/\{\d+\}/g,a=>v[a]??a))
 }
 // Enfeite em volta (★, ▲, parênteses, dois-pontos) e pedaços soltos.
 const e=/^([^\p{L}{]*)([\s\S]*?)([^\p{L}}]*)$/u.exec(lim);
 if(e&&(e[1]||e[3])&&e[2]&&e[2]!==lim){const r=acha(e[2],fundo+1);if(r!=null)return volta(e[1]+r+e[3])}
 for(const sep of [': ',' + ',' → ',' × ',' (',') ',', ',' / ','. ','! ',' e '])if(lim.includes(sep)){const r=parte(sep,sep===' e '?({en:' and ',es:' y ',ru:' и ',zh:'和'})[lingua]:sep);if(r!=null)return r}
 return null
}
function T(s){
 if(lingua==='pt'||!dic||s==null)return s;s=String(s);
 if(!LETRA.test(s))return lingua==='es'?s:s.replace(NUM,numero);
 let r=dic.cache.get(s);if(r!==undefined)return r;
 // Texto já traduzido que o jogo copiou de um lugar para outro (uma dica, um título): volta ao português antes.
 const pt=inverso.get(s);if(pt!==undefined&&!dic.exato.has(s))s=pt;
 const ns=[],m=s.replace(/\u00A0/g,' ').replace(NUM,n=>{ns.push(n);return String.fromCharCode(0xE000+ns.length-1)}),a=ns.length>4000?null:acha(m);
 if(a==null&&!nomes.has(s.trim()))falta.add(s.trim());
 r=(a??m).replace(MARCA,c=>numero(ns[c.charCodeAt(0)-0xE000]));
 if(dic.cache.size>6000)dic.cache.clear();dic.cache.set(s,r);if(r!==s){if(inverso.size>8000)inverso.clear();inverso.set(r,s)}return r
}
// ─── a página ───
const feito=new WeakMap(),feitoAt=new WeakMap(),ATRIB=['title','aria-label','placeholder','alt','data-nome','data-action'],PULA=new Set(['SCRIPT','STYLE','NOSCRIPT','TEXTAREA']);
const fora=e=>!e||PULA.has(e.nodeName)||!!e.closest?.('[translate=no]');
function texto(n){
 const m=feito.get(n),agora=n.data;if(m&&m.t===agora&&m.l===lingua)return;const o=m&&m.t===agora?m.o:agora;
 const e=n.parentElement;if(fora(e))return;const t=T(o);
 if(e.nodeName==='OPTION'&&t!==o&&!e.hasAttribute('value'))e.setAttribute('value',o.trim());
 feito.set(n,{o,t,l:lingua});if(t!==agora)n.data=t
}
function atributo(e,a){
 const v=e.getAttribute(a);if(v==null)return;let M=feitoAt.get(e);const m=M?.[a];if(m&&m.t===v&&m.l===lingua)return;const o=m&&m.t===v?m.o:v;if(fora(e))return;
 const t=T(o);if(!M)feitoAt.set(e,M={});M[a]={o,t,l:lingua};if(t!==v)e.setAttribute(a,t)
}
function percorre(r){
 if(r.nodeType===3)return texto(r);if(r.nodeType!==1&&r.nodeType!==9&&r.nodeType!==11)return;
 const w=document.createTreeWalker(r,5,{acceptNode:n=>n.nodeType===1&&PULA.has(n.nodeName)?2:1});
 for(let n=w.currentNode;n;n=w.nextNode())if(n.nodeType===3)texto(n);else if(n.nodeType===1)for(const a of ATRIB)if(n.hasAttribute(a))atributo(n,a)
}
function vigiar(){
 if(vigia)return;
 vigia=new MutationObserver(l=>{for(const m of l){if(m.type==='characterData')texto(m.target);else if(m.type==='attributes')atributo(m.target,m.attributeName);else for(const n of m.addedNodes)percorre(n)}});
 vigia.observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATRIB})
}
// Quem lê o texto da tela (o jogo compara antes de escrever) recebe sempre o português.
let remendado=false;
function remenda(){
 if(remendado)return;remendado=true;
 const d=Object.getOwnPropertyDescriptor(Node.prototype,'textContent'),original=n=>{const m=feito.get(n);return m&&m.t===n.data?m.o:n.data};
 const le=n=>{if(n.nodeType===3)return original(n);const f=n.firstChild;if(!f)return d.get.call(n);if(f===n.lastChild&&f.nodeType===3)return original(f);
  let s='';const w=document.createTreeWalker(n,4);for(let t=w.nextNode();t;t=w.nextNode())s+=original(t);return s};
 // O jogo já põe o dele em Element (não reescreve texto igual): embrulha os dois.
 for(const A of [Node.prototype,Element.prototype]){const e=Object.getOwnPropertyDescriptor(A,'textContent');if(e?.get)Object.defineProperty(A,'textContent',{configurable:true,enumerable:true,get(){return lingua==='pt'||this.nodeType===8||this.nodeType===9?e.get.call(this):le(this)},
  set(v){if(lingua!=='pt'&&this.nodeType===1){const f=this.firstChild;if(f&&f===this.lastChild&&f.nodeType===3&&original(f)===String(v??''))return}e.set.call(this,v)}})}
 // O que é desenhado no canvas. ctx.cru=true desenha como veio (nome de jogador).
 for(const C of [window.CanvasRenderingContext2D,window.OffscreenCanvasRenderingContext2D])if(C)for(const k of ['fillText','strokeText','measureText']){const f=C.prototype[k];C.prototype[k]=function(s,...r){return f.call(this,lingua==='pt'||this.cru?s:T(s),...r)}}
 for(const k of ['confirm','alert','prompt']){const f=window[k]?.bind(window);if(f)window[k]=(m,...r)=>f(T(m),...r)}
 // Nome de jogador nunca é traduzido, mesmo que seja uma palavra do jogo: guarda os que chegam do servidor.
 const pega=s=>{if(typeof s==='string'&&s.includes('"nick'))for(const m of s.matchAll(/"nick[a-z_]*"\s*:\s*"((?:[^"\\]|\\.)*)"/g))if(m[1]&&nomes.size<5000&&!nomes.has(m[1])){nomes.add(m[1]);dic?.cache.delete(m[1])}};
 const jp=JSON.parse;JSON.parse=function(s,...r){if(lingua!=='pt')pega(s);return jp.call(this,s,...r)};
 if(window.Response){const j=Response.prototype.json;Response.prototype.json=function(){return lingua==='pt'?j.call(this):this.text().then(s=>JSON.parse(s))}}
}
// Texto que mora no CSS (content:var(--tx-…,"…")).
const NO_CSS={'--tx-mapa':'Mapa','--tx-tela':'Tela','--tx-cacada':'Caçada','--tx-sem-monstro':'Nenhum monstro por perto','--tx-xp':'XP'};
const baixados={};
async function dados(l){return baixados[l]??=typeof ARQ[l]==='string'?await fetch(ARQ[l]).then(r=>{if(!r.ok)throw Error('Idioma '+l);return r.json()}):ARQ[l]}
let vez=0;
async function trocar(l,salva=true){
 if(!LISTA.some(x=>x[0]===l))return false;const minha=++vez;let novo=null;
 if(l!=='pt'){try{novo=monta(await dados(l))}catch(e){delete baixados[l];return false}if(minha!==vez)return false}
 // A letra de pixel chega antes do texto: placa desenhada no canvas não se refaz sozinha.
 if((l==='ru'||l==='zh')&&document.fonts?.load)await Promise.race([Promise.all(['Jersey','Jacquard'].map(f=>document.fonts.load('16px '+f,l==='ru'?'Ж':'中'))).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
 if(minha!==vez)return false;
 lingua=l;dic=novo;falta.clear();if(salva)try{localStorage.setItem(CHAVE,l)}catch{}
 raiz.lang=TAG[l];raiz.dataset.idioma=l;for(const k in NO_CSS)l==='pt'?raiz.style.removeProperty(k):raiz.style.setProperty(k,JSON.stringify(T(NO_CSS[k])));
 if(l!=='pt')remenda();if(l!=='pt'||vigia){vigiar();percorre(document)}
 dispatchEvent(new CustomEvent('rp-idioma',{detail:l}));return true
}
// Botões de bandeira: na entrada e na janela Interface.
function seletor(){
 const g=document.createElement('div');g.className='rp-linguas';g.setAttribute('role','group');g.setAttribute('translate','no');g.setAttribute('aria-label','Idioma · Language');
 const marca=()=>{for(const b of g.children)b.setAttribute('aria-pressed',String(b.dataset.lingua===lingua))};
 for(const [l,nome] of LISTA){const b=document.createElement('button');b.type='button';b.dataset.lingua=l;b.title=nome;b.setAttribute('aria-label',nome);const i=document.createElement('i');i.setAttribute('aria-hidden','true');b.append(i,l.toUpperCase());b.onclick=()=>trocar(l);g.append(b)}
 marca();addEventListener('rp-idioma',marca);return g
}
window.RPIdioma={T,trocar,seletor,falta,nomes,LISTA,get atual(){return lingua},
 // Para as buscas: acha pelo nome em português e pelo da língua escolhida.
 busca:s=>lingua==='pt'||s==null?s:s+' '+T(s)};
const l=primeira();
if(l!=='pt'){raiz.classList.add('rp-traduz');const solta=()=>raiz.classList.remove('rp-traduz');setTimeout(solta,2500);trocar(l,false).then(solta,solta)}
const entrada=()=>{const c=document.querySelector('#gate-access .gate-cavern')||document.querySelector('#gate-access');if(c&&!c.querySelector('.rp-linguas'))c.append(seletor())};
document.readyState==='loading'?addEventListener('DOMContentLoaded',entrada):entrada()
})();
