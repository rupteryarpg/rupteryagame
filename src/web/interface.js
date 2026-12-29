// Interface de ferro e ouro: globos de vida e mana, barra do chefe, barras sobre a cabeça e ícones dos botões. O visual fica em interface.css;
// a arte, em arte/entrada/ferro-*.png (arte/ui/ferro.py e icones-menu.py). Só mostra: vida e mana continuam vindo do jogo (p.hp, p.mp).
window.RPInterface=(()=>{
'use strict';
const $=id=>document.getElementById(id),corpo=document.body,num=n=>Math.ceil(n).toLocaleString('pt-BR');
// ───────────── Globos ─────────────
// Líquido desenhado pixel a pixel (54×54): bola iluminada de cima e da esquerda, onda na superfície, bolhas subindo e um rastro claro quando o valor cai.
const N=54,C=26.5,R=26.6,cor=s=>s.split(' ').map(h=>0xff000000|parseInt(h.slice(4),16)<<16|parseInt(h.slice(2,4),16)<<8|parseInt(h.slice(0,2),16));
const RAMPA={vida:cor('150104 32040b 5c0912 8e131b c0241f e8452f ff8658 ffd0a0'),mana:cor('030617 081138 102472 173fae 2468dc 4a9cf6 90d2ff e2f8ff')},VAZIO=cor('08070c 0e0c14 16131d 201c29 2c2737 3d374b 565069 7a7391');
const luz=new Float32Array(N*N),dentro=new Uint8Array(N*N);
for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x-C)/R,v=(y-C)/R,d=u*u+v*v;if(d>1)continue;dentro[y*N+x]=1;const z=Math.sqrt(1-d);luz[y*N+x]=Math.max(0,-u*.5-v*.62+z*.6)-(d>.72?(d-.72)*2.1:0)}
const bolhas=Array.from({length:7},(_,i)=>({x:(i*37%31)-15,v:7+i*13%9,f:i*.37,r:i%3?1:2}));
function globo(tipo){
 const el=document.createElement('div');el.className='rp-globo rp-globo-'+tipo;el.setAttribute('role','meter');el.setAttribute('aria-label',tipo==='vida'?'Vida':'Mana');el.setAttribute('aria-valuemin','0');
 const c=document.createElement('canvas');c.width=c.height=N;const t=document.createElement('b'),m=document.createElement('small'),g=c.getContext('2d'),im=g.createImageData(N,N),px=new Uint32Array(im.data.buffer),P=RAMPA[tipo];el.append(c,t,m);
 // Escudo do conjunto completo (passivas.js): o que ele ainda segura, em azul, em cima da vida.
 const e=tipo==='vida'?document.createElement('em'):null;let escudo=0;if(e){e.hidden=true;el.append(e)}
 let visto=1,rastro=1,ate=0,texto='';
 return {el,pinta(v,max,agora){
  const alvo=max>0?Math.max(0,Math.min(1,v/max)):0,novo=num(v)+'/'+num(max);
  if(novo!==texto){texto=novo;t.textContent=num(v);m.textContent=num(max);el.setAttribute('aria-valuemax',Math.ceil(max));el.setAttribute('aria-valuenow',Math.ceil(v));el.classList.toggle('rp-pouco',tipo==='vida'&&alvo<.3);el.dataset.casas=Math.min(7,num(v).length)}
  if(e){const n=Math.ceil(window.RPPassivas?.escudo()||0);if(n!==escudo){escudo=n;e.hidden=!n;e.textContent='+'+num(n)}}
  visto+=(alvo-visto)*.34;if(Math.abs(alvo-visto)<.002)visto=alvo;if(alvo>=rastro)rastro=alvo;else if(!ate)ate=agora+420;if(ate&&agora>ate){rastro+=(alvo-rastro)*.2;if(rastro-alvo<.004){rastro=alvo;ate=0}}
  const s=agora/1000,calmo=Math.min(1,visto*8,(1-visto)*14),nivel=C+R-visto*R*2,velho=C+R-rastro*R*2,pulsa=tipo==='vida'&&alvo<.3&&alvo>0?Math.sin(s*6)*.7:0;
  for(let x=0;x<N;x++){
   const onda=(Math.sin(x*.27+s*2.3)*1.3+Math.sin(x*.13-s*1.6)*.9)*calmo,topo=nivel+onda,topo2=velho+onda;
   for(let y=0;y<N;y++){const i=y*N+x;if(!dentro[i]){px[i]=0;continue}
    const l=luz[i];
    if(y>=topo){const f=y-topo;let k=1.1+l*4.4+Math.sin(x*.22+y*.17+s*1.1)*.45+Math.sin(x*.11-y*.29-s*.8)*.45+pulsa;if(f<1.2)k=6.4;else if(f<3)k+=1.2;px[i]=P[k<0?0:k>7?7:k|0]}
    else if(y>=topo2)px[i]=P[l>.55?7:6];
    else if(topo-y<2.4&&calmo>.05)px[i]=P[l>.4?3:2];
    else{const k=.4+l*2.6;px[i]=VAZIO[k<0?0:k>7?7:k|0]}}}
  for(const b of bolhas){const alt=((s*b.v/54+b.f)%1)*R*2,y=C+R-alt|0,x=C+b.x+Math.sin(s*2+b.f*9)*1.6|0;if(y<nivel+3||alt<4)continue;for(let j=0;j<b.r;j++)for(let k=0;k<b.r;k++){const i=(y+j)*N+x+k;if(dentro[i])px[i]=P[6]}}
  // Brilho do vidro: um clarão curvo em cima e um fio embaixo.
  for(let y=6;y<19;y++)for(let x=8;x<27;x++){const u=(x-C)/R,v=(y-C)/R,d=Math.hypot(u,v),a=Math.atan2(v,u);if(d>.7&&d<.86&&a>-2.75&&a<-1.72){const i=y*N+x,f=1-Math.abs(d-.78)/.09-Math.max(0,Math.abs(a+2.24)-.3)*2.4;if(f>0)px[i]=y>=nivel?P[f>.55?7:6]:VAZIO[f>.7?7:f>.35?6:5]}}
  for(let a=0;a<16;a++){const q=.55+a*.045,i=(C+Math.sin(q)*22.6|0)*N+(C+Math.cos(q)*22.6|0);px[i]=y0(px[i],P)}
  g.putImageData(im,0,0)}}
}
const y0=(v,P)=>{const i=P.indexOf(v|0);return i<0?VAZIO[5]:P[Math.min(7,i+2)]};
const vida=globo('vida'),mana=globo('mana');
// ───────────── Barra do chefe ─────────────
const chefe=document.createElement('div');chefe.id='rp-chefe';chefe.hidden=true;chefe.innerHTML='<span class="rp-chefe-vida"><i class="rastro"></i><i class="cheia"></i></span><b></b><em></em><small></small>';
let alvo=null,rastroChefe=1;
const perto=m=>m&&!m.dead&&(m.cfg?.boss||m.cfg?.echo)&&Math.abs(m.gx-p.gx)<=13&&Math.abs(m.gy-p.gy)<=8&&(typeof mesmoTrecho!=='function'||mesmoTrecho(m,p));
function pintaChefe(){
 alvo=null;if(typeof monsters!=='undefined')for(const m of monsters)if(perto(m)&&(!alvo||target===m||Math.abs(m.x-p.x)<Math.abs(alvo.x-p.x)&&target!==alvo))alvo=m;
 if(chefe.hidden===!alvo){}else{chefe.hidden=!alvo;corpo.classList.toggle('rp-com-chefe',!!alvo);rastroChefe=1}
 if(!alvo)return;const v=Math.max(0,alvo.hp/alvo.maxhp),[barra,nome,vidas,fala]=chefe.children;rastroChefe=v>rastroChefe?v:rastroChefe+(v-rastroChefe)*.09;
 const t=(alvo.cfg.title||alvo.cfg.name).replace(/^★\s*/,'')+(alvo.cfg.level&&!/\d/.test(alvo.cfg.title||'')?' · '+alvo.cfg.level:'');if(nome.textContent!==t)nome.textContent=t;
 barra.children[0].style.width=rastroChefe*100+'%';barra.children[1].style.width=v*100+'%';const q=num(alvo.hp)+' / '+num(alvo.maxhp);if(vidas.textContent!==q)vidas.textContent=q;
 const f=alvo.wind?alvo.wind.skill.name+(alvo.wind.dica?' · '+alvo.wind.dica:''):'';if(fala.textContent!==f)fala.textContent=f;chefe.classList.toggle('rp-furia',v<.5);chefe.classList.toggle('rp-eco',!!alvo.cfg.echo)
}
// ───────────── Barras sobre a cabeça ─────────────
// Contorno preto, fio de metal e três tons no enchimento. `tipo`: eu, party, monstro, elite, chefe.
const TOM={eu:['#b7f07a','#5fae3c','#2f6a26','#8a93a6'],party:['#9fd8ff','#3f92e6','#1d4f9a','#8a93a6'],monstro:['#ff9a72','#d0302a','#7c1220','#6b7183'],elite:['#ffd27a','#e0701c','#8a2c0c','#d9a441'],chefe:['#ffb070','#d0302a','#7c1220','#eabb55']};
function barra(c,x,y,w,fr,tipo){const [a,b,d,m]=TOM[tipo]||TOM.monstro,n=Math.max(0,Math.min(w,Math.round(w*fr)));c.fillStyle='#07060a';c.fillRect(x-2,y-2,w+4,7);c.fillStyle=m;c.fillRect(x-1,y-1,w+2,5);c.fillStyle='#120e14';c.fillRect(x,y,w,3);if(n>0){c.fillStyle=a;c.fillRect(x,y,n,1);c.fillStyle=b;c.fillRect(x,y+1,n,1);c.fillStyle=d;c.fillRect(x,y+2,n,1)}}
// ───────────── Ícones dos botões ─────────────
const ICONE={'rp-inv-toggle':['bolsa','Bolsa'],'rp-farm-toggle':['auto','Auto'],'rp-farm-estilo':['estilo','Estilo'],'rp-hunt-toggle':['analise','Análise'],worldMap:['mapa'],'wf-open':['hunt'],'wk-open':['livro'],'cd-open':['caderno','Caderno',1],'lj-open':['barraca','Loja',1],'wf-hunt-exit':['lobby'],'sl-open':['chefes'],'gd-open':['guilda'],'gd-rank':['ranking'],'gv-open':['gvg'],'rp-classes':['lobby','Lobby',1],'rp-online-btn':['online'],
 'kt-hud-toggle':['interface','Interface',1],'ra-top':['som','Som',1],full:['tela','Tela cheia',1],'rp-bug':['bug','Reportar um bug',1],'rp-move-settings':['mov','',1],mobileTarget:['alvo','Alvo'],'rp-pvp-hit':['pvp','PvP'],'rp-menu-btn':['menu'],'rp-chat-btn':['chat','Chat',1],'kt-top-train':['treino','Treino',1]};
