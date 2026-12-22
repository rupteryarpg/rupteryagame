const initial="inicial";const seed=JSON.parse(parent.document.getElementById('rp-seed').textContent);
// @include editor-data.js
// @include editor-atlas.js
// @include portais-art.js
// @include bosque-vento-arte.js
// @include bosque-vento.js
// @include cidade-nova-arte.js
// @include cidade-nova.js
// @include esgotos-arte.js
// @include esgotos.js
// @include submundo-arte.js
// @include submundo.js
// @include ceus-arte.js
// @include ceus.js
// @include ruinas-arte.js
// @include ruinas.js
// Andares com a arte dos pacotes do usuário (Descida a Hades e Campos dos Céus).
const pacote=(id=active,pronto=true)=>[SM,CE,RU].find(m=>m.tem(id)&&(m.ok||!pronto))||null
db.maps.bosque=/* @json map-bosque.json */null
db.maps.esgotos=/* @json map-esgotos.json */null
// Mapas dos pacotes: o piso vem da arte; o chão do JSON só dá o som dos passos e é o mesmo em todas as casas.
const chaoUnico=(m,v)=>(m.ground??=Array(3072).fill(v),m)
db.maps.harpias=chaoUnico(/* @json map-harpias.json */null,7)
db.maps.coroa=chaoUnico(/* @json map-coroa.json */null,7)
db.maps.atrio=chaoUnico(/* @json map-atrio.json */null,37)
db.maps.estatuas=chaoUnico(/* @json map-estatuas.json */null,37)
db.maps.templo=chaoUnico(/* @json map-templo.json */null,37)
db.maps.labirinto=chaoUnico(/* @json map-labirinto.json */null,37)
atlas.roadGate=atlas.gate;
const W=64,H=48,T=32,WW=W*T,HH=H*T,startX=32,startY=24,PI=Math.PI
const canvas=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),floor=Math.floor,round=Math.round
const idx=(x,y)=>y*W+x,valid=(x,y)=>x>=0&&x<W&&y>=0&&y<H
const hash=(x,y,s=0)=>{let a=Math.imul(x,1597334677)^Math.imul(y,3812015801)^s;a=Math.imul(a^a>>>15,2246822507);return ((a^a>>>13)>>>0)/4294967296}
const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
const grounds=['Relva lunar','Trilha antiga','Folhas rubras','Água Flying','Tábuas','Calçamento','Terra seca','Relva verde','Trilha','Folhiço','Água clara','Ponte velha','Lajes','Terra ocre','Prado escuro','Caminho','Pedra antiga','Solo fendido','Ermo rubro','Grama celeste','Veios','Água escura','Cinza','Orvalho','Céu aberto','Relva do Olimpo','Pedra clara','Mármore','Friso de ouro','Parede de cripta','Muralha de pedra','Muralha viva','Piso do Estige','Pedra do Estige','Solo vivo','Trilha de Hades','Relva das ilhas','Trilha das ilhas']
const groundPacks=['Última Vigília','Última Vigília','Última Vigília','Flying Islands','Grandes Estepes Orc','Última Vigília','Última Vigília','Grandes Estepes Orc','Grandes Estepes Orc','Grandes Estepes Orc','Flying Islands','Grandes Estepes Orc','Grandes Estepes Orc','Grandes Estepes Orc','Undead','Undead','Undead','Cursed Land','Cursed Land','Flying Islands','Cursed Land','Flying Islands','Undead','Flying Islands','Olimpo','Olimpo','Olimpo','Olimpo','Olimpo','Última Vigília','Undead','Cursed Land','Undead','Undead','Cursed Land','Cursed Land','Flying Islands','Flying Islands']
grounds.push('Relva do vale','Rua de tijolos','Laje da praça','Assoalho','Muro de pedra','Tapete rubro','Parede de tijolo','Assoalho vertical')
groundPacks.push(...Array(8).fill('Cidade'),'Última Vigília');grounds.push('Laje da catacumba')
const blank=()=>({ground:Array(W*H).fill(14),objects:[]})
const labels=Object.fromEntries(db.list.map(o=>[o.k,o.n])),entries=Object.fromEntries(db.list.map(o=>[o.k,o]))
const forest=new Set(db.list.filter(o=>['Bosque','Vegetação','Árvores e galhos'].includes(o.group)&&atlas[o.k][3]>58).map(o=>o.k))
const glow=db.glow,water=v=>v===3||v===10||v===21
const def={inicial:['Inicial','Praça da Fonte',0,0,0],arredores:['Arredores','Estrada dos Arcos',0,12,0],...Object.fromEntries(Object.entries(db.realms).map(([id,s])=>[id,[s.name,s.zone,...s.fx]])),olympus:['Olimpo','Templo de Zeus',0,15,0],v2:['Última Vigília','Cemitério 2.0',37,35,1],ossuary:['Ossuário','Subsolo do cemitério',28,19,1],camp:['Grandes Estepes Orc','Cabanas do clã',0,0,0],legacy:['Última Vigília','Cemitério original',72,78,1],bosque:['Bosque Mágico','Clareira Ancestral',28,75,0],plain:['Mapa livre','Novo terreno',0,0,0],esgotos:['Galerias do Esgoto','Ponte da gárgula',0,0,0],harpias:['Campos das Harpias','Ilhas dos ninhos',0,8,0],coroa:['Coroa da Aurora','Trono Solar',0,8,0],atrio:['Átrio do Sol','Ruínas de Cnossos',0,0,0],estatuas:['Pátio das Estátuas','Ruínas de Cnossos',0,0,0],templo:['Templo Partido','Ruínas de Cnossos',0,0,0],labirinto:['Labirinto de Astério','Ruínas de Cnossos',0,0,0]}
let active=typeof location!=="undefined"&&!seed&&(location.pathname.endsWith("/olimpo/")||new URLSearchParams(location.search).get("mapa")==="olimpo")?"olimpo":initial
if(!seed&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('mapa')==='ossuario')active='ossuary'
if(!seed&&typeof location!=='undefined'){
 const asked=new URLSearchParams(location.search).get('mapa')
 if(Object.hasOwn(db.realms,asked)||asked==="camp"||asked==="inicial"||asked==="arredores"||asked==="bosque"||asked==="esgotos"||["harpias","coroa","atrio","estatuas","templo","labirinto"].includes(asked))active=asked
}
const coreMaps=Object.keys(def)
const portalIds=new Set(['skyArch','olympArch','riverArch','stoneArch','deathArch','rootArch','dead_Scull_door_shadow1','dead_Scull_door_shadow2','dead_Scull_door_shadow3','dusk_dead_Scull_door_shadow1','portal','pn_portal','crypt','olTemple','olTree','gate','pn_gate'])
for(let o of db.list)if(portalIds.has(o.k)){o.t=4;if(o.k==='dead_Scull_door_shadow1')labels[o.k]=o.n='Portal de osso';if(o.k==='dusk_dead_Scull_door_shadow1')labels[o.k]=o.n='Portal de osso lunar'}
function scene(){
 let base=baseScene()
 base.spawns??=[]
 return base
}
function baseScene(){
 if(active==='ossuary')return ossuary()
 if(!coreMaps.includes(active))return {...blank(),ground:Array(W*H).fill((typeof projectReady!=='undefined'&&projectReady&&levelsData[active]?.base)??14)}
 if(active==='plain')return blank()
 if(active!=='v2')return JSON.parse(JSON.stringify(db.maps[active]))
 let {ground}=blank(),items=new Map(),R=rng(4712),r=n=>floor(R()*n)
 function set(x,y,id){if(valid(x,y))ground[idx(x,y)]=id}
 function box(x,y,w,h,id){for(let j=0;j<h;j++)for(let i=0;i<w;i++)set(x+i,y+j,id)}
 function oval(x,y,w,h,id){for(let i=-w;i<=w;i++)for(let j=-h;j<=h;j++)if((i*i)/(w*w)+(j*j)/(h*h)<=1.04)set(x+i,y+j,id)}
 function put(k,x,y){if(valid(x,y))items.set(idx(x,y),{x,y,k:/^(dead_|curse_)/.test(k)?'dusk_'+k:k})}
 function group(k,...xy){for(let i=0;i<xy.length;i+=2)put(k,xy[i],xy[i+1])}
 function path(...xy){for(let j=2;j<xy.length;j+=2){let x=xy[j-2],y=xy[j-1],dx=xy[j]-x,dy=xy[j+1]-y,d=Math.max(Math.abs(dx),Math.abs(dy))
 for(let i=0;i<=d;i++)oval(round(x+dx*i/d),round(y+dy*i/d),1,1,15)}}
 for(let j=0;j<24;j++){let x=r(W),y=r(H);if(x<23||x>41||y<14||y>32)oval(x,y,2+r(4),2+r(4),[17,22,23,14][r(4)])}
 path(32,47,32,22);path(8,24,56,24)
 path(32,16,32,7);path(10,24,10,10,16,8,32,8,47,8,53,11,53,24)
 path(10,24,10,35,16,39,32,39,49,39,53,35,53,24)
 path(17,24,17,17,23,15,32,15,43,15,47,17,47,24)
 path(19,38,19,34,32,34,45,34,45,39)
 path(6,16,17,16);path(47,16,57,16)
 oval(32,21,3,2,15);box(30,21,5,2,16);oval(32,8,3,2,16);oval(32,38,3,3,16)
 oval(10,16,2,2,16);oval(53,16,2,2,16)
 // River and two canals. Each bridge is a removable single object.
 for(let x=0;x<W;x++){let y=x<13?28-floor((13-x)/4):x<22?29:x<43?30:x<51?29:28-floor((x-51)/5)
 box(x,y-1,1,3,3)}
 for(let [u,s] of [[24,-1],[40,1]]){
 for(let y=0;y<31;y++){
 let x=u+s*(y<5?1:y<10?0:y<13?1:y<21?0:y<22?-1:y<27?0:1)
 box(x-1,y,3,1,3)}
 for(let y of [8,15,24])put('spanarchNight',u,y)
 }
 for(let [x,y] of [[10,28],[32,30],[53,28]])put('spanrampNight',x,y)
 oval(4,27,4,4,3);oval(59,27,4,4,3)
 // Central island. The portal and two pools of lamplight guide the eye.
 put('crypt',32,21);put('portal',32,7)
 group('angel',28,21,28,8);group('angel2',36,21,36,8)
 group('lamp',29,26,35,26,20,22,44,22,14,17,49,17,13,33,50,33,29,42,35,42)
 group('candles',30,21,29,7,49,11,13,37,56,35,19,13)
 group('flowers',36,23,30,27,12,20,50,13,49,37,30,38)
 group('dead',26,20,38,20,27,13,37,13,44,34,20,34)
 function grave(x,y,i){put('dead_Grave_shadow1_'+i,x,y)}
 for(let [x,y,j] of [[27,22,4],[29,23,1],[35,23,8],[37,22,2],[26,27,10],[38,27,9]])grave(x,y,j)
 group('crucifix',28,27,36,27)
 group('spirit00',38,25,16,14,54,37)
 group('spirit20',12,33,45,13,7,20)
 group('spirit10',52,19,32,11)
 function fence(y,x1,x2){for(let x=x1;x<=x2;x++)put((x===x1||x===x2)?'pier':'rail',x,y)}
 fence(32,21,29);fence(32,35,43);put('gate',32,32)
 fence(43,19,29);fence(43,35,45);put('gate',32,43)
 fence(16,26,28);fence(16,36,38)
 group('watcher',25,43,39,43)
 group('obelisk',32,14,10,15,53,15)
 group('font',32,38);group('well',17,37,46,35)
 group('altar',12,9,51,9,19,20,45,20)
 group('sarc',9,8,55,8,13,34,16,34,48,34,51,34)
 group('dead_Ruin_shadow1_1',6,12,58,12,6,38,57,39)
 group('dead_Ruin_shadow1_2',15,6,48,6,28,39,36,39)
 group('dead_Ruin_shadow1_4',4,21,9,40,42,40,50,21,54,5)
 group('dead_Scull_door_shadow1',52,37)
 for(let [l,b,nx,ny] of [[5,18,2,2],[12,18,3,2],[48,18,2,2],[56,18,2,2],[12,11,4,2],[45,11,4,2],[22,36,3,1],[38,36,3,1],[22,41,4,1],[36,41,4,1],[27,11,2,1],[35,11,2,1],[14,42,2,1],[47,42,2,1]]){
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
 let x=l+i*2,y=b+j*3;if(items.has(idx(x,y))||ground[idx(x,y)]===3)continue
 if(r(5)===1)put(['cross','slab','crucifix'][r(3)],x,y);else grave(x,y,1+r(17))}}
 group('dead_Dead_tree_shadow1_1',5,16,15,22,22,7,42,6,59,19,7,34,23,39,39,39,55,33,30,12)
 group('dead_Tree_shadow1_2',18,9,48,25,15,36,5,7,58,36)
 group('dead_Broken_tree_shadow1_2',29,13,8,10,50,26,36,34)
 group('dead_Rock_shadow1_4',21,25,53,41,29,33,8,23)
 group('curse_Rock1_shadow1_3',6,34,58,34,11,42,52,43)
 group('curse_Ruins_shadow1_4',16,44,48,44)
 group('dead_Pile_sculls_shadow1',51,37,7,38)
 group('loot5',14,34);group('loot26',53,37)
 let bank=['dead2','thorn','dead','redtree','dead','dead2','thorn','dead_Tree_shadow1_1']
 for(let y=1;y<H+1;y+=3)for(let x of [1,3,60,62]){let j=y+r(2);if(!water(ground[idx(x,j)])&&!items.has(idx(x,j)))put(bank[r(bank.length)],x,j)}
 for(let x=1;x<W;x+=2+r(2))for(let y of [2,5,46,47]){if(y===47&&r(2)||x>=29&&x<=35&&y>44||water(ground[idx(x,y)])||items.has(idx(x,y)))continue
 put(bank[r(bank.length)],x,y)}
 for(let [x,y] of [[7,7],[57,9],[5,23],[20,27],[44,27],[57,23],[12,15],[55,15],[17,32],[49,31],[8,39],[55,42],[20,12],[43,11],[21,44],[43,44],[36,6]])put(['dead','dead2','redtree','thorn'][r(4)],x,y)
 items.delete(idx(42,6));items.delete(idx(62,47))
 return {ground,objects:[...items.values()]}
}
var projectReady=false
let map=coreMaps.includes(active)?scene():{...blank(),spawns:[]},solid=new Uint8Array(W*H)
function footprint(k){
 if(k==='ctRailV')return [0,0];if(k==='ctFountain')return [1,1]
 if(k==='olTemple')return [3,3]
 if(k==='olTree')return [1,1]
 if(k.startsWith('fly_Bush')||k.startsWith('fly_Small_rock')||k.startsWith('fly_Plant2_3')||k.startsWith('fly_Plant3_3')||k==='fly_Crystael9'||k==='fly_Crystael4')return null
 if(k.startsWith('pn_')){let key=k.slice(3)
 if(['hut','portal'].includes(key))return [2,1]
 if(['tent'].includes(key))return [1,1]
 if(['skulls','pebble','bramble','bush2','bush','spruce','stump','fallen','rockS','jar'].includes(key)||key.startsWith('gob'))return null
 return [0,0]}
 if(['crypt','portal'].includes(k))return [2,k==='crypt'?2:1]
 if(k==='font'||k==='dead_Ruin_shadow1_1')return [1,0]
 if(!entries[k]?.solid||['skulls','pebble','bramble','bush2','bush','spruce','stump','fallen','rockS','flowers','lilies','candles','votive','urn','broken','marker'].includes(k)||k.startsWith('spirit'))return null
 return [0,0]
}
function makeSolid(map,id){
 let solid
 solid=Uint8Array.from(map.ground,v=>blockedFloor(v)?1:0)
 for(let {k,x,y} of map.objects)if(db.bridges[k]){let [vertical,n]=db.bridges[k]
 for(let i=-(n>>1);i<=n>>1;i++){let a=vertical?x:x+i,b=vertical?y+i:y;if(valid(a,b))solid[idx(a,b)]=0}}
 for(let {x,y,k} of map.objects){if(k==='gate'||k==='roadGate'||k==='pn_gate'){for(let i of [x-2,x+2])if(valid(i,y))solid[idx(i,y)]=1;continue}
 let s=footprint(k);if(s)for(let j=y-s[1];j<=y;j++)for(let i=x-s[0];i<=x+s[0];i++)if(valid(i,j))solid[idx(i,j)]=1}
 if(id==='bosque')for(const c of BV.solidos)solid[c]=1
 if(id==='inicial'){solid.fill(0);for(const c of CN.solidos)solid[c]=1}
 if(id==='esgotos'){solid.fill(0);for(const c of ES.solidos)solid[c]=1}
 const pk=pacote(id,false);if(pk){solid.fill(0);for(const c of pk.solidos(id))solid[c]=1}
 for(let o of map.objects)if(portalLink(id,map,o)&&!blockedFloor(map.ground[idx(o.x,o.y)]))solid[idx(o.x,o.y)]=0
 return solid
}
function blockedFloor(v){return water(v)||v===24||v===29||v===30||v===31||v===42||v===44}
function collisions(){solid=makeSolid(map,active)}
function clearTile(x,y){return valid(x,y)&&!solid[idx(x,y)]}
const terrain=canvas(WW,HH),tc=terrain.getContext('2d',{alpha:true})
const person={x:startX+.5,y:startY+.5,dir:0,flip:false,moving:false,walk:0}
let editor=false,grid=false,day=false,time=0

// The portal material is tied to the destination, independent of travel direction.
// The roots inside Hades are its local shortcut, not another inter-floor gate.
function arrivalArch(from,to,key){
 if(!['skyArch','olympArch','riverArch','stoneArch','deathArch','rootArch'].includes(key))return key
 if(to==='hades')return from==='hades'?'rootArch':'deathArch'
 return ({ceu:'skyArch',olimpo:'olympArch',estige:'riverArch',muralhas:'stoneArch'})[to]||key
}

function foundation(map,x,y){
 for(let j=-5;j<=0;j++)for(let i=-3;i<=3;i++){
  map.ground[(y+j)*64+x+i]=Math.abs(i)===3?42:j===-5?44:!j&&i?42:!i&&j>=-2?43:41
 }
}

const isTown=(id=active)=>id==='inicial'||id==='arredores'
const isHouse=k=>entries[k]?.home===true
const insideHouse=(o,x,y)=>isHouse(o.k)&&Math.abs(x-o.x)<=3&&y>=o.y-5&&y<=o.y
function townSurface(g,x,y,v,swatch,rn){
 const X=x*32,Y=y*32,key=['ctGrass'+rn(8),'ctPave'+rn(8),'ctSlab','ctWood'+rn(4),'ctWall','ctMat','ctBack','ctWoodV'+rn(4)][v-38]
 const near=(i,j)=>swatch?v:groundAt(x+i,y+j)
 g.fillStyle='#'+soil[v];g.fillRect(X,Y,32,32)
 tilePic(g,key,X,Y)
 if(v===38){
 if(rn(6))return
 let k=['jardim33','jardim36','jardim21'][rn(3)]
 let [u,b,w,h]=atlas[k]
 g.globalAlpha=.64;g.drawImage(sheet,u,b,w,h,X+rn(15),Y+rn(15),16,16);g.globalAlpha=1;return}
 const border=(color,t,left,top,right,bottom)=>{
 g.fillStyle=color
 if(left)g.fillRect(X,Y,t,32);if(top)g.fillRect(X,Y,32,t)
 if(right)g.fillRect(X+32-t,Y,t,32);if(bottom)g.fillRect(X,Y+32-t,32,t)}
 if(v===39||v===40){
 if(v===40){
 let pattern=(x+y)%2
 if(pattern){g.fillStyle='#dbc79637';g.fillRect(X,Y,32,32)}
 border('#ede0b060',1,true,true,false,false);border('#8e674e8a',1,false,false,true,true)}
 let edges=[near(-1,0),near(0,-1),near(1,0),near(0,1)].map(a=>a!==39&&a!==40&&a!==43)
 border('#ead7ac',4,...edges);border('#947054',2,...edges)
 if(v===39){g.fillStyle='rgba(221,197,153,.18)';g.fillRect(X,Y,32,32)}
 }
 if(v===41||v===45||v===43){
 if(v===43){border('#743736',4,near(-1,0)!==43,false,near(1,0)!==43,false);border('#f6c278',2,near(-1,0)!==43,false,near(1,0)!==43,false)}
 border('#1e0e2155',5,near(-1,0)===42,near(0,-1)===44,near(1,0)===42,near(0,1)===42)}
 if(v===42)border('#281f2c8a',2,near(-1,0)!==42,true,near(1,0)!==42,true)
 if(v===44&&x%2===0)draw(g,'ctWindow0',X+16,Y+30)
}
let cutaway=false
function exposed(o,snap=false){
 if(active==='inicial'&&CN.ok)return false // casas da cidade nova: por dentro é outra cena (casas.js)
 if(gamePass&&active==='inicial')return !snap&&interior?.x===o.x&&interior?.y===o.y
 if(cutaway||editor&&!snap)return true
 if(snap)return false
 let x=floor(person.x),y=floor(person.y)
 return insideHouse(o,x,y)||y===o.y+1&&Math.abs(x-o.x)<=1
}
const loadedEffects=new Map()
// No site as imagens são arquivos separados. No HTML completo elas vêm em base64.
const picture=v=>v.includes('.')?v:(v.startsWith('UklG')?'data:image/webp;base64,':'data:image/png;base64,')+v
function imagemEfeito(k){
 let img=loadedEffects.get(k)
 if(!img&&typeof Image!=='undefined'){
 img=new Image();img.src=picture(db.vfx[k].src)
 loadedEffects.set(k,img)
 if(loadedEffects.size>96)loadedEffects.delete(loadedEffects.keys().next().value)}
 return img
}
function showAnimation(g,k,x,y,flip=false){
 const f=db.vfx[k],img=imagemEfeito(k)
 if(!img?.width){draw(g,k,x,y,flip);return}
 let [u,v]=f.xy[floor(time*1000/f.ms)%f.xy.length],a=round(x-f.w*.5)
 if(flip){g.save();g.translate(a+f.w,0);g.scale(-1,1);a=0}
 g.drawImage(img,u,v,f.w,f.h,a,round(y-f.h),f.w,f.h)
 if(flip)g.restore()
}
function townLabel(g,n,x,y){
 g.save();g.font='bold 11px DM, sans-serif';g.textAlign='center';g.textBaseline='middle'
 let w=Math.ceil(g.measureText(n).width/2)+8
 g.fillStyle='#20171ddd';g.fillRect(x-w,y-9,w*2,18)
 g.fillStyle='#ac8755';g.fillRect(x-w+1,y-9,w*2-2,1);g.fillRect(x-w+1,y+8,w*2-2,1)
 g.fillStyle='#ffe2aa';g.fillText(n,x,y+1);g.restore()
}
function drawHome(gc,o,x,y,snap){
 if(active==='inicial'&&CN.ok&&CN.casa(gc,o,x,y,false))return
 draw(gc,o.k,x,y+9,o.flip)
 if(entries[o.k].shop&&!snap&&!(gamePass&&active==='inicial'))townLabel(gc,labels[o.k],x,y-91)
}
function townArea(x,y){
 let o=map.objects.find(q=>insideHouse(q,x,y));if(o)return labels[o.k]
 if(active==='arredores')return x<9?'Enseada dos Corais':x>=47?'Fenda das Cinzas':y<17?'Ruínas do Norte':y>30?'Mata do Sul':'Estrada dos Arcos'
 return x<16?'Bairro do Poente':x>48?'Bairro da Aurora':y<14?'Alameda Norte':y>36?'Jardim dos Anjos':y>=28?'Rua dos Livros':'Praça da Fonte'
}
function toggleHomes(){cutaway=!cutaway;notify(cutaway?'Interiores à vista':'Telhados automáticos')}
function streetGuide(){
 let places=[],shop=map.objects.filter(o=>entries[o.k]?.shop)
 const add=(k,n,x,y,desc)=>places.push({k,n,x,y,desc})
 add('roadGate',active==='inicial'?'Saída para os Arredores':'Estrada da cidade',32,active==='inicial'?47:0,'Fim da estrada')
 for(let o of shop)add(o.k,labels[o.k],o.x,o.y-1,'Entrar na loja')
 for(let o of map.objects)if(portalLink(active,map,o)){
 let ref=portalLink(active,map,o)
 add(o.k,mapName(ref.id),o.x,o.y,'Portal '+(o.x<32?'oeste':'leste'))}
 for(let o of map.spawns)if(o.k)add(o.k,labels[o.k],o.x,o.y,'Patrulha')
 for(let o of map.objects)if(isHouse(o.k)&&!entries[o.k].shop)add(o.k,labels[o.k],o.x,o.y-1,'Entrar na casa')
 let hasHomes=places.some(a=>isHouse(a.k))
 openDialog(active==='inicial'?'Guia da cidade':'Guia dos Arredores','<p>Escolha um destino para centralizar o editor.'+(hasHomes?' As lojas aparecem abertas para edição.':'')+'</p>'+(hasHomes?'<button id="allRoofs" class="createMap">'+(cutaway?'Repor telhados':'Ver interiores')+' · T</button>':'')+places.map(({k,n,x,y,desc},i)=>'<button id="walkPlace'+i+'" class="choice guideChoice"><canvas id="guidePic'+i+'" width="60" height="56"></canvas><span>'+esc(n)+'<small>'+desc+' · '+pos(x,y)+'</small></span></button>').join(''))
 if(hasHomes)$('allRoofs').onclick=()=>{toggleHomes();dialog.close()}
 places.forEach(({k,x,y},i)=>{
 thumbnail($('guidePic'+i).getContext('2d'),k)
 $('walkPlace'+i).onclick=()=>{dialog.close();focusMap(active,x,y)}
 })
}
function stampBuilding(x,y,k){
 if(!valid(x-3,y-5)||!valid(x+3,y+1)){notify('Reserve 7 × 6 tiles e uma saída pela frente.');return}
 let overlaps=q=>Math.abs(q.x-x)<=(isHouse(q.k)?6:3)&&(isHouse(q.k)?Math.abs(q.y-y)<=6:q.y>=y-5&&q.y<=y)
 if(map.objects.some(q=>overlaps(q)&&(isHouse(q.k)||portalLink(active,map,q)||entries[q.k]?.solid||db.bridges[q.k]))||map.spawns.some(overlaps)||!clearTile(x,y+1)){notify('Escolha uma área livre de 7 × 6 com acesso pela frente.');return}
 map.objects=map.objects.filter(q=>!overlaps(q))
 foundation(map,x,y)
 map.objects.push({x,y,k,...(mirrored?{flip:true}:{})});drawTerrain()
 notify('Construção pronta. Use Objetos para mobiliar.')
}

