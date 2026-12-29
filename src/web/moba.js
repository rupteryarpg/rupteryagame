(()=>{
'use strict';
const $=id=>document.getElementById(id), make=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el;};
const root=document.body, arena=document.querySelector('.arena-panel'),view=$('view'),hud=document.querySelector('.hud'),skills=$('skills'),coins=document.querySelector('.coins'),top=document.querySelector('.topright');
if(!arena||!view||!hud||!skills||!top)return;root.classList.add('rp-moba');document.documentElement.classList.add('rp-raiz');
const details={
 monk:[['Golpe de cajado','Golpe corpo a corpo. Bater no mesmo alvo acumula velocidade de ataque (Ritmo do Mestre).','slash','#8fe3ff'],['Onda de Chi','Estocada de energia azul: 185% de dano na linha de 3 SQMs à frente.','line','#8fe3ff'],['Golpe Duplo','Passiva. Cada três ataques básicos que acertam liberam dois golpes rápidos.','wind','#bfe9ff'],['Cajado Celeste','Por 8 s, o cajado azul dá +25% de velocidade de ataque e +15 pontos percentuais de crítico.','line','#49ccff']],
 clerig:[['Centelha sagrada','Projétil de luz de até 3 SQMs.','arrow','#ffe27a'],['Lança de luz','Projétil sagrado com 185% do dano base. Cura 4% da vida ao acertar.','arrow','#ffe27a'],['Prece de cura','Cura 18% da vida da party em até 4 SQMs. O escolhido recebe em até 7.','heal','#99dbab'],['Solo sagrado','Rosácea de luz por 5 s: cura aliados e fere inimigos em até 2 SQMs.','holy','#f8da7e']],
 pyro:[['Brasa','Labareda de até 3 SQMs.','arrow','#ffab57'],['Cometa','Bola de fogo: 175% do dano base e o alvo fica queimando.','burst','#ff793e'],['Furacão de fogo','Persegue o alvo e queima quem estiver a 1 SQM: 5 × 30% do dano base.','burst','#ffa34c'],['Sopro do dragão','Baforada em leque de 5 SQMs: 275% do dano base.','burst','#ff5939']],
 dwarf:[["Machado duplo","Corte frontal.","axe","#f4b66e"],["Martelo da forja","Golpe pesado que atordoa.","axe","#f4b66e"],["Pedregulho","Pedra arremessada que provoca.","burst","#e8b07c"],["Fornalha","Cura, proteção e lava em volta.","wall","#ffb07a"]],
 mage:[['Orbe arcano','Disparo de até 3 SQMs.','arrow','#c5a4ff'],['Dardo arcano','205% do dano base. Duas faíscas saltam para os vizinhos.','arrow','#9adaff'],['Parada no tempo','Atordoa por 4 s todos os inimigos em até 4 SQMs do mago. Não causa dano.','burst','#acb6ff'],['Chuva arcana','Lanças arcanas caem em até 3 SQMs do alvo: 275% do dano base e lentidão.','rain','#efadff']],
 glad:[['Corte de espada','Ataque corpo a corpo.','sword','#d7a15b'],['Corte feroz','Golpe forte de espada: 195% do dano base.','slash','#f2ad50'],['Guarda','Reduz o dano recebido durante 4 s.','shield','#7ec6ae'],['Fúria','Atinge inimigos em até 3 SQMs, com 275% do dano base.','burst','#ed7550']],
 cent:[['Espada e escudo','Ataque corpo a corpo.','sword','#a6b9c7'],['Golpe de escudo','195% do dano base e atordoamento por 1,3 s.','shield','#a6bdd8'],['Muralha','Reduz o dano recebido durante 4 s.','wall','#85bec4'],['Legião','Dano em área de 275% e proteção por 3 s.','burst','#dcc46d']],
 arch:[['Disparo','Ataque à distância, até 3 SQMs.','arrow','#c6d994'],['Flecha caçadora','195% do dano no alvo. Se matar, salta para o inimigo mais próximo, até cinco saltos.','arrow','#e9c966'],['Marca do caçador','110% no alvo e marca o inimigo vizinho: por 8 s o ataque básico também acerta o marcado.','dash','#81c4e7'],['Tiro em arco','Cinco flechas em arco, 175% do dano em todos à frente, até 6 SQMs.','rain','#7acb9e']],
 viking:[['Corte de machado','Ataque corpo a corpo.','hammer','#d2b795'],['Runa da Força','Os próximos 3 ataques básicos causam +70% de dano (10 s).','burst','#f2c45a'],['Frenesi','+45% de velocidade de ataque por 6 s.','dash','#ef8a47'],['Machado arremessado','Arremessa o machado em linha reta até 5 SQMs: 240% do dano base em cada inimigo da linha. F: Fúria do Berserker com 50% de vida ou menos.','hammer','#c9d3d8']],
 lance:[['Lança','Ataque corpo a corpo de até 2 SQMs.','spear','#b7cbd7'],['Estocada','Ataque concentrado, 195% do dano base.','spear','#e2bc6d'],['Investida','Avança até 2 SQMs e recebe proteção breve.','dash','#8fd6c4'],['Falange','Dano em área de 275% em até 3 SQMs.','rain','#d9bc73']],
 pal:[['Espada sagrada','Ataque corpo a corpo.','sword','#f3d575'],['Golpe sagrado','195% do dano base e atordoamento por 1,3 s.','slash','#ffdc76'],['Bênção','Recupera até 45 HP e reduz o dano recebido por 4 s.','heal','#99dbab'],['Julgamento','Dano em área de 275% e proteção por 3 s.','holy','#f8da7e']],
 sam:[['Katana','Corte de katana, alcance de 1 SQM.','sword','#a5dfff'],['Iaijutsu duplo','Dois cortes de 95% do dano base, até 2 SQMs à frente.','slash','#98e0ff'],['Corrida veloz','Avança até 3 SQMs na direção escolhida.','dash','#7bbce7'],['Ruptura da terra','Rasga até 5 SQMs à frente, com 315% do dano base.','crack','#b597ee']]
};
const names=['space','q','e','r','h'], costs={q:15,e:22,r:40}, cds={q:3.8,e:7,r:13};
const portraits={glad:[41,33,18],cent:[39,38,18],arch:[37,36,18],viking:[33,20,27],lance:[59,29,20],pal:[44,33,20],sam:[37,46,20]};
const classColors={monk:'#ff9b4a',clerig:'#ffe27a',pyro:'#ff8a46',dwarf:'#c8ad7a',mage:'#b595ff',glad:'#c09158',cent:'#9eacb7',arch:'#9cb67c',viking:'#c18c56',lance:'#7ab5bd',pal:'#dfb858',sam:'#8caacb'};
function canvas(w,h=w){let c=make('canvas');c.width=w;c.height=h;c.getContext('2d').imageSmoothingEnabled=false;return c;}
function portrait(c,out){
 const cx=out.getContext('2d');cx.clearRect(0,0,out.width,out.height);
 if(!RPFull.enabled(c.id))return;
 const id=c.id==='mage'&&costumes.mage==='skel'?'skel':c.id;const im=imgs[id]?.idle;if(!im?.naturalWidth)return;
 const [x,y,z]=RAW[id]?.portrait||(c.id==='glad'?[43,45,26]:c.id==='dwarf'?[52,30,24]:[36,17,29]);
 // Padrão dos retratos: todos olham para a direita. Mago, piromante e anão foram desenhados olhando para a esquerda, então são espelhados.
 cx.imageSmoothingEnabled=false;cx.save();if(id==='mage'||id==='skel'||id==='dwarf'||id==='pyro'){cx.translate(out.width,0);cx.scale(-1,1)}
 cx.drawImage(im,x,y,z,z,0,0,out.width,out.height);cx.restore()
}
function framed(c,cls){const f=make('div','rp-frame '+(cls||''));f.style.setProperty('--rp-accent',classColors[c.id]||'#c3a16d');const ca=canvas(64);f.append(ca);portrait(c,ca);return f;}
function icon(c,k){const arte=window.RPArte?.tecla(c.id,k);if(arte){arte.className='rp-glyph';return arte}
 const n=k==='h'?['','', 'potion','#75d39a']:details[c.id][names.indexOf(k)],type=n[2],color=n[3],ca=canvas(48),cx=ca.getContext('2d');ca.className='rp-glyph';const fill=(x,y,w,h,s)=>{cx.fillStyle=s;cx.fillRect(x,y,w,h);};const poly=(arr,s)=>{cx.beginPath();arr.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.closePath();cx.fillStyle=s;cx.fill();};const line=(arr,s,w=2)=>{cx.beginPath();arr.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.strokeStyle=s;cx.lineWidth=w;cx.stroke();};
 let gr=cx.createRadialGradient(24,23,3,24,24,34);gr.addColorStop(0,color+'88');gr.addColorStop(.65,'#202b2c');gr.addColorStop(1,'#101718');cx.fillStyle=gr;cx.fillRect(0,0,48,48);for(let i=0;i<25;i++){let x=(i*17+7)%45,y=(i*29+11)%45;fill(x,y,i%3?1:2,1,i%2?color+'66':'#e4dcb944');}
 const blade=(x,y,l=30)=>{cx.save();cx.translate(x,y);cx.rotate(-Math.PI/4);poly([[-4,5],[-4,-l+8],[0,-l],[4,-l+8],[4,5]],'#22252b');poly([[-2,2],[-2,-l+8],[0,-l+2],[2,-l+8],[2,2]],'#c4d3dd');fill(-2,-l+8,1,l-8,'#fff5d1');fill(-8,3,16,3,'#bd9959');fill(-2,6,4,8,'#614234');fill(-3,13,6,2,'#e9bc66');cx.restore();};
 const arc=(x,y,r,a,b,col,width)=>{cx.beginPath();cx.arc(x,y,r,a,b);cx.strokeStyle=col;cx.lineWidth=width;cx.stroke();};
 if(type==='sword'||type==='slash'){blade(18,31,32);if(type==='slash'){arc(22,24,18,-1.5,1.0,color+'77',7);arc(22,24,18,-1.5,1.0,color,3);arc(22,24,19,-1.3,.7,'#fff3d4',1.5);}}
 else if(type==='shield'||type==='wall'){const shield=(x,y,w,h)=>{poly([[x,y],[x+w/2,y-4],[x+w,y],[x+w-2,y+h*.63],[x+w/2,y+h],[x+2,y+h*.63]],'#1a2325');poly([[x+2,y+2],[x+w/2,y-1],[x+w-2,y+2],[x+w-4,y+h*.6],[x+w/2,y+h-3],[x+4,y+h*.6]],'#aa8f59');poly([[x+5,y+4],[x+w/2,y+2],[x+w-5,y+4],[x+w-7,y+h*.57],[x+w/2,y+h-6],[x+7,y+h*.57]],color);fill(x+w/2-1,y+3,2,h-10,'#f1e6be');fill(x+6,y+11,w-12,2,'#f1e6be');};if(type==='wall'){shield(4,14,18,22);shield(26,14,18,22);shield(15,9,18,31);}else shield(9,9,30,34);}
 else if(type==='spear'||type==='arrow'||type==='rain'){function shaft(x,y,rot,kind){cx.save();cx.translate(x,y);cx.rotate(rot);fill(-1,-15,2,31,'#bc8e59');fill(-1,-15,1,31,'#ead6aa');poly([[-4,-12],[0,-23],[4,-12],[0,-14]],'#e2e7e2');fill(-1,-20,1,8,'#ffffff');if(kind!=='spear'){poly([[-1,11],[-5,16],[-5,20],[-1,16],[1,16],[5,20],[5,16],[1,11]],color);}cx.restore();}if(type==='rain'){shaft(12,22,.42,'arrow');shaft(26,25,.42,'arrow');shaft(39,21,.42,'arrow');}else{shaft(24,27,.73,type);if(type==='arrow')arc(9,31,20,-1.4,-.25,color,2);}}
 else if(type==='axe'){cx.imageSmoothingEnabled=false;cx.drawImage(imgs.dwarf.idle,70,24,25,29,7,4,34,40)}
 else if(type==='hammer'){cx.save();cx.translate(22,26);cx.rotate(.67);fill(-3,-7,6,27,'#754c2e');fill(-2,-7,2,27,'#d8b77c');fill(-14,-19,28,17,'#25292c');fill(-12,-17,24,13,'#7f8c94');fill(-12,-17,24,4,'#d9e3e3');fill(-12,-8,24,4,'#52606a');fill(-3,-16,6,11,color);cx.restore();arc(23,34,16,.1,2.9,color,2);}
 else if(type==='dash'){for(let i=0;i<3;i++){let x=6+i*8;poly([[x,10],[x+10,10],[x+22,24],[x+10,38],[x,38],[x+12,24]],i===2?'#f0fff2':i===1?color:color+'77');}line([[3,8],[16,8]],color);line([[3,41],[22,41]],color);}
 else if(type==='crack'){poly([[0,37],[18,22],[14,20],[27,8],[30,10],[21,22],[27,25],[6,43]],color+'aa');line([[4,39],[22,25],[18,21],[28,11]],'#fff3c2',3);line([[18,26],[7,21],[3,24]],color,2);line([[27,14],[39,10],[43,4]],color,2);for(let i=0;i<6;i++)poly([[i*7,35-i%3*6],[i*7+4,29-i%3*6],[i*7+6,36-i%3*6]],'#b4a28a');}
 else if(type==='potion'){fill(19,5,10,7,'#c7ad73');fill(18,11,12,3,'#c9dfd9');poly([[18,14],[18,19],[11,25],[11,37],[16,42],[32,42],[37,37],[37,25],[30,19],[30,14]],'#d9e4da');poly([[20,20],[13,27],[13,36],[18,40],[30,40],[35,36],[35,27],[28,20]],'#3c9e77');fill(15,27,3,8,'#b7f6cf');fill(20,29,8,3,'#e8ffe3');fill(22,26,4,9,'#e8ffe3');}
 else{for(let i=0;i<8;i++){const a=i*Math.PI/4,x=24+Math.cos(a)*19,y=24+Math.sin(a)*19;line([[24,24],[x,y]],color,2);}arc(24,24,17,0,Math.PI*2,color+'88',4);arc(24,24,13,0,Math.PI*2,color,2);if(type==='heal'||type==='holy'){fill(20,9,8,30,color);fill(9,20,30,8,color);fill(22,10,3,28,'#fff8d2');fill(10,22,28,3,'#fff8d2');}else{poly([[24,5],[28,18],[42,24],[28,28],[24,43],[19,28],[5,24],[19,19]],color);poly([[24,13],[26,22],[35,24],[26,26],[24,35],[22,26],[13,24],[22,22]],'#fff0b6');}}
 return ca;
}
const player=hud.firstElementChild;player.classList.add('rp-player');const pf=make('button','rp-avatar');pf.type='button';pf.title='Abrir inventário';pf.setAttribute('aria-label','Abrir inventário');const pc=canvas(64);pf.append(pc);player.prepend(pf);pf.onclick=()=> $('rp-inv-toggle')?.click();let lastId='';
function decorate(){if(!p||!ready)return;if(lastId!==p.id){lastId=p.id;portrait(p.c,pc);pf.style.setProperty('--rp-accent',classColors[p.id]);}
 for(const k of names){const b=$('sk-'+k);if(!b||b.dataset.mobaId===p.id)continue;b.dataset.mobaId=p.id;b.dataset.kind=k;const old=b.querySelector('.symbol,.sam-icon,.rp-glyph');const ca=icon(p.c,k);if(old)old.replaceWith(ca);else b.prepend(ca);if(k==='space'){b.title='Ataque básico (Espaço)';const fn=b.onclick;b.onclick=e=>{if(root.classList.contains('rp-touch'))$('mobileAttack').click();else fn?.call(b,e);};}if(k==='space'){const key=b.querySelector('.key');if(key)key.textContent='ATK';}const mana=costs[k];if(mana){const t=make('span','rp-mana-cost');t.textContent=mana;b.append(t);}}
}
const oldCreate=createSkills;createSkills=function(){oldCreate();decorate();};
const oldUi=updateUI;updateUI=function(){oldUi();decorate();if(!p||!ready)return;for(const k of ['q','e','r']){const b=$('sk-'+k);if(!b)continue;const remain=Math.max(0,p.cd[k]-worldTime);b.style.setProperty('--rp-cool',Math.min(1,remain/cds[k]));b.classList.toggle('rp-no-mana',p.mp<costs[k]);b.classList.toggle('rp-cooling',remain>0);b.setAttribute('aria-disabled',String(p.dead||remain>0||p.mp<costs[k]));}const a=$('sk-space');if(a){const remain=Math.max(0,p.nextAtk-worldTime);a.style.setProperty('--rp-cool',Math.min(1,remain/Math.max(.01,p.c.rate)));a.classList.toggle('rp-cooling',remain>0);}const h=$('sk-h');if(h)h.dataset.pots=p.pots;};
// Existing controls keep their original event handlers; the touch stick feeds the same movement keys.
const touch=matchMedia('(pointer: coarse), (max-width: 670px)');const stick=make('div','rp-stick'),knob=make('div','rp-stick-knob');stick.setAttribute('aria-label','Joystick de movimento');stick.append(knob);view.append(stick);let pointer=null,dirX=0,dirY=0;
function stickMove(e){if(e.pointerId!==pointer)return;const r=stick.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2,len=Math.hypot(dx,dy),max=r.width*.32,scale=Math.min(1,max/Math.max(1,len));knob.style.transform='translate('+Math.round(dx*scale)+'px,'+Math.round(dy*scale)+'px)';let x=0,y=0;if(len>r.width*.12){const a=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4;x=Math.round(Math.cos(a));y=Math.round(Math.sin(a));}if(x===dirX&&y===dirY)return;dirX=x;dirY=y;keys.a=x<0;keys.d=x>0;keys.w=y<0;keys.s=y>0;if(x||y)pendingDir={dx:x,dy:y};else pendingDir=null;}
function release(){if(pointer===null)return;pointer=null;dirX=dirY=0;keys.a=keys.d=keys.w=keys.s=false;pendingDir=null;knob.style.transform='';stick.classList.remove('rp-stick-solto');stick.style.left=stick.style.top=stick.style.bottom='';}
stick.addEventListener('pointerdown',e=>{if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;stick.setPointerCapture(pointer);stickMove(e);});stick.addEventListener('pointermove',stickMove);for(const t of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(t,release);
// Joystick flutuante (celular.js): tocar em qualquer ponto da área esquerda de baixo põe o joystick sob o dedo.
const zona=make('div','rp-stick-zona');zona.setAttribute('aria-hidden','true');view.insertBefore(zona,stick);
zona.addEventListener('pointerdown',e=>{if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;const vb=view.getBoundingClientRect(),m=stick.offsetWidth/2;
 stick.classList.add('rp-stick-solto');stick.style.bottom='auto';stick.style.left=Math.round(Math.max(4,Math.min(vb.width-2*m-4,e.clientX-vb.left-m)))+'px';stick.style.top=Math.round(Math.max(4,Math.min(vb.height-2*m-4,e.clientY-vb.top-m)))+'px';
 zona.setPointerCapture(pointer);stickMove(e);});
zona.addEventListener('pointermove',stickMove);for(const t of ['pointerup','pointercancel','lostpointercapture'])zona.addEventListener(t,release);window.addEventListener('blur',release);
// 100% shows 1.4 times the original field of view on each axis.
const zoomKey='rp-olimpo-zoom-v1';
let zoom=100,units=0,stamp=0,hideZoom;
try{const saved=Number(localStorage.getItem(zoomKey));if(saved>=60&&saved<=180)zoom=Math.round(saved/10)*10}catch{}
function resize(){
 root.classList.toggle('rp-touch',touch.matches);
 const b=view.getBoundingClientRect();
 if(b.width<100||b.height<100)return;
 const base=Math.max(1/2.4,Math.min(1/1.25,240/Math.min(b.width,b.height)));
 // Visão lateral (lateral.js): câmera mais perto, com o chão em 60% da altura. A escala muda ao trocar de mapa.
 const lateral=p&&Lateral.de(Frontier.huntAt(p));
 const scale=lateral?Lateral.escala(b.width,b.height,zoom):Math.min(2048/b.width,1536/b.height,Math.min(base,880/b.width,590/b.height)*140/zoom);
 const w=Math.round(b.width*scale),h=Math.round(b.height*scale);
 if(viewport.width!==w||viewport.height!==h){
  viewport.width=w;viewport.height=h;ctx.imageSmoothingEnabled=false;
  if(p)updateCamera(0,true)
 }
}
const indicator=make('output','rp-camera-zoom');
indicator.hidden=true;
indicator.style.cssText='pointer-events:none;position:absolute;z-index:9;left:50%;top:18%;transform:translateX(-50%);background:#121b20ed;color:#f4db9d;border:1px solid #b69458;border-radius:5px;padding:5px 11px;font:bold 13px sans-serif';
view.append(indicator);
cv.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||!e.deltaY||!p||!ready||paused||mapOpen||p.dead||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
 e.preventDefault();
 const delta=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?120:1);
 if(e.timeStamp-stamp>180||Math.sign(delta)!==Math.sign(units))units=0;
 stamp=e.timeStamp;units+=delta;
 if(Math.abs(units)<24)return;
 zoom=Math.min(180,Math.max(60,zoom-10*Math.sign(units)));units=0;
 try{localStorage.setItem(zoomKey,''+zoom)}catch{}
 resize();indicator.textContent='Zoom  '+zoom+'%';indicator.hidden=false;
 clearTimeout(hideZoom);hideZoom=setTimeout(()=>indicator.hidden=true,850)
},{passive:false});
new ResizeObserver(()=>requestAnimationFrame(resize)).observe(view);window.addEventListener('rp-hunt-travel',()=>resize());touch.addEventListener?.('change',resize);requestAnimationFrame(resize);
const lobby=make('section','rp-lobby');lobby.id='rp-lobby';lobby.hidden=true;lobby.setAttribute('role','dialog');lobby.setAttribute('aria-modal','true');lobby.setAttribute('aria-labelledby','rp-lobby-title');lobby.innerHTML='<div class="rp-lobby-scene"></div><div class="rp-lobby-window"><header class="rp-lobby-head"><div><small>RUPTERYA · PORTAL DOS HERÓIS</small><h2 id="rp-lobby-title">Escolha seu personagem</h2></div><button type="button" id="rp-lobby-back">Voltar</button></header><div class="rp-lobby-grid"><nav class="rp-roster" aria-label="Classes"></nav><div class="rp-stage"><div class="rp-santuario"><canvas id="rp-stage-sprite" width="360" height="240" aria-hidden="true"></canvas></div><div class="rp-stage-caption"><span id="rp-stage-role"></span><h3 id="rp-stage-name"></h3><p id="rp-stage-desc"></p></div></div><div class="rp-class-skills"><small>Habilidades</small><div id="rp-lobby-abilities"></div><div id="rp-skill-detail" aria-live="polite"></div><ol id="rp-lobby-kit" aria-label="Habilidades da classe"></ol><small>Atributos da classe</small><div id="rp-lobby-base"></div></div></div><footer class="rp-lobby-foot"><span id="rp-lobby-status">Selecione uma classe para ver suas habilidades.</span><button id="rp-lobby-play" type="button">Ir para a aventura</button></footer></div>';
document.body.append(lobby);const roster=lobby.querySelector('.rp-roster'),stage=$('rp-stage-sprite'),stageCtx=stage.getContext('2d');stageCtx.imageSmoothingEnabled=false;let previewIndex=0,previewSkill='q',entered=false,opened=false,prevPause=false,prevFocus=null,rosterReady=false,previewFrame=0;
function hasVeteran(){if(!Armory.dev&&!window.RP_LOCAL)return !!window.RPWorld?.veteran();try{return !!JSON.parse(localStorage.getItem('rp-olimpo-profile-v1'))?.characters?.cent}catch{return false}}function createRoster(){if(rosterReady)return;rosterReady=true;for(const [i,c] of classes.entries()){const b=make('button','rp-class-card');b.type='button';b.dataset.index=i;if(!RPFull.enabled(c.id)){b.hidden=true;b.dataset.pending='true';}b.append(framed(c));const t=make('span');const name=make('b');name.textContent=c.name;const role=make('small');role.textContent=c.role;t.append(name,role);b.append(t);b.append(make('em','rp-nv'));b.onclick=()=>choose(i);roster.append(b);}}
// Nível de cada herói da conta no cartão (Nv. 12) ou Novo. Fora do jogo online (editor), sem número.
function niveis(){for(const b of roster.children){const c=classes[+b.dataset.index],e=b.querySelector('.rp-nv');if(!e||!c)continue;const f=window.RPWorld?.ficha?.(c.id);e.hidden=!window.RPWorld?.ficha;e.textContent=f?.level?'Nv. '+f.level:'Novo';e.classList.toggle('novo',!f?.level)}}
function showAbility(k){previewSkill=k;window.RPCombat.lobby(classes[previewIndex],k)}
function choose(i){if(!RPFull.enabled(classes[i]?.id))i=0;previewIndex=i;changeLook(0);const c=classes[i];window.rpLobbyEscolheu?.(c);niveis();lobby.style.setProperty('--rp-class',classColors[c.id]);for(const b of roster.children){
 const active=+b.dataset.index===i;
 b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
 if(active&&!b.hidden)b.scrollIntoView({block:'nearest',inline:'nearest'});
}
$('rp-stage-role').textContent=c.role;$('rp-stage-name').textContent=c.name;$('rp-stage-desc').textContent=c.desc;const abilities=$('rp-lobby-abilities');abilities.replaceChildren();for(const k of names){const btn=make('button','rp-lobby-ability');btn.type='button';btn.dataset.skill=k;btn.title=k==='space'?'Ataque básico':k==='h'?'Poção':c[k];btn.setAttribute('aria-label',btn.title);btn.append(icon(c,k));const cap=make('span');cap.textContent=k==='space'?'ATK':k.toUpperCase();btn.append(cap);btn.onclick=()=>showAbility(k);abilities.append(btn);}// Nomes das quatro habilidades, clicáveis: os ícones não mostram o nome.
const kit=$('rp-lobby-kit');kit.replaceChildren();for(const k of ['q','e','r','f']){if(!c[k])continue;const li=make('li');li.dataset.skill=k;const tecla=make('b');tecla.textContent=k.toUpperCase();const nome=make('span');nome.textContent=RPCombat.book[c.id]?.[k]?.name||c[k];const op=make('button');op.type='button';op.append(tecla,nome);op.onclick=()=>showAbility(k);li.append(op);kit.append(li)}
const base=$('rp-lobby-base');base.replaceChildren();// Atributos com barra: o tamanho compara com a classe mais forte naquele atributo.
const vivas=classes.filter(x=>RPFull.enabled(x.id)),teto=f=>Math.max(...vivas.map(f));
for(const [n,v,max,k,txt] of [['Vida',c.hp,teto(x=>x.hp),'vida'],['Mana',c.mp,teto(x=>x.mp),'mana'],['Ataque',c.dmg,teto(x=>x.dmg),'ataque'],['Alcance',rangeSQM(c),teto(x=>rangeSQM(x)),'alcance',rangeSQM(c)+' SQM']]){const row=make('div','rp-atr rp-atr-'+k);const l=make('span');l.textContent=n;const bar=make('i');bar.style.setProperty('--v',Math.max(.08,v/max).toFixed(3));const r=make('b');r.textContent=txt||v;row.append(l,bar,r);base.append(row);}showAbility(previewSkill);if(!Armory.dev&&!window.RP_LOCAL){$('rp-lobby-status').textContent=window.RPWorld?.info(c)||'Mundo online';$('rp-lobby-play').textContent=entered&&p?.id===c.id?'Continuar aventura':'Jogar online';return}if(window.RP_LOCAL){$('rp-lobby-status').textContent='Olimpo · Progresso neste dispositivo';$('rp-lobby-play').textContent='Jogar';return}$('rp-lobby-play').textContent=entered&&p?.id===c.id?'Continuar aventura':'Ir para a aventura';}
const nav=make('div','skin-nav');
nav.innerHTML='<button type="button" aria-label="Skin anterior">‹</button><strong aria-live="polite"></strong><button type="button" aria-label="Próxima skin">›</button>';
stage.closest('.rp-stage').append(nav);
const gallery=document.createElement('button');gallery.type='button';gallery.id='rp-poses-open';
gallery.setAttribute('aria-label','Ver animações');
gallery.append(nav.querySelector('strong'));nav.insertBefore(gallery,nav.lastChild);
gallery.onclick=()=>window.RPPoses?.open(classes[previewIndex].id,skinList(classes[previewIndex])[look][0]);

