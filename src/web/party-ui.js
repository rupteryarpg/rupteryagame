// Party na tela: painel com o retrato de cada membro (vida, mana, líder, onde está) e
// os membros no mapa (M), mesmo longe. Os dados vêm do status da party (servidor/grupo.sql),
// consultado a cada 0,5 s enquanto o jogador está numa party. Quem está perto usa a posição ao vivo.
// Com a Clériga, o painel também escolhe quem ela cura: tocar no companheiro, ou um dos botões de cima (clerig-fx.js → escolher).
(()=>{
'use strict';
const W=()=>window.RPWorld,by=id=>document.getElementById(id);
const COR={monk:'#ff9b4a',clerig:'#ffe27a',pyro:'#ff8a46',dwarf:'#c8ad7a',mage:'#b595ff',glad:'#c09158',cent:'#9eacb7',arch:'#9cb67c',viking:'#c18c56',lance:'#7ab5bd',pal:'#dfb858',sam:'#8caacb'};
const NOME={monk:'Monge',clerig:'Clériga',pyro:'Pyromancer',dwarf:'Anão',mage:'Arcanista',glad:'Knight',cent:'Centurião',arch:'Arqueiro',viking:'Viking',sam:'Samurai',lance:'Lanceiro',pal:'Paladino'};

const css=document.createElement('style');css.textContent=`
#rp-grupo{position:absolute;left:14px;top:max(232px,34vh);z-index:7;display:flex;flex-direction:column;gap:5px;pointer-events:auto;width:178px}
#rp-grupo[hidden]{display:none}
#rp-grupo .gp{position:relative;display:grid;grid-template-columns:38px 1fr;gap:2px 6px;align-items:center;padding:4px 6px 4px 4px;background:linear-gradient(#15161df0,#0e0f14f0);border:1px solid #8c7447;border-radius:3px;box-shadow:0 2px 5px #0008,inset 0 0 0 1px #0b0c10;color:#efe2c2;font:600 10px/1.15 system-ui;cursor:default}
#rp-grupo .gp canvas{grid-row:1/4;width:36px;height:36px;image-rendering:pixelated;border:2px solid var(--c);border-radius:2px;background:#090a0e;box-shadow:inset 0 0 6px #000}
#rp-grupo .gp b{display:flex;gap:4px;align-items:baseline;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px;color:#fff3d4;text-shadow:0 1px #000}
#rp-grupo .gp b small{font-size:9px;color:#c9b88f;font-weight:600}
#rp-grupo .gp i{display:block;height:5px;background:#090a0d;border:1px solid #2a2a22;border-radius:1px;overflow:hidden}
#rp-grupo .gp i em{display:block;height:100%;width:var(--v);transition:width .4s}
#rp-grupo .gp i.v em{background:linear-gradient(#ff7462,#b5231f)}
#rp-grupo .gp i.m em{background:linear-gradient(#69b8ff,#2251b8)}
#rp-grupo .gp s{position:absolute;right:5px;top:3px;font:700 8px/1 system-ui;text-decoration:none;color:#9fc9a7}
#rp-grupo .gp .lider{position:absolute;left:-5px;top:-6px;font-size:13px;color:#ffd760;text-shadow:0 1px 0 #000,0 0 3px #000}
#rp-grupo .gp.longe s{color:#e6c36a}
#rp-grupo .gp b span{min-width:0;overflow:hidden;text-overflow:ellipsis}
#rp-grupo .gp b small{flex:none}
#rp-grupo .gp.onde s{position:static;grid-column:1/-1;min-width:0;padding:1px 2px 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#rp-grupo .gp.off{filter:grayscale(1) brightness(.7)}
#rp-grupo .gp.off s{color:#b9b9b9}
#rp-grupo .gs{display:flex;flex-direction:column;gap:4px}
#rp-grupo .gs button{min-height:26px;padding:3px 8px;border:1px solid #8c7447;border-radius:3px;background:linear-gradient(#15161df0,#0e0f14f0);color:#c9b88f;font:16px/1 Jersey,monospace;letter-spacing:.2px;text-shadow:0 1px #000;text-align:left;cursor:pointer}
#rp-grupo .gs button[aria-pressed=true]{color:#9fe09a}
#rp-grupo .gs button:not([aria-pressed]){color:#ffe6a9;border-color:#c6a161}
#rp-grupo .gs button[hidden]{display:none}
#rp-grupo .gc{display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-bottom:3px}
#rp-grupo .gc[hidden]{display:none}
#rp-grupo .gc button{min-width:0;min-height:26px;padding:2px 4px 4px;border:1px solid #8c7447;border-radius:3px;background:linear-gradient(#15161df0,#0e0f14f0);color:#c9b88f;font:16px/1 Jersey,monospace;text-shadow:0 1px #000;white-space:nowrap;cursor:pointer}
#rp-grupo .gc button[aria-pressed=true]{color:#a5f28f;border-color:#a5f28f}
#rp-grupo .gp>*{pointer-events:none}
#rp-grupo.cura .gp{cursor:pointer}
#rp-grupo .gp .cruz{display:none;position:absolute;left:22px;bottom:-4px;width:15px;height:15px;background:linear-gradient(#a5f28f 0 0) center/5px 11px no-repeat,linear-gradient(#a5f28f 0 0) center/11px 5px no-repeat,#141917;border-radius:2px}
#rp-grupo .gp.curar .cruz{display:block}
body.rp-touch #rp-grupo{left:8px;top:98px;width:150px;gap:3px}
body.rp-touch #rp-grupo .gp{grid-template-columns:30px 1fr;padding:3px 5px 3px 3px;font-size:9px}
body.rp-touch #rp-grupo .gp canvas{width:28px;height:28px}
body.rp-touch #rp-grupo .gp b{font-size:10px}
@media(orientation:landscape) and (max-height:520px){body.rp-touch #rp-grupo{top:84px}}
#atlasView .rp-amigo{position:absolute;z-index:4;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;pointer-events:none}
#atlasView .rp-amigo canvas{width:26px;height:26px;image-rendering:pixelated;border:2px solid var(--c);border-radius:50%;background:#0e0f14;box-shadow:0 2px 4px #000a}
#atlasView .rp-amigo span{margin-top:1px;padding:1px 4px;border-radius:2px;background:#0e0f14e6;border:1px solid var(--c);color:#fff3d4;font:700 10px/1.2 system-ui;white-space:nowrap}
#atlasView .rp-amigo:after{content:'';width:0;height:0;border:5px solid transparent;border-top-color:var(--c);margin-top:-1px}
#atlasView .rp-amigo.off{filter:grayscale(1)}
#rp-amigos-fora{position:absolute;left:8px;bottom:8px;z-index:4;display:flex;flex-direction:column;gap:3px;pointer-events:none}
#rp-amigos-fora span{padding:2px 6px;border-radius:2px;background:#0e0f14e6;border:1px solid #8c7447;color:#efe2c2;font:600 10px/1.3 system-ui}
`;document.head.append(css);

// Retrato do rosto, do mesmo recorte do retrato do jogador.
function retrato(id,canvas){
 const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);
 try{
  const im=imgs[id]?.idle;if(!im?.naturalWidth)return false;
  const [x,y,z]=RAW[id]?.portrait||(id==='glad'?[43,45,26]:id==='dwarf'?[48,20,34]:[36,17,29]);
  c.imageSmoothingEnabled=false;c.drawImage(im,x,y,z,z,0,0,canvas.width,canvas.height);return true
 }catch{return false}
}
const tem=m=>Number.isFinite(m.x)&&Number.isFinite(m.y);
const area=m=>{if(!tem(m))return undefined;try{return Frontier.huntAt({x:m.x,y:m.y,gy:Math.floor(m.y/32)})}catch{return null}};
const lugar=m=>{if(m.sala&&!m.perto)return 'Sala de chefe';if(!tem(m))return 'longe';const z=area(m);return z?.id?z.floor+' · '+z.name:z?Lateral.nome(z,m):'?'};
const sqm=m=>{if(!tem(m))return 0;try{return Math.max(Math.abs(Math.floor(m.x/32)-p.gx),Math.abs(Math.floor(m.y/32)-p.gy))}catch{return 0}};

const painel=document.createElement('section');painel.id='rp-grupo';painel.hidden=true;painel.setAttribute('aria-label','Party');
(document.querySelector('.arena-panel')||document.body).append(painel);
const linhas=new Map();
function linha(m){
 let l=linhas.get(m.id);
 if(!l){
  const el=document.createElement('div');el.className='gp';
  el.innerHTML='<canvas width="36" height="36"></canvas><b></b><i class="v"><em></em></i><i class="m"><em></em></i><s></s><span class="cruz"></span>';
  el.onclick=()=>{if(p?.id==='clerig')RPClerig.escolher(m.id)};
  l={el,id:'',pronto:false};linhas.set(m.id,l)
 }
 if(l.id!==m.class_id||!l.pronto){l.id=m.class_id;l.pronto=retrato(m.class_id,l.el.querySelector('canvas'));l.el.style.setProperty('--c',COR[m.class_id]||'#c3a16d')}
 return l
}
function pintarPainel(){
 const w=W(),lista=w?.grupo?.()||[];painel.hidden=!lista.length;if(!lista.length){painel.replaceChildren();linhas.clear();return}
 const fica=new Set(),ordem=[],ela=p?.id==='clerig',curar=ela?RPClerig.escolha():null;
 painel.classList.toggle('cura',ela);if(ela)ordem.push(pintarCura(curar));
 for(const m of lista){
  const l=linha(m),el=l.el;fica.add(m.id);
  const longe=!m.perto,dist=sqm(m);
  el.classList.toggle('off',!m.online);el.classList.toggle('longe',m.online&&longe);
  el.title=m.nick+' · '+(NOME[m.class_id]||m.class_id)+' · Nv. '+m.level+(m.leader?' · líder':'')+(m.online?' · '+lugar(m):' · offline');
  el.querySelector('b').innerHTML='';const nome=document.createElement('span');nome.translate=false;nome.textContent=m.nick;const nv=document.createElement('small');nv.textContent='Nv. '+m.level;el.querySelector('b').append(nome,nv);
  el.querySelector('.v em').style.setProperty('--v',(m.vida??100)+'%');el.querySelector('.m em').style.setProperty('--v',(m.mana??100)+'%');
  // Em outra área, o nome do lugar ganha uma linha só dele (`onde`): ao lado do nick ele cobria o nível.
  const outra=m.online&&!(m.sala&&!m.perto)&&area(m)!==area(p),s=el.querySelector('s');el.classList.toggle('onde',outra&&tem(m));
  s.textContent=!m.online?'off':m.sala&&!m.perto?'chefe':outra?lugar(m).split(' · ').pop():longe||dist>9?dist+' sqm':'';el.classList.toggle('curto',!!s.textContent&&!el.classList.contains('onde'));
  let coroa=el.querySelector('.lider');if(m.leader&&!coroa){coroa=document.createElement('span');coroa.className='lider';coroa.textContent='★';coroa.title='Líder';el.append(coroa)}else if(!m.leader&&coroa)coroa.remove();
  el.classList.toggle('curar',curar===m.id);if(ela){el.setAttribute('role','button');el.setAttribute('aria-pressed',String(curar===m.id));el.title=(curar===m.id?'A cura vai para ':'Toque para curar ')+m.nick+' · '+el.title}else{el.removeAttribute('role');el.removeAttribute('aria-pressed')}
  ordem.push(el)
 }
 for(const id of linhas.keys())if(!fica.has(id))linhas.delete(id);
 const pe=window.RPSegue?.rodape();if(pe)ordem.push(pe);
 // Só mexe na página quando a lista muda: tirar e pôr o cartão no meio do toque perdia o clique.
 if(ordem.length!==painel.children.length||ordem.some((e,i)=>painel.children[i]!==e))painel.replaceChildren(...ordem)
}
// Clériga: os dois botões de cima. Os companheiros são os próprios cartões.
const barraCura=document.createElement('div');barraCura.className='gc';barraCura.setAttribute('role','group');barraCura.setAttribute('aria-label','Quem curar');
for(const [id,nome,dica] of [['menos','Menos vida','A cura vai para quem tem menos vida na party'],['eu','Eu mesma','A cura vai primeiro para você']]){
 const b=document.createElement('button');b.type='button';b.dataset.quem=id;b.textContent=nome;b.title=dica;b.onclick=()=>{b.blur();RPClerig.escolher(id)};barraCura.append(b)
}
function pintarCura(curar){for(const b of barraCura.children){const v=String(b.dataset.quem===curar);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v)}return barraCura}