// Realm metadata is carried by independent project imports as well.
function realmPack(o){if(o.pack==='RPG')return true;if(['Cidade','Templo em ruínas','Arbustos','Fundo do mar','Ruínas','Bestiário','PVFX'].includes(o.pack))return true;return ['Flying Islands','Undead','Cursed Land','Bridges','Undead Loot','Meus recortes','Minhas criaturas','Górgonas'].includes(o.pack)&&(o.t!==0||[3,10,21,24,30,31,32,33,34,35,36,37].includes(o.k))}
function realmId(id=active){return db.realms[id]?id:levelsData[id]?.realm||''}
function realm(id=active){return db.realms[realmId(id)]}
function realmSurface(g,x,y,v,swatch,rnd){
 const X=x*32,Y=y*32,raw=(k,c,r,w=1,h=1,i=0,j=0)=>piece(g,k,c*16,r*16,w*16,h*16,X+i,Y+j)
 const near=(i,j)=>swatch?v:groundAt(x+i,y+j)
 g.clearRect(X,Y,32,32)
 if(v===36||v===37){
  // Native 16-pixel corners composed into a 32-pixel paintable cell.
  let grass=v===36
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
   let u=i?1:-1,t=j?1:-1,bx=near(u,0),by=near(0,t),bd=near(u,t)
   let right=bx===24,bottom=by===24,air=right||bottom
   if(air){raw('olCliff',right?i*2:1,(grass?8:13)+(bottom?j*2:1),1,1,i*16,j*16);continue}
   raw('olCliff',1,14,1,1,i*16,j*16)
   if(!grass)continue
   let h=bx===37,w=by===37
   let a=h?i*2:1,b=w?j*2:1
   if(!h&&!w&&bd===37){a=3+2*(1-i);b=2*(1-j)}
   raw('olTurf',a,b,1,1,i*16,j*16)
  }
  if(grass&&rnd(100)<41&&[near(1,0),near(-1,0),near(0,1),near(0,-1)].every(t=>t===36)){
   raw('olBits',8+rnd(10),6,1,1,rnd(16),rnd(16))
  }
  if(!grass&&rnd(100)<14)raw('olBits',8+rnd(9),0,1,1,rnd(16),rnd(16))
  return
 }
 let wall=v===30||v===31,red=v===31||v===34||v===35

 const isWall=a=>a===30||a===31
 let south=swatch||valid(x,y+1)&&!isWall(near(0,1)),north=valid(x,y-1)&&!isWall(near(0,-1))
 let base=red?'curseFloor':'stoneFloor'
 for(let j=0;j<2;j++)for(let i=0;i<2;i++)
  raw(base,red?(v===35?3:12):wall?19:2,red?2:wall?20:2,1,1,16*i,16*j)
 if(wall){
  if(south){
   if(red)raw(base,16+(x%2)*2,15,2,2)
   else raw(base,4+(x%5)*2,14,2,2)
  }else{
   if(isWall(near(0,1))&&!isWall(near(0,2))){
    if(red)raw('curseMarks',rnd(3)*2,6,2,2)
    else raw('stoneMarks',rnd(12)*2,6,2,2)
   }else if(rnd(5)===0)raw(red?'curseMarks':'stoneMarks',red?rnd(3)*2:12+rnd(4)*2,red?0:2,2,2)
  }
  g.fillStyle=red?(south?'rgba(42,8,31,.36)':'rgba(15,7,26,.82)'):(south?'rgba(19,18,43,.43)':'rgba(10,10,29,.77)');g.fillRect(X,Y,32,32)
  return
 }
 if(v===33){
   g.globalAlpha=.72
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    let h=near(i?1:-1,0)===32,t=near(0,j?1:-1)===32
    if(h||t)raw('stoneFloor',24+i*2,11+2*j,1,1,i*16,j*16)
    else raw('stoneFloor',22+rnd(5),22,1,1,16*i,16*j)
   }
   g.globalAlpha=1
 }
 if(v===32){
  if(rnd(5)<2)raw('stoneMarks',12+rnd(6)*2,2,2,2)
  if(rnd(10)<2)raw('stoneMarks',6+2*rnd(3),2,2,2)
 }
 if(red){
  if(v===35){
   g.globalAlpha=.34
   for(let j=0;j<2;j++)for(let i=0;i<2;i++)raw(base,12,2,1,1,16*i,16*j)
   g.globalAlpha=1
  }
  if(rnd(4)<2){g.globalAlpha=.44;raw('spotsOriginal',2*rnd(8),rnd(2)*2,2,2);g.globalAlpha=1}
  if(rnd(4)===0)raw('curseMarks',2*rnd(3),0,2,2)
  if(rnd(5)===0)raw('curseMarks',2*rnd(4),6,2,2)
 }
 g.fillStyle=red?(v===34?'rgba(44,10,33,.31)':'rgba(66,20,42,.34)'):(v===33?'rgba(32,26,56,.48)':'rgba(19,22,50,.33)')
 g.fillRect(X,Y,32,32)
}
const realmAnimations=['deathArch','soul','lichKing','lily']
const ascends=k=>k==='skyArch'||k==='olympArch'
// The portal art follows the destination: each gate shows where it leads.
// The crypt, the bone doors and the roots inside Hades already have their own look.
const portalArtKeys=new Set(['skyArch','olympArch','riverArch','stoneArch','deathArch','portal','pn_portal','olTree'])
const portalByDest={olimpo:'ptOlimpo',olympus:'ptOlimpo',ceu:'ptCeu',estige:'ptEstige',muralhas:'ptMuralhas',hades:'ptHades',inicial:'ptCidade',bosque:'ptBosque',ossuary:'ptCemiterio',v2:'ptCemiterio',legacy:'ptCemiterio',camp:'ptEstepes'}
function portalArt(o){
 if(!o||!portalArtKeys.has(o.k))return null
 let l=portalLink(active,map,o)
 if(!l||o.k==='olTree'&&l.id!=='bosque')return null
 return portalByDest[l.id]||null
}
function portalGlow(g,k,ax,ay){
 let m=portalMeta[k];if(!m)return
 g.save();g.globalCompositeOperation='lighter'
 let pulse=.85+.15*Math.sin(time*2.3)
 shade(g,ax,ay-m.y,40,42,m.c,pulse*.34)
 shade(g,ax,ay-m.y,16,22,m.c,pulse*.4)
 g.restore()
}
const archLight={skyArch:'62,198,252',olympArch:'255,199,80',riverArch:'33,233,138',stoneArch:'167,118,236',deathArch:'255,69,21',rootArch:'224,55,28'}
function realmExit(o){
 let l=portalLink(active,map,o),spec=realm()
 if(!l||!spec)return null
 let go=spec.up[0]===o.x&&spec.up[1]===o.y?'up':spec.down[0]===o.x&&spec.down[1]===o.y?'down':ascends(o.k)?'up':'down'
 let to=realm(l.id)
 if(to&&to.z!==spec.z)go=to.z>spec.z?'up':'down'
 let p=spec[go],same=l.id===active
 let name=same&&p[4]===l.x&&p[5]===l.y?p[6]:mapName(l.id)
 return {go,name,verb:go==='up'?'Subir':'Descer',o}
}
function realmGuide(){
 const el=$('realmNav')
 let doors=realm()?map.objects.map(realmExit).filter(Boolean):['v2','legacy','ossuary'].includes(active)?cryptGuide():[]
 el.hidden=!doors.length
 if(el.hidden)return
 el.innerHTML=doors.map((p,i)=>'<button class="exitDoor '+p.go+'" data-gate="'+i+'" title="Caminhar até o portal · '+pos(p.o.x,p.o.y)+'"><b>'+p.verb+'</b><span>'+esc(p.name)+'</span></button>').join('')
 for(let b of el.querySelectorAll('button')){
  b.onclick=()=>{
   let {o}=doors[+b.dataset.gate]
   if(floor(person.x)===o.x&&floor(person.y)===o.y)travel(portalLink(active,map,o))
   else route(o.x,o.y)
   b.blur()
  }
 }
}
function realmArea(x,y){
 let r=realm(),k=realmId()
 let label=k==='ceu'&&y<=12&&x>22&&x<42?'Ninho da Aurora':k==='hades'&&y>=34&&x>=25&&x<40?'Fosso de Hades':r.zone
 return 'Z '+floorTag(active)+' · '+label
}
function realmLights(g,k,ax,ay,o,s){
 if(!o||!o.k)return
 if(o.k.startsWith('curse_Veins_'))return
 if(o.k==='irisGod'||o.k.startsWith('curse_Rock_eyes')||o.k==='irisStem'){
  g.save();g.globalCompositeOperation='lighter'
  let big=o.k==='irisGod',h=atlas[o.k][3]
  shade(g,ax,ay-h*(big?.69:.54),big?86:40,big?76:35,big?'236,62,28':'205,19,15',(.16+.08*Math.sin(time*2.2+s))*(big?2:1))
  g.restore()
 }
 let door=portalIds.has(o.k)&&o.link
 if(door){
  let go=realmExit(o)?.go
  let th=portalMeta[portalArt(o)]
  let c=th?.c||archLight[o.k]||(go==='up'?'57,212,244':'128,150,228')
  g.save();g.globalCompositeOperation='lighter'
  let y=ay-(th?.y||{deathArch:23,rootArch:31,olympArch:26}[o.k]||25)
  let pulse=.85+.15*Math.sin(time*2.3)
  shade(g,ax,y,43,43,c,pulse*.47)
  shade(g,ax,y,17,23,c,pulse*.66)
  g.fillStyle='#fff6d9'
  for(let i=0;i<7;i++){
   let p=(time*.44+i/7)%1;g.globalAlpha=Math.sin(p*PI)*.8
   let dy=round((p-.5)*30)*(go==='up'?-1:1)
   g.fillRect(ax+round(Math.sin(i*17+time*.95)*8),y+dy,1,2)
  }
  g.restore()
 }
}
let terrainFineDirty=true,edgeFilm=null,hasLedges=false
// Overlay only native cliff fringes and floor textures. Cache until repaint.
function realmEdges(g,ox,oy){
 if(pacote())return
 if(terrainFineDirty){
  terrainFineDirty=false
  const wall=(x,y)=>[30,31].includes(groundAt(x,y))
  hasLedges=map.ground.some(v=>v===30||v===31)
  if(!hasLedges)return
  edgeFilm??=canvas(WW,HH)
  let c=edgeFilm.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,WW,HH)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const X=x*32,Y=y*32,r=rng(917+771*x+9111*y),n=m=>floor(r()*m)
   let v=groundAt(x,y),red=v===31||v===34||v===35
   if(wall(x,y)){
    if(y<H-1&&!wall(x,y+1)){
     shade(c,X+16,Y+40,43,31,red?'36,4,22':'9,11,31',.71)
     if(red){
      let u=x%2
      piece(c,'curseFloor',256+32*u,272,32,64,X,Y+24,32,26)
     }else piece(c,'stoneFloor',32*n(11),464,32,32,X,Y+26,32,20)
    }
    if(y>0&&!wall(x,y-1)){
     shade(c,X+16,Y,37,21,'21,11,27',.61)
     if(red)piece(c,'curseFloor',256+(x%2)*32,256,32,48,X,Y-6,32,16)
     else piece(c,'stoneFloor',32*n(12),384,32,32,X,Y-7,32,16)
    }
    for(let i of [-1,1])if(valid(x+i,y)&&!wall(x+i,y)){
     let left=i<0
     shade(c,X+(left?0:31),Y+16,22,41,'21,9,25',.52)
     if(red)piece(c,'curseFloor',left?176:224,144,16,32,X+(left?-5:21),Y)
     else piece(c,'stoneFloor',left?80:144,16,16,32,X+(left?-5:21),Y)
    }
   }else if([32,33,34,35].includes(v)){
    // Sparse flecks on paths, with a soft light falloff where the stone gives way to roots.
    for(let [a,b]of [[1,0],[0,1],[-1,0],[0,-1]]){
     let q=groundAt(x+a,y+b)
     if(q!==v&&[32,33,34,35].includes(q)){
      if((v>=34)!==(q>=34))shade(c,X+16+a*16,Y+16+b*16,43,37,'61,22,36',.48)
      if(q===33&&v===32&&n(3)!==0){
       c.globalAlpha=.14;piece(c,'stoneFloor',384,176,48,48,X+a*12,Y+b*12,32,32);c.globalAlpha=1
      }
      if(q===35&&v===34&&n(3)===0){
       c.globalAlpha=.25;piece(c,'spotsOriginal',n(5)*32,32,32,32,X+a*14,Y+b*14);c.globalAlpha=1
      }
     }
    }
   }
  }
 }
 if(hasLedges)g.drawImage(edgeFilm,-ox,-oy)
}

// Connected chambers, a central shortcut and a longer northern gallery.
function ossuary(original=false){
 const ground=Array(W*H).fill(29),objects=[],spawns=[]
 function paint(x,y,g){if(valid(x,y))ground[idx(x,y)]=g}
 function disc(x,y,a,b,g=17){
 for(let i=-floor(a);i<=a;i++)for(let j=-floor(b);j<=b;j++)if(i*i/(a*a)+j*j/(b*b)<=1+.17*hash(x+i,y+j,97))paint(x+i,y+j,g)}
 function tunnel(width,path){
 for(let n=2;n<path.length;n+=2){let x=path[n-2],y=path[n-1],a=path[n]-x,b=path[n+1]-y,d=Math.max(Math.abs(a),Math.abs(b))
 for(let i=0;i<=d;i++)disc(x+round(a*i/d),y+round(b*i/d),width,width)}}
 tunnel(1.65,[32,39,25,39,22,36,15,36,10,31,10,23,14,20,17,20,22,24,31,24,37,21,44,21,51,25,51,33,46,37,39,37,36,39,32,39])
 tunnel(1.28,[10,23,6,19,6,13,13,8,19,8,23,11,30,11,35,6,42,6,48,10,54,10,58,14,58,20,51,25])
 tunnel(1.3,[30,10,30,16,33,19,32,24,32,30,29,33,32,39])
 tunnel(1.2,[54,30,58,30,59,35,55,39])
 for(let [x,y,a,b] of [[32,39,6,5],[16,35,7,5],[10,22,6,5],[14,9,7,5],[30,11,6,6],[41,7,5,4],[53,13,7,6],[32,24,7.4,5],[51,25,6,5],[48,36,6,6],[56,39,4,4]])disc(x,y,a,b)
 for(let [x,y,a,b] of [[32,39,5,4],[14,9,5,3],[32,24,5,4],[53,13,4,3],[48,36,4,4]])disc(x,y,a,b,16)
 disc(32,23,2.4,1.9,3);disc(30,11,1.8,2.2,29);disc(13,36,2.2,2.1,3);disc(51,25,1.55,1.75,29)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(ground[idx(x,y)]===17&&hash(x,y,722)<.18)paint(x,y,22)
 const put=(k,...a)=>{for(let j=0;j<a.length;j+=2)objects.push({k,x:a[j],y:a[j+1]})}
 put('dead_Scull_door_shadow1',32,37)
 put('portal',54,12)
 put('brazier',30,37,34,37,29,22,35,22,12,8,16,8,48,13,50,34)
 put('watcher',28,39,36,39,12,10,16,10)
 put('angel',27,11,45,36);put('angel2',33,11,51,36)
 put('obelisk',32,23,41,6)
 put('sarc',10,8,18,8,14,7,14,11,9,20,11,20,48,34,48,38)
 put('altar',14,9,8,24,57,39)
 put('lamp',19,34,7,21,26,13,40,9,57,19,49,27,55,31,30,32,35,25)
 put('candles',33,37,12,11,18,36,11,23,28,8,42,6,30,26,34,26,54,15,46,37,56,39)
 put('skulls',28,41,13,20,40,8,50,15,11,12,15,34,55,25,53,34,47,38)
 put('dusk_dead_Ruin_shadow1_2',12,33,24,11,49,11,27,26,34,41,52,39)
 put('dusk_dead_Ruin_shadow1_4',16,38,10,25,17,11,33,13,28,21,53,26,48,40)
 put('dusk_dead_Crystal_shadow1_1',6,23,31,8,56,14,16,36,54,22,46,39)
 let filled=new Set(objects.map(o=>idx(o.x,o.y)))
 for(let i=0;i<ground.length;i++){
 let x=i%W,y=floor(i/W)
 if(![17,22].includes(ground[i])||ground[i-1]!==29&&ground[i-W]!==29||filled.has(i))continue
 let v=hash(x,y,172)
 if(v<.13)put(v<.04?'dusk_dead_Bones_shadow1_1':v<.09?'pebble':'skulls',x,y)}
 for(let [x,y,k,count,radius,seconds] of [[17,35,'spirit00',2,3,22],[10,23,'spirit20',3,3,25],[14,10,'spirit10',2,4,40],[31,14,'spirit00',3,3,30],[41,8,'spirit20',2,2,24],[50,13,'spirit10',2,3,30],[31,26,'spirit20',2,3,20],[54,24,'spirit00',3,3,30],[48,36,'spirit10',3,4,36]])
 spawns.push({x,y,k,count,radius,seconds})
 return original?{ground,objects,spawns}:cathedral({ground,objects,spawns})
}
function wallTile(g,x,y,sample,rn){
 let X=x*32,Y=y*32,side=(i,j)=>sample?j===1||i===-1:valid(x+i,y+j)&&groundAt(x+i,y+j)!==29
 const south=side(0,1),north=side(0,-1),left=side(-1,0),right=side(1,0)
 function block(l,t,w,h,c){g.fillStyle=c;g.fillRect(X+l,Y+t,w,h)}
 block(0,0,32,32,'#161623')
 if(!south&&!north&&!left&&!right){
 for(let i=0;i<7;i++)block(rn(27),rn(29),5,2,'#1a1929')
 return}
 for(let i=0;i<32;i+=2){
 let n=rn(4),d=Math.abs(i-16)>>3,f=left?i:right?31-i:40
 if(north){block(i,0,2,6+n,'#474058');block(i,0,2,n+2,'#625a71')}
 if(f<9+n)block(i,0,2,32,f<2?'#28243c':f<5?'#4a415e':'#372f47')
 if(!south)continue
 let h=7+d+n+floor(2*Math.sin((x*32+i)*.34))
 block(i,h-5,2,36-h,'#29273c');block(i,h-3,2,8,'#4c455d');block(i,h,2,3,'#6b5e73')
 block(i,h+3,2,2,'#39344d');block(i,h+5,2,22-h,'#242136')
 block(i,28,2,4,'#100f20')}
 if(south)for(let j=0;j<2;j++)for(let i=0;i<3;i++){
 let b=11*i-j*4,t=15+j*7+rn(2),l=Math.max(0,b),w=Math.min(32-l,b<0?5:10)
 block(l,t,w,6,['#3b344d','#443951','#372e49'][rn(3)]);block(l,t,w,1,'#594f62');block(l,t+5,w,1,'#292535')
 block(l+rn(3),t+2,3,1,'#4b415a')}
}
// Both circuits follow the current collision map. A changed passage can invalidate the route.
function traceLap(long){
 let points=[[32,40],[22,36],[17,35],[10,31],[10,23]]
 if(long)points.push([6,14],[14,9],[22,11],[27,12],[31,14],[33,11],[41,8],[49,11],[51,13],[57,15],[58,20])
 else points.push([17,20],[23,24],[28,24],[31,26],[36,23],[43,21])
 points.push([53,24],[51,30],[48,36],[42,37],[35,39],[32,40])
 if(realm())points=realm().laps[long?1:0]
 let doors=new Set(map.objects.filter(o=>portalLink(active,map,o)).map(o=>idx(o.x,o.y)))
 let free=(x,y)=>clearTile(x,y)&&!doors.has(idx(x,y))
 let targets=points.map(([x,y])=>{
 for(let r=0;r<=2;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(free(x+i,y+j))return idx(x+i,y+j)
 return -1})
 if(targets.includes(-1))return null
 let path=[targets[0]],steps=0
 for(let to of targets.slice(1)){
 let start=path.at(-1),prev=new Int16Array(W*H).fill(-1),q=[start];prev[start]=start
 for(let i of q){
 if(i===to)break
 let x=i%W,y=floor(i/W)
 for(let [a,b]of [[x-1,y],[x+1,y],[x,y-1],[x,y+1],[x-1,y-1],[x+1,y-1],[x-1,y+1],[x+1,y+1]]){
 let j=idx(a,b)
 if(free(a,b)&&prev[j]===-1&&free(a,y)&&free(x,b)){q.push(j);prev[j]=i}
 }}
 if(prev[to]<0)return null
 let part=[];for(let i=to;i!==start;i=prev[i]){part.push(i);steps+=Math.abs(i-prev[i])===1||Math.abs(i-prev[i])===W?1:Math.SQRT2}
 path.push(...part.reverse())
 }
 let near=map.spawns.filter(p=>path.some(i=>Math.max(Math.abs(i%W-p.x),Math.abs(floor(i/W)-p.y))<=p.radius))
 return {path,steps:round(steps),near}
}
function showRoutes(){
 const c=canvas(WW,HH);render(c.getContext('2d'),0,0,WW,HH,true)
 openDialog(realm()?'Rotas · '+mapName(active):'Rotas do Ossuário','<div id="lapGuide"><div id="lapTabs"><button id="fastLap">Volta curta</button><button id="fullLap">Volta longa</button></div><canvas width="1024" height="768" id="lapImage"></canvas><div id="lapStats"></div><div class="legend"><span>Spawn na rota</span><span>Outro spawn</span>'+(realm()?'<span>Subir</span><span class="downLegend">Descer</span>':'<span>Portal</span>')+'</div><p class="muted" id="lapNote"></p></div>')
 function show(long){
 let lap=traceLap(long),g=$('lapImage').getContext('2d')
 $('fastLap').classList.toggle('on',!long);$('fullLap').classList.toggle('on',long)
 g.drawImage(c,0,0,1024,768)
 if(lap){
 g.lineJoin=g.lineCap='round';g.beginPath()
 for(let i of lap.path)g.lineTo((i%W)*16+8,floor(i/W)*16+8)
 g.strokeStyle='#101223c4';g.lineWidth=8;g.stroke()
 g.lineWidth=4;g.strokeStyle='#f9d07a';g.stroke()
 }
 function dot(x,y,col,sq){
 let a=x*16+8,b=y*16+8;g.beginPath()
 if(sq)g.rect(a-8,b-8,16,16);else g.arc(a,b,9,0,PI*2)
 g.fillStyle=col;g.fill();g.strokeStyle='#11131f';g.lineWidth=3;g.stroke()
 }
 for(let p of map.spawns)dot(p.x,p.y,lap?.near.includes(p)?'#ffcd7c':'#b8b1d6')
 for(let p of map.objects)if(portalLink(active,map,p))dot(p.x,p.y,realm()&&realmExit(p).go==='down'?'#ff8958':'#62e8c7',true)
 $('lapStats').textContent=lap?lap.steps+' tiles · '+lap.near.length+' pontos de spawn · '+lap.near.reduce((a,s)=>a+(s.k?s.count:0),0)+' criaturas configuradas':'Passagem bloqueada pelas edições do mapa.'
 $('lapNote').textContent=realm()?realm()[long?'long':'short']:long?'A galeria norte amplia o intervalo entre as visitas a cada sala. As saídas ficam fora do trajeto.':'O atalho pela cisterna central leva de volta à entrada pelo lado leste. Se as salas ainda estiverem vazias na volta, experimente a galeria norte.'
 }
 $('fastLap').onclick=()=>show(false);$('fullLap').onclick=()=>show(true);show(false)
}
// Southern nave of the Ossuary. Retain the eastern pass and the original bone gate.
function cathedral(room){
 const {ground,spawns}=room
 let objects=room.objects.filter(o=>o.x<27||o.x>43||o.y<29||o.y>41||o.x===32&&o.y===37)
 const place=(k,...xy)=>{for(let n=0;n<xy.length;n+=2)objects.push({k,x:xy[n],y:xy[n+1]})}
 for(let j=-6;j<=6;j++)for(let i=-8;i<=8;i++){
  let a=Math.abs(i),b=Math.abs(j),x=35+i,y=34+j
  if(a+b<=11)ground[idx(x,y)]=a+b<10&&a<7&&b<6?46:16
 }
 // Preserve a clear approach to each of the three galleries and each exit.
 place('cryptSeal',35,35)
 place('dusk_dead_Scull_door_shadow1',38,37)
 place('angel',32,31);place('angel2',38,31)
 place('watcher',30,36,40,36)
 place('brazier',31,33,39,33,30,39,40,39)
 place('candles',33,31,37,31,31,37,39,37)
 place('dusk_dead_Pile_sculls_shadow1',30,31,40,31)
 place('dusk_dead_Ruin_shadow1_4',28,34,42,34)
 place('sarc',29,35,41,35)
 place('skulls',31,39,41,36,29,32)
 spawns.push({x:35,y:33,k:'horseman',count:1,radius:1,seconds:60})
 return {ground,objects,spawns}
}
// Three-way merge on old saves. Preserve edits to tiles, gates, placed objects and spawns.
function upgradeOssuary(p){
 if(!p||p.cryptVersion||!Array.isArray(p.ground)||!Array.isArray(p.objects)||!Array.isArray(p.spawns))return p
 let old=ossuary(true),next=ossuary(),at=o=>idx(o.x,o.y),table=a=>new Map(a.map(o=>[at(o),o]))
 let past=table(old.objects),future=table(next.objects),occupied=table(p.objects),spots=table(p.spawns)
 let ground=p.ground.map((v,i)=>v===old.ground[i]?next.ground[i]:v)
 if(!old.objects.some(o=>o.x===32&&o.y===37&&occupied.get(at(o))?.k===o.k)&&
   !p.objects.some(o=>o.x===54&&o.y===12&&o.k==='portal')&&
   !old.spawns.some(o=>spots.get(at(o))?.k===o.k))return {...p,cryptVersion:1}
 let objects=p.objects.filter(o=>{
  let before=past.get(at(o)),after=future.get(at(o))
  return before?.k!==o.k||o.flip||'link' in o||after?.k===o.k
 })
 let used=table(objects)
 for(let o of next.objects){
  let i=at(o)
  if(used.has(i)||spots.has(i)||past.has(i)&&!occupied.has(i)||blockedFloor(ground[i]))continue
  objects.push(o)
 }
 let spawns=p.spawns.slice(),horse=next.spawns.at(-1)
 if(!spawns.some(o=>o.k==='horseman')&&!spots.has(at(horse))&&!blockedFloor(ground[at(horse)])&&!used.has(at(horse)))spawns.push(horse)
 return {...p,cryptVersion:1,objects,ground,spawns}
}

const highlands=()=>active==='olympus'||realm()?.z>=0
let clouds=null,windfalls=[],skyOn=false,skyDirty=true
function groundAt(x,y){return valid(x,y)?map.ground[y*W+x]:24}
function piece(g,k,x,y,w,h,a,b,r=w,t=h){
 let [u,v]=atlas[k];g.drawImage(sheet,u+x,v+y,w,h,a,b,r,t)
}
function heavenFloor(g,x,y,a,swatch,rnd){
 const X=x*32,Y=y*32,q=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 if(a===24){
 g.clearRect(X,Y,32,32)
 if(swatch){q(X,Y,32,32,'#7ea6c5');piece(g,'fly_Cloud_color2_3',0,0,119,40,X,Y+7,54,19)}
 return}
 let grass=a===25,marble=a>=27
 q(X,Y,32,32,grass?'#5bab9d':marble?'#dadad2':'#efecdb')
 if(marble){
 for(let j=0;j<2;j++)for(let k=-j;k<2;k++){
 let l=Math.max(X,X+j*8+k*16),r=Math.min(X+32,X+j*8+k*16+16),t=Y+j*16
 if(r<=l)continue
 const n=rnd(5)
 q(l,t,r-l,16,['#e2e4da','#e5e4da','#eaeadf','#e6e6da','#e9e7db'][n])
 if(!j||k!==-1)q(l,t,1,16,'#b0b9bb')
 q(l,t,r-l,1,'#b9bfb9');q(l+1,t+1,r-l-1,1,'#f9f8ea')
 if(k!==-1)q(l+1,t+1,1,14,'#f4f3e6')
 if(n===0)for(let i=0;i<6;i++)q(l+2+i,t+4+i+floor(i/3),1+rnd(2),1,'#a0adb247')
 }
 if(a===28){
 
 for(let x=0;x<32;x++)for(let y=0;y<32;y++){
 let dx=Math.abs(x-15.5),dy=Math.abs(y-15.5),m=dx+dy
 if(m<11&&m>7||m<4)q(X+x,Y+y,1,1,['#b58c50','#e1b960','#fff0ad','#a17843'][(x+y)%4])
 else if(y===0||x===0||x===31||y===31)q(X+x,Y+y,1,1,'#c69856')
 else if(x<3||y<3||x>28||y>28)q(X+x,Y+y,1,1,'#ffe19b')
 }}
 }else{
 if(grass)tilePic(g,'groundF',X,Y)
 const side=(dx,dy)=>!swatch&&![24,25,3,10,21].includes(groundAt(x+dx,y+dy))
 if(grass)for(let v=0;v<2;v++)for(let u=0;u<2;u++){
 let i=u?1:-1,j=v?1:-1,l=side(i,0),t=side(0,j),o=side(i,j)
 if(!l&&!t&&!o)continue
 let U=l?u*2:1,V=t?v*2:1
 if(!l&&!t){U=3+2*(1-u);V=2*(1-v)}
 q(X+16*u,Y+16*v,16,16,'#efecdb');piece(g,'olTurf',16*U,16*V,16,16,X+16*u,Y+16*v)}
 for(let i=0;i<(grass?23:17);i++){
 let u=rnd(29),v=rnd(30),w=1+rnd(4)
 q(X+u,Y+v,w,1,grass?rnd(2)?'#c6ffd322':'#1b666b28':rnd(2)?'#ada88e2e':'#fffff398')
 if(i%6===0)q(X+u,Y+v+1,w-1,1,'#28486019')}
 if(grass&&(rnd(5)<3||swatch)){
 let i=X+6+rnd(19),j=Y+7+rnd(17)
 if(!side(i<X+16?-1:1,0)&&!side(0,j<Y+16?-1:1)||swatch){
 if(rnd(5))piece(g,'olBits',16*(8+rnd(8)),96,16,16,i-6,j-8)
 else for(let a=-1;a<=1;a++){
 let l=i+4*a,m=j+rnd(5);q(l,m,1,4,'#307568');q(l-1,m,3,2,'#fffcde');q(l,m+1,1,1,'#ffc254')}
 }}
 if(!grass&&rnd(9)===0)piece(g,'olBits',16*(8+rnd(9)),0,16,16,X+rnd(15),Y+rnd(14))
 }
 if(swatch||marble)return
 let edge=(dx,dy)=>groundAt(x+dx,y+dy)===24
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){
 let m=i?1:-1,n=j?1:-1,hor=edge(m,0),vert=edge(0,n)
 if(!hor&&!vert)continue
 let u=hor?i*2:1,v=vert?j*2:1
 let l=X+i*16,t=Y+j*16
 g.clearRect(l,t,16,16)
 piece(g,'olCliff',u*16,16*((grass?8:13)+v),16,16,l,t)}
}
const crags=canvas(WW,HH)
function buildSky(){
 const g=crags.getContext('2d')
 skyDirty=false;skyOn=map.ground.includes(24);windfalls=[]
 if(!skyOn)return
 g.clearRect(0,0,WW,HH);g.imageSmoothingEnabled=false
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 let v=groundAt(x,y)
 if(v===24||groundAt(x,y+1)!==24)continue
 let X=x*32,Y=y*32+32
 let a=groundAt(x-1,y)===24,b=groundAt(x+1,y)===24
 let l=a?0:b?2:1,r=b?2:a?0:1
 if(a||b){
 for(let j=0;j<2;j++)piece(g,'olCliff',16*(j?r:l),16*((v===25||v===36)?11:16),16,16,X+16*j,Y)
 }else{
 let m=hash(x,y,42)
 let sx=m<.66?[0,16,64][floor(hash(x,y,988)*3)]:[96,128,160][floor(hash(x,y,941)*3)]
 piece(g,'olTurf',sx,64,32,48,X,Y)
 }
 if(water(v))windfalls.push([X,Y])
 }
}
function paintSky(g,ox,oy,w,h){
 if(pacote())return
 if(skyDirty)buildSky()
 if(!skyOn){g.fillStyle='#16162a';g.fillRect(0,0,w,h);return}
 let grad=g.createLinearGradient(0,-oy,0,HH-oy)
 grad.addColorStop(0,realmId()==='ceu'?'#5e9ace':'#73a4c7');grad.addColorStop(.54,'#93bad4');grad.addColorStop(1,'#aec9dc')
 g.fillStyle=grad;g.fillRect(0,0,w,h)
 if(!clouds){
 let r=rng(965838);clouds=[]
 for(let i=0;i<208;i++){
 let n=i%3+1,k='fly_Cloud_color'+n+'_'+(1+floor(r()*4))
 clouds.push([k,floor(r()*(WW+480)),floor(r()*(HH+140))-100,n===2?2:1,n])
 }}
 for(let [k,dx,dy,z,n]of clouds){
 let x=round((dx+time*(n*.75+1.7))%(WW+480)-416)-ox,y=dy-oy
 if(x>w||y>h||x<-400||y<-135)continue
 let [u,v,a,b]=atlas[k];g.globalAlpha=n===1?.66:n===2?.78:.95
 g.drawImage(sheet,u,v,a,b,x,y,a*z,b*z)}
 g.globalAlpha=1;g.drawImage(crags,-ox,-oy)
}
function cascades(g,ox,oy,w,h){
 if(pacote())return
 for(let [x,y]of windfalls){
 let X=x-ox,Y=y-oy;if(X<-48||Y<-168||X>w+8||Y>h+14)continue
 let t=floor(time/.15+x/32)%6
 piece(g,'olFalls',0,176*t+6,48,170,X-8,Y-10)
 }
}
function holyFlame(g,x,y,p){
 let e=time*6+p
 g.globalCompositeOperation='lighter'
 shade(g,x,y-7,27,26,'51,221,219',.34+.1*Math.sin(e))
 g.globalCompositeOperation='source-over'
 for(let i=0;i<19;i++){
 let n=i/19,r=round((1-n)*9*(i<2?.78:1)),l=round(x+Math.sin(e-i*.41)*n*4)
 let col=['#137290','#32b8c2','#52e2dd','#b2fdea','#ffffe3']
 for(let a=0;a<5;a++){let w=r-a;if(w>0){g.fillStyle=col[a];g.fillRect(l-w,y-i,2*w,1)}}}
 for(let k=0;k<5;k++){
 let t=(time*.64+k*.22)%1
 g.fillStyle=k%2?'#ecfff2':'#52f5e3';g.fillRect(round(x+Math.cos(e*.55+k)*10),y-4-floor(t*24),1,2)}
}
function olympusLight(g,k,x,y,p){
 if(k==='olPyre')holyFlame(g,x,y-37,p)
 if(k==='olTemple'||k==='olTree'){
 let tree=k==='olTree';if(tree){x-=15;y-=87}else y-=55
 g.globalCompositeOperation='lighter'
 shade(g,x,y,42,46,'39,188,221',.22+.13*Math.sin(time*2.4))
 for(let i=0;i<13;i++){
 let a=time+i*17,z=(time*.37+i/13)%1;g.globalAlpha=Math.sin(z*PI)*.85
 let u=round(x+Math.cos(a)*19),v=round(y+25-z*51)
 g.fillStyle='#bffff5';g.fillRect(u,v,1,2)}
 let n=round(Math.sin(time*2)*3)
 g.globalAlpha=.92;g.fillStyle='#ffffef';g.fillRect(x-1,y-4+n,3,9);g.fillRect(x-5,y+n,11,1)
 g.globalAlpha=1;g.globalCompositeOperation='source-over'
 }
}
function olympusArea(x,y){
 return y<14?x<20?'Ninho do Poente':x>44?'Oráculo de Apolo':'Árvore do Éter':y>32?x<20?'Penhasco do Dragão':x>44?'Ninho da Aurora':'Praça do Sol':x<20?'Jardins de Hera':x>44?'Ninho das Tempestades':'Templo de Zeus'
}
// Rebuild the source TMX with its own layer order and flipped cells.
function tiledFrame(g,images,tick){
 g.clearRect(0,0,608,400);g.imageSmoothingEnabled=false
 for(let tiles of db.demo)for(let [cell,id,columns,flip,...frames]of tiles){
 let q=frames[tick%frames.length]
 g.save();g.translate(8+cell%38*16,8+floor(cell/38)*16);g.scale(flip&4?-1:1,flip&2?-1:1)
 if(flip&1)g.transform(0,1,1,0,0,0)
 g.drawImage(images[id],q%columns*16,floor(q/columns)*16,16,16,-8,-8,16,16);g.restore()
 }}
