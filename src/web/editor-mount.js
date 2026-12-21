(()=>{
'use strict';
const frame=document.getElementById('rp-editor'),openBtn=document.getElementById('rp-edit-map');
let kit=null,editing=false;
// O pacote de exportação é preservado em memória sem manter os bancos de arte no DOM.
const parts=new Map();
function collectParts(){
 for(const el of document.querySelectorAll('script[data-rp-part]')){
   parts.set(el.dataset.rpPart,el);
   if(el.textContent.length>8192)el.remove();
 }
 const source=frame.contentDocument.querySelector('script');
 if(source)source.remove()
}
const known=new Set(OL.floors.flatMap(a=>[...a.kinds,...a.spawns.map(x=>x[1])]));
const original=Array.from(known).filter(id=>MOB_TYPES[id]&&RAW[id]&&!MOB_TYPES[id].passive);
function enter(){
 if(!(window.RPEditorLiberado?.()??false))return;
 if(!ready||!kit||!p||p.dead||editing||!$('rp-lobby')?.hidden||$('ra-box')?.open)return;
 if(mapOpen)toggleMap(false);
 if(paused||document.body.classList.contains('kit-open')){notify('Feche o painel para editar o mapa.');return}
 const z=Frontier.huntAt(p);if(!z)return;
 if(window.RHUNT?.farm().on)window.RHUNT.desligar();
 editing=true;paused=true;keys={};pendingDir=null;path=[];auto=false;
 frame.inert=false;frame.classList.add('editing');frame.removeAttribute('aria-hidden');
 try{
   frame.contentWindow.focus();
   kit.editGame(z.key,p.gx,p.gy-z.base);
   document.querySelector('.shell').inert=true
 }catch(e){problem(e);hide();notify('Erro ao abrir o editor.')}
}
function hide(){
 editing=false;paused=false;keys={};pendingDir=null;
 frame.classList.remove('editing');frame.inert=true;frame.setAttribute('aria-hidden','true');
 document.querySelector('.shell').inert=false;window.focus();cv.focus({preventScroll:true})
}
function problem(message){console.error('Editor de mapas',message)}
function check(levels,dest){
 const scene=dest?.key||Frontier.huntAt(p).key;
 if(!levels.some(m=>m.key===scene))return 'Escolha o piso de retorno com P e clique.';
 for(const m of levels){
  if((m.key===scene||m.key==='inicial')&&!m.mask.includes(0))return 'Deixe um piso livre em '+m.name+'.'
  if(m.key==='inicial'||m.key==='arredores'){
    const y=m.key==='inicial'?47:0,d=y?-1:1;
    if(![31,32,33].some(x=>[0,1,2,3,4].every(n=>!m.mask[(y+d*n)*64+x])))return 'Mantenha uma faixa livre na saída de '+m.name+'.'
  }
 }
}
function resume(levels,dest,saved){
 Frontier.refreshMaps(levels,dest);
 window.dispatchEvent(new Event('rp-map-applied'));
 hide();render();
 notify((saved?'Mapa aplicado':'Mapa aplicado · exporte para salvar')+' · '+Frontier.huntAt(p).name)
}
const save=html=>{
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
 a.href=u;a.download='Rupterya-Integrado.html';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000)
}
async function exportAll(world){
 const data=JSON.stringify({...world,id:Date.now()}).replaceAll('<','\\u003c').replaceAll('>','\\u003e')
 const full=document.querySelector('meta[name="rupterya-completo"]')?.content
 if(full){
  // O site publicado é dividido em arquivos. O HTML único só é baixado aqui.
  notify('Preparando o HTML completo…')
  try{
   const r=await fetch(full);if(!r.ok)throw Error(r.status)
   const html=await r.text(),mark=/(<script[^>]*id="rp-seed"[^>]*>)[\s\S]*?(<\/script>)/
   if(!mark.test(html))throw Error('seed')
   save(html.replace(mark,(_,a,b)=>a+data+b))
  }catch(e){problem(e);notify('Não foi possível baixar o HTML completo. Tente novamente.')}
  return
 }
 const format=JSON.parse([...parts.values()].find(el=>el.id==='rp-source').textContent)
 const html=format.replace(/__RUPTERYA_BLOCK_(\d+)__/g,(_,n)=>{
    const el=parts.get(n);
    return el.id==='rp-seed'?data:el.textContent
 })
 save(html)
}
window.RPMaps={get editing(){return editing},check,resume,exportAll,problem,
 units:()=>original.map(id=>({id,name:MOB_TYPES[id].name})),
 icon(id,c){
  const a=RAW[id],v=a.anims.idle,im=imgs[id]?.idle;
  if(!im?.naturalWidth)return;
  const sc=Math.min(1.5,46/(a.height||48),52/(a.width||46));
  c.imageSmoothingEnabled=false;c.clearRect(0,0,54,52);
  c.drawImage(im,0,0,v.w,v.h,Math.round(27-(a.ax??v.w/2)*sc),Math.round(50-(a.foot??v.h)*sc),Math.round(v.w*sc),Math.round(v.h*sc));
 },
 // Os NPCs da cidade são desenhados junto com os móveis para respeitar a cobertura do telhado e do balcão.
 shopActor(home,preview){
  const h=Frontier.hosts.find(v=>v.shopKey===home.k);
  if(!h)return null;
  if(preview)return {id:h.id,x:home.x+h.offset,y:home.y-h.back};
  if(h.building?.x!==home.x||h.building?.y!==home.y)return null;
  const m=monsters.find(v=>v.id===h.id&&v.cfg?.town&&!v.dead);
  return m?{id:m.id,x:m.gx,y:m.gy,phase:Math.abs(m.phase)}:null
 },
 drawShopActor(c,actor,x,y,t){
  const id=actor.id;
  c.save();c.imageSmoothingEnabled=false;
  if(id==='w_hunt'){
   // Aldren. A túnica de couro vem do traje da cidade, sob o rosto do pacote de diálogo.
   const near=p&&Math.abs(p.gx-actor.x)<=1&&Math.abs(p.gy-actor.y)<=2;
   const face=OL.art['NPC_1-'+(near?'Smile':'Calm')];
   const coat=imgs.w_alchemist?.idle;
   const bob=t%3.6<1.2?1:0;
   c.translate(Math.round(x),Math.round(y));
   if(coat?.naturalWidth)c.drawImage(coat,35,38,26,17,-12,-15,24,17);
   if(face?.naturalWidth){
    if(!near)c.scale(-1,1);
    c.drawImage(face,0,0,128,113,-10,-31+bob,21,18);
   }
  }else{
   const u=RAW[id],f=Math.floor((t+(actor.phase||0))*7)%u.anims.idle.n;
   RPFull.draw(c,id,'idle',f,x,y,u.scale,!!u.mirror)
  }
  c.restore()
 },
 hero(c,x,y){if(p&&ready){c.save();c.translate(x-p.x,y-p.y);sprite(c,p,worldTime);c.restore()}},
 connect(api){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',collectParts,{once:true})
  else collectParts()
  kit=api;window.RPKit=kit;openBtn.disabled=false;rpReceive(kit)},
 fail(e){problem(e);rpReject(e)}
}
openBtn.onclick=enter;
window.addEventListener('keydown',e=>{
 if(e.key==='F2'&&window.RPEditorLiberado?.()){
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat&&!editing)enter()
 }
},true)
const engine=document.getElementById('rp-engine');
async function engineSource(){
 if(!engine.dataset.src)return engine.textContent.replace('@@BEGIN_ENGINE@@','<script>').replace('@@END_ENGINE@@','<'+ '/script>')
 const r=await fetch(engine.dataset.src);if(!r.ok)throw Error('Motor de mapas indisponível '+r.status);
 return r.text()
}
// É o documento local do próprio jogo, com um escopo separado para os controles do editor.
engineSource().then(src=>{
 const page=frame.contentDocument;
 frame.contentWindow.addEventListener('error',e=>problem(e.message));
 page.open();page.write(src);page.close()
}).catch(e=>window.RPMaps.fail(e))
})()