let look=0;
function changeLook(step){
 const c=classes[previewIndex],arr=skinList(c);
 look=step?(look+step+arr.length)%arr.length:Math.max(0,arr.findIndex(x=>x[0]===costumes[c.id]));
 gallery.querySelector('strong').textContent=arr.length>1?arr[look][1]:'Ver animações';
gallery.title=arr.length>1?'Ver animações de '+arr[look][1]:'Ver animações';
gallery.setAttribute('aria-label',gallery.title);gallery.dataset.look=arr[look][0];
if(arr.length>1)gallery.querySelector('strong').dataset.action='Ver animações';else delete gallery.querySelector('strong').dataset.action;
 nav.firstChild.hidden=nav.lastChild.hidden=arr.length===1;
}
nav.firstChild.onclick=()=>changeLook(-1);nav.lastChild.onclick=()=>changeLook(1);
// O centro da pedra fica a 61% da altura da cena. A arte estática é uma camada CSS.
// A prévia só redesenha o sprite quando muda o quadro, a classe ou a aparência.
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
let lastPose='';
function animate(t){
 if(!opened)return;
 previewFrame=requestAnimationFrame(animate);
 const c=classes[previewIndex],id=skinList(c)[look][0],a=RAW[id],an=a.anims.idle,im=imgs[id].idle;
 const f=quiet.matches?0:Math.floor(t/150)%an.n;
 const pose=id+':'+f;
 if(pose===lastPose||!im.complete||!im.naturalWidth)return;
 if(an.h<2||!a.height){
  lastPose=pose;
  const glyph=RPCombat.glyph(c.id,'q');
  const paint=()=>{
   if(lastPose!==pose)return;
   stageCtx.clearRect(0,0,stage.width,stage.height);
   stageCtx.drawImage(glyph,146,78,68,68);
  };
  glyph.addEventListener('pronto',paint,{once:true});paint();return;
 }
 lastPose=pose;
 // Todos na proporção do jogo: do tamanho do Monge, e o Anão mais baixo. 1.765 é o que cabe com o cajado do Monge.
 const g=stageCtx,z=a.scale*1.765,x=stage.width/2,y=Math.round(stage.height*.61);
 g.clearRect(0,0,stage.width,stage.height);
 g.save();g.translate(x,y);
 g.fillStyle='#200f2885';g.beginPath();g.ellipse(0,0,37,7,0,0,Math.PI*2);g.fill();
 if(a.mirror??drawnFacingLeft.has(id))g.scale(-1,1);
 g.drawImage(im,f*a.w,0,a.w,an.h,Math.round(-a.ax*z),Math.round(-a.foot*z),Math.round(a.w*z),Math.round(an.h*z));
 g.restore();
}