let flyingSource=null,flyTimer=0
async function showFlying(){
 openDialog('Flying Islands','<div id="flyScene"><canvas id="flyView" width="608" height="400"></canvas><div class="flyBar"><span>Original · 38 × 25 tiles de 16 px</span><button id="flyPause">Pausar</button><button id="backMaps">Meus mapas</button></div></div>')
 let target=$('flyView'),g=target.getContext('2d'),paused=false,t=0
 $('backMaps').onclick=mapMenu
 $('flyPause').onclick=()=>{paused=!paused;$('flyPause').textContent=paused?'Animar':'Pausar'}
 if(!flyingSource){
 let ids=[...new Set(db.demo.flat().map(a=>a[1]))]
 flyingSource=Object.fromEntries(await Promise.all(ids.map(async id=>[id,await sourceImage(id)])))
 }
 let frames={}
 function tick(){
 if(!dialog.open||$('flyView')!==target)return
 if(!paused||!Object.keys(frames).length){
 if(!frames[t]){let f=canvas(608,400);tiledFrame(f.getContext('2d'),flyingSource,t);frames[t]=f}
 g.drawImage(frames[t],0,0);t=(t+1)%30}
 flyTimer=setTimeout(tick,150)
 }
 tick()
}

const soil=['332f4d','543748','542842','224b55','4c3940','444360','462d40','304654','593d46','492f3d','4aa3b9','543d3b','514860','502e3a','32304e','503649','45405c','3d2b42','975950','6dc5ab','71323b','224b55','35324b','2a384e','85abc7','4ca290','ebe5d2','cccfd1','dab166','181623','252836','401827','505562','8f8878','7e363b','c47b58','52ab99','e6dfc6']
soil.push('799462','ba9d79','cfbe98','845335','544741','a6463e','957560','97593e','373750')
function tilePic(g,k,x,y,a=1){let [u,v,w,h]=atlas[k];g.globalAlpha=a;g.drawImage(sheet,u,v,w,h,x,y,w,h);g.globalAlpha=1}
let riverTiles=[],riverDirty=true
function terrainTile(x,y,swatch=false,gg=tc,force=null){
 if(active==='bosque'&&BV.ok&&force===null&&!swatch){BV.tile(gg,x,y);return}
 if(active==='inicial'&&CN.ok&&force===null&&!swatch){CN.tile(gg,x,y);return}
 if(active==='esgotos'&&ES.ok&&force===null&&!swatch){ES.tile(gg,x,y);return}
 if(pacote()&&force===null&&!swatch){pacote().tile(gg,x,y,active);return}
 let a=force??map.ground[idx(x,y)],ox=x*32,oy=y*32,u=hash(x,y,7363),v=hash(x,y,72)
 let R=rng(635421+167*x+3117*y),rn=n=>floor(R()*n)
 gg.imageSmoothingEnabled=false
 if(a===46){tilePic(gg,'cryptPave'+floor(4*u),ox,oy);return}
 if(a>=38)return townSurface(gg,x,y,a,swatch,rn)
 if(a>=30)return realmSurface(gg,x,y,a,swatch,rn)
 if(a===29)return wallTile(gg,x,y,swatch,rn)
 if(a>=24)return heavenFloor(gg,x,y,a,swatch,rn)
 if(water(a)){tilePic(gg,'water'+dark(a),ox,oy)
 if(swatch){let [sx,sy]=atlas['wave'+(dark(a)?'night':'')+'1_0'];gg.drawImage(sheet,sx+448,sy+131,48,23,ox,oy+8,32,15)}
 return}
 gg.fillStyle='#'+soil[a];gg.fillRect(ox,oy,32,32)
 if(a===4||a===11){
 for(let j=0;j<32;j+=8){gg.fillStyle=(j%16?'#45313c':'#513b43');gg.fillRect(ox,oy+j,32,8)
 gg.fillStyle='#251f31';gg.fillRect(ox,oy+j,32,1);gg.fillStyle='#896452';gg.fillRect(ox,oy+j+1,32,1)
 for(let f=0;f<6;f++){gg.fillStyle=f%2?'#322537':'#654853';gg.fillRect(ox+rn(17),oy+j+2+rn(6),rn(14),1)}
 gg.fillStyle='#ae9077';for(let i of [3,28])gg.fillRect(ox+i,oy+j+3,1,2)}return}
 if(a===16||a===5||a===12){
 for(let j=0;j<2;j++){let [u,v]=atlas.floorUndead;gg.globalAlpha=a===16?.19:.41;gg.drawImage(sheet,u,v,32,16,ox,oy+j*16,32,16)}gg.globalAlpha=1
 }else{
 if(a===19)tilePic(gg,'groundF',ox,oy)
 if(a===17&&active!=='ossuary'&&!levelsData[active]||a===18||a===20)tilePic(gg,'groundC',ox,oy,a===18?.67:.12)
 let flat=a>=14
 for(let i=0;i<(flat?31:64);i++){
 let j=rn(31),l=rn(31)
 gg.fillStyle=R()<.48?(flat?'#060d2117':'#130d2623'):(flat?'#9d86a110':'#989aaa1f')
 gg.fillRect(ox+j,oy+l,Math.min(32-j,1+rn(4)),Math.min(32-l,1+rn(2)))}
 if(a===0||a===14||a===7||a===23||a===19){for(let i=0;i<(a===0||a===7?4:a===19||a===23?3:u<.19?2:0);i++){
 let x1=ox+4+rn(25),y1=oy+6+rn(25)
 gg.fillStyle='#17152e8a';gg.fillRect(x1-3,y1,6,1)
 gg.fillStyle=a===7?'#4d6770':a===19?'#55a7a2':v<.73?'#414567':'#455879'
 for(let j=-1;j<=1;j++){let n=rn(3)+1;gg.fillRect(x1+j,y1-n,1,n);gg.fillRect(x1+j*2,y1-n-1,1,1)}}
 if(u>.972||swatch)tilePic(gg,a===7||a===23?'grassB':'tufts',ox,oy,.53)
 }
 if(a===17||a===6||a===22||a===20||(a===14&&v<.027)){
 if(u<.42||a===20||swatch){let [sx,sy]=atlas.crack;gg.globalAlpha=a===20?.75:.36;gg.drawImage(sheet,sx,sy,48,64,ox,oy,28,32);gg.globalAlpha=1}
 if(a===20||v<.25)tilePic(gg,'leaves',ox,oy,.66)
 }
 if(a===1||a===8||a===15||a===13||a===18){
 if(u>.75||swatch)tilePic(gg,'stones',ox,oy,.51)
 for(let i=0;i<8;i++){let x=ox+rn(27),y=oy+rn(31);gg.fillStyle='#1e142a55';gg.fillRect(x,y,3,2);gg.fillStyle='#89607060';gg.fillRect(x,y,2,1)}}
 if(a===2||a===9){tilePic(gg,'leaves',ox,oy,.88)
 for(let i=0;i<12;i++){let x=ox+rn(29),y=oy+rn(30);gg.fillStyle='#331932';gg.fillRect(x,y+1,3,1);gg.fillStyle=rn(2)?'#78344d':'#883a4a';gg.fillRect(x,y,3,2)}}
 }
 if(swatch)return
 // Feather the perimeter of dry ground. The water has its own animated border.
 for(let [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){
 let b=map.ground[idx(x+dx,y+dy)]
 if(!valid(x+dx,y+dy)||b===a||water(b)||b===4||b===11||b===24)continue
 let scale=(b===16||a===16)?.4:1
 gg.fillStyle='#'+soil[b]
 for(let i=0;i<32;i++){let reach=round(scale*(2+hash(i>>2,x*37+y,634)*6+rn(6)))
 for(let j=0;j<reach;j++){gg.globalAlpha=Math.max(.08,.86-j*.069)*(.4+R()*.75);gg.fillRect(ox+(dx===0?i:dx<0?j:31-j),oy+(dy===0?i:dy<0?j:31-j),1,1)}}
 gg.globalAlpha=1}
}
function dark(id){return id===10?0:id===21?1:fx.dark}
function rebuildRiver(){
 riverTiles=[]
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 let id=map.ground[idx(x,y)]
 if(!water(id))continue
 const bank=(i,j)=>valid(x+i,y+j)&&!water(map.ground[idx(x+i,y+j)])&&![4,11,24].includes(map.ground[idx(x+i,y+j)])
 let edges=[],d=dark(id)
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){
 let h=bank(i?1:-1,0),v=bank(0,j?1:-1)
 if(h||v)edges.push([i*16,j*16,(h?i?12:9:10+i)*16,(v?j?4:1:2+j)*16])
 else if(bank(i?1:-1,j?1:-1))edges.push([i*16,j*16,(i?1:3)*16,(j?1:3)*16])
 }
 let n=0;while(n<4&&valid(x+n,y)&&map.ground[idx(x+n,y)]===id)n++
 let val=hash(x,y,533),rw=n>2&&val>.65?3:n>1&&val>.36?2:1
 let blocked=riverTiles.at(-1)?.y===y&&riverTiles.at(-1).end>=x
 let ripples=!blocked&&hash(x,y,25)<.58
 riverTiles.push({x,y,d,edges,frame:floor(hash(x,y,349)*6),end:blocked?riverTiles.at(-1).end:ripples?x+rw-1:x,ripples,rw})
 }
 riverDirty=false
}
function drawRiver(g,ox,oy,w,h){
 if(active==='bosque'&&BV.ok){BV.agua(g,ox,oy,w,h);return}
 if(active==='inicial'&&CN.ok){CN.vento.agua(g,ox,oy,w,h);return}
 if(active==='esgotos'&&ES.ok){ES.desenha(g,ox,oy,w,h,time);return}
 if(pacote()){pacote().desenha(g,ox,oy,w,h,time,active,person);return}
 if(riverDirty)rebuildRiver()
 let tick=floor(time/.15)%6
 for(let {x,y,d,edges,frame,ripples,rw} of riverTiles){
 let X=x*32-ox,Y=y*32-oy
 if(X< -112||Y< -40||X>w||Y>h)continue
 if(ripples){
 let n=frame%2,k='wave'+(d?'night':'')+n+'_'+(tick+frame)%6,[sx,sy]=atlas[k]
 let [u,v,sw,sh]=rw===1?[448,128,48,32]:rw===2?[400,80,80,32]:frame<3?[256,80,128,32]:[16,80,192,48]
 let dw=rw*32-(rw===1?4:8),dh=round(sh*dw/sw)
 g.drawImage(sheet,sx+u,sy+v,sw,sh,X+(rw===1?2:4),Y+4+floor(hash(x,y,179)*Math.max(1,26-dh)),dw,dh)
 }
 let [cx,cy]=atlas[highlands()&&!d?'sunCoast'+tick:'coast'+d+'_'+tick]
 for(let [i,j,u,v] of edges){
 let top=highlands(),corner=u<144
 let a=top&&(corner||u===144||u===192)?9:16,b=top&&(corner||v===16||v===64)?9:16
 g.drawImage(sheet,cx+u,cy+v,16,16,X+(i?32-a:0),Y+(j?32-b:0),a,b)
 if(a<16&&b<16&&!corner){
 let l=i?192:144,t=j?64:16
 g.drawImage(sheet,cx+l,cy+(j?48:32),16,16,X+(i?32-a:0),Y+(j?16:b),a,16-b)
 g.drawImage(sheet,cx+(i?176:160),cy+t,16,16,X+(i?16:a),Y+(j?32-b:0),16-a,b)
 }
 }
 }
}
function drawTerrain(){for(let y=0;y<H;y++)for(let x=0;x<W;x++)terrainTile(x,y);riverDirty=true;skyDirty=true;terrainFineDirty=true}
function redraw(x,y){for(let j=y-2;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)if(valid(i,j))terrainTile(i,j);riverDirty=true;skyDirty=true;terrainFineDirty=true}

