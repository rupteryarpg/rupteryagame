// Efeitos negativos no herói, com ícone em cima da barra de XP (pedido do dono, 25/12/2026: "Efeitos negativos no personagem deve ficar mostrando
// ícones aqui em cima [...] ao passar o mouse em cima ler o efeito do ícone, um Escudo quebrado −30% de defesa física").
// Aqui só se mostra: cada linha lê o estado que o jogo já usa na conta. Efeito novo no herói = uma linha em LISTA e um ícone x- em arte/ui/icones-habilidade.py.
//  ate   instante (worldTime) em que acaba · dura  duração cheia, para a barrinha · solto  sem contagem: dura enquanto o herói fica no lugar
window.RPMales=(()=>{
'use strict';
const pct=v=>Math.round(v*100)+'%',num=v=>v.toLocaleString('pt-BR'),CHAO={poison:['x-veneno','Envenenado'],fire:['x-queima','Queimando']};
const chao=()=>CHAO[p.chao?.kind]||['x-alma','Chama das almas'];
const LISTA=[
 {id:'pedra',icone:()=>'x-pedra',nome:()=>'Petrificado',ate:()=>p.presoAte,dura:()=>2.5,faz:()=>'Você não anda, não ataca e não usa habilidades.',causa:()=>'Olhar da Medusa'},
 {id:'armadura',icone:()=>'x-armadura',nome:()=>'Armadura Quebrada',ate:()=>p.fragilAte,dura:()=>RPCombat.FRAGIL.dura,faz:()=>'Defesa física −'+pct(RPCombat.FRAGIL.corte),causa:()=>'Laser do Ciclope'},
 {id:'lento',icone:()=>'x-lento',nome:()=>'Lentidão',ate:()=>p.slowUntil,dura:()=>1.2,solto:true,faz:()=>'Velocidade −'+pct(1-Armory.stars.speed(1)),causa:()=>'Saia de cima da poça para passar.'},
 {id:'chao',icone:()=>chao()[0],nome:()=>chao()[1],ate:()=>p.chao?.ate,dura:()=>1,solto:true,faz:()=>'−'+num(p.chao.dano)+' de vida a cada 0,7 s',causa:()=>'Saia de cima do chão que fere.'}
];
const caixa=document.createElement('div');caixa.id='rp-males';caixa.setAttribute('aria-label','Efeitos negativos');caixa.hidden=true;
const dica=document.createElement('div');dica.id='rp-mal-dica';dica.setAttribute('role','tooltip');dica.hidden=true;
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s)e.textContent=s;return e};
let aberta=null,escrita='',ateToque=0;const vivos=new Map();
const ativos=()=>typeof p==='undefined'||!p||!ready||p.dead?[]:LISTA.filter(m=>m.ate()>worldTime);
// Só reescreve quando algum texto muda, para a tradução não trabalhar à toa.
function mostra(m){
 aberta=m.id;const L=[['b',m.nome()],['span',m.faz()],['i',m.causa()],...(m.solto?[]:[['small','Acaba em '+Math.ceil(m.ate()-worldTime)+' s']])],k=L.join('|');
 if(k!==escrita){escrita=k;dica.replaceChildren(...L.map(([t,s])=>el(t,'',s)))}
 dica.hidden=false;const b=vivos.get(m.id)?.b;if(b)dica.style.left=b.offsetLeft+'px'
}
function esconde(){aberta=null;dica.hidden=true}
function cria(m){
 const b=el('button','rp-mal');b.type='button';b.dataset.mal=m.id;const n=el('b'),i=el('i');
 b.append(RPArte.desenhoDe(m.icone()),n,i);
 b.onpointerenter=e=>{if(e.pointerType==='mouse')mostra(m)};b.onpointerleave=e=>{if(e.pointerType==='mouse')esconde()};
 b.onfocus=()=>{if(b.matches(':focus-visible'))mostra(m)};b.onblur=esconde;
 b.onclick=e=>{e.stopPropagation();if(aberta===m.id&&e.pointerType!=='mouse')return esconde();mostra(m);ateToque=e.pointerType==='mouse'?0:performance.now()+4000};
 return {b,n,i,icone:m.icone()}
}
// No computador, em cima da ponta esquerda da barra de XP, ao lado da caveira. No toque o lugar é fixo no CSS, sem cobrir botão.
function lugar(){
 const pc=document.body.classList.contains('rp-hud-pc'),pai=pc?document.querySelector('.rp-hud-acoes'):document.getElementById('view'),xp=pc&&pai?.querySelector('.xp');
 if(pai&&caixa.parentElement!==pai)pai.append(caixa);
 const x=xp?xp.offsetLeft+'px':'',y=xp?pai.clientHeight-xp.offsetTop+9+'px':'';
 if(caixa.style.left!==x)caixa.style.left=x;if(caixa.style.bottom!==y)caixa.style.bottom=y
}
function passo(){
 const L=ativos(),ids=new Set(L.map(m=>m.id));
 for(const [id,v] of vivos)if(!ids.has(id)){v.b.remove();vivos.delete(id);if(aberta===id)esconde()}
 if(caixa.hidden!==!L.length)caixa.hidden=!L.length;
 if(!L.length)return;lugar();
 for(const m of L){
  let v=vivos.get(m.id);if(v&&v.icone!==m.icone()){v.b.remove();v=null}
  if(!v){v=cria(m);vivos.set(m.id,v);caixa.insertBefore(v.b,dica)}
  const falta=m.ate()-worldTime,t=m.solto?'':String(Math.ceil(falta)),fala=m.nome()+'. '+m.faz();
  if(v.n.textContent!==t)v.n.textContent=t;v.i.style.width=(m.solto?100:Math.min(100,100*falta/m.dura()))+'%';
  if(v.fala!==fala)v.b.setAttribute('aria-label',v.fala=fala);v.b.classList.toggle('acaba',!m.solto&&falta<1.5)
 }
 if(ateToque&&performance.now()>ateToque){ateToque=0;esconde()}
 const m=aberta&&L.find(m=>m.id===aberta);if(m)mostra(m)
}
caixa.append(dica);setInterval(passo,120);
return {LISTA,ativos}
})();
