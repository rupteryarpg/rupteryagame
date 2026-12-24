(()=>{
 'use strict';
 const box=document.createElement('section');box.id='battle-log';box.hidden=true;box.setAttribute('aria-label','Battle Log');
 box.innerHTML='<header><button type="button" id="bl-fold" aria-expanded="true"><b>Battle Log</b><span></span></button><button type="button" id="bl-next" title="Próximo alvo (Tab)" aria-label="Próximo alvo">Tab ›</button></header><div id="bl-list"></div>';
 $('view').append(box);
 const list=$('bl-list'),fold=$('bl-fold'),buttons=new Map();
 let order=[],refresh=0,collapsed=matchMedia('(max-width:650px),(pointer:coarse)').matches;
 const panel=()=>['rp-online','rp-inv','rp-lobby','ol-guide','vt'].some(id=>{const el=$(id);return el&&!el.hidden&&getComputedStyle(el).display!=='none'});
 function active(){return ready&&p&&!p.dead&&!mapOpen&&!paused&&!document.body.classList.contains('kit-open')&&!panel()&&(!window.rpAlpha||window.rpAlpha.status().connected)}
 function nearby(m){
  if(!m||m.dead||m.passive||m.hp<=0||tileDistance(m,p)>14)return false;
  return regionOf(m)===regionOf(p)&&mesmoTrecho(m,p)
 }
function options(){
   const visible=monsters.filter(nearby);
   order=order.filter(m=>visible.includes(m));
   order.push(...visible.filter(m=>!order.includes(m)).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p)||a.uid-b.uid));
   return order
 }
 function show(){
  list.hidden=collapsed;box.classList.toggle('bl-fechado',collapsed);fold.setAttribute('aria-expanded',String(!collapsed));
  fold.querySelector('span').textContent=order.length+(collapsed?' ▸':' ▾')
 }
 fold.onclick=()=>{collapsed=!collapsed;show()};
 function choose(m){
  if(!active()||!nearby(m))return;
  if(window.RHUNT?.farm().on)window.RHUNT.desligar();
  walkGoal=null;pendingDir=null;
  if(p.pendingHit?.m!==m)p.pendingHit=null;
  if(window.rpSelectMob)window.rpSelectMob(m);else pick(m,true);
  updateUI();sync()
 }
 function next(){
  if(!active())return;
  const a=options();if(!a.length)return;
  choose(a[(a.indexOf(target)+1)%a.length])
 }
 $('bl-next').onclick=next;
 window.addEventListener('keydown',e=>{
   // Com janela aberta, o ESC e o Tab são dela: não soltam o alvo nem desligam o Auto.
   if(!active()||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
   if(e.key==='Tab'){
    e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)next()
   }else if(e.key==='Escape'&&target){
    if(window.rpSelectMob)window.rpSelectMob(null);
    if(window.RHUNT?.farm().on)window.RHUNT.desligar();
    target=null;auto=false;p.pendingHit=null;path=[];walkGoal=null;updateUI();sync()
   }
 },true);
 function sync(){
  if(!active()){box.hidden=true;return}
  const a=options();
  box.hidden=!a.length;
  for(const [m,node] of buttons)if(!a.includes(m)){node.remove();buttons.delete(m)}
  if(!a.length)return;
  show();
  for(const m of a){
    let b=buttons.get(m);
    if(!b){
     b=document.createElement('button');b.type='button';b.dataset.uid=m.uid;
     b.innerHTML='<i></i><strong></strong><small></small><em></em>';
     b.onclick=()=>choose(m);buttons.set(m,b);list.append(b)
    }
    const selected=target===m,hp=Math.max(1,Math.round(m.hp/m.maxhp*100)),d=tileDistance(m,p);
    const name=m.cfg.name+(a.filter(n=>n.id===m.id).length>1?' '+(a.filter(n=>n.id===m.id).indexOf(m)+1):'');
    if(b.dataset.state===[name,hp,d,selected].join(','))continue;
    b.dataset.state=[name,hp,d,selected].join(',');
    if(m.cfg.elite)b.querySelector('strong').style.color=Elites.rows[m.cfg.elite].color;else b.querySelector('strong').style.color='';
    b.querySelector('strong').textContent=(m.cfg.boss?'★ ':'')+name;
    b.querySelector('small').textContent=d+' sqm';
    b.setAttribute('aria-pressed',String(selected));b.setAttribute('aria-label','Atacar '+name+' · '+hp+'% de vida');
    b.style.setProperty('--bl-life',hp+'%');b.title=name+' · '+paraCima(m.hp)+'/'+paraCima(m.maxhp)+' PV';
    if(selected&&!collapsed){if(b.offsetTop<list.scrollTop)list.scrollTop=b.offsetTop;else if(b.offsetTop+b.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=b.offsetTop+b.offsetHeight-list.clientHeight}
  }
 }
 function mark(m){
   const x=Math.round(m.x),y=Math.round(m.y),w=Math.max(17,Math.min(42,(m.cfg.hitW||15)+3)),h=m.cfg.bar||45;
   ctx.save();cameraTransform(1,0,0,1,-camera.drawX,-camera.drawY);
   const sx=x-camera.drawX,sy=y-camera.drawY;
   if(sx<6||sx>viewport.width-6||sy<12||sy>viewport.height+h-6){
     const px=clamp(sx,10,viewport.width-10),py=clamp(sy-10,10,viewport.height-10);
     ctx.translate(camera.drawX+px,camera.drawY+py);ctx.rotate(Math.atan2(sy-10-py,sx-px));
     poly(ctx,[[7,0],[-6,-6],[-3,0],[-6,6]],'#ff313d','#510c16',1.5);ctx.restore();return
   }
   ctx.lineJoin='miter';ctx.lineCap='square';ctx.beginPath();
   for(const a of [-1,1])for(const sign of [-1,1]){
    const xx=x+a*w,yy=sign<0?y-h+6:y+5;
    ctx.moveTo(xx-a*7,yy);ctx.lineTo(xx,yy);ctx.lineTo(xx,yy-sign*7)
   }
   ctx.strokeStyle='#490d16';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#ff313d';ctx.lineWidth=2;ctx.stroke();
   const yy=y-h-16;
   poly(ctx,[[x-6,yy-5],[x+6,yy-5],[x,yy+2]],'#ff3740','#5a0f13',1.5);
   ctx.restore()
 }
 const original=render;
 render=function(){
   original();
   if(target&&(target.dead||p.dead||target.passive||!monsters.includes(target))){target=null;auto=false;path=[]}
   if(target)mark(target);
   if(performance.now()>refresh){sync();refresh=performance.now()+100}
 };
 if(!window.rpAlpha){
   const oldPick=pick;
   pick=function(m,on=true){if(m?.passive)return;if(p?.pendingHit&&p.pendingHit.m!==m)p.pendingHit=null;return oldPick(m,on)}
 }
 $('mobileTarget').onclick=next;
})();