// Camera extents use map pixels. The actual canvas uses screen pixels.
const body={width:1,height:1},screenBox={width:1,height:1}
function drawBridge(gc,k,x,y,flip=false){
 if(flip){gc.save();gc.translate(2*x,0);gc.scale(-1,1);drawBridge(gc,k,x,y);gc.restore();return}
 let [u,v,w,h]=atlas[k], [dir,span]=db.bridges[k],len=span*32-36
 if(k.startsWith('ol')){
 let rope=k.includes('Rope'),wide=rope?48:52
 if(dir)gc.drawImage(sheet,u,v,w,h,x-wide/2,y-floor(len/2),wide,len)
 else gc.drawImage(sheet,u,v,w,h,x-floor(len/2),y-floor(wide/2),len,wide)
 if(!rope){
 let paint=(a,b,l,h,c)=>{gc.fillStyle=c;gc.fillRect(x+a,y+b,l,h)}
 for(let sign of [-1,1]){
 let ledge=sign*23
 if(dir){for(let j=0;j<3;j++)paint(ledge-j*sign,-len/2,1,len,['#724e3d','#d09754','#fff1af'][j])}
 else for(let j=0;j<3;j++)paint(-len/2,ledge-j*sign,len,1,['#815a49','#d99d53','#fff1a6'][j])
 for(let i of [-1,1]){
 let a=dir?ledge:i*(len/2-6),b=dir?i*(len/2-6):ledge
 paint(a-7,b-9,15,15,'#474454');paint(a-6,b-9,13,14,'#798699');paint(a-5,b-10,11,12,'#fffae1')
 paint(a-6,b-4,13,4,'#d1974f');paint(a-5,b-3,10,1,'#ffe083')
 for(let v=-7;v<7;v++){let h=floor(4-Math.abs(v)*.55)
 paint(a-h,b+v-12,h*2+1,1,'#254668');paint(a-h+1,b+v-12,Math.max(0,2*h-1),1,'#5bbacc');if(h>1)paint(a-1,b+v-12,1,1,'#c3ffff')}
 }
 }
 }
 return}
 let a=dir?Math.max(32,Math.min(60,w+5)):len,b=dir?len:Math.max(28,Math.min(76,h))
 gc.drawImage(sheet,u,v,w,h,x-floor(a/2),y-(dir?floor(b/2):floor(b*.38)),a,b)
}
const cuts={}
for(const k in portalAtlas)cuts[k]=portalSheet
function draw(gc,key,x,y,flip=false){
 let [u,v,w,h,density=1]=atlas[key]
 let a=round(x-w/2),b=round(y-h)
 if(flip){gc.save();gc.translate(a+w,0);gc.scale(-1,1);a=0}
 gc.drawImage(cuts[key]||sheet,u,v,w*density,h*density,a,b,w,h)
 if(flip)gc.restore()
}
let stamps={}
function shade(gc,x,y,r,t,c,opacity){
 let id=r+' '+t+' '+c
 if(!stamps[id]){
  let texture=canvas(2*r,2*t),g=texture.getContext('2d');g.scale(1,t/r);let grad=g.createRadialGradient(r,r,0,r,r,r)
  grad.addColorStop(0,'rgba('+c+',1)');grad.addColorStop(.38,'rgba('+c+',.54)');grad.addColorStop(.73,'rgba('+c+',.15)');grad.addColorStop(1,'rgba('+c+',0)');g.fillStyle=grad;g.fillRect(0,0,r*2,r*2);stamps[id]=texture
 }
 gc.globalAlpha=opacity;gc.drawImage(stamps[id],x-r,y-t);gc.globalAlpha=1
}
let fx={mist:def[active]?.[2]||0,flies:def[active]?.[3]||0,dark:def[active]?.[4]||0},fogLayers=[],flock=[]
function makeFog(seed,w,h){
 const c=canvas(w,h),g=c.getContext('2d'),img=g.createImageData(w,h),d=img.data
 let table=new Float32Array(128*128)
 for(let i=0;i<table.length;i++)table[i]=hash(i,seed,9531)
 function noise(x,y,m,n){
 let xx=x*m,yy=y*n,X=floor(xx),Y=floor(yy),t=xx-X,l=yy-Y;t*=t*(3-2*t);l*=l*(3-2*l)
 let i=X&(m-1),j=Y&(n-1),u=(i+1)&(m-1),v=(j+1)&(n-1)
 return (table[j*128+i]*(1-t)+table[j*128+u]*t)*(1-l)+(table[v*128+i]*(1-t)+table[v*128+u]*t)*l
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let a=x/w,b=y/h,k=4*(x+w*y),drift=(noise(a,b,4,8)-.5)*.135+(noise(a,b,16,16)-.5)*.024
 let z=b+drift+Math.sin(a*4*PI)*.019
 let n=.36*noise(a,z,4,8)+.27*noise(a,z,8,16)+.18*noise(a,z,16,32)+.11*noise(a,z,32,64)+.08*noise(a,z,64,128)
 let cloud=clamp((n-.385)*2.4,0,1)
 d[k]=seed===1?138:171;d[k+1]=seed===1?160:186;d[k+2]=seed===1?206:219
 d[k+3]=round(255*cloud*cloud)
 }
 g.putImageData(img,0,0);return c
}
function atmosphere(){
 fogLayers=[makeFog(1,768,478),makeFog(2,592,318)]
 const random=rng(121138)
 for(let i=0;i<630;i++){let x=random()*WW,y=random()*HH;flock.push({x,y,size:random(),speed:random()*.63+.45,offset:random()*PI*2,c:random()>.39})}
 if(active==='legacy')for(let [x,y] of [[27,23],[29,24],[35,24],[37,23],[25,27],[38,26],[31,27],[35,20],[29,20],[30,8],[28,26],[34,37],[56,12],[12,34]]){
 for(let j=0;j<2;j++)flock.push({x:x*T+random()*62-16,y:y*T+random()*37-5,size:.8+random()*.2,speed:random()*.59+.41,offset:random()*PI*2,c:j===0})}
}
function mist(gc,ox,oy,w,h,layer){
 if(!fx.mist||!fogLayers.length)return
 let c=fogLayers[layer],x=round(time*(layer?14.2:7.4)-ox),y=round(8*Math.sin(time*.17)+time*(layer?-.79:1.7)-oy)
 gc.globalAlpha=fx.mist/100*(layer?.53:.64)*(editor?.72:1)*(day?.78:1)
 for(let i=(x%c.width+c.width)%c.width-c.width;i<w;i+=c.width)
 for(let j=(y%c.height+c.height)%c.height-c.height;j<h;j+=c.height)gc.drawImage(c,i,j)
 gc.globalAlpha=1
}
function fireflies(gc,ox,oy,w,h){
 if(!fx.flies)return
 gc.globalCompositeOperation='lighter'
 let factor=fx.flies/100*(day?.45:1)*(editor?.67:1)
 for(let {x,y,speed,size,offset,c} of flock){
 if(active!=='legacy'&&hash(x,y,172)>.58)continue;let u=x-ox,v=y-oy;if(u<-45||v<-40||u>w+45||v>h+40)continue
 let t=time*speed,pulse=Math.max(0,Math.sin(t*2.2+offset)*.64+.36)
 let br=(.1+pulse*.9)*factor*(.55+size*.64)
 if(br<.04)continue
 let a=round(u+Math.cos(offset+t)*13+Math.sin(1.75*t)*5),b=round(v+Math.sin(t*1.42+offset)*8+Math.cos(offset+2.8*t)*3)
 let color=c?'213,248,36':'80,238,207',r=size>.72?12:7
 shade(gc,a,b,r,r,color,.46*br)
 shade(gc,a,b,4,4,color,.57*br)
 gc.fillStyle=c?'#fffd70':'#bafffa';gc.globalAlpha=Math.min(1,br*1.65);gc.fillRect(a,b,1+(size>.56),1+(size>.80))
 if(pulse>.94&&size>.6){gc.globalAlpha=br*.54;gc.fillRect(a-1,b,4,1);gc.fillRect(a,b-1,1,4)}
 }
 gc.globalAlpha=1;gc.globalCompositeOperation='source-over'
}
function gateway(gc,x,y,r,k){
 let pulse=Math.sin(time*1.62)
 if(k==='portal')for(let i=0;i<7;i++){
 gc.fillStyle=['#31174b','#491863','#672786','#8e36b6','#ae4cd5','#d681ee','#f1c8f8'][i]
 gc.beginPath();gc.arc(x,y,r-4*i+pulse*.55,0,PI*2);gc.fill()
 }
 gc.globalCompositeOperation='lighter'
 shade(gc,x,y,24,24,'130,109,234',.58+pulse*.19)
 for(let i=0;i<30;i++){
 let p=i*4.31+time*(.22+.028*(i%7)),rad=8+(i*7.57+time*3.5)%(r-6)
 let a=round(x+Math.sin(p)*rad),b=round(y+Math.cos(p)*rad)
 gc.fillStyle=i%4===0?'#c680ef':'#9057c4';gc.globalAlpha=.5+.5*Math.sin(i+time*1.6);gc.fillRect(a,b,1,1)
 }
 gc.fillStyle='#e5e7ff';gc.globalAlpha=.86+pulse*.11
 for(let j=-4;j<=4;j++){let a=round(Math.sqrt(21-j*j));gc.fillRect(x-a,y+j,a*2+1,1)}
 gc.globalAlpha=1;gc.globalCompositeOperation='source-over'
}
function render(gc,ox,oy,w,h,snapshot=false){
 gc.imageSmoothingEnabled=false
 paintSky(gc,ox,oy,w,h);gc.drawImage(terrain,-ox,-oy);drawRiver(gc,ox,oy,w,h);cascades(gc,ox,oy,w,h);realmEdges(gc,ox,oy)
 if(active==='inicial'&&CN.ok)CN.planos(gc,ox,oy,w,h)
 let phase=time,px=round(person.x*32)-ox,py=round(person.y*32)-oy+9
 let visible=[],lamps=[],bossTag=null
 // Nos andares dos pacotes a arte já traz portais, estátuas e ruínas: os objetos ficam só como dados.
 const sm=!!pacote()
 for(let o of map.objects){let {x,y,k}=o,ax=x*32+16-ox,ay=y*32+26-oy
 // Os efeitos colocados no F2 são camadas vivas, inclusive sobre um piso pronto.
 if(entries[k]?.t===6){if(ax>=-160&&ax<w+160&&ay>-16&&ay<h+220)showAnimation(gc,k,ax,ay,o.flip);continue}
 if(sm)continue
 k=portalArt(o)||k
 if(isHouse(k)){
  if(ax+128<0||ax-128>w||ay+26<0||ay-220>h)continue
  if(!exposed(o,snapshot)){
   if(!(active==='inicial'&&CN.ok))gc.fillStyle='#23112636',gc.fillRect(ax-107,ay-181,227,194)
   // The bottom edge of the facade is its depth anchor. The following row stays in front.
   visible.push({home:true,ax,ay:ay+6,z:ay+6,k,o})
  }else if(!snapshot){
   if(editor){gc.fillStyle='#fff1ac99';gc.fillRect(ax-15,ay+4,30,2)}
   if(active==='inicial'&&entries[k].shop&&(editor||gamePass)){
    const keeper=parent.RPMaps.shopActor(o,editor)
    if(keeper){
     const x=keeper.x*32+16-ox,y=keeper.y*32+26-oy
     visible.push({keeper,ax:x,ay:y,z:y})
    }
   }
  }
  continue
 }
 if(active==='inicial'&&CN.ok&&k!=='roadGate')continue // a cidade nova desenha os próprios objetos
 if(entries[k]?.flat){draw(gc,k,ax,ay+6,o.flip);continue}
 if(db.bridges[k]){if(ax>-150&&ay>-150&&ax<w+150&&ay<h+150)drawBridge(gc,k,ax,ay-10,o.flip);continue}
 if(ax<-240||ax>w+240||ay<-160||ay>h+390)continue
 let spirit=k.startsWith('spirit')||k.startsWith('pn_gob'),s=hash(x,y)*6.28
 if(spirit&&!editor&&!snapshot){let n=Math.sin(phase*.51+s);let f=n>.5?1:n<-.5?-1:0;if(clearTile(x+f,y))ax+=round(n*19);ay+=round(Math.sin(phase*1.91+s)*4)-4}
 let [u,v,b,d]=atlas[k],tree=forest.has(k),shrub=k.startsWith('jardim')||k==='ctBloom',rx=shrub?floor(b*.58):tree?floor(b*.54):k==='gate'?65:floor(b*.63),ry=shrub?6:k==='olTemple'?22:tree?20:k==='crypt'?36:Math.max(5,floor(rx*.45))
 if(k==='ctBench'){
  shade(gc,ax,ay-3,31,8,'46,25,21',.55)
  for(let u of [-20,20])shade(gc,ax+u,ay-1,8,3,'37,18,20',.70)
 }else if(k==='ctLantern'){shade(gc,ax,ay-1,11,4,'36,27,40',.56)}
 else if(k.startsWith('oceano')||k==='olRock'||k.startsWith('fly_Dragon')||k.startsWith('curse_Veins_')){}else if(k==='gate'||k==='roadGate'||k==='pn_gate'){for(let n of [-64,64])shade(gc,ax+n,ay-4,24,10,'8,6,28',.82)}
 else {
  shade(gc,ax,ay-(tree?6:floor(ry*.36)),rx,ry,'9,5,28',highlands()?.43:tree?.75:.73)
  if(!shrub&&(tree||k==='crypt'||k==='portal'||spirit||d>28))shade(gc,ax,ay-2,tree?21:floor(rx*.74),tree?8:floor(ry*.68),'10,6,25',highlands()?.36:spirit?.32:.67)
 }
 visible.push({ax,ay,k,o,z:ay+(k==='gate'?2:0),s})
 if(glow[k]&&!(k==='ctLantern'&&day))for(let [dx,dy,rad,c,a] of glow[k])lamps.push({x:ax+(o.flip?-dx:dx),y:ay+dy,rad,c,a,s,k})
 }
 if(active==='bosque'&&BV.ok){if(!snapshot)BV.passo(time);BV.plantas(visible,ox,oy,w,h)}
 if(active==='inicial'&&CN.ok){if(!snapshot)CN.vento.passo(time);CN.vento.plantas(visible,ox,oy,w,h);CN.objetos(visible,ox,oy,w,h)}
 if(!snapshot&&!editor)drawSpawned(gc,visible,ox,oy,w,h)
 mist(gc,ox,oy,w,h,0)
 if(!snapshot&&!gamePass){
 shade(gc,px,py-1,17,6,'12,6,21',.7)
 let step=walkKey('knight',person.walk,person.moving)
 visible.push({ax:px,ay:py,k:step,z:py+1,hero:true})}
 visible.sort((a,b)=>a.z-b.z)
 for(let {k,ax,ay,s,hero,o,home,keeper,bv,vt,cn} of visible){
 if(bv){(vt||BV).planta(gc,bv,ax,ay,px,py,!snapshot&&!editor);continue}
 if(cn){CN.objeto(gc,cn,ax,ay,time);continue}
 if(keeper){parent.RPMaps.drawShopActor(gc,keeper,ax,ay,time);continue}
 if(home){drawHome(gc,o,ax,ay,snapshot);continue}
 if(hero&&editor){parent.RPMaps.hero(gc,ax,ay-8);continue}
 if(realmAnimations.includes(k)||portalMeta[k]){let f=floor(time*6+s)%6;if(f)k+=f}
 if(['olWing','olOracle','olTree','olRock'].includes(k)){
 let tick=floor(time/.15+(k==='olRock'?s:0))%6
 if(k==='olRock')ay+=round(Math.sin(s+time)*4)
 if(tick)k+=tick
 }
 if(k==='pn_fire0')k='pn_fire'+floor(phase*7+s)%4
 if(k==='pn_pot'&&!editor&&!snapshot){let f=floor(phase*4+s)%4;if(f)k+=f}
 if(k.startsWith('pn_gob')&&!editor)k=k.slice(0,-1)+(Math.sin(phase*3+s)>.48?1:0)
 let spirit=k.startsWith('spirit')
 if(spirit&&!editor)k=k.slice(0,-1)+(Math.sin(phase*2+s)>.12?1:0)
 let [u,v,b,d]=atlas[k];let fade=!snapshot&&!hero&&!editor&&py<ay+5&&py>ay-d+3&&Math.abs(px-ax)<b*.46&&(d>29&&k!=='gate'||k==='gate'&&py<ay-40)
 if(k==='roadGate')fade=false
 if(o?.anchor)fade=fade&&ay-py<29&&Math.abs(ax-px)<15
 if(fade)gc.globalAlpha=o?.anchor ? .53 : .34
 else if(spirit)gc.globalAlpha=.80+.1*Math.sin(time*2+s)
 let flip=hero?person.flip:!!o?.flip,anchor=hero?db.walks.knight.anchor:(o?.anchor||0)
 draw(gc,k,ax+(flip?anchor:-anchor),ay,flip)
 if(!editor&&!snapshot&&o?.k==='horseman'&&!fade&&floorData(active).depth===1){
   gc.save();gc.globalCompositeOperation='lighter'
   shade(gc,ax+(flip?-6:6),ay-73,31,35,'74,214,98',.19+.025*Math.sin(time*4))
   gc.restore()
   bossTag={x:ax,y:ay-d-12}
 }
 if(k==='ctFountain')showAnimation(gc,'pvfx36',ax,ay-14)
 gc.globalAlpha=1
 if(realm()&&!fade)realmLights(gc,k,ax,ay,o,s)
 if(!realm()&&!fade&&k.startsWith('ol'))olympusLight(gc,k.replace(/[0-5]$/,''),ax,ay,s)
 if(!realm()&&!fade&&o&&k.startsWith('pt'))portalGlow(gc,k.replace(/[1-5]$/,''),ax,ay)
 if(!fade&&o&&k.includes('Scull_door')&&portalLink(active,map,o))boneLight(gc,ax,ay,portalLink(active,map,o).x===32&&portalLink(active,map,o).y===21)
 if(!fade&&k==='crypt')gateway(gc,ax,ay-51,23,k)
 if(!fade&&(k==='portal'||k==='pn_portal'))gateway(gc,ax,ay-62,29,'portal')
 if(hero&&!editor){
 let sy=ay-d-10
 gc.fillStyle='#19162a';for(let q=0;q<5;q++)gc.fillRect(ax-5+q,sy+q,11-2*q,3)
 gc.fillStyle='#ffda75';for(let q=0;q<5;q++)gc.fillRect(ax-4+q,sy+q,9-2*q,1)
 gc.fillStyle='#fff3bd';gc.fillRect(ax-3,sy,7,1)}
 }

 if(active==='bosque'&&BV.ok&&!snapshot)BV.folhas(gc,ox,oy,w,h)
 if(active==='inicial'&&CN.ok&&!snapshot)CN.vento.folhas(gc,ox,oy,w,h)
 if((highlands()||isTown()||active==='esgotos')&&day){}else if(!day){gc.fillStyle=highlands()?'rgba(17,27,77,.43)':'rgba(37,29,86,.13)';gc.fillRect(0,0,w,h)}
 else {gc.globalCompositeOperation='screen';gc.fillStyle='rgba(255,208,165,.16)';gc.fillRect(0,0,w,h);gc.globalCompositeOperation='source-over'}
 mist(gc,ox,oy,w,h,1)
 gc.globalCompositeOperation='lighter'
 for(let {x,y,rad,c,a,s,k} of lamps){
  if(k==='ctLantern'){shade(gc,x,y,rad,rad,c,a);continue}
  let f=(1+Math.sin(phase*5+s)*.052+Math.cos(phase*12+s)*.03)*(active==='v2'?.67:1)
  shade(gc,x,y,rad,rad,c,a*f*(day?.42:1))
  let n=floor(rad*.25)
  shade(gc,x,y,n,n,c,.29*f)
  if(k==='brazier'||k==='crypt'||k==='portal'){
   for(let i=0;i<9;i++){let p=(phase*(.18+hash(2,i)*.34)+i/9)%1,x1=x+Math.sin(i*41+p*5)*rad*.18+p*7;gc.globalAlpha=(1-p)*.87;gc.fillStyle=k==='brazier'?'#9bffc6':'#fac8ff';gc.fillRect(round(x1),round(y-p*32),1,1+(i%2))}
  }
 }
 if(!snapshot&&!day)shade(gc,px,py-13,39,39,'78,151,202',.20)
 gc.globalCompositeOperation='source-over'
 gc.globalAlpha=1
 fireflies(gc,ox,oy,w,h)
 if(bossTag&&bossTag.y>=-13&&bossTag.y<h&&bossTag.x>-60&&bossTag.x<w+60)
   townLabel(gc,'Cavaleiro sem Cabeça',bossTag.x,Math.max(10,bossTag.y))
}
function minimap(gc){
 let colors=soil.map(s=>'#'+s);colors[3]=fx.dark?'#286381':'#47a9ba';colors[14]='#443e61';colors[15]='#945f68';colors[7]='#416666';colors[8]='#976669'
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 let m=map.ground[idx(x,y)];gc.fillStyle=colors[m];gc.fillRect(x*3,y*3,3,3)
 if(hash(x,y)>.45){gc.fillStyle='#14112424';gc.fillRect(x*3,y*3,3,2)}
 }
 for(let {k,x,y} of map.objects){
 if(isHouse(k)){gc.fillStyle=entries[k].shop?'#a24f38':'#625070';gc.fillRect(x*3-9,y*3-15,21,17);gc.fillStyle='#ffde89';gc.fillRect(x*3,y*3-1,3,4);continue}
 if(db.bridges[k]){let [v,n]=db.bridges[k];gc.fillStyle=highlands()?'#795745':'#bf9c73';gc.fillRect(x*3-(v?0:3*(n>>1)),y*3-(v?3*(n>>1):0),v?3:n*3,v?n*3:3);continue}let tree=forest.has(k),mon=k==='olTemple'||k==='olTree'||k==='olNest'||k==='pn_hut'||k==='crypt'||k==='portal',landmark=k==='pn_gate'||k==='pn_fire0'||k==='gate'||k==='font'||k==='altar'
 if(!tree&&!mon&&!landmark&&!k.includes('Grave')&&!['rail','vertical','slab','cross','grave','crucifix','brazier'].includes(k))continue
 gc.fillStyle=highlands()?(tree?'#326d68':k==='olNest'?'#995134':'#a67532'):tree?(k==='redtree'||k==='elm'?'#511f3b':'#251f38'):landmark?'#e8be79':mon?'#cf80fc':k==='brazier'?'#61dedb':k==='vertical'||k==='rail'?'#1b1731':'#868299'
 if(mon){gc.fillRect(x*3-4,y*3-4,11,7);gc.fillStyle='#ffccff';gc.fillRect(x*3,y*3-3,3,4)}
 else if(landmark)gc.fillRect(x*3-3,y*3-1,8,4)
 else gc.fillRect(x*3,y*3,tree?5:3,tree?5:3)
 }
 for(let o of map.objects)if(portalLink(active,map,o)){gc.fillStyle='#231e34';gc.fillRect(o.x*3-2,o.y*3-2,7,7);gc.fillStyle=(realm()&&realmExit(o)?.go==='down'||mainStair(active,o))?'#ff8750':'#69fbe4';gc.fillRect(o.x*3-1,o.y*3-1,5,5)}
}

const stateKey='rupteryagame-olimpo-r1-'+(seed?.id||'home')
const readJSON=(key,fallback=null)=>{try{let x=localStorage.getItem(key);return x?JSON.parse(x):fallback}catch{return fallback}}
const writeJSON=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
const fav=new Set(readJSON(stateKey+'-fav',seed?.fav||[]))
let favOnly=false,packFilter='',qtext='',clipKeys=new Set(),favTimer
const sessionCache={},memo={},sheetImages=new Map()
const groundEntries=grounds.map((n,k)=>({k,n,t:0,pack:groundPacks[k],group:'Pisos'}))
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const entry=k=>typeof k==='number'?groundEntries[k]:entries[k]
const samples={}
function collectSamples(){
 for(let i=0;i<grounds.length;i++){let c=canvas(32,32);terrainTile(0,0,true,c.getContext('2d'),i);samples[i]=c}
}
function thumbnail(g,k){
 g.imageSmoothingEnabled=false
 if(typeof k==='number'){g.drawImage(samples[k],6,4,48,48);return}
 let [u,v,w,h,density=1]=atlas[k],r=Math.min(2,54/w,52/h),tw=round(w*r),th=round(h*r)
 g.drawImage(cuts[k]||sheet,u,v,w*density,h*density,round((60-tw)/2),round((56-th)/2),tw,th)
}
function cmp(a,b){let one=k=>{if(['ossuary','v2','legacy'].includes(active)&&(k.group==='Noturno · lápides'||k.group==='Sepulturas'||k.k==='horseman'))return -6;if(isTown()&&k.pack==='Cidade')return isHouse(k.k)?-8:k.group==='Móveis'?-7:-6;if(isTown()&&k.pack==='Bestiário')return -8;if(k.pack==='Górgonas'&&realmId()==='olimpo')return -5;if(realm()&&k.pack===(realm().z<=-2?'Cursed Land':realm().z===-1?'Undead':'Flying Islands'))return -4;if(k.pack==='Meus recortes')return -3;if(highlands()&&k.pack==='Olimpo')return -2;if(highlands()&&k.pack==='Flying Islands')return -1.5;if(k.pack==='Undead'&&k.group==='Lápides')return 0
 if(k.pack=== (active==='camp'?'Grandes Estepes Orc':'Última Vigília'))return -1
 if(k.pack==='Bridges')return 2
 return ['Undead','Grandes Estepes Orc','Cursed Land','Flying Islands','Undead Loot'].indexOf(k.pack)+3}
 return one(a)-one(b)}
