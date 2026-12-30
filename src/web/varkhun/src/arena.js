const ctx=screen.getContext('2d',{alpha:false})
const layer=document.createElement('canvas')
layer.width=544;layer.height=354
const skyCtx=layer.getContext('2d'),imgs={}
let g=ctx,cleanView=false,stageClock=-1
const gold='#f8ce7a',cream='#fff2ce',bone='#e1e1ec',mint='#7fffd9',red='#ff785b'
const X=x=>13+x*42.8,Y=y=>490+y*59
const fmt=n=>Math.round(n).toLocaleString('pt-BR')
const time=s=>[Math.floor(s/60),Math.floor(s%60)].map(n=>('0'+n).slice(-2)).join(':')
function labels(s,x,y,size,c=cream,align='center',family='Jersey'){
 g.font=size+'px '+family+',sans-serif';g.textAlign=align;g.textBaseline='middle'
 g.fillStyle='#07050f';g.fillText(s,x+1,y+1.6);g.fillStyle=c;g.fillText(s,x,y)
}
function rect(x,y,w,h,c,l=1){g.strokeStyle=c;g.lineWidth=l;g.strokeRect(x+l/2,y+l/2,w-l,h-l)}
function plate(x,y,w,h,edge='#946237'){
 g.fillStyle=g.createPattern(imgs.leather,'repeat');g.fillRect(x,y,w,h)
 box(x+1,y+1,w-2,h-2,'#08061682');rect(x,y,w,h,'#100c16',2);rect(x+2,y+2,w-4,h-4,edge)
 for(const xx of [x+3,x+w-4])for(const yy of [y+3,y+h-4])gem(xx,yy,1,gold)
}
function bar(x,y,w,h,p,c,background='#09091a'){
 box(x-1,y-1,w+2,h+2,'#090611');box(x,y,w,h,background)
 box(x,y,w*clamp(p,0,1),h,c)
 if(h>=4){box(x,y,w*clamp(p,0,1),1,'#ffffff6e');box(x,y+h-1,w,1,'#00000054')}
}
function oval(x,y,rx,ry,c,stroke,width=1){
 g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau)
 if(c){g.fillStyle=c;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
const project=([x,y])=>[270+(x-272)*1.36,77+(y+48)*1.36]
const portraits=new Map()
function background(){
 if(Math.floor(anim*30)!==stageClock){
  stageClock=Math.floor(anim*30)
  g=skyCtx;g.imageSmoothingEnabled=false
  g.save();g.translate(0,48);boss();g.restore()
  g=ctx
 }
 g.drawImage(layer,73,0,398,204,0,77,540,278)
 g.drawImage(imgs.scene,0,204,544,150,0,419,540,204)
 g.drawImage(imgs.scene,0,221,544,133,0,623,540,180)
 box(0,430,540,373,game.eclipse?'#420b2c25':'#0b123121')
 const fade=g.createLinearGradient(0,72,0,110)
 fade.addColorStop(0,'#080615ed');fade.addColorStop(1,'#08061500')
 g.fillStyle=fade;g.fillRect(0,77,540,33)
}
function rune(x,y,r,c,fill){
 oval(x,y,r,r*1.12,fill,c,2)
 oval(x,y,r-5,r*1.12-6,null,c+'98',1.5)
 for(let i=0;i<6;i++){
  const a=i*pi/3+anim
  gem(x+r*Math.cos(a),y+r*1.12*Math.sin(a),4,c)
 }
}
function zones(t){
 const s=game.skill,q=game.t%25
 g.save();g.beginPath();g.rect(0,429,540,374);g.clip()
 if(s==='salvo'){
  for(const m of t.marks){
   const x=X(m.x),y=Y(m.y)
   oval(x,y,71,98,'#f62d479d','#ff756a',3)
   oval(x,y,71*S(3,5.25,q),98*S(3,5.25,q),'#ff945859','#ffd18f',2)
   gem(x,y,9,gold)
  }
 }else if(s==='breath'||s==='echo'){
  for(let j=0;j<6;j++){
   if(!dangerous(t,{x:2*j+1}))continue
   const x=X(2*j)
   box(x,428,86,375,'#ff2e4b92');rect(x,429,86,374,'#ff8066',2)
   for(let l=0;l<10;l++){
    const y=427+(l*37+anim*42)%370
    line(x+31,y,x+43,y+9,'#ffbd99',3);line(x+43,y+9,x+55,y,'#ffbd99',3)
   }
  }
 }else if(s==='anchor'||s==='wave'||game.seq===6){
  if(s==='wave')box(0,428,540,375,'#b70c399e')
  for(let j=0;j<2;j++){
   const a=X(pad(j*5).x),b=Y(3.72),col=t.locked?gold:mint
   rune(a,b,83,col,t.locked?'#c78f2465':'#06675fdf')
   if(!j&&!t.locked){
    oval(a,b+51,21,9,'#106e66',cream,2)
    gem(a,b+51,4,gold)
   }
  }
 }
 g.restore()
}
function actor(t,p){
 const x=round(X(p.x)),y=round(Y(p.y)),me=p.i===0
 const sheet=window.RPFull.kits[p.skin],pose=keyOf(p),clip=sheet.anims[pose]
 const attack=p.attack||p.cast,run=p.walking
 const u=p.down?clamp((4-p.down)/.88,0,.999):p.hurt?1-p.hurt/.34:run?((p.steps||0)/2)%1:attack?1-attack/.46:((anim+.22*p.i)*(sheet.fps?.idle||8)/clip.n)%1
 const idx=clip.marcos&&attack&&!run?clip.marcos.findIndex(n=>n>u):Math.floor(u*clip.n)
 const n=clamp(idx,0,clip.n-1),z=sheet.scale*1.32
 oval(x,y,me?24:20,me?8:6,'#08071696',me?gold:null,2)
 if(p.down){
  labels('+'+Math.ceil(p.down)+'s',x,y-18,22,cream)
  if(p.down<2.4)return
  g.globalAlpha=clamp(p.down-2.4,0,1)
 }
 RPFull.draw(g,p.skin,pose,n,x,y,z,(p.face<0)!==!!sheet.mirror,portraits.get(p.skin+'/'+pose))
 g.globalAlpha=1
 if(p.down)return
 let h=Math.max(me?465:449,y-(p.job==='dwarf'?52:p.job==='mage'?74:64))
 bar(x-18,h,36,4,p.hp/p.gear.max,p.hp<350?'#ff634f':me?'#a5ff77':'#50e2bf','#642536')
 if(me){
  let v=h-32+Math.sin(anim*4)*2
  for(let i=0;i<8;i++)box(x-7+i,v+i,15-i*2,1,gold)
 }
 const nick=p.name.length>12?p.name.slice(0,11)+'…':p.name
 labels(nick,x,h-10,me?19:16,me?gold:'#e5faff')
}
function keyOf(p){
 const a=RPFull.kits[p.skin].anims
 if(p.down)return 'death'
 if(game.dying||game.mode==='result')return 'idle'
 if(p.hurt)return 'hurt'
 if(p.walking)return a.walk?'walk':'run'
 if(p.cast&&p.job==='clerig')return 'heal'
 if(p.attack||p.cast)return a.attack?'attack':'attack1'
 return 'idle'
}
function beast(m){
 let s=m.hurt?'hurt':m.attack?'attack':m.walking?'walk':'idle'
 const clip=asset.clips[m.kind][s]||asset.clips[m.kind].idle
 const f=s==='attack'?Math.floor((1-m.attack/.43)*clip.quadros.length):Math.floor(anim*clip.fps)
 let n=clip.quadros[f%clip.quadros.length],x=round(X(m.x)),y=round(Y(m.y))
 oval(x,y,21,6,'#09092097')
 g.save();g.translate(x,y);g.scale(m.face===1?-1:1,1)
 g.drawImage(imgs[m.kind],n*96,clip.linha*96,96,96,-46,-80,92,92);g.restore()
 bar(x-15,y-50,30,4,m.hp/m.max,red)
}
function effects(t){
 const m=motion(),[x,y]=project([m.x,m.y+5]),q=game.t%25
 for(const e of game.fx){
  const u=e.age/e.duration,a=X(e.x),b=Y(e.y)
  if(e.kind==='bolt'){
   const bx=x+(e.index-4)*10,by=y+42,col=classes[e.job][2],big=e.power
   for(let j=0;j<7;j++){
    const p=Math.max(0,u-j*.017)
    gem(mix(a,bx,p),mix(b-37,by,p)-20*Math.sin(p*pi),Math.max(1,(big?6:3)-j),!j?cream:col)
   }
   if(u>.75)vfx(big?'nova':'clash-sparks',bx,by,(u-.75)/.25,big?.65:.46)
  }else if(e.kind==='heal'){box(a-2,b-48-u*33,5,17,mint);box(a-8,b-42-u*33,17,5,mint)}else vfx(e.kind,a,b-(e.kind==='soul'?u*65:8),u,(e.size||.8)*1.45)
 }
 if(game.mode!=='play')return
 if(game.skill==='salvo')for(let [j,pos] of t.marks.entries()){
  const k=4.07+.22*(j%2),u=S(k,5.25,q)
  if(!u)continue
  const [bx,by]=project(motion(k).crowns[j%2])
  for(let l=8;l>=0;l--){
   const v=Math.max(0,u-l*.016),xx=mix(bx,X(pos.x),v),yy=mix(by,Y(pos.y),v)-95*Math.sin(pi*v)
   gem(xx,yy,13-l,l>3?'#e85d49':'#fbae50')
   if(!l){gem(xx,yy,7,'#fffec6');light(xx,yy,42,'#ff6432',.76)}
  }
 }
 if((q>=8.68&&q<9.12)||(game.echoFired&&q>=10.18&&q<10.62)){
  for(let j=1;j<12;j+=2)if(dangerous(t,{x:j},q>10?'echo':'breath')){
   const end=X(j)
   line(x,y,end,760,'#da136ab0',15)
   fissure(x,y,end,760,anim,j,'#ff697f',6)
   fissure(x,y,end,760,anim,j,'#fff7db',2)
  }
 }
 if(game.skill==='anchor'){
  for(let j=0;j<2;j++){
   const a=X(pad(j*5).x),b=Y(3.72),col=t.locked?gold:mint
   if(t.hold>0){
    const [xx,yy]=project(m.crowns[j]),u=(anim*1.4+j*.24)%1
    line(a,b,xx,yy,col+'54',2);gem(mix(a,xx,u),mix(b,yy,u),5,col)
   }
   plate(a-36,470,72,36)
   labels(t.locked?'Ativo':counts(t)[j]+'/5',a,485,22,col)
   bar(a-30,498,60,3,t.hold/.6,col)
  }
 }
}
const instructions={
 front:['Ofensiva','Ataque Varkhun'],
 salvo:['Chuva de ruínas','Saia dos círculos'],
 breath:['Olho da ruptura','Fuja das faixas vermelhas'],
 echo:['Eco do eclipse','Troque de faixa'],
 wave:['Colapso','Vá para o selo esquerdo'],
 rest:['Retomada','Volte à linha de frente'],
 anchor:['Selos gêmeos','Cinco em cada selo'],
 open:['Núcleo exposto','Avance para atacar']
}
function ranking(){
 const rows=rank(),best=Math.max(1,rows[0].damage)
 plate(272,317,268,112,'#af8148')
 labels('DANO POR GUILDA',406,333,17,gold)
 for(const [i,t] of rows.entries()){
  let y=357+26*i,col=t.id?'#f0e8dc':mint
  if(!t.id)box(278,y-13,256,24,'#076e613b')
  labels((i+1)+'º',286,y,18,i===0?gold:bone,'left')
  const label=t.name.length>12?t.name.slice(0,11)+'…':t.name
  labels(label,311,y,20,col,'left')
  labels(fmt(t.damage)+' dano',528,y,19,col,'right')
  bar(312,y+9,213,2,t.damage/best,t.id?'#957c66':mint)
 }
}
function header(){
 const s=game.skill,t=game.teams[0]
 plate(0,0,540,80)
 labels('GvG',21,27,27,gold,'left')
 labels('Varkhun',270,27,45,cream,'center','Jacquard')
 labels(time(Math.ceil(LIMIT-game.t)),520,28,25,cream,'right')
 const r=game.hp/BOSS_HP,col=game.eclipse?'#ff5b67':'#49e7d6'
 rect(25,53,490,16,'#c39451',2);bar(27,55,486,12,r,col,'#23152d')
 for(let j=1;j<10;j++)box(27+j*48.6,55,1,12,'#21182c9c')
 for(let x of [25,515]){gem(x,61,9,gold);gem(x,61,5,col)}
 box(242,52,56,18,'#080820ef');labels(Math.ceil(r*100)+'%',270,61,18,cream)
 plate(0,350,272,79,'#886341')
 let [title,tip]=instructions[s]
 const critical=['breath','wave','echo','salvo'].includes(s)
 if(game.seq===6)[title,tip]=['Convergência','Selo esquerdo • 5 aliados']
 if(s==='anchor'&&t.locked)[title,tip]=['Selos ativos','Prepare o ataque duplo']
 if(s==='open'&&t.locked)tip='Dano em dobro!'
 if(game.mode==='count')[title,tip]=['Prepare-se','A batalha vai começar']
 if(game.dying)[title,tip]=['Vitória','Varkhun caiu']
 const end=SEGMENTS[game.seq+1]?.[0]||25,rem=end-game.t%25
 labels(title+(critical&&!game.dying?'  '+rem.toFixed(1).replace('.',',')+'s':''),136,372,24,critical?red:gold)
 labels(tip,136,399,20,cream)
 bar(14,417,244,4,rem/(end-SEGMENTS[game.seq][0]),critical?red:gold)
 ranking()
 if(game.mode==='count'){
  plate(123,685,294,90)
  labels('Guerra de Guildas',270,710,32,cream,'center','Jacquard')
  labels(Math.ceil(game.count),270,747,39,gold)
 }
 if(game.eclipse&&game.t-game.changed<1.36){
  labels('Eclipse',270,303,40,'#ffce87','center','Jacquard')
 }
}
function globe(x,y,i,r,c,hue){
 oval(x,y,44,44,'#090814')
 g.save()
 g.beginPath();g.arc(x,y,39,0,tau);g.clip()
 const grad=g.createLinearGradient(x-30,y-30,x+15,y+44)
 grad.addColorStop(0,c);grad.addColorStop(1,hue)
 g.fillStyle=grad;g.fillRect(x-42,y+40-80*r,84,80*r)
 oval(x-15,y-22,12,4,'#ffffff42')
 g.restore()
 g.drawImage(imgs[i],x-50,y-50,100,100)
 labels(Math.ceil(r*100)+'%',x,y+2,24,cream)
}
function hud(){
 const t=game.teams[0],p=t.heroes[0]
 plate(0,802,540,158)
 labels(p.name+'   •   '+classes[p.job][0]+'   •   Nv. 100',270,824,23,cream)
 globe(60,881,'health',p.hp/p.gear.max,'#ff695c','#8d0d2a')
 globe(480,881,'mana',p.mp/100,'#51e0ff','#2e2595')
 const slots=[[p.ability,'Q',classes[p.job][1]],[p.dash,'Shift','Esquiva'],[p.drink,'H','Poção']]
 for(let [i,[cd,k,s]] of slots.entries()){
  let x=171+i*99
  plate(x-30,842,60,58,gold)
  if(!i&&imgs.glyph)g.drawImage(imgs.glyph,x-23,848,46,46)
  else if(i===1){
   for(let j=0;j<2;j++){line(x-15+j*14,858,x-3+j*14,871,mint,5);line(x-15+j*14,884,x-3+j*14,871,mint,5)}
  }else{
   box(x-6,853,12,11,'#d5bc86');box(x-12,864,24,20,'#c32a49');box(x-9,866,5,13,'#ff9482')
   box(x-14,871,28,6,cream);box(x-3,861,6,27,cream)
  }
  if(cd){box(x-26,846,52,50,'#090718d9');labels(cd.toFixed(1).replace('.',','),x,870,23,cream)}
  labels(k,x,899,18,gold);labels(s,x,918,17,bone)
 }
 const tag=t.until>Date.now()?'   •   +10%':''
 labels(t.name+'   •   '+living(t).length+'/10 vivos'+tag,270,942,19,mint)
}
function victory(){
 const t=game.winner
 box(0,0,540,960,'#06061aca')
 for(let i=0;i<105;i++)gem(i*67%535+8*Math.sin(i+anim),925*(1-(anim*.24+i*.287)%1),i%3+1,i%3?gold:t.color)
 plate(31,264,478,410,gold);rect(38,271,464,396,'#684627')
 labels(game.timeout?'FIM DA DISPUTA':'VARKHUN DERROTADO',270,305,23,gold)
 labels('Guilda '+t.name+' venceu!',270,352,Math.min(44,Math.floor(820/(t.name.length+12))),t.color,'center','Jacquard')
 for(const [i,a] of rank().entries()){
  const y=413+40*i
  labels((i+1)+'º  '+a.name,75,y,23,a.id?cream:mint,'left')
  labels(fmt(a.damage)+' dano',464,y,22,cream,'right')
 }
 line(64,525,475,525,'#966940',2)
 labels('Bênção da Ruptura',270,559,32,gold)
 labels('+10% de dano   •   +10% de defesa',270,595,26,mint)
 labels(storageOK?'48 horas nesta prévia':'Nesta sessão',270,634,22,cream)
}
function draw(){
 ctx.setTransform(2,0,0,2,0,0);g=ctx;g.imageSmoothingEnabled=false
 const t=game.teams[0]
 background()
 if(game.mode==='play')zones(t)
 const visible=[...t.heroes,...(game.dying?[]:t.creeps)].sort((a,b)=>a.y-b.y)
 for(const p of visible)p.kind?beast(p):actor(t,p)
 effects(t);header();hud()
 if(game.mode==='result')victory()
}