function icones(){for(const id in ICONE){const b=$(id);if(!b)continue;const [i,nome,so]=ICONE[id],tecla=/\(([^()]{1,8})\)\s*$/.exec(b.textContent)?.[1]||'';
 if(!b.dataset.icone){b.dataset.icone=i;b.classList.add('rp-ico');if(so)b.classList.add('rp-so');if(nome&&so&&!b.title)b.title=nome;if(nome)b.dataset.nome=nome}
 if(b.dataset.tecla!==tecla)b.dataset.tecla=tecla;
 // O desenho já diz o que é: o símbolo que vinha no texto sai.
 const t=b.firstChild;if(t?.nodeType===3&&/^[^\p{L}\d]+/u.test(t.data)&&/\p{L}/u.test(t.data))t.data=t.data.replace(/^[^\p{L}\d]+/u,'')}}
// ───────────── Onde cada peça fica ─────────────
// O que está aberto vira classe no body: regra com :has() obrigava o navegador a refazer o estilo da página a cada mudança.
const estados=()=>{for(const [c,id] of [['rp-com-party','rp-grupo'],['rp-na-gvg','gv-hud'],['rp-no-andar','rp-dg-info'],['rp-com-log','battle-log']]){const e=$(id),v=!!e&&!e.hidden;if(corpo.classList.contains(c)!==v)corpo.classList.toggle(c,v)}};
function lugar(){
 const pc=corpo.classList.contains('rp-hud-pc'),casa=pc?document.querySelector('.rp-hud-acoes'):document.querySelector('.rp-player');if(casa&&vida.el.parentElement!==casa)casa.prepend(vida.el,mana.el);
 const v=$('view');if(v&&chefe.parentElement!==v)v.append(chefe);estados()
}
let antes=0,lento=0;
function quadro(agora){
 requestAnimationFrame(quadro);if(agora-antes<78||document.hidden)return;antes=agora;if(typeof p==='undefined'||!p)return;
 if(agora-lento>600){lento=agora;lugar();icones()}
 if(vida.el.offsetParent){vida.pinta(p.dead?0:p.hp,p.maxhp,agora);mana.pinta(p.dead?0:p.mp,p.maxmp,agora)}
 pintaChefe()
}
lugar();icones();requestAnimationFrame(quadro);
return {barra,chefe:()=>alvo,globo}
})();