function buildPalette(){
 let container=$('tiles');container.replaceChildren()
 $('library').hidden=tab===5
 if(tab===5){
 ;[...$('tabs').children].forEach((b,i)=>b.classList.toggle('on',i===5))
 spawnPanel(container);return
 }
 let q=normal(qtext.trim())
 let pool=[...groundEntries,...db.list].filter(o=>(!packFilter||o.pack===packFilter)&&(!favOnly||fav.has(o.k))&&(!q&&!favOnly?(tab===7?isHouse(o.k):o.t===tab&&!isHouse(o.k)):!q||normal(o.n+' '+o.pack+' '+o.group+' '+o.k).includes(q)))
 if(!q&&!favOnly&&tab===0){
 if(realm())pool=pool.filter(e=>e.k>=38||[3,10,21,24,30,31,32,33,34,35,36,37].includes(e.k))
 let preference=isTown()?[38,39,40,41,45,42,43,44,3]:realm()?realm().z>=0?[36,37,24,3,10,21]:[32,33,34,35,30,31,3,21,10]:highlands()?[25,26,27,28,24,3,10,21]:active==='camp'?[7,8,9,3,4,12,13]:active==='legacy'?[0,1,2,3,4,5,6]:active==='ossuary'?[46,16,29,17,22,3]:[14,15,16,3,17,22,23,10,21]
 pool.sort((a,b)=>(preference.includes(a.k)?preference.indexOf(a.k):100)-(preference.includes(b.k)?preference.indexOf(b.k):100))
 }else if(tab===4&&!q&&!favOnly)pool.sort((a,b)=>Array.from(portalIds).indexOf(a.k)-Array.from(portalIds).indexOf(b.k))
 else pool.sort(cmp)
 if(realm())pool=pool.filter(realmPack)
 let groups=new Map()
 for(let item of pool){
 let name=item.t===4?'Portais e passagens':item.t===0?'Pisos e água':item.pack+'  ·  '+item.group
 if(!groups.has(name))groups.set(name,[]);groups.get(name).push(item)}
 ;[...$('tabs').children].forEach((b,i)=>b.classList.toggle('on',!favOnly&&!q&&tab===i))
 $('counter').textContent=pool.length+(pool.length===1?' peça':' peças')
 $('bookmarks').classList.toggle('on',favOnly);$('bookmarks').setAttribute('aria-pressed',String(favOnly))
 $('pack').value=packFilter
 if(!pool.length){let p=document.createElement('div');p.className='empty';p.textContent=favOnly?'Clique com o botão direito numa peça para favoritar. No celular, segure o toque.':'Nenhuma peça nesta seleção. Troque a aba ou o pacote.';container.append(p)}
 for(let [name,list] of groups){
 let title=document.createElement('h4');title.textContent=name;container.append(title)
 let row=document.createElement('div');row.className='tilesGrid';container.append(row)
 for(let {k,n,pack,solid} of list){
 let b=document.createElement('button'),img=canvas(60,56),c=img.getContext('2d')
 b.className='tile';b.classList.toggle('on',k===selection);b.classList.toggle('star',fav.has(k));b.title=n+' • '+pack+(isPortal(k)?' • configurar destino':db.bridges[k]?' • passagem sobre água':solid&&footprint(k)?' • sólido':'')+'\nBotão direito para favoritar';b.setAttribute('aria-label',n)
 thumbnail(c,k);b.append(img);let s=document.createElement('span');s.textContent=n;b.append(s)
 b.onclick=()=>{selectPiece(k);for(let child of container.querySelectorAll('.tile.on'))child.classList.remove('on');b.classList.add('on');display.focus({preventScroll:true})}
 b.oncontextmenu=e=>{e.preventDefault();if(fav.has(k))fav.delete(k);else fav.add(k);writeJSON(stateKey+'-fav',[...fav]);b.classList.toggle('star',fav.has(k));notify(fav.has(k)?'Peça favoritada':'Peça removida dos favoritos');if(favOnly)buildPalette()}
 row.append(b)}
 }
 if(tab===7&&!q&&!favOnly){
 let el=document.createElement('div');el.className='quick';el.innerHTML='<button id="roomProps">Mobiliar</button><span>Reserve 7 × 6 tiles. Clique no ponto da porta. As casas ficam abertas no editor.</span>';container.prepend(el);$('roomProps').onclick=()=>{openTab(1);packFilter='Cidade';buildPalette()}}
 if(tab===4&&!q&&!favOnly)portalPanel(container)
 if(tab===2&&!q&&!favOnly){
 let el=document.createElement('div');el.className='quick';el.innerHTML='<button id="newSprite">'+icon('plus')+'Adicionar criatura</button><span>Escolha uma criatura e clique no chão para configurar a patrulha.</span>';container.prepend(el);$('newSprite').onclick=importCreature
 }
 container.scrollLeft=container.scrollTop=0
}
function clearFilter(){qtext='';$('query').value='';packFilter='';favOnly=false}
function reveal(k){clearFilter();tab=isHouse(k)?7:entry(k).t;selection=k;buildPalette();setTool('paint');$('tiles').querySelector('.tile.on')?.scrollIntoView({block:'nearest',inline:'nearest'})}
function bindLibrary(){
 for(let pack of ['RPG','Cidade','Arbustos','Ruínas','Templo em ruínas','Fundo do mar','Bestiário','PVFX','Olimpo','Última Vigília','Grandes Estepes Orc','Undead','Cursed Land','Flying Islands','Bridges','Undead Loot','Górgonas','Minhas criaturas','Meus recortes'])$('pack').add(new Option(pack,pack))
 $('query').oninput=e=>{qtext=e.target.value;if(qtext){favOnly=false;packFilter=''}buildPalette()}
 $('pack').onchange=e=>{packFilter=e.target.value;if(packFilter&&!(tab===7&&packFilter==='Cidade')&&![...groundEntries,...db.list].some(o=>o.pack===packFilter&&o.t===tab))tab=packFilter==='PVFX'?6:packFilter==='Bestiário'?2:packFilter==='Undead Loot'?3:['Górgonas','Minhas criaturas'].includes(packFilter)?2:1;buildPalette();e.target.blur()}
 $('bookmarks').onclick=()=>{let next=!favOnly;clearFilter();favOnly=next;buildPalette()}
 $('sheets').onclick=openSheets
 $('maps').onclick=mapMenu
}
async function sourceImage(index){
 if(!sheetImages.has(index)){let img=new Image();img.src=picture(sources[index]);sheetImages.set(index,img.decode().then(()=>img))}
 return await sheetImages.get(index)
}
function parseClip(k){
 if(typeof k!=='string'||!/^cut(_\d{1,4}){7}$/.test(k))return null
 let [n,x,y,w,h,s,b]=k.slice(4).split('_').map(Number),src=db.sheets[n]
 if(!src||w<1||h<1||s<1||s>2||b>2||w*s>384||h*s>384||x+w>src[2]||y+h>src[3])return null
 return {n,x,y,w,h,s,b}
}
async function register(k){
 if(clipKeys.has(k))return
 let params=parseClip(k);if(!params||clipKeys.size>=200)throw Error('Recorte inválido')
 let {n,x,y,w,h,s,b}=params,img=await sourceImage(n),c=canvas(w*s,h*s),g=c.getContext('2d')
 g.imageSmoothingEnabled=false;g.drawImage(img,x,y,w,h,0,0,c.width,c.height)
 let p=g.getImageData(0,0,c.width,c.height).data
 if(!p.some((a,i)=>i%4===3&&a>0))throw Error('Célula vazia')
 if(clipKeys.has(k))return
 let title=db.sheets[n][0]+' '+(clipKeys.size+1)
 cuts[k]=c;atlas[k]=[0,0,c.width,c.height];clipKeys.add(k);labels[k]=title
 let o={k,n:title,group:db.sheets[n][1],t:1,pack:'Meus recortes',solid:b===1,flat:b===2};entries[k]=o;db.list.push(o)
}
const rememberCuts=()=>writeJSON(stateKey+'-cuts',[...clipKeys])
let srcIndex=0
function openSheets(){
 if(isTown()&&srcIndex===0)srcIndex=db.citySheet
 if(active==='camp'&&srcIndex===0)srcIndex=db.steppeSheet
 if(['ossuary','v2','legacy'].includes(active)&&srcIndex===0)srcIndex=db.graveSheet
 openDialog('Folhas de sprites',`<div id="sheetWindow"><div class="sheetTools"><select id="sheetPack" aria-label="Pacote da folha"></select><select id="sourceSelect" aria-label="Folha original"></select><select id="cell" aria-label="Grade"><option value="16">Grade de 16 px</option><option value="32">Grade de 32 px</option><option value="8">Grade de 8 px</option></select></div><div id="sheetScroll"><canvas id="sheetView"></canvas></div><div class="sheetTools"><select id="mul" aria-label="Escala da peça"><option value="1">Escala 1×</option><option value="2">Escala 2×</option></select><select id="blocks" aria-label="Tipo do recorte"><option value="0">Decoração</option><option value="1">Obstáculo</option><option value="2">Sobre o chão</option></select><button id="smaller" title="Reduzir folha">−</button><button id="bigger" title="Ampliar folha">+</button></div><div class="sheetTools"><span id="dims">Clique ou arraste para marcar um recorte.</span><button class="primary" id="make" disabled>Guardar peça</button></div></div>`)
 for(let p of new Set(db.sheets.map(s=>s[0])))$('sheetPack').add(new Option(p,p))
 $('sheetPack').value=db.sheets[srcIndex][0]
 let c=$('sheetView'),g=c.getContext('2d'),a,b,img,zoom=1,drag=false,w,h,x,y,X,Y
 function drawSheet(){
 if(!img)return
 c.width=img.width*zoom;c.height=img.height*zoom
 let size=Number($('cell').value)*zoom
 g.imageSmoothingEnabled=false;g.drawImage(img,0,0,c.width,c.height)
 g.fillStyle='#efedff26';for(let i=0;i<c.width;i+=size)g.fillRect(i,0,1,c.height);for(let j=0;j<c.height;j+=size)g.fillRect(0,j,c.width,1)
 if(a&&b){let m=Number($('cell').value);x=Math.min(a[0],b[0])*m;y=Math.min(a[1],b[1])*m
 w=Math.min(img.width-x,(1+Math.abs(a[0]-b[0]))*m);h=Math.min(img.height-y,(1+Math.abs(a[1]-b[1]))*m)
 let s=Number($('mul').value)
 g.fillStyle='#ffcc5544';g.fillRect(x*zoom,y*zoom,w*zoom,h*zoom);g.strokeStyle='#ffcf80';g.lineWidth=2;g.strokeRect(x*zoom+1,y*zoom+1,w*zoom-2,h*zoom-2)
 $('dims').textContent=w*s+' × '+h*s+' px  ·  '+Math.ceil(w*s/32)+' × '+Math.ceil(h*s/32)+' tiles'
 $('make').disabled=w*s>384||h*s>384
 if($('make').disabled)$('dims').textContent='Selecione uma área de até 384 × 384 px.'
 }else{$('make').disabled=true;$('dims').textContent='Clique ou arraste para marcar um recorte.'}
 }
 async function refresh(){
 let index=srcIndex=Number($('sourceSelect').value);a=b=null;img=null
 if(index===db.steppeSheet||index===db.citySheet||index===db.graveSheet)$('cell').value='32'
 let next=await sourceImage(index);if(index!==srcIndex||!$('sheetView'))return
 img=next;zoom=img.width<390?2:1;drawSheet();$('sheetScroll').scrollTop=$('sheetScroll').scrollLeft=0
 }
 function list(){
 let e=$('sourceSelect');e.replaceChildren()
 db.sheets.forEach(([p,t],i)=>{if(p===$('sheetPack').value)e.add(new Option(t,i))})
 if(db.sheets[srcIndex][0]===$('sheetPack').value)e.value=srcIndex
 refresh()
 }
 $('sourceSelect').onchange=refresh;$('sheetPack').onchange=list;list()
 $('cell').onchange=()=>{a=b=null;drawSheet()};$('mul').onchange=drawSheet
 $('smaller').onclick=()=>{zoom=Math.max(1,zoom-1);drawSheet()};$('bigger').onclick=()=>{zoom=Math.min(4,zoom+1);drawSheet()}
 function cell(e){let box=c.getBoundingClientRect(),m=Number($('cell').value)*zoom;return [floor(clamp(e.clientX-box.left,0,c.width-1)/m),floor(clamp(e.clientY-box.top,0,c.height-1)/m)]}
 c.onpointerdown=e=>{if(!img)return;c.setPointerCapture(e.pointerId);drag=true;a=b=cell(e);drawSheet()}
 c.onpointermove=e=>{if(drag){b=cell(e);drawSheet()}};c.onpointerup=c.onpointercancel=()=>drag=false
 $('make').onclick=async()=>{let key=['cut',srcIndex,x,y,w,h,+$('mul').value,+$('blocks').value].join('_')
 try{await register(key);let ok=rememberCuts();dialog.close();reveal(key);notify(ok?'Peça salva em Meus recortes':'Exporte o HTML para guardar esta peça')}catch{$('dims').textContent=clipKeys.size>=200?'Limite de 200 recortes atingido.':'Selecione uma área com pixels visíveis.'}}
}
const defaultFx=id=>({mist:def[id][2],flies:def[id][3],dark:def[id][4]})
const projectKey=id=>stateKey+'-'+id
function migrate(obj,id){
 if(id==='camp'&&!(obj.version>=2)){
 return {ground:obj.ground.map(v=>v===3||v===4?v:v+7),objects:obj.objects.map(({k,x,y})=>({k:'pn_'+k,x,y}))}}
 return obj
}
function upgradeTown(id,p){
 if(id==='ossuary')return upgradeOssuary(p)
 if(id!=='inicial'||!p||!Array.isArray(p.objects))return p
 // Migre apenas a decoração padrão que existia nas versões anteriores.
 if((p.huntCounter||0)<2){
  let objects=p.objects
  const defaultShop=(id,x,y)=>objects.some(o=>o?.k===id&&o.x===x&&o.y===y)
  const slots=new Set()
  for(const [id,x,y] of [['ctHouse6',25,21],['ctHouse7',39,21],['ctHouse9',39,34]]){
   if(defaultShop(id,x,y))slots.add(idx(x,y-4))
  }
  objects=objects.filter(o=>!(o?.k==='ctMerchant'&&!o.flip&&slots.has(idx(o.x,o.y))))
  const original=['ctCounter4','ctCounter7','ctCounter4']
  if(p.huntCounter===1&&defaultShop('ctHouse9',39,34)&&[38,39,40].every(x=>objects.some(o=>o?.k==='ctCounter0'&&o.x===x&&o.y===31&&!o.flip))){
    objects=objects.map(o=>o?.y===31&&o.x>=38&&o.x<=40&&o.k==='ctCounter0'?{...o,k:original[o.x-38]}:o)
  }
  p={...p,huntCounter:2,objects}
 }
 if(p.timber)return p
 // Only the old street lamps in the original plaza positions change on an existing save.
 let defaults=new Set(db.maps.inicial.objects.filter(o=>o.k==='ctLantern').map(o=>idx(o.x,o.y)))
 let originals=new Map(db.maps.inicial.objects.map(o=>[idx(o.x,o.y),o]))
 return {...p,timber:1,objects:p.objects.map(o=>{
  if(o?.k==='pn_light'&&defaults.has(idx(o.x,o.y)))return {...o,k:'ctLantern'}
  if(o?.k==='ctFlag'&&o.y===35&&[28,36].includes(o.x))return {...o,k:originals.get(idx(o.x,o.y)).k}
  return o
 })}
}
function fetchMap(id){
 if(sessionCache[id])return sessionCache[id]
 let obj=readJSON(projectKey(id))||seed?.maps?.[id]
 return upgradeTown(id,obj)
}
function activate(id){
 active=id;cutaway=false;$('routes').hidden=!isTown()&&id!=='ossuary'&&!realm(id);$('routes').innerHTML=icon('maps')+(isTown()?(id==='inicial'?'Guia da cidade':'Destinos'):'Rotas');day=highlands()||isTown();$('stage').classList.toggle('sky',day);$('brand').classList.toggle('sky',day)
 $('sun').innerHTML=icon(day?'sun':'moon');$('sun').classList.toggle('on',day)
 lockedDoor=null;mirrored=false;warpTarget=null
 effectDefaults=defaultFx(id);lastFx={mist:37,flies:35};fx=defaultFx(id)
 let p=fetchMap(id)
 try{map=p?validate(p):scene()}catch{map=scene()}
 applyEffects(p?.fx)
 $('brand').classList.toggle('steppe',id==='camp');$('name').textContent=def[id][0];document.title=mapName(id)+' · Editor de mapas';$('zone').textContent=def[id][1]
 keys.clear();mouseTarget=pointer=pan=drawing=null;way=[];person.moving=false;flash=-10
 drawTerrain();collectSamples();sync();refreshFloor();returnHome()
 $('saveState').innerHTML=icon('check')+'Salvamento local'
 if($('pack').options)for(let opt of $('pack').options)opt.hidden=!!realm()&&['Olimpo','Última Vigília','Grandes Estepes Orc'].includes(opt.value)
 clearFilter();tab=0;selection=isTown()?38:realm()?(highlands()?36:realm().z===-3?34:32):highlands()?25:id==='camp'?7:id==='legacy'?0:14
 if(editor){buildPalette();setTool('paint')}
}
function changeMap(id,viaDoor=false){
 if(!viaDoor)cryptOrigin=null
 if(!Object.hasOwn(def,id))return
 if(id===active){dialog.close();return}
 endEdit();sessionCache[active]=packState()
 dialog.close();showEffects(false);activate(id);resize();if(!viaDoor)updatePortal()
 if(!walkable(person.x,person.y))switchMode(true)
 notify(mapName(active))
}
function mapMenu(){
 let notes={inicial:'Praça, lojas e casas com interiores',arredores:'Ruínas, enseada e estrada da cidade',...Object.fromEntries(Object.entries(db.realms).map(([k,r])=>[k,'Z '+floorTag(k)+' · '+r.zone])),ossuary:'Catacumba do Cavaleiro sem Cabeça · Z −1',olympus:'Templo de Zeus e ninhos das harpias',v2:'Mausoléu e descida para a catacumba',camp:'Cabanas, paliçadas e caldeirões',legacy:'Primeira versão do cemitério',bosque:'Clareiras, cristais e vagalumes',esgotos:'Canais, pontes e tochas debaixo da cidade',harpias:'Ninhos nas ilhas acima dos Jardins · Z +2',coroa:'Templo e Trono Solar · Z +3',atrio:'Ruínas de Cnossos, andar I · Z −1',estatuas:'Ruínas de Cnossos, andar II · Z −2',templo:'Ruínas de Cnossos, andar III · Z −3',labirinto:'Ruínas de Cnossos, andar IV · Z −4',plain:'Terreno para criar seu mapa'}
 openDialog('Meus mapas',Object.keys(def).map(id=>'<button id="go'+id+'" class="choice mapOption '+(id===active?'on':'')+'"><canvas width="192" height="144" id="min'+id+'"></canvas><span><b>'+esc(mapName(id))+'</b><small>'+esc(notes[id]||(floorData(id).parent?'Z '+floorTag(id)+' · '+mapName(floorData(id).parent):'Hunt · Superfície'))+'</small></span>'+(id===active?icon('check'):'')+'</button>').join('')+'<button id="originalFly" class="choice">'+icon('maps')+'<span>Flying Islands<small>Ver a composição original animada</small></span></button><button id="makeHunt" class="createMap">Nova hunt</button><button id="makeSub" class="createMap">Novo subsolo</button><p class="muted">Cada mapa tem seu próprio salvamento neste navegador. Exporte o HTML para levar todos juntos.</p>')
 $('makeHunt').onclick=()=>newLevel(false);$('makeSub').onclick=()=>newLevel(true);$('originalFly').onclick=showFlying
 let prev=active,tmp=map,old=fx
 try{for(let id of Object.keys(def)){
 $('go'+id).onclick=()=>changeMap(id)
 active=id;let o=fetchMap(id);map=id===prev?tmp:o?validate(o):scene();fx=o?.fx||defaultFx(id)
 minimap($('min'+id).getContext('2d'))
 }}finally{map=tmp;active=prev;fx=old}
}

addCombatCatalog();
const levelsData={},creatureAssets={},areasKey=stateKey+'-world3'
const loadedWorld=readJSON(areasKey)||seed||{}
const copy=v=>JSON.parse(JSON.stringify(v))
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const customId=id=>typeof id==='string'&&/^hunt_[a-z0-9]{5,32}$/.test(id)
const coord=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&valid(p.x,p.y)
const validId=id=>coreMaps.includes(id)||customId(id)
const pos=(x,y)=>String(x).padStart(2,'0')+' · '+String(y).padStart(2,'0')
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8)
function check(v){if(!v)throw Error('Dados do mapa inválidos.')}
function defineFloor(id,d){
 check(customId(id)&&d&&typeof d.name==='string'&&d.name.trim()&&d.name.length<=48&&Number.isInteger(d.base)&&grounds[d.base]&&(!d.parent||validId(d.parent)))
 let info={...(Object.hasOwn(db.realms,d.realm)?{realm:d.realm}:{}),name:d.name.trim(),base:d.base,parent:d.parent||'',depth:clamp(floor(Number(d.depth)||0),-1,9999)}
 levelsData[id]=info;def[id]=[info.name,info.depth?'Subsolo '+info.depth:'Superfície',info.depth?24:0,info.depth?15:0,info.depth?1:0]
}
for(let [id,d]of Object.entries(loadedWorld.levels||{}))try{defineFloor(id,d)}catch{}
// Upgrade the original reserved spawns without resetting altered maps or custom groups.
function currentSpawns(id,p){
 if(id!=='olimpo'||!p||loadedWorld.walkVersion||!Array.isArray(p.spawns))return p
 let old=db.previousSpawns,base=db.maps.olimpo.spawns
 let matches=(a,b)=>Object.keys(a).every(key=>a[key]===b?.[key])
 let same=old.length===p.spawns.length&&old.every(a=>p.spawns.some(b=>matches(a,b)))
 let spawns=p.spawns.map(b=>old.some(a=>matches(a,b))?copy(base.find(a=>a.x===b.x&&a.y===b.y)):b)
 if(same&&p.ground?.length===W*H&&Array.isArray(p.objects)){
  let extra=base.slice(0,3).filter(a=>!blockedFloor(p.ground[idx(a.x,a.y)])&&!p.objects.some(o=>o.x===a.x&&o.y===a.y))
  spawns.unshift(...copy(extra))
 }
 return {...p,spawns}
}
for(let [id,p]of Object.entries(loadedWorld.maps||{}))if(Object.hasOwn(def,id))sessionCache[id]=upgradeTown(id,currentSpawns(id,p))
projectReady=true
if(!Object.hasOwn(def,active))active='olimpo'
const floorData=id=>levelsData[id]||(db.realms[id]?{depth:-db.realms[id].z,parent:db.realms[id].up[3]===id?'':db.realms[id].up[3]}:null)||(id==='ossuary'?{depth:1,parent:'v2'}:id==='esgotos'?{depth:1,parent:'inicial'}:id==='harpias'?{depth:-2,parent:'ceu'}:id==='coroa'?{depth:-3,parent:'harpias'}:id==='atrio'?{depth:1,parent:'inicial'}:id==='estatuas'?{depth:2,parent:'atrio'}:id==='templo'?{depth:3,parent:'estatuas'}:id==='labirinto'?{depth:4,parent:'templo'}:{depth:0,parent:''})
const mapName=id=>levelsData[id]?.name||db.realms[id]?.name||({inicial:'Inicial',arredores:'Arredores',olympus:'Olimpo anterior',ossuary:'Ossuário das Brumas',v2:'Cemitério 2.0',legacy:'Cemitério original',camp:'Grandes Estepes Orc',bosque:'Bosque Mágico',plain:'Mapa livre',esgotos:'Galerias do Esgoto',harpias:'Campos das Harpias',coroa:'Coroa da Aurora',atrio:'Átrio do Sol',estatuas:'Pátio das Estátuas',templo:'Templo Partido',labirinto:'Labirinto de Astério'})[id]||'Mapa indisponível'
const fileName=()=>normal(mapName(active)).replace(/[^a-z0-9.]+/gi,'-').replace(/^-|-$/g,'')||'Hunt'
const floorTag=id=>floorData(id).depth<0?'+'+(-floorData(id).depth):floorData(id).depth?'−'+floorData(id).depth:'0'
function levelOptions(id){return Object.keys(def).map(k=>'<option value="'+k+'" '+(id===k?'selected':'')+'>'+esc(mapName(k))+' · '+floorTag(k)+'</option>').join('')}
function refreshFloor(){
 let el=$('floorMenu');el.innerHTML=levelOptions(active);el.value=active
 $('upLevel').disabled=!floorData(active).parent
 $('floorMark').textContent='Z '+floorTag(active)
}
function defaultName(sub){
 let n=sub?(floorData(active).depth===-1?'Superfície':'Subsolo '+(floorData(active).depth+1))+' · '+mapName(active):'Nova hunt',v=n.slice(0,39),j=2
 while(Object.keys(def).some(id=>normal(mapName(id))===normal(v)))v=n.slice(0,39)+' ('+(j++)+')'
 return v
}
function floorForm(sub=true){
 return '<div id="floorFields" class="fields"><label>Nome<input required maxlength="48" id="newName" value="'+esc(defaultName(sub))+'"></label><label>Piso inicial<select id="floorBase">'+[32,33,34,35,36,37,17,16,14,25,26,27,7,6,22,0,19].map(t=>'<option value="'+t+'" '+(t===(sub?(realm()?32:17):14)?'selected':'')+'>'+grounds[t]+'</option>').join('')+'</select></label></div>'
}
function readLevel(sub){
 let name=$('newName').value.trim()
 if(!name)throw Error('Nomeie o novo mapa.')
 if(Object.keys(def).some(k=>normal(mapName(k))===normal(name)))throw Error('Esse nome já existe. Escolha outro.')
 return {name,base:+$('floorBase').value,parent:sub?active:'',depth:sub?floorData(active).depth+1:0}
}
function floorMap(d){return {ground:Array(W*H).fill(d.base),objects:[],spawns:[]}}
function newLevel(sub){
 openDialog(sub?'Criar subsolo':'Criar hunt','<form id="newLevel" class="config">'+
 '<p>'+(sub?'Abaixo de <b>'+esc(mapName(active))+'</b> · Z '+(floorData(active).depth===-1?'0':'−'+(1+floorData(active).depth)):'Nova superfície · 64 × 48 tiles')+'</p>'+floorForm(sub)+
 '<p class="small">Para ligar os mapas, escolha uma peça na aba Portais.</p><div class="warn" id="warning"></div><div class="formEnd"><button type="button" id="abort">Cancelar</button><button class="primary">Criar e editar</button></div></form>')
 $('newName').select()
 $('abort').onclick=()=>dialog.close()
 $('newLevel').onsubmit=e=>{e.preventDefault()
 try{let d=readLevel(sub),id='hunt_'+uid()
 applyBatch({[id]:{meta:d,map:floorMap(d)}},id);dialog.close();focusMap(id,startX,startY);notify('Mapa criado · Z '+floorTag(id))}
 catch(e){$('warning').textContent=e.message}}
}
function validate(m,source=active){
 check(m&&Array.isArray(m.ground)&&m.ground.length===W*H&&m.ground.every(v=>Number.isInteger(v)&&v>=0&&v<grounds.length))
 check(Array.isArray(m.objects)&&m.objects.length<=W*H&&new Set(m.objects.map(o=>idx(o.x,o.y))).size===m.objects.length)
 let objects=m.objects.map(o=>{
 check(coord(o)&&typeof o.k==='string'&&Object.hasOwn(labels,o.k))
 let t={x:o.x,y:o.y,k:o.k}
 if(o.flip)t.flip=true
 if(o.link){
 let l=o.link;check(portalIds.has(o.k)&&coord(l)&&validId(l.id))
 t.k=arrivalArch(realmId(source),realmId(l.id),t.k)
 t.link={x:l.x,y:l.y,id:l.id}
 if(typeof l.pair==='string'&&/^[a-z0-9]{5,32}$/.test(l.pair))t.link.pair=l.pair;if(l.auto&&t.link.pair)t.link.auto=true
 }else if(o.link===null)t.link=null
 return t})
 let spawns=m.spawns??[]
 check(Array.isArray(spawns)&&spawns.length<=W*H&&new Set(spawns.map(p=>idx(p.x,p.y))).size===spawns.length)
 spawns=spawns.map(p=>{
 check(coord(p)&&typeof p.k==='string'&&(!p.k||entries[p.k]?.t===2))
 for(let [v,a,b]of [[p.count,1,30],[p.radius,0,15],[p.seconds,1,3600]])check(Number.isInteger(v)&&v>=a&&v<=b)
 return {x:p.x,y:p.y,k:p.k,count:p.count,radius:p.radius,seconds:p.seconds}})
 return {ground:[...m.ground],objects,spawns}
}
function freshMap(id){
 let old=active
 try{active=id;return scene()}finally{active=old}
}
function getLevel(id){
 if(id===active)return copy(map)
 check(Object.hasOwn(def,id))
 let p=fetchMap(id)
 return p?validate(p,id):freshMap(id)
}
function packState(){return {version:3,timber:1,huntCounter:2,cryptVersion:1,slot:active,width:W,height:H,tileSize:T,fx:{...fx},...copy(map)}}
function capture(id,override){
 if(!Object.hasOwn(def,id))return null
 return {map:override||getLevel(id),fx:{...(id===active?fx:fetchMap(id)?.fx||defaultFx(id))},meta:levelsData[id]?{...levelsData[id]}:null}
}
function project(complete=true){
 let maps={}
 for(let id of Object.keys(def)){
 let p=id===active?packState():fetchMap(id)
 if(p||complete)maps[id]={...(id==='inicial'?{timber:1,huntCounter:2}:id==='ossuary'?{cryptVersion:1}:{}),...(p?validate(p,id):freshMap(id)),fx:p?.fx||defaultFx(id)}
 }
 return {version:3,slot:active,width:W,height:H,tileSize:T,walkVersion:1,levels:{...levelsData},maps,creatures:{...creatureAssets},cuts:[...clipKeys],fav:[...fav]}
}
function storeState(){
 sessionCache[active]=packState()
 saved=writeJSON(areasKey,project(false))
 $('saveState').innerHTML=saved?icon('check')+'Salvo neste navegador':'Exporte para guardar'
 if(!saved)notify('Sem espaço local. Exporte o projeto para preservar as mudanças.')
}
function resetView(id){
 if(id!==active){activate(id);resize()}
 else{drawTerrain();collectSamples();sync();refreshFloor();refreshInteractions()}
}
function installBatch(records,focus){
 let previous=active
 if(!Object.hasOwn(records,previous))sessionCache[previous]=packState()
 for(let [id,p]of Object.entries(records)){
 if(!p){delete def[id];delete levelsData[id];delete sessionCache[id];continue}
 if(p.meta)defineFloor(id,p.meta)
 sessionCache[id]={...copy(p.map),fx:{...(p.fx||defaultFx(id))}}
 }
 if(!Object.hasOwn(def,focus))focus=Object.hasOwn(def,previous)?previous:initial
 if(focus===previous){if(records[focus]){map=validate(records[focus].map,focus);applyEffects(records[focus].fx)}resetView(focus)}
 else{activate(focus);resize()}
 storeState()
}
function record(first,second,from,to){
 undo.push({first,second,from,to});if(undo.length>45)undo.shift();redo.length=0
}
function applyBatch(patches,focus=active){
 let first={},second={}
 for(let [id,p]of Object.entries(patches)){
 first[id]=capture(id)
 second[id]=p?{map:validate(p.map,id),fx:p.fx||first[id]?.fx,meta:p.meta||first[id]?.meta}:null
 }
 record(first,second,active,focus);installBatch(second,focus)
}
function snapshot(){return JSON.stringify(map)}
function remember(before){
 if(before===snapshot())return
 let prev=JSON.parse(before),next=copy(map)
 let patches={[active]:{map:next}}
 removePairs(prev,next,patches)
 let first={[active]:capture(active,prev)},second={[active]:capture(active,next)}
 for(let [id,p]of Object.entries(patches))if(id!==active){
 first[id]=capture(id);second[id]={...first[id],map:p.map}
 sessionCache[id]={...copy(p.map),fx:second[id].fx}
 }
 map=copy(next);record(first,second,active,active);update();refreshInteractions()
}
function changeHistory(from,to){
 endEdit();let p=from.pop();if(!p)return
 to.push(p)
 installBatch(from===undo?p.first:p.second,from===undo?p.from:p.to)
 if(editor)buildPalette()
}
function focusMap(id,x,y){
 if(id!==active)changeMap(id)
 if(!editor)switchMode(true)
 cam.x=x+.5;cam.y=y+.5;pointer=null;viewport();display.focus({preventScroll:true})
}
function refreshInteractions(){
 refreshFloor()
 if(editor&&[4,5].includes(tab))buildPalette()
}
function levelLabel(){
 let d=floorData(active)
 return (d.depth?'Subsolo '+d.depth:'Superfície')+(d.parent?' · '+mapName(d.parent):'')
}
// Load a complete project as an independent set of hunts, leaving current maps intact.
async function importLevel(file){
 let obj=JSON.parse(await file.text()),whole=obj.version===3&&obj.maps
 let from=obj.slot||((obj.objects?.some(o=>['hut','tent','gob00','fire0','totem','fence0'].includes(o.k))||active==='camp')?'camp':'legacy')
 let records=whole?obj.maps:{[active]:migrate(obj,from)}
 let keys=Object.keys(records);check(keys.length&&keys.every(validId))
 let needed=new Set(Object.values(records).flatMap(m=>m.objects.map(o=>o.k).filter(k=>parseClip(k))))
 for(let k of obj.cuts||[])if(parseClip(k))needed.add(k)
 check(needed.size<=200)
 for(let k of needed)await register(k)
 for(let [k,s]of Object.entries(obj.creatures||{}))if(!creatureAssets[k])await addCreature(k,s)
 let mapped={},patches={},names=new Set(Object.keys(def).map(mapName))
 for(let id of keys)mapped[id]=whole?'hunt_'+uid():active
 for(let [id,raw]of Object.entries(records)){
 let next=validate(upgradeTown(id,raw),id),meta=null
 if(whole){
 let d=obj.levels?.[id]||floorData(id),base=String(d.name||mapName(id)).slice(0,36),n=base,j=2
 while(names.has(n))n=base+' ('+(j++)+')'
 names.add(n)
 meta={name:n,realm:db.realms[id]?id:d.realm,depth:clamp(floor(+d.depth||0),-1,9999),parent:mapped[d.parent]||'',base:Number.isInteger(d.base)&&grounds[d.base]?d.base:14}
 for(let o of next.objects){let l=portalLink(id,next,o);if(l){check(mapped[l.id]);o.link={...l,id:mapped[l.id]}}}
 }
 patches[mapped[id]]={meta,map:next,fx:raw.fx||defaultFx(active)}
 }
 let go=mapped[obj.slot]||mapped[keys[0]]
 applyBatch(patches,go);rememberCuts();returnHome()
 if(editor)buildPalette()
 notify(whole?'Projeto aberto como cópia · '+keys.length+' mapas':'Mapa aberto · Ctrl + Z para desfazer')
}

