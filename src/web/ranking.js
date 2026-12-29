// Ranking (pedido do dono, 27/12/2026: "um 'ranking' level e poder também com as cartinhas quando clicasse"). Incluído em world-online.js, depois de
// guilda.js. Nível e Poder são por personagem: os três primeiros no pódio, os outros em lista, e o toque num nome abre a carta (carta.js). Os dois
// rankings da GvG continuam aqui, como eram. O servidor guarda a lista por 5 minutos (servidor/carta-e-ranking.sql); esta janela só pede ao abrir ou ao
// trocar de aba, e reaproveita por 1 minuto o que já baixou.
(()=>{
'use strict';
const W=()=>window.RPWorld,el=(tag,txt,cl)=>{const x=document.createElement(tag);if(txt!=null)x.textContent=txt;if(cl)x.className=cl;return x},dito=n=>{const x=el('bdi',n);x.translate=false;return x};
const botao=(txt,fn,cl)=>{const b=el('button',txt,cl);b.type='button';b.onclick=fn;return b};
const TIPOS=[['nivel','Nível'],['poder','Poder'],['gvg_guildas','GvG Guildas'],['gvg_herois','GvG Heróis']],guarda=new Map();
let janela,tipo='nivel',filtro='',vez=0;
const nome=id=>window.RPClasseNome(id),heroi=()=>tipo==='nivel'||tipo==='poder';
const valor=v=>{const b=el('b',null,'rk-valor');b.append(tipo==='poder'?Armory.numeroPoder(Armory.escalaPoder(v.poder)):'Nv. '+v.nivel);return b};
// Retrato: o mesmo recorte dos quadros do jogo, todos virados para a direita.
function retrato(v,lado=34){
 const c=el('canvas',null,'rk-foto');c.width=c.height=lado;c.setAttribute('aria-hidden','true');const id=v.classe==='mage'&&v.visual==='skel'?'skel':v.classe,im=imgs[id]?.idle;
 if(im?.naturalWidth&&RAW[id]){const [x,y,z]=RAW[id].portrait||(id==='glad'?[43,45,26]:id==='dwarf'?[52,30,24]:[36,17,29]),g=c.getContext('2d');g.imageSmoothingEnabled=false;if(RAW[id].mirror??(id==='skel'||drawnFacingLeft.has(id))){g.translate(lado,0);g.scale(-1,1)}g.drawImage(im,x,y,z,z,0,0,lado,lado)}
 return c
}
// Pódio: o herói inteiro, em repouso. O canvas tem os pixels que ocupa na tela, para o desenho ser ampliado uma vez só.
function corpo(v){
 const c=el('canvas',null,'rk-corpo'),id=v.classe==='mage'&&v.visual==='skel'?'skel':(skinList(classes.find(k=>k.id===v.classe)||{id:v.classe})[0][0]),info=RAW[id],an=info?.anims?.idle,im=imgs[id]?.idle;c.width=104;c.height=66;c.setAttribute('aria-hidden','true');
 if(!im?.naturalWidth||!an)return c;const vira=info.mirror??drawnFacingLeft.has(id),z=info.scale;let antes=-1;
 const pinta=()=>{const L=Math.round(c.clientWidth*(devicePixelRatio||1));if(L&&L!==c.width){c.width=L;c.height=Math.round(L*66/104);antes=-1}
  const f=document.documentElement.dataset.rpAnimar==='nao'?0:Math.floor(performance.now()*6/1000)%an.n;if(f===antes)return;antes=f;const g=c.getContext('2d'),s=c.width/104;g.setTransform(s,0,0,s,0,0);g.clearRect(0,0,104,66);g.imageSmoothingEnabled=false;g.translate(52,63);g.fillStyle='#06050a88';g.fillRect(-13,-1,26,2);g.fillRect(-9,-2,18,4);if(vira)g.scale(-1,1);
  g.drawImage(im,f*info.w,0,info.w,an.h,-info.ax*z,-info.foot*z,info.w*z,an.h*z)};
 pinta();requestAnimationFrame(pinta);const t=setInterval(()=>{if(!c.isConnected&&c.dataset.visto)return clearInterval(t);if(c.isConnected)c.dataset.visto='1';if(!document.hidden)pinta()},90);return c
}
const abreCarta=v=>()=>{if(!v.codigo)return;window.RPCarta.abrir(v.codigo,d=>{for(const l of guarda.values())for(const x of l.r.ranking)if(x.codigo===d.codigo){x.poder=d.poder;x.nivel=d.nivel}})};
const detalhe=v=>{const s=el('small');s.append(nome(v.classe));if(tipo==='poder')s.append(' · ',el('span','Nv. '+v.nivel));if(v.guilda)s.append(' · ',dito(v.guilda));return s};
function clicavel(cl,v,rotulo){const b=botao(null,abreCarta(v),cl+(v.eu?' eu':''));b.setAttribute('aria-label',rotulo+' · '+v.nick+' · '+nome(v.classe)+' · Ver a carta');b.disabled=!v.codigo;return b}
function listaHerois(s,r){
 const l=r.ranking;if(!l.length){s.append(el('p','Nada por aqui ainda.'));return}
 const podio=el('div',null,'rk-podio');
 for(const n of [1,0,2]){const v=l[n];if(!v)continue;const b=clicavel('rk-lugar rk-l'+(n+1),v,'#'+(n+1));const pe=el('span',null,'rk-pe');const casa=el('small');if(v.guilda)casa.append(dito(v.guilda));pe.append(el('i',null,'rk-medalha'),dito(v.nick),valor(v),el('small',nome(v.classe)),...(tipo==='poder'?[el('small','Nv. '+v.nivel)]:[]),casa);b.append(corpo(v),pe);podio.append(b)}
 s.append(podio);
 const lista=el('div',null,'rk-lista');
 l.slice(3).forEach((v,i)=>{const b=clicavel('rk-linha',v,'#'+(i+4)),t=el('span',null,'rk-quem');t.append(dito(v.nick),detalhe(v));b.append(el('em',String(i+4)),retrato(v),t,valor(v));lista.append(b)});s.append(lista)
}
function listaGvg(s,r){
 const lista=el('div',null,'gd-lista');if(!r.ranking.length)lista.append(el('p','Ninguém pontuou na GvG nesta semana ainda.'));
 r.ranking.forEach((v,i)=>{const l=el('div',null,'gd-linha'+(v.eu?' eu':'')),t=el('span'),g=tipo==='gvg_guildas';l.append(el('em',String(i+1)));t.append(dito(g?v.nome:v.nick),el('small',' · '+(g?v.membros+' membros · '+v.vitorias+'V '+v.empates+'E '+v.derrotas+'D · total '+v.total:nome(v.classe)+(v.guilda?' · '+v.guilda:'')+' · '+v.abates+' abates · '+v.partidas+' partidas')));l.append(t,el('b',v.semana+' pts'));lista.append(l)});
 s.append(lista,el('p','Semana de sábado a sexta. No fim de semana, quem jogou pega o prêmio na janela da GvG.'))
}
// Embaixo, sempre à vista: a posição do herói em uso e a carta dele.
function rodape(r){
 const f=el('footer',null,'rk-meu'),m=r?.minha;if(!heroi())return null;
 if(!m){f.append(botao('Minha carta',()=>window.RPCarta.abrir(),'gd-ok'));return f}
 const t=el('span',null,'rk-quem');t.append(dito(m.nick),el('small',m.pos?'#'+m.pos+' em '+(tipo==='poder'?'Poder':'nível'):'Fora deste filtro'));f.append(retrato(m),t,valor(m),botao('Minha carta',()=>window.RPCarta.abrir(),'gd-ok'));return f
}
async function pintar(){
 const d=janela;if(!d?.open)return;const n=++vez,c=d.querySelector('.gd-corpo'),abas=el('nav',null,'gd-abas rk-abas');
 for(const [k,t] of TIPOS){const b=botao(t,()=>{tipo=k;pintar()});b.setAttribute('aria-pressed',String(tipo===k));abas.append(b)}
 if(tipo!=='gvg_guildas'){const sel=el('select');sel.setAttribute('aria-label','Classe');sel.append(new Option('Todas as classes',''));for(const k of window.RPClassesNoJogo())sel.append(new Option(nome(k),k));sel.value=filtro;sel.onchange=()=>{filtro=sel.value;pintar()};abas.append(sel)}
 const s=el('section','Carregando…');c.replaceChildren(abas,s);d.querySelector('footer')?.remove();
 const pede={tipo,classe:tipo==='gvg_guildas'?'':filtro},k=pede.tipo+'/'+pede.classe;
 try{
  let g=guarda.get(k);if(!g||performance.now()-g.em>60e3){g={r:await W().api('rp_guilda','ranking',pede),em:performance.now()};if(guarda.size>30)guarda.clear();guarda.set(k,g)}
  if(n!==vez)return;s.textContent='';(heroi()?listaHerois:listaGvg)(s,g.r);const f=rodape(g.r);if(f)d.append(f)
 }catch(e){if(n===vez)s.textContent=e?.message==='rapido_demais'?'Muitos pedidos seguidos. Aguarde.':'Não deu certo agora.'}
}
function abrir(qual){
 if(!W()?.live()){try{notify('Entre no mundo primeiro.')}catch{}return}
 if(TIPOS.some(t=>t[0]===qual))tipo=qual;
 if(!janela){janela=el('dialog',null,'gd-win of-toca-fora');janela.id='rp-ranking';janela.setAttribute('aria-label','Ranking');const h=el('header'),x=botao('×',()=>janela.close());x.dataset.fechar='';x.setAttribute('aria-label','Fechar');const corpo=el('div',null,'gd-corpo');h.append(el('b','Ranking'),x);janela.append(h,corpo);window.RPPassa?.liga(corpo);janela.addEventListener('keydown',e=>e.stopPropagation());document.body.append(janela)}
 if(!janela.open)janela.showModal();pintar()
}
window.RPRanking={abrir};
})();