// Mapa (M): um marcador por membro na mesma área; quem está em outra área aparece numa lista no canto.
const marcas=new Map();
function pintarMapa(){
 const view=by('atlasView');if(!view)return;
 const aberto=by('mapOverlay')&&!by('mapOverlay').hidden,lista=aberto?(W()?.grupo?.()||[]):[];
 let fora=by('rp-amigos-fora');if(!fora){fora=document.createElement('div');fora.id='rp-amigos-fora';view.append(fora)}
 fora.replaceChildren();const fica=new Set();let z0=null;try{z0=Frontier.huntAt(p)}catch{}
 for(const m of lista){
  const z=area(m);
  if(!tem(m)||!z0||z!==z0||Lateral.emCasa(z,m)!==Lateral.emCasa(z,p)){const t=document.createElement('span');t.textContent=(m.leader?'★ ':'')+m.nick+' · '+(m.online?lugar(m):'offline');fora.append(t);continue}
  fica.add(m.id);let k=marcas.get(m.id);
  if(!k){const el=document.createElement('div');el.className='rp-amigo';el.innerHTML='<canvas width="26" height="26"></canvas><span></span>';view.append(el);k={el,id:''};marcas.set(m.id,k)}
  if(k.id!==m.class_id){k.id=m.class_id;retrato(m.class_id,k.el.querySelector('canvas'));k.el.style.setProperty('--c',COR[m.class_id]||'#c3a16d')}
  k.el.querySelector('span').textContent=(m.leader?'★ ':'')+m.nick;k.el.classList.toggle('off',!m.online);
  const [a,b]=Lateral.noQuadro(z,m);k.el.style.left=a*100+'%';k.el.style.top=b*100+'%'
 }
 for(const [id,k] of marcas)if(!fica.has(id)){k.el.remove();marcas.delete(id)}
}
function pintar(){pintarPainel();pintarMapa()}
window.addEventListener('rp-party',pintar);
setInterval(pintar,1000);
const abrir=toggleMap;toggleMap=function(open){abrir(open);pintarMapa()};
window.RPGrupoUI={pintar};
})();