function close(){if(!opened)return;opened=false;lobby.hidden=true;cancelAnimationFrame(previewFrame);paused=prevPause||mapOpen;keys={};pendingDir=null;release();if(prevFocus?.isConnected)prevFocus.focus({preventScroll:true});}
function open(){
 if(opened||!ready||!p||(!Armory.dev&&!window.RP_LOCAL&&!window.RPWorld?.hasSession()))return;
 createRoster();roster.children[1].hidden=true;prevPause=paused;prevFocus=document.activeElement;opened=true;paused=true;keys={};pendingDir=null;release();lobby.hidden=false;$('rp-lobby-back').hidden=!entered&&(Armory.dev||!!window.RP_LOCAL);
 $('rp-lobby-back').textContent=entered?'Voltar':'Sair da conta';
 choose(Math.max(0,classes.findIndex(c=>c.id===p.id)));previewFrame=requestAnimationFrame(animate);$('rp-lobby-play').focus({preventScroll:true});}
$('rp-lobby-back').onclick=()=>{if(entered)close();else window.RPWorld?.signOut()};
$('rp-lobby-play').onclick=()=>{const c=classes[previewIndex],skin=skinList(c)[look][0];const go=()=>{wearSkin(c,skin);lastId="";portrait(c,roster.children[previewIndex].querySelector("canvas"));if(p.id!==c.id)selectClass(previewIndex,true);entered=true;close();decorate();updateUI();};
 if(Armory.dev||window.RP_LOCAL)go();else window.RPWorld.play(c,skin,go)
};
window.rpRefreshLobby=()=>{
 if(!rosterReady)return;niveis();
 roster.children[1].hidden=!hasVeteran();
 const j=classes.findIndex(c=>c.id===window.RPWorld?.last());
 choose($('rp-online')?.classList.contains('rp-entry')?previewIndex:j>=0?j:0);
};
window.rpShowCharacters=()=>{open();window.rpRefreshLobby()};
window.rpResetLobby=()=>{
 entered=false;$('rp-excluir')?.close();close();
 if(rosterReady)roster.children[1].hidden=true;
};