let lockedDoor=null,cryptOrigin=null
function mainStair(id,o){
 return (id==='v2'||id==='legacy')&&o&&o.x===32&&((o.k==='crypt'&&o.y===(id==='v2'?21:22))||o.k==='portal'&&o.y===7)
}
function cryptLabel(l){
 if(!l)return ''
 if(l.id==='ossuary'&&l.y===37&&(l.x===35||l.x===32))return 'Descer · Catacumba'
 if(active==='ossuary'&&(l.id==='v2'||l.id==='legacy'))return 'Subir · '+(l.x===52?'Pátio das Cinzas':l.y===7||cryptOrigin?.y===7&&l.x===32?'Santuário do Norte':'Mausoléu')
 return ''
}
function cryptGuide(){
 let up=active==='ossuary'
 let list=[]
 for(let o of map.objects){
  if(!up&&o.k!=='crypt'||up&&o.y!==37)continue
  const l=portalLink(active,map,o)
  if(!cryptLabel(l))continue
  list.push({go:up?'up':'down',name:cryptLabel(l).split(' · ')[1],verb:up?'Subir':'Descer',o})
 }
 return list.sort((a,b)=>b.o.x-a.o.x)
}
const boneKey='dead_Scull_door_shadow1'
function portalLink(id,level,o){
 if(!o||!portalIds.has(o.k))return null
 if('link' in o)return o.link
 if(mainStair(id,o))return {id:'ossuary',x:35,y:37}
 if(id==='ossuary'&&o.x===38&&o.y===37)return {id:'v2',x:32,y:21}
 if(id==='v2'&&o.x===52&&o.y===37&&o.k.includes('Scull_door'))return {id:'ossuary',x:32,y:37}
 if(id==='camp'&&o.k==='pn_portal'&&o.x===32&&o.y===9)return {id:'ossuary',x:54,y:12}
 if(id==='ossuary'&&o.x===32&&o.y===37)return {id:'v2',x:52,y:37}
 if(id==='ossuary'&&o.x===54&&o.y===12)return {id:'camp',x:32,y:9}
 let partner={crypt:'portal',portal:'crypt',olTree:'olTemple',olTemple:'olTree'}[o.k]
 let dest=partner&&level.objects.find(q=>q.k===partner)
 return dest?{id,x:dest.x,y:dest.y}:null
}
function removePairs(prev,next,patches){
 for(let o of prev.objects){
 let l=o.link
 if(!l?.pair||next.objects.some(q=>q.link?.pair===l.pair&&q.x===o.x&&q.y===o.y))continue
 if(!Object.hasOwn(def,l.id))continue
 let dst=patches[l.id]?.map||getLevel(l.id)
 let i=dst.objects.findIndex(q=>q.x===l.x&&q.y===l.y&&q.link?.pair===l.pair)
 if(i<0)continue
 let back=dst.objects[i]
 if(back.link.auto)dst.objects.splice(i,1)
 else dst.objects[i].link=null
 patches[l.id]={...patches[l.id],map:dst}
 }
}
function connectDoor(source,gate,target,link,both,meta){
 let next=copy(source),patches={[active]:{map:next}}
 let origin=idx(gate.x,gate.y),prev=next.objects.find(o=>idx(o.x,o.y)===origin)
 if(prev&&!portalIds.has(prev.k))throw Error('A origem está ocupada. Escolha outro tile.')
 if(link.id===active&&link.x===gate.x&&link.y===gate.y)throw Error('A chegada precisa ser diferente da entrada.')
 next.objects=next.objects.filter(o=>idx(o.x,o.y)!==origin)
 removePairs(source,next,patches)
 let dest=link.id===active?next:patches[link.id]?.map||copy(target)
 let at=dest.objects.find(o=>o.x===link.x&&o.y===link.y)
 let blocked=makeSolid(dest,link.id)[idx(link.x,link.y)]
 if(at&&!portalIds.has(at.k)&&both)throw Error('Há um objeto na chegada. Escolha outro tile para o retorno.')
 if(blocked&&!(both&&at&&portalIds.has(at.k)&&!blockedFloor(dest.ground[idx(link.x,link.y)])))throw Error('A chegada está bloqueada. Selecione um piso livre.')
 if(dest.spawns.some(s=>s.x===link.x&&s.y===link.y))throw Error('A chegada coincide com um spawn.')
 let endpoint={k:arrivalArch(realmId(active),realmId(link.id),gate.k),x:gate.x,y:gate.y,...(gate.flip?{flip:true}:{}),link:{...link}}
 next.objects.push(endpoint)
 if(both){
 let old=at&&portalLink(link.id,dest,at)
 if(old&&(old.id!==active||old.x!==gate.x||old.y!==gate.y))throw Error('Esse portal já leva a outro lugar.')
 let pair=uid();endpoint.link.pair=pair
 let ret={id:active,x:gate.x,y:gate.y,pair}
 if(at){at.link=ret;at.k=arrivalArch(realmId(link.id),realmId(active),at.k)}
 else dest.objects.push({k:realm(active)&&realm(link.id)?arrivalArch(realmId(link.id),realmId(active),'skyArch'):boneKey,x:link.x,y:link.y,link:{...ret,auto:true}})
 }
 if(link.id!==active)patches[link.id]={map:dest,meta}
 return patches
}
function doorDialog(gate,existing=false){
 const current=existing?portalLink(active,map,gate):null
 const dest=current?.id&&def[current.id]?current.id:'below'
 const initialX=current?.x??gate.x,initialY=current?.y??gate.y
 openDialog(existing?'Editar portal':'Ligar portal','<form class="config" id="doorForm">'+
 '<div class="spriteTitle"><canvas width="60" height="56" id="doorPic"></canvas><div><b>'+esc(labels[gate.k])+'</b><small>'+esc(mapName(active))+' · X '+gate.x+'  Y '+gate.y+'</small></div></div>'+
 '<label>Destino<select id="destMap"><option value="below">+ Criar subsolo deste mapa</option><option value="new">+ Criar outra hunt</option><optgroup label="Mapas existentes">'+levelOptions(dest)+'</optgroup></select></label>'+
 '<div id="makeTarget"></div><div class="landing"><div><b>Chegada</b><small>Marque o piso no mapa ou digite X e Y.</small></div><label>X<input type="number" min="0" max="63" required id="destX" value="'+initialX+'"></label><label>Y<input type="number" min="0" max="47" required id="destY" value="'+initialY+'"></label></div>'+
 '<canvas id="whereTo" width="448" height="336" aria-label="Escolher chegada"></canvas>'+
 '<label class="tick"><input type="checkbox" id="both" '+(!current||current.pair?'checked':'')+'> Criar portal de volta</label>'+
 '<div id="warning" class="warn" role="alert"></div>'+
 '<div class="formEnd">'+(existing?'<button type="button" class="danger" id="deleteDoor">Excluir</button>':'')+'<button type="submit" id="justSave">Salvar</button><button type="submit" class="primary" id="goEdit">Salvar e editar destino</button></div></form>')
 thumbnail($('doorPic').getContext('2d'),gate.k)
 let sel=$('destMap');sel.value=dest
 let pic=$('whereTo'),g=pic.getContext('2d'),base=canvas(448,336),bg=base.getContext('2d'),currentMap
 function at(){return {x:$('destX').valueAsNumber,y:$('destY').valueAsNumber}}
 function mark(){
 let {x,y}=at()
 g.drawImage(base,0,0);if(!valid(x,y))return
 let a=x*7+3,b=y*7+3
 for(let [w,c] of [[4,'#160f1c'],[2,'#ffcf56']]){g.lineWidth=w;g.strokeStyle=c;g.strokeRect(a-7,b-7,15,15)}
 g.fillStyle='#fff';g.fillRect(a-2,b-2,5,5)
 }
 function board(){
 let fresh=sel.value==='new'||sel.value==='below'
 currentMap=fresh?floorMap({base:+$('floorBase').value}):getLevel(sel.value)
 let s=makeSolid(currentMap,sel.value)
 for(let i=0;i<s.length;i++){
 let x=i%W*7,y=floor(i/W)*7,v=currentMap.ground[i]
 bg.fillStyle=water(v)?'#3192ae':s[i]?'#171626':'#'+soil[v];bg.fillRect(x,y,7,7)
 if(!s[i]){bg.fillStyle='#ffffff13';bg.fillRect(x,y,6,6)}
 }
 for(let o of currentMap.objects)if(portalIds.has(o.k)){bg.fillStyle='#32f6bf';bg.fillRect(o.x*7,o.y*7,7,7)}
 mark()
 }
 function change(){
 let fresh=['new','below'].includes(sel.value)
 let face=arrivalArch(realmId(),realmId(sel.value),gate.k)
 let picCtx=$('doorPic').getContext('2d');picCtx.clearRect(0,0,60,56);thumbnail(picCtx,face)
 $('doorPic').parentElement.querySelector('b').textContent=labels[face]
 $('makeTarget').innerHTML=fresh?floorForm(sel.value==='below'):''
 $('both').checked=fresh||!!current?.pair&&current.id===sel.value
 if(fresh)$('floorBase').onchange=board
 $('warning').textContent='';board()
 }
 sel.onchange=change;change()
 for(let k of ['destX','destY'])$(k).oninput=mark
 pic.onpointerdown=e=>{let r=pic.getBoundingClientRect();$('destX').value=clamp(floor((e.clientX-r.left)*W/r.width),0,63);$('destY').value=clamp(floor((e.clientY-r.top)*H/r.height),0,47);mark()}
 if(existing)$('deleteDoor').onclick=()=>{let before=snapshot();map.objects.splice(map.objects.indexOf(gate),1);remember(before);dialog.close();notify('Portal removido')}
 $('doorForm').onsubmit=e=>{
 e.preventDefault()
 try{
 let meta=['new','below'].includes(sel.value)?readLevel(sel.value==='below'):null,id=meta?'hunt_'+uid():sel.value
 let l={...at(),id},patches=connectDoor(map,gate,currentMap,l,$('both').checked,meta)
 let visit=e.submitter?.id==='goEdit'
 applyBatch(patches,visit?id:active)
 dialog.close()
 if(visit){focusMap(id,l.x,l.y);openTab(0)}
 else openTab(4)
 notify('Portal ligado a '+mapName(id))
 }catch(err){$('warning').textContent=err.message}
 }
}
function boneLight(g,x,y,royal=false){
 g.save();g.globalCompositeOperation='lighter'
 shade(g,x,y-15,26,27,royal?'191,88,251':'35,213,187',(royal?.68:.4)+Math.cos(time*3)*.1)
 for(let j=0;j<8;j++){let p=(j*.125+time*.43)%1
 g.fillStyle=royal?'#ffd1ff':'#7affed';g.globalAlpha=1-p;g.fillRect(round(x+Math.sin(j*41+time)*7),y-4-round(p*22),1,2)}
 g.restore()
}
function updatePortal(){
 let x=floor(person.x),y=floor(person.y)
 if(lockedDoor!==active+'_'+idx(x,y))lockedDoor=null
 if(editor||dialog.open){warpTarget=null;$('crossPortal').hidden=true;return}
 let hit=null,near=null
 for(let o of map.objects){
 if(!portalIds.has(o.k))continue
 let link=portalLink(active,map,o);if(!link)continue
 if(o.x===x&&o.y===y){hit=link;break}
 if(y===o.y+1&&Math.abs(o.x+.5-person.x)<1.45)near=link
 }
 warpTarget=near
 $('crossPortal').hidden=!near
 if(near){
 let p=realm()?realmExit(map.objects.find(o=>o.link===near)):null
 $('dest').textContent=p?p.verb+' · '+p.name:cryptLabel(near)||'Entrar · '+mapName(near.id)
 }
 if(hit&&!lockedDoor){lockedDoor=active+'_'+idx(x,y);travel(hit)}
}
function travel(l=warpTarget){
 if(!l||editor)return
 if(!Object.hasOwn(def,l.id)){notify('Destino indisponível. Edite o portal.');return}
 const arrival=realm()&&map.objects.find(o=>o.link===l),label=arrival?realmExit(arrival)?.name:null
 let descent=l.id==='ossuary'&&l.x===35&&l.y===37&&['v2','legacy'].includes(active)
 let stair=descent&&map.objects.find(o=>mainStair(active,o)&&!('link' in o)&&Math.abs(person.x-o.x-.5)<1.45&&[o.y,o.y+1].includes(floor(person.y)))
 if(active==='ossuary'&&cryptOrigin&&l.id==='v2'&&l.x===32&&l.y===21&&!map.objects.find(o=>o.x===38&&o.y===37)?.link){
  let origin=getLevel(cryptOrigin.id),o=origin.objects.find(q=>q.x===cryptOrigin.x&&q.y===cryptOrigin.y)
  if(mainStair(cryptOrigin.id,o)&&!('link' in o))l=cryptOrigin
 }
 const target=getLevel(l.id),s=makeSolid(target,l.id)
 let x=l.x,y=l.y
 if(s[idx(x,y)]){notify('A chegada está bloqueada. Edite o portal.');way=[];return}
 if(l.id==='ossuary')cryptOrigin=stair?{id:active,x:stair.x,y:stair.y}:null
 let landing=cryptLabel(l).startsWith('Descer')?'Catacumba do Cavaleiro sem Cabeça':null
 if(l.id!==active)changeMap(l.id,true)
 keys.clear();person.moving=false;way=[];mouseTarget=null;person.dir=0;person.flip=false
 person.x=x+.5;person.y=y+.5;lockedDoor=active+'_'+idx(x,y)
 warpTarget=null;$('crossPortal').hidden=true;flash=time;viewport();notify((landing||label||mapName(active))+' · Z '+floorTag(active))
}
function portalPanel(container){
 let header=document.createElement('div');header.className='quick'
 header.innerHTML='<strong>Ligação entre mapas</strong><span>'+(realm()?'Os arcos mudam de acordo com o destino. A caveira indica a descida para Hades. Clique em um portal para editar a ligação.':'Escolha um portal e clique no chão. Clique em um portal colocado para editar a ligação.')+'</span>'
 container.prepend(header)
 let gates=map.objects.filter(o=>portalIds.has(o.k))
 if(!gates.length)return
 let list=document.createElement('div');list.className='doorList';list.innerHTML='<h4>Neste mapa · '+gates.length+'</h4>'
 for(let o of gates){
 let l=portalLink(active,map,o),b=document.createElement('button');b.className='linkRow'
 b.innerHTML='<span><b>'+esc(labels[o.k])+'</b><small>'+esc(l?cryptLabel(l)||mapName(l.id):'Sem destino')+'</small></span><em>'+pos(o.x,o.y)+'</em>'+icon('pencil')
 b.onclick=()=>{focusMap(active,o.x,o.y);doorDialog(o,true)}
 list.append(b)
 }
 container.append(list)
}

// The source strips are profile views. Mirror around the feet, not the tip of the tail.
function walkKey(k,travel,moving){
 let clip=db.walks[k]
 return clip.frames[moving?floor(travel/clip.step)%clip.frames.length:0]
}
function setupPatrol(m,floorCells,old){
 let v=hash(m.x,m.y,4961)
 m.floorCells=floorCells
 m.flip=old?.flip??(m.k==='horseman'?m.x<=32:m.x>32)
 m.vx=m.flip!==(m.k==='horseman')?-1:1;m.vy=0
 m.progress=0;m.dest=null;m.steps=0
 m.pace=1.15+v*.43
 m.stride=old?.stride??hash(m.x,m.y,257)*45
 m.wait=0
 if(m.k==='horseman'&&m.p.x===35&&m.p.y===33&&floorData(active).depth===1){
  m.flip=false;m.vx=-1;m.pace=.92;m.wait=2.5
 }
}
function choosePatrol(m,busy){
 let {x,y,p}=m
 let choices=[],z=idx(p.x,p.y)+m.n*37
 for(let [vx,vy] of [[1,0],[-1,0],[0,-1],[0,1]]){
  let a=x+vx,b=y+vy,i=idx(a,b)
  if(!valid(a,b)||!m.floorCells.has(i)||busy.has(i))continue
  let score=hash(i,z,m.steps*3319)+(vx ? .33 : 0)
  if(vx===m.vx&&vy===m.vy)score+=.62
  if(vx===-m.vx&&vy===-m.vy)score-=.28
  if(map.ground[i]===37)score+=.42
  if(Math.hypot(a+.5-person.x,b+.5-person.y)<1.7)score-=2.3
  if(b>person.y&&b-person.y<1.2&&Math.abs(a+.5-person.x)<1.3)score-=2
  choices.push({x:a,y:b,vx,vy,score})
 }
 let d=choices.sort((a,b)=>b.score-a.score)[0]
 if(!d){m.wait=.19;return}
 m.dest=d;m.vx=d.vx;m.vy=d.vy
 if(m.vx)m.flip=m.k==='horseman'?m.vx>0:m.vx<0
 busy.add(idx(d.x,d.y))
}
function stepPatrol(dt){
 if(editor||dialog.open)return
 if(populationDirty)populate()
 if(!live.some(m=>m.floorCells))return
 let busy=new Set([idx(floor(person.x),floor(person.y))])
 for(let m of live){
  busy.add(idx(m.x,m.y))
  if(m.dest)busy.add(idx(m.dest.x,m.dest.y))
 }
 for(let m of live){
  if(!m.floorCells||!m.p.radius||m.until>time)continue
  if(m.wait>0){m.wait-=dt;continue}
  if(!m.dest)choosePatrol(m,busy)
  if(!m.dest)continue
  let step=Math.min(1-m.progress,dt*m.pace)
  m.stride+=step*T;m.progress+=step
  if(m.progress>=1){
   m.x=m.dest.x;m.y=m.dest.y;m.steps++
   m.progress=0;m.dest=null
   if(hash(m.x,m.y,m.steps*87)<.12)m.wait=.25+hash(m.y,m.x,m.steps)*.52
  }
 }
}
function mobFeet(m){
 let t=m.dest?m.progress:0
 return [m.x*T+16+round(t?m.vx*t*T:0),m.y*T+26+round(t?m.vy*t*T:0)]
}

let spawnBrush={k:'',radius:3,count:1,seconds:30}
const populations=new Map()
let live=[],populationDirty=true
function patrolCover(){
 let decor=new Set(map.objects.filter(o=>!db.bridges[o.k]&&!entries[o.k]?.flat).map(o=>idx(o.x,o.y)))
 for(let o of map.objects){
  if(portalLink(active,map,o))decor.add(idx(o.x,o.y+1))
  if(!db.bridges[o.k]&&!entries[o.k]?.flat)for(let j=1;j<=Math.min(o.y,floor((atlas[o.k][3]-12)/32));j++)decor.add(idx(o.x,o.y-j))
 }
 return decor
}
function spawnCells(s,cover){
 if(!clearTile(s.x,s.y))return []
 let cells=[[s.x,s.y]],seen=new Set([idx(s.x,s.y)])
 for(let [x,y]of cells)for(let [a,b]of [[x+1,y],[x,y+1],[x-1,y],[x,y-1]]){
 if(!clearTile(a,b)||seen.has(idx(a,b))||Math.max(Math.abs(a-s.x),Math.abs(b-s.y))>s.radius)continue
 seen.add(idx(a,b));cells.push([a,b])
 }
 let portals=new Set(map.objects.filter(o=>portalLink(active,map,o)).map(o=>idx(o.x,o.y)))
 if(db.walks[s.k])cover??=patrolCover()
 return cells.filter(([x,y])=>!portals.has(idx(x,y))&&(!db.walks[s.k]||x===s.x&&y===s.y||!cover.has(idx(x,y))))
}
function populate(){
 let old=populations.get(active)||[],used=new Set()
 let decor=patrolCover()
 live=[]
 for(let p of map.spawns){
 if(!p.k||active!=='inicial'&&(p.k.startsWith('rpg_')||['gorgon1','gorgon2','gorgon3','maskedOrc','lizard','wolfman','youngDragon','demonLord','horseman'].includes(p.k)))continue
 let cells=spawnCells(p,decor),stamp=JSON.stringify([p.x,p.y,p.k,p.radius,p.count,p.seconds])
 let seed=idx(p.x,p.y),walker=db.walks[p.k]
 let area=walker&&new Set(cells.map(([x,y])=>idx(x,y)))
 cells.sort(([x,y],[a,b])=>hash(x,y,seed)-hash(a,b,seed))
 if(walker)cells.sort(([x,y],[a,b])=>Number(idx(a,b)===seed)-Number(idx(x,y)===seed))
 for(let n=0;n<p.count;n++){
 let prev=old.find(v=>v.stamp===stamp&&v.n===n)
 let select=prev&&cells.find(([x,y])=>prev.x===x&&prev.y===y&&!used.has(idx(x,y)))
 if(!select)select=cells.find(([x,y])=>!used.has(idx(x,y)))
 if(!select)break
 let [x,y]=select;used.add(idx(x,y))
 live.push({x,y,n,stamp,k:p.k,p,phase:hash(x,y,437)*6.28,until:prev?.until||0})
 if(walker)setupPatrol(live.at(-1),area,prev)
 }
 }
 populations.set(active,live);populationDirty=false
}
function drawSpawned(g,visible,ox,oy,w,h){
 if(populationDirty)populate()
 for(let m of live){
 if(m.until>time)continue
 let {x,y,k,phase:s}=m,[fx,fy]=mobFeet(m),ax=fx-ox,ay=fy-oy
 if(ax<-196||ax>w+196||ay<-48||ay>h+384)continue
 if(m.floorCells){
   let clip=db.walks[k]
   shade(g,ax+(m.flip?6:-6),ay-1,20,6,'12,6,21',.66)
   visible.push({ax,ay,s,k:walkKey(k,m.stride,!!m.dest||m.steps>0&&m.wait<=0),z:ay,o:{k,flip:m.flip,anchor:clip.anchor}})
   continue
 }
 ay+=round(Math.sin(time*2.2+s)*(k.startsWith('spirit')?3:1))
 let r=clamp(floor(atlas[k][2]*.41),9,40)
 shade(g,ax,y*32+24-oy,r,6,'9,6,22',.6)
 visible.push({ax,ay,s,k,z:ay,o:{k,flip:Math.sin(s)>0}})
 }
}
function testRespawn(pt){
 let m=live.find(m=>{
  if(m.until>time)return false
  let [a,b]=mobFeet(m)
  return m.floorCells&&Number.isFinite(pt.wx)?Math.abs(pt.wx-a)<17&&pt.wy>=b-45&&pt.wy<b+6:floor(a/T)===pt.x&&floor(b/T)===pt.y
 })
 if(!m){notify('Use Shift + clique nos pés de uma criatura de spawn.');return}
 m.until=time+m.p.seconds;notify(labels[m.k]+' reaparece em '+m.p.seconds+' s')
}
function spawnName(p){return labels[p.k]||(realm()?.z>0?'A definir · Harpia':'A definir')}
function spawnEditor(x,y,current=null){
 let d=current||(!spawnBrush.k&&realmId()==='olimpo'?{...spawnBrush,k:'gorgon1',radius:2}:spawnBrush)
 let choices=db.list.filter(o=>o.t===2&&(!realm()||realmPack(o)||o.k===d.k))
 openDialog(current?'Editar spawn':'Criar spawn','<form id="spawnForm" class="config">'+
 '<div class="spriteTitle"><canvas width="60" height="56" id="mobPic"></canvas><div><b id="mobLabel"></b><small>'+esc(mapName(active))+' · X '+x+'  Y '+y+'</small></div></div>'+
 '<label>Criatura<select id="mobSelect"><option value="">A definir · reservar ponto</option>'+choices.map(o=>'<option value="'+o.k+'">'+esc(o.n)+' · '+esc(o.pack)+'</option>').join('')+'</select></label>'+
 '<div class="fields triplet"><label>Quantidade<input id="mobCount" type="number" min="1" max="30" value="'+d.count+'" required></label><label>Raio em tiles<input id="mobRadius" type="number" min="0" max="15" value="'+d.radius+'" required></label><label>Respawn (s)<input id="mobTime" type="number" min="1" max="3600" value="'+d.seconds+'" required></label></div>'+
 '<small id="capacity"></small><div id="warning" role="alert" class="warn"></div><div class="formEnd">'+
 (current?'<button type="button" id="deleteSpawn" class="danger">Excluir</button>':'')+
 '<button type="button" id="abort">Cancelar</button><button class="primary">Salvar spawn</button></div></form>')
 let el=$('mobSelect');el.value=d.k
 const read=()=>({x,y,k:el.value,count:$('mobCount').valueAsNumber,radius:$('mobRadius').valueAsNumber,seconds:$('mobTime').valueAsNumber})
 function show(){
 let c=$('mobPic').getContext('2d'),s=read()
 c.clearRect(0,0,60,56);if(s.k)thumbnail(c,s.k)
 else{c.font='bold 26px DM';c.fillStyle='#ffcd75';c.fillText('?',24,37)}
 $('mobLabel').textContent=spawnName(s)
 let n=spawnCells({...s,radius:clamp(s.radius||0,0,15)}).length
 $('capacity').textContent=n+' tiles acessíveis no raio.'+(db.walks[s.k]?(s.radius?' A criatura se move dentro desse raio.':' Com raio zero, ela fica parada.'):s.k?' A contagem é por criatura.':' O ponto ficará vazio até você escolher uma criatura.')
 }
 el.onchange=$('mobRadius').oninput=show;show()
 $('abort').onclick=()=>dialog.close()
 if(current)$('deleteSpawn').onclick=()=>{let before=snapshot();map.spawns.splice(map.spawns.indexOf(current),1);remember(before);dialog.close();notify('Spawn removido')}
 $('spawnForm').onsubmit=e=>{
 e.preventDefault()
 let s=read()
 if(!clearTile(x,y)||map.objects.some(o=>o.x===x&&o.y===y&&portalLink(active,map,o))){$('warning').textContent='Escolha uma origem livre, fora do portal.';return}
 if(spawnCells(s).length<s.count){$('warning').textContent='Aumente o raio ou reduza a quantidade.';return}
 let prev=snapshot()
 if(current)map.spawns[map.spawns.indexOf(current)]=s
 else map.spawns.push(s)
 spawnBrush={...s};remember(prev);dialog.close();notify('Spawn salvo · '+s.count+' × '+spawnName(s))
 }
}
function spawnPanel(container){
 $('counter').textContent=map.spawns.length+(map.spawns.length===1?' ponto':' pontos')
 container.innerHTML='<div class="quick"><strong>Marcar spawn</strong><span>Use o pacote RPG para combate nas hunts. Na cidade, os spawns são visuais.</span><button id="importMob">'+icon('folder')+'Adicionar criatura</button></div><h4>Spawns deste andar</h4>'
 $('importMob').onclick=importCreature
 let list=document.createElement('div');list.className='doorList'
 if(!map.spawns.length)list.innerHTML='<p class="small">Nenhum ponto neste andar. Use “A definir” para reservar uma posição.</p>'
 for(let p of map.spawns){
 let b=document.createElement('button')
 b.className='linkRow';b.innerHTML='<canvas width="60" height="56"></canvas><span><b>'+p.count+' × '+esc(spawnName(p))+'</b><small>Raio '+p.radius+' · '+p.seconds+' s</small></span><em>'+pos(p.x,p.y)+'</em>'+icon('pencil')
 if(p.k)thumbnail(b.querySelector('canvas').getContext('2d'),p.k)
 b.onclick=()=>{focusMap(active,p.x,p.y);spawnEditor(p.x,p.y,p)}
 list.append(b)}
 container.append(list)
}
function spawnMarks(w,h){
 let target=pointer&&map.spawns.find(o=>o.x===pointer.x&&o.y===pointer.y)
 for(let p of map.spawns){
 let x=p.x*32-ox,y=p.y*32-oy
 if(x<-40||y<-40||x>w||y>h)continue
 if(p===target){
 ctx.fillStyle='#69ffe125';for(let [i,j]of spawnCells(p))ctx.fillRect(i*32-ox,j*32-oy,32,32)
 }
 ctx.fillStyle='#171628dc';ctx.fillRect(x+1,y+1,30,30)
 ctx.strokeStyle=p.k?'#60e7d0':'#ffca79';ctx.lineWidth=1;ctx.strokeRect(x+1.5,y+1.5,29,29)
 if(p.k){let [u,v,b,d,density=1]=atlas[p.k],r=Math.min(25/b,26/d);ctx.drawImage(cuts[p.k]||sheet,u,v,b*density,d*density,x+16-floor(b*r/2),y+28-floor(d*r),floor(b*r),floor(d*r))}
 else{ctx.fillStyle='#f9d38c';ctx.font='bold 17px DM';ctx.fillText('?',x+12,y+22)}
 ctx.fillStyle='#121823';ctx.fillRect(x+20,y+19,16,14);ctx.fillStyle='#88ffe5';ctx.font='bold 11px DM';ctx.fillText(p.count,x+22,y+30)
 }
}
async function addCreature(k,s){
 check(/^mob_[a-z0-9]{5,32}$/.test(k)&&s&&typeof s.name==='string'&&s.name.trim()&&s.name.length<=35&&typeof s.src==='string'&&s.src.startsWith('data:image/png;base64,'))
 let img=new Image();img.src=s.src;await img.decode()
 check(img.width>0&&img.width<=256&&img.height>0&&img.height<=256)
 let c=canvas(img.width,img.height);c.getContext('2d').drawImage(img,0,0)
 cuts[k]=c;atlas[k]=[0,0,c.width,c.height];labels[k]=s.name
 let o={k,n:s.name,group:'Sprites',t:2,pack:'Minhas criaturas',solid:false}
 db.list.push(o);entries[k]=o;creatureAssets[k]={name:s.name,src:s.src}
}
function importCreature(){
 openDialog('Adicionar criatura','<form id="spriteForm" class="config"><label>Sprite em PNG ou WebP<input type="file" id="spriteFile" accept="image/png,image/webp" required></label><small>Uma pose por arquivo. A transparência será mantida.</small><label>Nome da criatura<input required maxlength="35" id="spriteName" placeholder="Ex. Harpia"></label><label>Altura no mapa, em pixels<input id="spriteSize" type="number" min="8" max="256" value="32" required></label><div class="warn" id="warning"></div><div class="formEnd"><button id="abort" type="button">Cancelar</button><button class="primary">Adicionar</button></div></form>')
 $('abort').onclick=()=>dialog.close()
 $('spriteFile').onchange=()=>{if(!$('spriteName').value)$('spriteName').value=$('spriteFile').files[0]?.name.replace(/\.[^.]+$/,'').slice(0,35)||''}
 $('spriteForm').onsubmit=async e=>{
 e.preventDefault()
 let file=$('spriteFile').files[0],name=$('spriteName').value.trim(),h=+$('spriteSize').value
 try{
 check(name&&file&&['image/png','image/webp'].includes(file.type))
 let pic=await createImageBitmap(file),w=Math.max(1,round(pic.width*h/pic.height))
 if(w>256){$('warning').textContent='Reduza a altura. A largura máxima é de 256 pixels.';pic.close();return}
 let c=canvas(w,h),g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(pic,0,0,w,h);pic.close()
 let k='mob_'+uid();await addCreature(k,{name,src:c.toDataURL()})
 spawnBrush.k=k;storeState();dialog.close();openTab(5);notify('Clique no mapa para posicionar '+name)
 }catch{if($('warning'))$('warning').textContent='Confira o nome e o arquivo de imagem.'}
 }
}