let btn=$('rp-classes');if(!btn){btn=make('button','small');btn.id='rp-classes';top.append(btn);}btn.textContent='Lobby';btn.title='Selecionar personagem';btn.onclick=open;
window.addEventListener('keydown',e=>{if(opened){if($('rp-poses')?.open||$('rp-excluir')?.open)return;if($('rp-online')?.classList.contains('rp-entry'))return;if(e.key==='Escape'&&entered){e.preventDefault();close();}if(e.key!=='Tab'&&e.key!=='Enter'&&e.key!==' '){e.preventDefault();}e.stopImmediatePropagation();return;}if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))e.stopImmediatePropagation();},true);
const managedPanels=['rp-inv','rp-online','rp-hunt','rp-hunt-panel','rp-hunt-window','rp-hunt-analyzer'];let panelLock=false;const panelObs=new MutationObserver(changes=>{if(panelLock||!root.classList.contains('rp-touch'))return;for(const change of changes){const node=change.target;if(!managedPanels.includes(node.id)||node.hidden||getComputedStyle(node).display==='none')continue;panelLock=true;for(const id of managedPanels){const other=$(id);if(other&&other!==node&&!other.hidden&&!node.contains(other)&&!other.contains(node)){const cb=other.querySelector('[id$="-close"], [aria-label="Fechar"]');if(cb)cb.click();else other.hidden=true;}}panelLock=false;}});for(const id of managedPanels){const node=$(id);if(node)panelObs.observe(node,{attributes:true,attributeFilter:['hidden']});}
function first(){if(!ready||!p){requestAnimationFrame(first);return;}decorate();resize();
 if(Armory.dev||window.RP_LOCAL){window.RPWelcome.dismiss();open()}
 else window.RPWelcome.ready();
}requestAnimationFrame(first);
})();
// @include celular.js