let mirrored=false
const atPos=(o,p)=>o.x===p.x&&o.y===p.y
const isPortal=k=>portalIds.has(k)
function selectPiece(k,flip=false){
 selection=k;mirrored=!!flip
 if(db.walks[k]){spawnBrush={k,count:1,radius:2,seconds:30};setTool('spawn');return}
 setTool(isHouse(k)?'paint':isPortal(k)?'door':tool==='rect'?'rect':'paint')
}
function openTab(i){
 clearFilter();tab=i
 let chosen=[highlands()?25:active==='camp'?7:active==='legacy'?0:14,highlands()?'olColumn':active==='camp'?'pn_hut':'slab',active==='camp'?'pn_gob00':'spirit00','loot1',boneKey,null][i]
 if(realm())chosen=[highlands()?36:realm().z<-1?34:32,highlands()?'fly_Tree1_1':'curse_Rock_eyes_shadow1_1',realmId()==='olimpo'?'gorgon1':highlands()?'fly_Dragon_small':'irisStem','loot1',realm().down[2],null][i]
 if(isTown())chosen=[38,'ctBed','maskedOrc','loot1','skyArch',null][i]
 if(i===6)chosen='pvfx1'
 if(i===7)chosen='ctHouse0'
 if(!entry(chosen)&&i!==5)chosen=db.list.find(o=>o.t===i)?.k
 if(i===5){setTool('spawn')}
 else selectPiece(chosen)
 buildPalette();display.focus({preventScroll:true})
}
function flipItem(under){
 if(drawing)return
 let o=under&&pointer&&valid(pointer.x,pointer.y)&&objectAt(pointer)
 if(o){
 let before=snapshot();if(o.flip)delete o.flip;else o.flip=true
 if(selection===o.k)mirrored=!!o.flip
 remember(before);notify('Peça espelhada');info();return
 }
 if(typeof selection!=='string'||tool==='spawn'){notify('Selecione uma peça em Objetos ou aponte para ela.');return}
 mirrored=!mirrored;info();notify(mirrored?'Pincel espelhado':'Orientação original')
}
function paintPreview(g,k,x,y){
 if(isHouse(k)){draw(g,k,x+16,y+41,mirrored);return}
 if(entries[k]?.t===6){showAnimation(g,k,x+16,y+26,mirrored);return}
 if(db.bridges[k])drawBridge(g,k,x+16,y+16,mirrored)
 else if(typeof k==='string')draw(g,k,x+16,y+(entries[k]?.flat?32:26),mirrored)
 else g.drawImage(samples[k],x,y)
}
function bounds(stroke){
 let {start:a,end:b}=stroke
 return {l:Math.min(a.x,b.x),t:Math.min(a.y,b.y),r:Math.max(a.x,b.x),b:Math.max(a.y,b.y)}
}
function finishBox(){
 const {l,t,r,b}=bounds(drawing)
 if(typeof selection==='number'){
 for(let y=t;y<=b;y++)map.ground.fill(selection,idx(l,y),idx(r,y)+1)
 drawTerrain()
 }else{
 let items=new Map(map.objects.map(o=>[idx(o.x,o.y),o]))
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
 let k=idx(x,y);if(isPortal(items.get(k)?.k)||isHouse(items.get(k)?.k))continue
 items.set(k,{x,y,k:selection,...(mirrored?{flip:true}:{})})}
 map.objects=[...items.values()]
 }
}
function boxOverlay(){
 let {l,t,r,b}=bounds(drawing),a=l*32-ox,c=t*32-oy,w=(1+r-l)*32,h=(1+b-t)*32
 ctx.save();ctx.globalAlpha=.64
 if(typeof selection==='number'||atlas[selection][2]<=48&&atlas[selection][3]<=48){
 for(let x=l;x<=r;x++)for(let y=t;y<=b;y++){
 let u=x*32-ox,v=y*32-oy
 if(u>=-64&&v>=-64&&u<body.width+32&&v<body.height+48)paintPreview(ctx,selection,u,v)
 }
 }else paintPreview(ctx,selection,a,c)
 ctx.globalAlpha=1;ctx.fillStyle='#eacc6c33';ctx.fillRect(a,c,w,h)
 ctx.strokeStyle='#ffdb83';ctx.lineWidth=2;ctx.strokeRect(a+1,c+1,w-2,h-2)
 let u=clamp(a+w/2-32,0,body.width-64),v=clamp(c-19,0,body.height-18)
 ctx.fillStyle='#131721ed';ctx.fillRect(u,v,64,18);ctx.fillStyle='#ffdf8e';ctx.textAlign='center';ctx.font='bold 12px DM';ctx.fillText((r-l+1)+' × '+(b-t+1),u+32,v+13)
 ctx.restore()
}
function endEdit(cancel=false){
 if(!drawing)return
 let prev=drawing.before
 if(drawing.tool==='rect'){if(!cancel)finishBox()}
 else if(cancel){map=JSON.parse(prev);drawTerrain()}
 drawing=null
 if(!cancel)remember(prev)
 info()
}
function editAt(pt){
 let {x,y}=pt,stroke=drawing;if(!stroke)return
 let k=stroke.tool
 if(k==='rect'){stroke.end={x:clamp(x,0,W-1),y:clamp(y,0,H-1)};return}
 if(!valid(x,y))return
 let i=idx(x,y);if(stroke.seen.has(i))return;stroke.seen.add(i)
 if(k==='start'){
 drawing=null
 if(!clearTile(x,y)){notify('Escolha um piso livre.');return}
 person.x=x+.5;person.y=y+.5;person.dir=0;person.flip=false;lockedDoor=null;resumeGame(true);return
 }
 if(k==='spawn'){
 drawing=null
 let existing=map.spawns.find(s=>atPos(s,pt))
 if(!existing&&(!clearTile(x,y)||map.objects.some(o=>atPos(o,pt)&&portalLink(active,map,o)))){notify('Escolha um piso livre, fora de um portal.');return}
 spawnEditor(x,y,existing);return
 }
 if(k==='erase'){
 let j=map.spawns.findIndex(s=>atPos(s,pt))
 if(j!==-1){map.spawns.splice(j,1);return}
 }
 if(k==='paint'&&isHouse(selection)){if(stroke.seen.size===1)stampBuilding(x,y,selection);return}
 if(k==='paint'&&typeof selection==='number'){if(map.ground[i]!==selection){map.ground[i]=selection;redraw(x,y)}return}
 let o=objectAt(pt)
 if(k==='pick'){
 drawing=null;reveal(o?o.k:map.ground[i]);mirrored=!!o?.flip;info();return
 }
 if(k==='door'){
 drawing=null
 if(isPortal(o?.k)){doorDialog(o,true);return}
 if(!clearTile(x,y)||blockedFloor(map.ground[i])||map.objects.some(q=>atPos(q,pt))||map.spawns.some(s=>atPos(s,pt))){notify('Escolha um piso livre para o portal.');return}
 doorDialog({x,y,k:selection,flip:mirrored});return
 }
 if(k==='erase'&&o&&isHouse(o.k)){notify('Fachada removida. O piso e os móveis foram mantidos.')}
 if(k==='erase'&&o){map.objects.splice(map.objects.indexOf(o),1);return}
 if(k==='erase'){let id=isTown()?38:realm()?(highlands()?36:realm().z===-3?34:32):highlands()?25:active==='camp'?7:active==='legacy'?0:14;if(map.ground[i]!==id){map.ground[i]=id;redraw(x,y)}return}
 if(o&&atPos(o,pt)){
 if(isHouse(o.k)){notify('Mantenha a porta livre ou remova a fachada com X.');return}
 if(isPortal(o.k)){notify('Use Portais para editar a passagem.');return}
 map.objects.splice(map.objects.indexOf(o),1)}
 map.objects.push({k:selection,x,y,...(mirrored?{flip:true}:{})})
}

const $=s=>document.getElementById(s)
const icons={
 rect:'<rect x="3" y="4" width="18" height="16" rx="2" stroke-dasharray="4 3"/><path d="m7 13 5-5m-3 8 7-7m-2 7 3-3"/>',
 mirror:'<path d="M12 3v18M3 17l5-10v10H3zm18 0L16 7v10h5Z"/>',
 levels:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 upLevel:'<path d="M3 20h6v-6h6V8h6M4 10V3h7M4 3l6 6"/>',
 portal:'<path d="M3 21h18M5 21V10a7 7 0 0 1 14 0v11M8 20V10a4 4 0 0 1 8 0v10M12 8v6m-2-3h4"/>',
 spawn:'<ellipse cx="5" cy="10" rx="2" ry="2.5"/><ellipse cx="10" cy="6" rx="2" ry="2.5"/><ellipse cx="16" cy="6" rx="2" ry="2.5"/><ellipse cx="20" cy="11" rx="2" ry="2.5"/><path d="M6 18q7-13 13 0c1 6-5 2-7 2s-8 3-6-2Z"/>',
 
 maps:'<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15"/>',
 star:'<path d="m12 2 3 6.4 7 1-5 4.9 1.3 7-6.3-3.5-6.3 3.5 1.3-7-5-4.9 7-1Z"/>',
 wind:'<path d="M3 8h11c4.2 0 3-6-1-4-1 .4-1.5 1-1.5 1.5M2 12h17a2.6 2.6 0 1 0-2.5-3M4 16h10a2.5 2.5 0 1 1-2.5 3"/>',
 start:'<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 compass:'<circle cx="12" cy="12" r="9.5"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
 pencil:'<path d="M4 16 16 4c1.3-1.3 2.5-1.3 3.8 0s1.4 2.6.1 3.9L8 20l-5 1Zm9-9 4 4M4 16l4 4"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 0 1 6 0c0 2.7-3 2.2-3 5M12 17v.1"/>',
 full:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4"/>',out:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
 target:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M2 12h3m14 0h3M12 2v3m0 14v3"/>',
 mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 2v8M5 10h14"/><path d="M11 3C7 4 6 6 6 9h5Z" fill="currentColor" stroke="none"/>',
 grid:'<rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
 moon:'<path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/><path d="M16 3v5M13.5 5.5h5"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 more:'<path d="M5 12h14M12 5v14"/>',less:'<path d="M5 12h14"/>',x:'<path d="m6 6 12 12M6 18 18 6"/>',
 eraser:'<path d="m3 14 10-10q1.5-1.5 3 0l5 5q1 1 0 2L11 21H8l-5-5q-1-1 0-2Zm4-4 7 7m-3 4h10"/>',
 drop:'<path d="m4 16 10-10 4 4-10 10-5 1Zm7-10 7 7m-4-7 3-3q2-2 4 0t0 4l-3 3"/>',
 hand:'<path d="M8 12V5a1.5 1.5 0 0 1 3 0v6-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7c-3 0-5-1-7-4l-3-5q-1-3 2-2l3 3Z"/>',
 undo:'<path d="M4 5v6h6m-6 0c4-6 13-6 15 0 1.7 5-2 8-7 8H8"/>',
 redo:'<path d="M20 5v6h-6m6 0c-4-6-13-6-15 0-1.7 5 2 8 7 8h4"/>',
 brush:'<path d="M10 13 18 3q3-3 3 1l-8 12M4 17q1-5 6-4 5 3 0 7-4 2-8 0 2-1 2-3Z"/>',
 folder:'<path d="M3 18V5h7l2 3h8v3M2 20l3-9h17l-3 9Z"/>',
 reset:'<path d="M3 5v6h6M3 11a9 9 0 1 1 2 7"/>',
 photo:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="15" cy="8" r="1"/>',
 code:'<path d="m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16"/>',
 check:'<path d="m5 13 4 4L19 7"/>'
}
function icon(id){return '<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[id]+'</svg>'}
for(let f of document.querySelectorAll('[data-icon]')){f.insertAdjacentHTML('afterbegin',icon(f.dataset.icon));if(f.title)f.setAttribute('aria-label',f.title)}
const stage=$('stage'),display=$('map'),dc=display.getContext('2d',{alpha:false}),mc=$('mini').getContext('2d'),overview=canvas(192,144)
const ctx=dc
const header=$('zone'),dialog=$('dialog'),keys=new Set()
let cam={x:person.x,y:person.y-1.4},ox=0,oy=0,unit=2,levels=[.5,.75,1,1.5,2,2.5,3,4],zoom=4
let pan=null,drawing=null,pointer=null,way=[],mouseTarget=null,undo=[],redo=[],saved=true,selection=1,tab=0,tool='paint',oldGrid=false,timer,lastFrame=0,ready=false
function notify(msg){clearTimeout(timer);$('toast').textContent=msg;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2200)}
function lookAhead(){
 if(active==='ossuary'&&person.x>26&&person.x<44&&person.y>28&&person.y<42)return Math.min(3.28,body.height/103)
 if(active==='v2'||active==='legacy')return Math.min(2.05,body.height/120)
 return active==='inicial'?Math.min(2.48,body.height/155):highlands()?Math.min(2.76,body.height/136):Math.min(1.4,body.height/170)
}
function viewport(){let w=body.width,h=body.height
 if(!editor){cam.x=person.x;cam.y=person.y-lookAhead()}
 cam.x=clamp(cam.x,w/64,W-w/64);cam.y=clamp(cam.y,h/64,H-h/64)
 ox=w>=WW?floor((WW-w)/2):clamp(round(cam.x*T-w/2),0,WW-w)
 oy=h>=HH?floor((HH-h)/2):clamp(round(cam.y*T-h/2),0,HH-h)}
function defaultZoom(){if(['ossuary','v2','legacy'].includes(active))return innerHeight<600||innerWidth<520?2:innerHeight<745||innerWidth<915?3:4;if(isTown())return innerWidth<780||innerHeight<610?2:innerWidth<1420||innerHeight<900?3:4;if(highlands())return innerWidth<580?2:innerHeight<733||innerWidth<1130?3:4;return innerWidth>1740&&innerHeight>960?5:innerWidth<580?3:4}
function resize(){
 const box=stage.getBoundingClientRect();let w=Math.max(1,round(box.width)),h=Math.max(1,round(box.height));screenBox.width=w;screenBox.height=h
 const ratio=clamp(typeof devicePixelRatio==='number'?devicePixelRatio:1,1,2)
 display.width=round(w*ratio);display.height=round(h*ratio)
 dc.setTransform(display.width/w,0,0,display.height/h,0,0)
 unit=levels[zoom];body.width=Math.ceil(Math.min(WW,w/unit));body.height=Math.ceil(Math.min(HH,h/unit));dc.imageSmoothingEnabled=false
 $('zoom').textContent=Math.round(unit*100)+'%';$('more').disabled=zoom===levels.length-1;$('less').disabled=zoom===0;viewport()}
let marginX=()=>floor((screenBox.width-body.width*unit)/2),marginY=()=>floor((screenBox.height-body.height*unit)/2)
function changeZoom(n,e){let pt=e&&editor?worldAt(e):null;zoom=clamp(n,0,levels.length-1);resize()
 if(pt){let newPt=worldAt(e);cam.x+=(pt.wx-newPt.wx)/32;cam.y+=(pt.wy-newPt.wy)/32;viewport();pointer=worldAt(e)}}
function showXY(x,y){return '<span>X</span> '+String(x).padStart(2,'0')+' &nbsp;<span>Y</span> '+String(y).padStart(2,'0')}
function refreshMini(){minimap(overview.getContext('2d'))}
function drawMini(){
 let x=floor(person.x),y=floor(person.y),where=isTown()?townArea(x,y):realm()?realmArea(x,y):active==='ossuary'?(x>=27&&x<=43&&y>=28&&y<=41?'Catacumba · Z −1':y>31?'Galeria das Cinzas':y<17?'Câmara dos Vigias':'Cisternas · Z −1'):levelsData[active]?levelLabel():highlands()?olympusArea(x,y):active==='plain'?'Mapa livre':active==='camp'?(x<17?(y<21?'Cemitério Antigo':y>32?'Posto do Rio':'Margem Oeste'):x<22?'Rio das Brumas':y<14?'Ruínas do Norte':y>34?'Trilha do Sul':x>44?'Bosque do Xamã':y<19?'Estrada do Norte':y>30?'Portão do Sul':'Cabanas do clã'):y>=42?'Portão das Almas':x<23?(y<20?'Jardim dos Anjos':y<30?'Canal do Silêncio':'Ossuário'):x>41?(y<20?'Jazigo Real':y<30?'Ponte dos Ecos':'Pátio das Cinzas'):y<15?'Santuário do Norte':y>32?'Fonte das Almas':y>28?'Ponte das Almas':active==='legacy'?'Cemitério original':'Cemitério 2.0'
 if(header.textContent!==where)header.textContent=where
 if($('xy').dataset.tile!==String(idx(x,y))){$('xy').dataset.tile=idx(x,y);$('xy').innerHTML=showXY(x,y)}
 mc.drawImage(overview,0,0);mc.lineWidth=1;mc.strokeStyle='#fff3d790';mc.strokeRect(round(ox*3/T)+.5,round(oy*3/T)+.5,round(body.width*3/T)-1,round(body.height*3/T)-1)
 function dot(x,y,c,r){mc.beginPath();mc.arc(x*3,y*3,r,0,PI*2);mc.fillStyle=c;mc.fill();mc.strokeStyle='#291f27';mc.stroke()}
 if(mouseTarget)dot(mouseTarget.x,mouseTarget.y,'#ff9950',3)
 dot(person.x,person.y,'#fff4c3',4);mc.fillStyle='#fbbb56';mc.fillRect(round(person.x*3)-1,round(person.y*3)-1,2,2)
}
function walkable(x,y){return clearTile(floor(x),floor(y))}
function returnHome(){
 lockedDoor=null;let p=realm()?nearest(...realm().home):active==="ossuary"?nearest(35,37):nearest(startX,startY);if(!p){notify('Não há piso livre. Pinte uma área de relva.');return}
 person.x=p[0]+.5;person.y=p[1]+.5;lockedDoor=active+"_"+idx(p[0],p[1]);person.dir=0;person.flip=false;person.moving=false;person.walk=0;way=[];mouseTarget=null;cam.x=person.x;cam.y=person.y-lookAhead();viewport()
}
function nearest(x,y){let best=Infinity,point;for(let i=0;i<solid.length;i++){let a=i%W,b=floor(i/W),d=(a-x)**2+(b-y)**2;if(!solid[i]&&d<best){point=[a,b];best=d}}return point}
function route(x,y){
 way=[];mouseTarget=null
 if(!valid(x,y))return
 let doors=new Set(map.objects.filter(o=>portalLink(active,map,o)).map(o=>idx(o.x,o.y)))
 let a=floor(person.x),b=floor(person.y),source=idx(a,b),queue=[source],d=new Int16Array(W*H).fill(-1),best=source,r=Infinity;d[source]=source
 for(let n=0;n<queue.length;n++){let k=queue[n],u=k%W,v=floor(k/W),dist=(u-x)**2+(v-y)**2
 if(dist<r){best=k;r=dist}if(dist===0)break
 for(let [i,j] of [[u+1,v],[u-1,v],[u,v+1],[u,v-1],[u+1,v+1],[u-1,v-1],[u+1,v-1],[u-1,v+1]]){
 let next=idx(i,j);if(doors.has(next)&&next!==idx(x,y))continue;if(clearTile(i,j)&&d[next]<0&&clearTile(i,v)&&clearTile(u,j)){d[next]=k;queue.push(next)}}
 }
 if(best===source&&r>0){notify('Passagem bloqueada');return}
 if(r>5){notify('Sem acesso a esse ponto');return}
 for(let i=best;i!==source;i=d[i])way.unshift({x:i%W+.5,y:floor(i/W)+.5})
 if(way.length&&Math.hypot(person.x-a-.5,person.y-b-.5)>.27)way.unshift({x:a+.5,y:b+.5})
 mouseTarget=way.at(-1)||null
}
function advance(dt){
 if(dialog.open)return
 let test=(...input)=>input.some(k=>keys.has(k))?1:0
 let dx=test('d','arrowright')-test('a','arrowleft'),dy=test('s','arrowdown')-test('w','arrowup'),dist=Math.hypot(dx,dy)
 if(editor){if(dist){cam.x+=dx*dt*10/unit*2/dist;cam.y+=dy*dt*10/unit*2/dist;pointer=null}return}
 let speed=(keys.has('shift')?6.1:3.25)*dt
 if(dist){way=[];mouseTarget=null}
 else if(way.length){dx=way[0].x-person.x;dy=way[0].y-person.y;dist=Math.hypot(dx,dy);if(dist<=speed){speed=dist;way.shift();if(!way.length)mouseTarget=null}}
 person.moving=false;if(!dist)return
 dx/=dist;dy/=dist
 person.dir=Math.abs(dx)>Math.abs(dy)?1:dy>0?0:2;if(Math.abs(dx)>.0001)person.flip=dx<0
 let mx=dx*speed,my=dy*speed,oldX=person.x,oldY=person.y
 if(mx&&walkable(person.x+mx,person.y)){person.x+=mx;person.moving=true}
 if(my&&walkable(person.x,person.y+my)){person.y+=my;person.moving=true}
 if(person.moving)person.walk+=T*Math.hypot(person.x-oldX,person.y-oldY)
 else {way=[];mouseTarget=null}
}
function worldAt(e){let b=display.getBoundingClientRect(),wx=(e.clientX-b.left-marginX())/unit+ox,wy=(e.clientY-b.top-marginY())/unit+oy;return {x:floor(wx/T),y:floor(wy/T),wx,wy}}
function sync(){collisions();realmGuide();populationDirty=true;refreshMini();$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
function persist(){storeState()}
function update(){sync();persist()}
function switchMode(want){
 if(!want&&kitOpen){resumeGame();return}
 if(want===editor)return
 endEdit();keys.clear();pan=null;pointer=null;way=[];mouseTarget=null;person.moving=false
 if(!want){
  $('query').blur();collisions();if(!walkable(person.x,person.y)){let p=nearest(floor(person.x),floor(person.y))
  if(!p){notify('Adicione um piso livre para explorar.');return}
  person.x=p[0]+.5;person.y=p[1]+.5;notify('Personagem movido para o piso livre mais próximo.')}
  grid=oldGrid
 }else {oldGrid=grid;grid=true;cam.x=person.x;cam.y=person.y-lookAhead()}
 editor=want
 document.body.classList.toggle('edit',editor)
 for(let el of ['palette','tools','tip'])$(el).hidden=!editor
 for(let id of ['play','edit']){$(id).classList.toggle('on',(id==='edit')===editor);$(id).setAttribute('aria-pressed',(id==='edit')===editor)}
 $('grid').classList.toggle('on',grid);resize();setTool(tab===5?'spawn':isPortal(selection)?'door':'paint');sync();refreshFloor();if(editor)buildPalette()
}
function setTool(k){
 if(drawing)endEdit()
 if(k==='rect'&&(isHouse(selection)||isPortal(selection)||db.walks[selection]||tab===5)){notify('Escolha um piso ou objeto para preencher.');return}
 if(k==='paint')k=tab===5||db.walks[selection]?'spawn':isPortal(selection)?'door':'paint'
 tool=k
 for(let name of ['paint','rect','erase','pick','hand','start'])$(name).classList.toggle('on',name===k||name==='paint'&&['door','spawn'].includes(k))
 display.style.cursor=k==='hand'?'grab':'crosshair';info()
}
function info(){
 let label=({start:'Jogar daqui',hand:'Mover câmera',erase:'Apagar',pick:'Copiar tile',spawn:tab===2&&db.walks[selection]?'Spawn · '+labels[selection]:'Criar ou editar spawn',door:'Ligar portal'})[tool]||((tool==='rect'?'Área · ':'')+(typeof selection==='number'?grounds[selection]:labels[selection]))
 let note=pointer&&valid(pointer.x,pointer.y)?showXY(pointer.x,pointer.y):'64 × 48 tiles'
 $('tip').innerHTML='<b>'+esc(label)+(mirrored&&typeof selection==='string'&&tool!=='spawn'?' · espelhado':'')+'</b>'+note
 $('mirror').classList.toggle('on',mirrored)
 $('mirror').setAttribute('aria-pressed',String(mirrored))
}
function objectAt(pt){
 let {x,y,wx,wy}=pt,found=map.objects.find(o=>o.x===x&&o.y===y)
 if(found)return found
 for(let o of map.objects){if(isHouse(o.k))continue;if(db.bridges[o.k]){let [d,n]=db.bridges[o.k];if((d?x===o.x&&Math.abs(y-o.y)<=n>>1:y===o.y&&Math.abs(x-o.x)<=n>>1))found=o;continue}let [u,v,w,h,density=1]=atlas[o.k],dx=floor(wx-(o.x*T+16-floor(w/2))),dy=floor(wy-o.y*T-(entries[o.k]?.flat?32:26)+h)
 if(o.flip)dx=w-1-dx
 if(dx>=0&&dy>=0&&dx<w&&dy<h&&(cuts[o.k]?cuts[o.k].getContext('2d').getImageData(dx,dy,1,1).data[3]:atlasAlpha(u+dx*density,v+dy*density))&&(!found||found.y<o.y))found=o}
 return found
}
function markGrid(){grid=!grid;$('grid').classList.toggle('on',grid)}
function toggleDay(){day=!day;dayByMap.set(active,day);$('sun').innerHTML=icon(day?'sun':'moon');$('sun').classList.toggle('on',day);notify(day?'Luz do dia':'Anoitecer')}
function overlay(w,h){
 if(mouseTarget&&!editor){let x=round(mouseTarget.x*T-ox),y=round(mouseTarget.y*T-oy),r=9+round(Math.sin(time*5)*2)
 ctx.strokeStyle='#ffe1a0';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y,r,r*.57,0,0,PI*2);ctx.stroke()
 for(let i=0;i<way.length;i+=2){let {x,y}=way[i];ctx.fillStyle='#ffe4a690';ctx.fillRect(round(x*T-ox),round(y*T-oy),2,2)}}
 if(editor){
 for(let o of map.objects)if(portalIds.has(o.k)&&tab===4){
 let x=o.x*32-ox,y=o.y*32-oy
 ctx.strokeStyle=portalLink(active,map,o)?'#7df4de':'#ffd27a';ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,30,30)}
 if(tab===5||tool==='erase'||tool==='spawn')spawnMarks(w,h)
 }
 if(editor&&drawing?.tool==='rect')boxOverlay()
 else if(editor&&pointer&&!pan&&valid(pointer.x,pointer.y)){
 let x=pointer.x*T-ox,y=pointer.y*T-oy;ctx.globalAlpha=.67
 if(['paint','rect','door'].includes(tool))paintPreview(ctx,selection,x,y)
 ctx.globalAlpha=1;ctx.fillStyle=tool==='erase'?'#df414643':'#fff3a823';ctx.fillRect(x,y,T,T);ctx.strokeStyle=tool==='erase'?'#ff9a89':'#ffdc89';ctx.strokeRect(x+.5,y+.5,31,31)
 }
}
function renderViewport(){
 let {width:w,height:h}=body,a=marginX(),b=marginY()
 dc.fillStyle='#11111d';dc.fillRect(0,0,screenBox.width,screenBox.height)
 // Apply zoom before drawing each layer. All layers share the same depth order.
 dc.save()
 dc.translate(a,b);dc.scale(unit,unit)
 dc.beginPath();dc.rect(0,0,w,h);dc.clip()
 render(dc,ox,oy,w,h);overlay(w,h)
 dc.restore()
 if(grid){
 dc.fillStyle=editor?'#fff5d331':'#f1dfbf2b'
 for(let i=32-(ox+32)%32-32;i<w;i+=32)if(i>=0)dc.fillRect(round(a+i*unit),b,1,h*unit)
 for(let j=32-(oy+32)%32-32;j<h;j+=32)if(j>=0)dc.fillRect(a,round(b+j*unit),w*unit,1)
 }
}
function frame(now){
 if(!kitOpen)return
 let elapsed=now-lastFrame;if(elapsed<(person.moving||keys.size||way.length||pan||drawing?13:31)){frameTicket=requestAnimationFrame(frame);return}
 let dt=Math.min(elapsed*.001,.40);lastFrame=now;time+=dt
 let steps=Math.ceil(dt/.035)
 for(let i=0;i<steps;i++){advance(dt/steps);if(!editor&&person.moving)updatePortal();stepPatrol(dt/steps)}
 viewport()
 renderViewport();if(!editor)drawMini();else if(header.textContent!=='Editor de mapas')header.textContent='Editor de mapas';updatePortal();if(time-flash<.59){dc.fillStyle="rgba(209,161,255,"+(.8*(1-(time-flash)/.59)**2)+")";dc.fillRect(0,0,screenBox.width,screenBox.height)}
 frameTicket=requestAnimationFrame(frame)
}
function openDialog(title,bodyText){
 keys.clear();$('dialogTitle').textContent=title;$('content').innerHTML=bodyText
 if(!dialog.open)dialog.showModal()
}
function help(){
 let pairs=editor?[['Mover câmera','WASD ou Espaço + arrastar'],['Pintar e apagar','B e X'],['Preencher retângulo','Q e arrastar'],['Espelhar item ou pincel','R'],['Cancelar pintura','Esc'],['Copiar tile','I'],['Jogar daqui','P e clique no piso'],['Desfazer e refazer','Ctrl + Z e Ctrl + Y']]:[['Andar','WASD ou setas'],['Correr','Segure Shift'],['Traçar rota','Clique no chão ou minimapa'],['Voltar ao início','R'],['Simular respawn','Shift + clique na criatura']]
 if(isTown()&&!editor)pairs.push(['Guia de locais','C'],['Mostrar interiores','T'])
 pairs.push(['Meus mapas','M'],['Névoa e vagalumes','N e V'],['Voltar ao jogo','F2 ou E'],['Grade e luz','G e L'],['Zoom','Roda do mouse ou + e −'])
 openDialog('Controles','<p>'+(editor?'Arraste com Q para preencher uma área. Pressione R sobre um objeto para virá-lo, ou fora dele para espelhar o pincel. Na aba Portais, clique no chão para ligar uma hunt ou criar um subsolo. Em Spawns, clique para configurar cada grupo.':['v2','legacy','ossuary'].includes(active)?'Clique no portal roxo do mausoléu ou use Descer no minimapa. O Cavaleiro sem Cabeça patrulha a sala da catacumba no Z −1. A caveira roxa leva de volta ao portal de entrada e a verde leva ao Pátio das Cinzas. Use Shift + clique nos pés da criatura para testar o retorno em 60 s.':isTown()?'Clique numa fachada para entrar ou abra o guia de destinos. No editor, coloque casas pela porta da frente e escolha móveis em Objetos. As criaturas dos Arredores usam as animações de movimento.':'No Olimpo, as górgonas patrulham o raio de cada spawn. Entre no tile de um portal para viajar. Para voltar, saia do tile e entre de novo. Use Shift + clique nos pés de uma criatura de spawn para testar seu retorno.')+'</p>'+pairs.map(([a,b])=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>').join('')+'<p>'+(editor?'Exporte o projeto em JSON para abrir em outro navegador.':'Em Efeitos, ajuste a água, a névoa e os vagalumes. Os mapas e as alterações ficam neste navegador.')+'</p><p class="muted">Arte de <a target="_blank" rel="noopener" href="https://craftpix.net/file-licenses/">CraftPix</a> · Flying Islands, Cursed Land, Undead, Bridges, Undead Loot e Górgonas. Personagem · Full Knight. Catacumba · Headless Horseman, Undead, Ruins e Pixel Art Top Down. Cidade · Houses Pack, Resurrected RPG, Pixel Art Top Down, Ruined Temple, Bushes, Ruins, Seabed e PVFX Foundry Thirteen. Biblioteca de uso privado.</p>')
}
function tilesetImage(){
 
 let base=db.baseHeight+32,out=canvas(2048,base+192),g=out.getContext('2d')
 g.drawImage(sheet,0,0,2048,db.baseHeight,0,32,2048,db.baseHeight)
 let keys=[...Array.from({length:17},(_,i)=>'dusk_dead_Grave_shadow1_'+(i+1)),'cross','crucifix','tomb','broken','slab','grave','marker']
 keys.forEach((k,i)=>{let [u,v,w,h]=atlas[k];g.drawImage(sheet,u,v,w,h,(i%8)*32+floor((32-w)/2),base+floor(i/8)*64+62-h,w,h)})
 let [u,v,w,h]=atlas.cryptSeal;g.drawImage(sheet,u,v,w,h,288,base,w,h)
 for(let j=1;j<4;j++){
   let [sx,sy,sw,sh]=atlas['pn_pot'+j];g.drawImage(sheet,sx,sy,sw,sh,544+64*(j-1),base,sw,sh)
 }
 for(let i=0;i<grounds.length;i++)g.drawImage(samples[i],i*32,0)
 return out
}
function saveBlob(name,blob){let link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)}
function savePNG(name,c){c.toBlob(b=>{if(b)saveBlob(name,b);else notify('Não foi possível criar o PNG.')},'image/png')}
function exportsMenu(){
 let arr=[['code','Projeto em JSON','Todos os mapas, portais, criaturas e pontos de spawn.'],['photo','Mapa em PNG','Cenário completo de 2048 × 1536 px.'],['grid','Tileset em PNG','Biblioteca base na grade de 32 px, sem os recortes.'],['out','Jogo completo em HTML','Jogo, VFX, sons e editor com as alterações de todos os andares.']]
 openDialog('Exportar',arr.map(([ico,a,b],i)=>'<button class="choice" id="out'+i+'">'+icon(ico)+'<span>'+a+'<small>'+b+'</small></span></button>').join(''))
 $('out0').onclick=()=>{saveBlob(fileName()+'.json',new Blob([JSON.stringify(project())],{type:'application/json'}));dialog.close()}
 $('out1').onclick=()=>{dialog.close();let full=canvas(WW,HH);render(full.getContext('2d'),0,0,WW,HH,true);savePNG('Mapa-'+fileName()+'.png',full)}
 $('out2').onclick=()=>{dialog.close();let out=tilesetImage();savePNG('Tileset-'+fileName()+'.png',out)}
 $('out3').onclick=()=>{dialog.close()
 parent.RPMaps.exportAll(project())}
}
function resetDialog(){openDialog('Restaurar mapa','<p>Restaurar a versão inicial de '+esc(mapName(active))+'? Você pode desfazer essa alteração durante a sessão.</p><div id="resetChoices"><button id="cancel">Cancelar</button><button class="primary" id="ok">Restaurar</button></div>')
 $('cancel').onclick=()=>dialog.close()
 $('ok').onclick=()=>{let prev=snapshot();map=scene();drawTerrain();remember(prev);returnHome();dialog.close();notify('Mapa restaurado')}}
async function full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Abra o HTML no navegador e pressione F11 para usar a tela cheia.')}}
// Lê só o ponto clicado. Guardar o atlas aberto ocupava cerca de 100 MB de memória.
let alphaProbe
function atlasAlpha(x,y){
 alphaProbe||=canvas(1,1).getContext('2d',{willReadFrequently:true})
 alphaProbe.clearRect(0,0,1,1);alphaProbe.drawImage(sheet,x,y,1,1,0,0,1,1)
 return alphaProbe.getImageData(0,0,1,1).data[3]
}
// Atmospheric settings have a separate preference from the level.
let effectDefaults=defaultFx(active)
let lastFx={...effectDefaults},warpTarget=null,flash=-10
function applyEffects(next){
 if(next&&(next.dark===1||next.dark===0))fx.dark=next.dark
 $('deepWater').classList.toggle('on',!!fx.dark);$('clearWater').classList.toggle('on',!fx.dark)
 if(next)for(let kind of ['mist','flies'])if(Number.isFinite(next[kind]))fx[kind]=clamp(round(next[kind]),0,100)
 for(let kind of ['mist','flies']){
  $(kind).value=fx[kind];$(kind+'Out').textContent=fx[kind]+'%'
  $(kind).style.setProperty('--level',fx[kind]+'%')
  if(fx[kind]>0)lastFx[kind]=fx[kind]
 }
}
function rememberEffects(){storeState()}
function switchEffect(key){fx[key]=fx[key]?0:lastFx[key];applyEffects();rememberEffects();notify((key==='mist'?'Névoa ':'Vagalumes ')+(fx[key]?fx[key]+'%':key==='mist'?'desligada':'desligados'))}
function showEffects(show){
 $('effectsBox').hidden=!show;$('effects').classList.toggle('on',show)
 $('effects').setAttribute('aria-expanded',String(show))
}
function bindEffects(){
 function tint(n){fx.dark=n;applyEffects();drawTerrain();collectSamples();refreshMini();if(editor)buildPalette();rememberEffects()}
 $('deepWater').onclick=()=>tint(1);$('clearWater').onclick=()=>tint(0)
 $('effects').onclick=()=>showEffects($('effectsBox').hidden)
 $('fxClose').onclick=()=>showEffects(false)
 $('fxReset').onclick=()=>{applyEffects(effectDefaults);tint(fx.dark)}
 for(let k of ['mist','flies']){
  $(k).oninput=()=>{fx[k]=Number($(k).value);applyEffects()}
  $(k).onchange=rememberEffects
 }
 document.addEventListener('pointerdown',e=>{if(!$('effectsBox').hidden&&!e.target.closest('#effectsBox,#effects'))showEffects(false)})
 $('crossPortal').onclick=()=>travel()
}
function bind(){
 bindEffects()
 window.addEventListener('resize',resize)
 let commands={play:()=>switchMode(false),edit:()=>switchMode(true),grid:markGrid,sun:toggleDay,more:()=>changeZoom(zoom+1),less:()=>changeZoom(zoom-1),zoom:()=>changeZoom(defaultZoom()),center:returnHome,full,help,export:exportsMenu,close:()=>dialog.close(),undo:()=>changeHistory(undo,redo),redo:()=>changeHistory(redo,undo),reset:resetDialog,load:()=>$('file').click()}
 for(let [id,fn] of Object.entries(commands))$(id).onclick=fn
 for(let id of ['paint','rect','erase','hand','pick','start'])$(id).onclick=()=>setTool(id)
 $('routes').onclick=()=>isTown()?streetGuide():showRoutes()
 $('mirror').onclick=()=>flipItem(false)
 $('floorMenu').onchange=e=>{changeMap(e.target.value);e.target.blur()}
 $('upLevel').onclick=()=>{let parent=floorData(active).parent;if(parent)changeMap(parent)}
 $('downLevel').onclick=()=>newLevel(true)
 ;[...$('tabs').children].forEach((el,i)=>el.onclick=()=>openTab(i))
 dialog.addEventListener('click',e=>{if(e.target===dialog){let b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}})
 $('file').onchange=async e=>{
 let f=e.target.files[0];if(!f)return
 try{await importLevel(f)}catch{notify('Arquivo inválido. Use um JSON deste editor.')}e.target.value=''
 }
 display.addEventListener('wheel',e=>{e.preventDefault();if(e.deltaY)changeZoom(zoom+(e.deltaY<0?1:-1),e)},{passive:false})
 display.oncontextmenu=e=>e.preventDefault()
 display.onpointerdown=e=>{
 if(!e.isPrimary||!ready)return
 e.preventDefault();display.focus({preventScroll:true});pointer=worldAt(e);display.setPointerCapture(e.pointerId)
 if(!editor){if(e.button===0){
 if(e.shiftKey){testRespawn(pointer);return}
 let building=map.objects.find(o=>insideHouse(o,pointer.x,pointer.y)&&!exposed(o))
 if(building){route(building.x,building.y-1);return}
 let gate=objectAt(pointer)
 if(gate&&portalLink(active,map,gate))route(gate.x,gate.y)
 else route(pointer.x,pointer.y)
 }return}
 if(e.button===1||tool==='hand'||keys.has(' ')){pan={cx:e.clientX,cy:e.clientY,x:(ox+body.width/2)/32,y:(oy+body.height/2)/32};display.style.cursor='grabbing';return}
 if(!valid(pointer.x,pointer.y))return
 drawing={start:pointer,end:pointer,before:snapshot(),seen:new Set(),tool:e.button===2?'erase':tool};editAt(pointer);info()
 }
 display.onpointermove=e=>{if(!editor||!e.isPrimary)return
 let prev=pointer;pointer=worldAt(e)
 if(pan){cam.x=pan.x+(pan.cx-e.clientX)/(unit*32);cam.y=pan.y+(pan.cy-e.clientY)/(unit*32);viewport()}
 else if(drawing?.tool==='rect'){editAt(pointer)}
 else if(drawing){
 let n=prev?Math.max(Math.abs(pointer.x-prev.x),Math.abs(pointer.y-prev.y)):0
 for(let j=1;j<n;j++){let x=round(prev.x+(pointer.x-prev.x)*j/n),y=round(prev.y+(pointer.y-prev.y)*j/n);editAt({x,y,wx:x*32+16,wy:y*32+16})}
 editAt(pointer)
 }
 info()
 }
 display.onpointerleave=()=>{if(!drawing&&!pan){pointer=null;if(editor)info()}}
 function end(e){if(e&&!e.isPrimary)return;if(e&&drawing?.tool==='rect')editAt(worldAt(e));endEdit(e?.type==='pointercancel'||!e&&drawing?.tool==='rect');pan=null;display.style.cursor=tool==='hand'?'grab':'crosshair';if(e&&e.pointerType==='touch')pointer=null}
 display.onpointerup=display.onpointercancel=end
 $('mini').onpointerdown=e=>{let b=$('mini').getBoundingClientRect();route(floor((e.clientX-b.left)/b.width*W),floor((e.clientY-b.top)/b.height*H))}
 window.addEventListener('blur',()=>{keys.clear();end()})
 window.addEventListener('keydown',e=>{
 let k=e.key.toLowerCase()
 if(dialog.open)return
 if(e.target===$('query')||e.target.tagName==='SELECT'||e.target.tagName==='INPUT'&&e.target.type!=='range'){if(k==='escape'||k==='enter')e.target.blur();return}
 if(k==='escape'&&drawing){endEdit(true);return}
 if(k==='escape'&&!$('effectsBox').hidden){showEffects(false);return}
 if(e.target.type==='range'&&k.startsWith('arrow'))return
 if(!e.repeat&&k===' '&&warpTarget&&!editor){e.preventDefault();travel();return}
 if(e.ctrlKey||e.metaKey){if(editor&&['z','y'].includes(k)){e.preventDefault();if(k==='y'||e.shiftKey)commands.redo();else commands.undo()}return}
 if(e.altKey)return
 let move=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift'].includes(k)
 if(move){if(k!=='shift')e.preventDefault();keys.add(k);return}
 if(e.repeat)return
 if(k==='m')mapMenu()
 if(k==='t'&&!editor&&map.objects.some(o=>isHouse(o.k)))toggleHomes()
 if(k==='c'&&!editor&&isTown())streetGuide()
 if(k==='e')switchMode(!editor)
 if(k==='escape'){if(editor)switchMode(false);way=[];mouseTarget=null}
 if(k==='g')markGrid()
 if(k==='l')toggleDay()
 if(k==='n')switchEffect('mist')
 if(k==='v')switchEffect('flies')
 if(k==='f')full()
 if(k==='r'){e.preventDefault();editor?flipItem(true):returnHome()}
 if(k==='+'||k==='=')changeZoom(zoom+1)
 if(k==='-')changeZoom(zoom-1)
 if(k==='?')help()
 if(editor&&['b','q','x','i','h','p'].includes(k))setTool(({q:'rect',b:'paint',x:'erase',i:'pick',h:'hand',p:'start'})[k])
 })
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
}
// Interface entre o editor de tiles e o mundo do RPG. A simulação pertence ao jogo.
let kitOpen=false,gamePass=false,frameTicket=0;
const dayByMap=new Map();
function addCombatCatalog(){
  for(const {id,name} of parent.RPMaps.units()){
    const k='rpg_'+id, n=name, item={k,n,group:'Criaturas de combate',pack:'RPG',t:2,solid:false};
    const pic=canvas(54,52);
    cuts[k]=pic;atlas[k]=[0,0,54,52];labels[k]=n;entries[k]=item;db.list.unshift(item);
  }
}
function combatIcons(){
  for(const {id} of parent.RPMaps.units()){
    const pic=cuts['rpg_'+id];if(pic)parent.RPMaps.icon(id,pic.getContext('2d'));
  }
}
function dataForPlay(){
 let levels=[]
 for(const id of Object.keys(def)){
   const layout=getLevel(id),mask=makeSolid(layout,id),doors=[],homes=[],fires=[];
   for(const o of layout.objects){
     const l=portalLink(id,layout,o);
     if(l&&Object.hasOwn(def,l.id)&&!mask[idx(o.x,o.y)])doors.push([o.x,o.y,l.id,l.x,l.y]);
     if(isHouse(o.k)&&id==='inicial')homes.push({id:o.k,x:o.x,y:o.y,shop:!!entries[o.k].shop,flip:!!o.flip,name:labels[o.k]});
     if(o.k==='pn_fire0')fires.push([o.x,o.y])
   }
   const p=realm(id)?.home|| (id==='ossuary'?[35,37]:id==='esgotos'?[32,17]:id==='harpias'?[14,38]:id==='coroa'?[32,40]:id==='atrio'?[32,25]:id==='estatuas'?[32,37]:id==='templo'?[51,14]:id==='labirinto'?[11,37]:[32,24]);
   levels.push({key:id,name:mapName(id),floor:floorTag(id),point:[...p],mask,doors,homes,fires,ground:layout.ground,spawns:layout.spawns})
 }
 return levels
}
function loadScene(id){
 if(id!==active)activate(id)
 if(dayByMap.has(id))day=dayByMap.get(id)
}
// Leitura no tamanho original dos tiles. O movimento e as VFX continuam a cada frame.
const scenery=canvas(1,1),layer=scenery.getContext('2d',{alpha:false})
let cameraCache=null,interior=null
function playScene(g,id,x,y,w,h,playerX,playerY,now,mini=false,openHome=null){
 loadScene(id)
 person.x=playerX/32;person.y=playerY/32;
 const dt=clamp(now-time,0,.1);time=now;
 gamePass=true;interior=openHome
 g.save()
 try{
  if(mini){render(g,x,y,w,h,true);return}
  stepPatrol(dt)
  const old=cameraCache
  if(!old||old.interior!==interior||old.id!==id||now<old.t||now-old.t>=(parent.rpCenaIntervalo||.065)||x<old.x||y<old.y||x+w>old.x+scenery.width||y+h>old.y+scenery.height||Math.abs(playerX-old.px)>16||Math.abs(playerY-old.py)>16){
    const sx=floor(x)-32,sy=floor(y)-32,sw=Math.ceil(w)+66,sh=Math.ceil(h)+66;
    if(scenery.width!==sw||scenery.height!==sh){scenery.width=sw;scenery.height=sh}
    layer.save()
    try{layer.fillStyle='#121a24';layer.fillRect(0,0,sw,sh);render(layer,sx,sy,sw,sh,false)}finally{layer.restore()}
    cameraCache={id,interior,x:sx,y:sy,px:playerX,py:playerY,t:now}
  }
  g.imageSmoothingEnabled=false;
  g.drawImage(scenery,cameraCache.x-x,cameraCache.y-y)
 }finally{gamePass=false;g.restore()}
}
function editGame(id,x,y){
 loadScene(id);combatIcons();
 person.x=x+.5;person.y=y+.5;
 kitOpen=true;keys.clear();pointer=pan=drawing=null;way=[];mouseTarget=null
 switchMode(true);resize();focusMap(id,x,y);
 header.textContent='Editor de mapas'
 lastFrame=0;cancelAnimationFrame(frameTicket);frameTicket=requestAnimationFrame(frame)
}
function resumeGame(choosePosition=false){
 if(!kitOpen||dialog.open)return
 endEdit();keys.clear();showEffects(false);
 let levels=dataForPlay(),dest=choosePosition?{key:active,x:floor(person.x),y:floor(person.y)}:null
 let reason=parent.RPMaps.check(levels,dest)
 if(reason){notify(reason);return}
 dayByMap.set(active,day);storeState()
 cameraCache=null;kitOpen=false;cancelAnimationFrame(frameTicket);
 editor=false;document.body.classList.remove('edit')
 for(let id of ['palette','tools','tip'])$(id).hidden=true
 grid=oldGrid;pan=drawing=pointer=null
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 parent.RPMaps.resume(levels,dest,saved)
}
function mountKit(){
 $('play').innerHTML=icon('compass')+'<span>Voltar ao jogo</span> <kbd>F2</kbd>';
 $('play').title='Aplicar ao jogo e voltar ao personagem (F2)';
 $('play').setAttribute('aria-label','Aplicar e voltar ao jogo (F2)');
 $('play').onclick=()=>resumeGame()
 $('start').title='Jogar daqui · P e clique no chão'
 $('start').setAttribute('aria-label',$('start').title)
 window.addEventListener('keydown',e=>{
   if(e.key==='F2'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&!dialog.open)resumeGame()}
 },true)
 window.addEventListener('error',e=>parent.RPMaps.problem(e.message))
 parent.RPMaps.connect({editGame,playScene,dataForPlay,decor:draw,copas:(id,ox,oy,w,h,atores,px,py)=>{const v=id==='bosque'&&BV.ok?BV:id==='inicial'&&CN.ok?CN.vento:null;return v&&active===id?v.copas(ox,oy,w,h,atores,px,py,day?null:'rgba(37,29,86,.13)'):[]}})
}

async function init(){
 await sheet.decode();await BV.pronto;await CN.pronto;await ES.pronto;await SM.pronto;await CE.pronto;await RU.pronto;atmosphere()
 let savedClips=new Set([...(seed?.cuts||[]),...readJSON(stateKey+'-cuts',[])])
 for(let [k,a]of Object.entries(loadedWorld.creatures||{}))try{await addCreature(k,a)}catch{}
 for(let k of savedClips)try{await register(k)}catch{}
 zoom=defaultZoom();bind();bindLibrary();activate(active);resize()
 if(!walkable(person.x,person.y)){if(nearest(startX,startY))returnHome();else switchMode(true)}
 ready=true;$('loading').hidden=true;mountKit()
}
init().catch(e=>{parent.RPMaps.fail(e);$('loading').textContent='Não foi possível abrir o mapa. Recarregue a página.';console.error(e)})

