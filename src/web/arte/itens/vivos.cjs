'use strict'
// Node + ImageMagick. Rode "node arte/itens/vivos.cjs" em src/web ao trocar a arte.
// A animação é da interface. Nenhum atributo ou configuração de combate é escrito.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const web=path.join(__dirname,'../..')
const read=name=>fs.readFileSync(path.join(web,name),'utf8')
const source=read('armory.js'),css=read('armory.css')
const sheet=JSON.parse(source.match(/const sheet=(\{.+?\}),anims=/)[1])
const {entries,sets}=JSON.parse(source.split('\n')[1].split('=').slice(1).join('=').replace(/;$/,''))
const frames=32,rows=48,W=32*frames,tau=2*Math.PI
const convert=(args,input)=>execFileSync('convert',args,{input,maxBuffer:32*1024*1024})
const rgba=data=>convert(['webp:-','-depth','8','rgba:-'],Buffer.from(data,'base64'))
const atlas=rgba(source.match(/base\.src='data:image\/webp;base64,([^']+)/)[1])
const gems=rgba(css.match(/\.kt-icon\.kt-gema\s*\{\s*background-image:url\(data:image\/webp;base64,([\w+/=]+)/)[1])
const cut=(pixels,cols,col,row)=>{
 const image=Buffer.alloc(4096)
 for(let y=0;y<32;y++){
  const start=((row*32+y)*cols+col)*128
  pixels.copy(image,128*y,start,start+128)
 }
 return image
}
// Quadros já usados em combate, do PVFX Foundry (CC0). Preserve a cadência de q,
// sem ler o pacote completo ou usar um filtro de interpolação no navegador.
const pvfx=read('pvfx-art.js')
function fx(name){
 const line=pvfx.split('\n').find(s=>s.startsWith('"'+name+'":'))
 const meta=key=>JSON.parse(line.match(new RegExp('\\b'+key+':(.*?),(?:[a-z]+):'))[1])
 const w=meta('w'),h=meta('h'),xy=meta('xy'),q=meta('q')
 const src=rgba(line.match(/base64,([\w+/=]+)/)[1]),width=Math.max(...xy.map(p=>p[0]))+w
 return {w,h,seq:q.slice(0,-1).map(f=>{
  const [x,y]=xy[f],pixels=[]
  for(let b=0;b<h;b++)for(let a=0;a<w;a++){
   const j=((b+y)*width+x+a)*4
   if(src[j+3]>48)pixels.push([a,b,[src[j],src[j+1],src[j+2]],src[j+3]/255])
  }
  return pixels
 })}
}
const aura=fx('arc-poco'),fire=fx('pyro-arde'),electric=fx('vk-faisca')
const ramp={
 sombra:['190e28','52217f','ac56f9','e4b1ff'],raio:['19296a','2763c9','42ceff','dfffff'],
 fogo:['791d1c','e0400c','ff9624','fff49c'],gelo:['27448d','478eda','6ae2ff','e7ffff'],
 luz:['633720','ca7423','ffcd53','fff9c6'],natureza:['164037','189456','78de62','e7ffb2'],
 veneno:['233914','56991d','b8ed39','f9ffbe'],metal:['452c37','988399','e8c8a0','fffbeb'],
 joia:['292045','8f7cba','c2eaff','ffffff']
}
const rgb=s=>[0,2,4].map(n=>parseInt(s.slice(n,n+2),16))
for(const k of Object.keys(ramp))ramp[k]=ramp[k].map(rgb)
const white=[255,255,255],ink=[16,10,24]
const kind=i=>{
 const id=i.id
 if(i.gem||['ring','neck','ear','wrist'].includes(i.slot)||/rubi-de|esmeralda-real|safira-da|perola-da|cristais-do/.test(id))return 'joia'
 if(/trovao-de-skaldheim|^arma-guarda-real-de-eldravya$|relampago/.test(id))return 'raio'
 if(i.element&&ramp[i.element.toLowerCase()])return i.element.toLowerCase()
 if(/ossario|lua-velada|cripta|morvane|abismo|rupturas|eclipse|oni$|arquimago|sepulcral|esquecidos/.test(id))return 'sombra'
 if(/caldeira|forja|cinzas|ferreiro|incendiario|brasa|azgarath|draconico/.test(id))return 'fogo'
 if(/geada|inverno|glacial|luar|jarl|caelgard|magistrado/.test(id))return 'gelo'
 if(/sylvaren|jade|ryukuzan/.test(id))return 'natureza'
 if(/juramento|guarda-real|aurora|solmere|celeste|campeao|anjo|sacerdotisa/.test(id))return 'luz'
 return 'metal'
}
const inside=(x,y)=>x>=0&&x<32&&y>=0&&y<32
const at=(x,y)=>(y*32+x)*4
const clamp=t=>Math.max(0,Math.min(1,t))
const peak=(x,w)=>clamp(1-Math.abs(x)/w)
const neighbors=[[1,0],[-1,0],[0,1],[0,-1]]
const rnd=(n,m)=>((Math.imul(n^0x345fde81,73244475)>>>8)%m)
// Traços individuais, opacos e de um pixel. Paleta curta com oclusão escura.
function finish(src,id){
 const pic=Buffer.from(src)
 function stamp(x,y,lines,colors){
  const pal=Object.fromEntries(Object.entries(colors).map(([k,v])=>[k,rgb(v)]))
  lines.split('/').forEach((row,j)=>[...row].forEach((ch,i)=>{
   if(pal[ch])pic.set([...pal[ch],255],at(x+i,y+j))
  }))
 }
 const trim={k:'160e1e',s:'45253b',b:'9f5424',o:'f7a52c',g:'ffdb72',h:'ffface',a:'2870be',c:'63e0ff',w:'eaffff',p:'6c31b3',v:'cd86ff'}
 if(id==='arma-guarda-real-de-eldravya'){
  stamp(14,4,'..h./.hg./.cw./.cw./.cw./.cw./.cw./.ca./.ca./.ca./.ca./.ca./.ca./.ga./.ob.',trim)
  stamp(7,17,'k.......g.......k/khk....gho....kgk/.kgok.kgcgk.kobk./..kgogbcwcbgobk../...ksobacabsbk.../....kkkgogkkk..../.......kbk.......',trim)
  stamp(13,27,'..g../.gcg./koabk/.kbk./..k..',trim)
 }
 if(id==='olho-do-ossario'){
  stamp(2,7,'..p...p./.pvk.pvk/..k...k.',trim)
  stamp(11,13,'....gk/..kgo./.kgob./kgob../.bk...',trim)
  stamp(24,26,'....gk/...gok/..gob./.gob../.bk...',trim)
 }
 if(id==='bastao-das-rupturas'){
  stamp(21,0,'.....kk..../....kvpk.../...kvhvpk../..kvhhvppk./.kkpvvppkk./.ogkpppko../.kbokpko.../..kgobgk.../...kpk.....',trim)
  stamp(2,24,'....kgk/...kgok/..kgo../.kvgk../kvhpk../kppk.../.kk....',trim)
 }
 if(id==='talho-de-brasa'||id==='arma-campeao-de-eldravya'){
  const flame=id==='talho-de-brasa'
  stamp(5,5,'..o./.gho/..kg/.ob.',trim)
  stamp(7,7,'......g/.....go/....go./...go../..go.../.go..../go.....',trim)
  stamp(15,14,'....c/..ca./.cw../.a.../c....',{...trim,a:flame?'b4281e':'b15b1a',c:flame?'ff6e13':'ffdb51'})
 }
 if(id==='arma-trovao-de-skaldheim'){
  stamp(18,4,'...kk../..kgok./.kgcwok/.kobak./.kkok../..k....',trim)
  stamp(5,24,'....kgk/...kgok/..kgok./..obk../.kbk...',trim)
 }
 return pic
}


// A linha começa na empunhadura e termina na extremidade. Nas demais peças o
// reflexo usa a própria máscara e as facetas mais claras da imagem.
const pathById={
 'olho-do-ossario':[28,28,7,7],'bastao-das-rupturas':[4,28,26,4],
 'arma-guarda-real-de-eldravya':[15,21,15,2],'arma-trovao-de-skaldheim':[7,27,21,7],
 'lua-de-kuro':[10,22,28,3],'ceifa-das-almas':[10,29,25,5],
 'arma-arquimago-de-arka':[4,28,21,9],'arma-adepto-de-arka':[4,28,23,9],
 'bastao-de-azgarath':[4,28,27,4],'arma-incendiario-de-arka':[5,27,22,9],
 'arma-acolito-das-cinzas':[5,27,22,9],'arma-senhor-das-cinzas':[16,26,16,8],
 'arma-crepusculo-de-sylvaren':[11,21,25,6],'talho-de-brasa':[9,10,24,26],
 'martelo-do-ocaso':[26,27,10,10],'gemeas-de-cinza':[10,26,19,7],
 'arma-forja-viva-de-thrundar':[10,26,19,7],'arma-mestre-ferreiro-de-thrundar':[26,26,9,9],
 'fio-da-geada':[16,20,16,2],'arma-campeao-de-eldravya':[9,10,25,26]
}
function draw(i,raw,seed){
 const src=finish(raw,i.id),rank=i.rank,mode=kind(i),pal=ramp[mode],myth=rank===5
 const high=rank>=4,weapon=i.slot==='weapon',power=myth?1:high ? .88 : rank===3 ? .62 : .44
 const mask=(x,y)=>inside(x,y)&&src[at(x,y)+3]>90
 const pixels=[]
 for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(mask(x,y)){
  const n=at(x,y),v=(src[n]*3+src[n+1]*5+src[n+2]*2)/2550
  pixels.push({x,y,n,v,edge:neighbors.some(([a,b])=>!mask(x+a,y+b))})
 }
 assert(pixels.length,i.id)
 const facets=pixels.filter(p=>p.v>.36&&!p.edge).sort((a,b)=>b.v-a.v)
 const brightest=facets[0]||pixels[0]
 const gem=mode==='joia',primary=facets.find(p=>p.y>2&&p.y<27&&p.x>2&&p.x<28)||brightest
 const second=facets.find(p=>Math.hypot(p.x-primary.x,p.y-primary.y)>7)||primary
 const [ax,ay,bx,by]=pathById[i.id]||[15,26,primary.x,primary.y]
 const len=Math.hypot(bx-ax,by-ay)||1,nx=(ay-by)/len,ny=(bx-ax)/len
 const axis=(u,r=0)=>[ax+(bx-ax)*u+r*nx,ay+(by-ay)*u+r*ny]
 return f=>{
  const dst=Buffer.alloc(4096),t=f/frames,phase=t*tau,beat=.5-.5*Math.cos(phase)
  function dot(x,y,c,a=1){
   x=Math.round(x);y=Math.round(y);a=clamp(a)
   if(!inside(x,y)||a<.028)return
   a=Math.round(a*12)/12
   if(!a)return
   const k=at(x,y),b=dst[k+3]/255*(1-a),op=a+b
   for(let j=0;j<3;j++)dst[k+j]=Math.round((dst[k+j]*b+c[j]*a)/op)
   dst[k+3]=Math.round(255*op)
  }
  function line(p,q,c,a){
   const dx=q[0]-p[0],dy=q[1]-p[1],n=Math.max(1,Math.round(Math.max(Math.abs(dx),Math.abs(dy))))
   for(let k=1;k<=n;k++)dot(p[0]+dx*k/n,p[1]+dy*k/n,c,a)
  }
  function spark(x,y,k,color=pal[3],size=3){
   if(k<.08)return
   for(const [u,v] of neighbors)for(let j=1;j<=size;j++){
    const n=clamp((k*(size+1)-j)*.86)
    dot(x+j*u,y+j*v,j===1?color:pal[2],n)
   }
   dot(x,y,white,k*1.5)
  }
  function overlay(img,x,y,scale,n,alpha){
   const frame=img.seq[Math.floor(n)%img.seq.length]
   for(const [u,v,c,a] of frame)dot(x+(u-img.w/2)*scale,y+(v-img.h/2)*scale,c,a*alpha)
  }
  if(mode==='sombra'&&weapon)overlay(aura,bx,by,.30,t*aura.seq.length,.36*power)
  if(mode==='fogo'&&weapon){
   const blade=i.id==='talho-de-brasa'
   const [x,y]=blade?axis(.74,-5):axis(.8)
   overlay(fire,x,y-(blade?6:4),blade ? .35 : .29,t*fire.seq.length*2,.97*power)
  }
  if(mode==='raio'&&weapon)overlay(electric,bx,by,.4,t*electric.seq.length*2,.83*power)
  // As duas fitas mudam de plano ao redor da haste. A névoa recebe uma
  // contraluz violeta, com um núcleo escuro e uma cauda que se desfaz.
  function smoke(front){
   for(let band=0;band<2;band++){
    let prev
    for(let j=0;j<29;j++){
     const u=(f/32+band*.5-j/75+1)%1,angle=u*tau*1.8-phase*3+band*Math.PI
     const r=(3.5+Math.sin(phase+u*5))*Math.sin(angle),k=(1-j/29)**.7*power*Math.sin(u*Math.PI)**.45
     const p=axis(u,r)
     if((Math.cos(angle)>0)===front&&k>.05){
      if(prev&&Math.hypot(p[0]-prev[0],p[1]-prev[1])<3)line(prev,p,ink,k)
      dot(p[0]-1,p[1],pal[1],.9*k);dot(...p,ink,k*1.4)
      dot(p[0]+1,p[1]-.5,pal[2],.96*k)
      if(j<5)dot(p[0]+1,p[1]-1,pal[3],k)
     }
     prev=p
    }
   }
  }
  if(mode==='sombra'&&weapon)smoke(false)
  const travel=gem?primary.x+primary.y*.46:16
  const scan=travel+(f-13)*1.86
  for(const {x,y,n,v,edge} of pixels){
   // Folha transparente. A arte original continua intacta sob a animação.
   // Limpa só o que ficou atrás da peça e grava seus detalhes permanentes.
   if(src.readUInt32BE(n)!==raw.readUInt32BE(n))src.copy(dst,n,n,n+4)
   else dst.writeUInt32BE(0,n)
   const d=x+y*.46-scan
   if(v<.067)continue
   if(gem||!weapon||!['sombra','raio','fogo'].includes(mode)){
    const k=(gem?1:power*.94)*clamp((v-.055)*3.1)
    const shine=peak(d,1.65),soft=peak(d,4.4),echo=peak(d+4,1.1)
    dot(x,y,pal[2],k*(soft*.38+echo*.27))
    dot(x,y,white,k*(gem ? .92 : .74)*shine)
   }
   if(!gem&&mode!=='metal'){
    const relief=neighbors.some(([a,b])=>!mask(x+a,y+b)||src[at(x+a,y+b)]<src[n]*.5)
    if(relief&&v>.22)dot(x,y,pal[2],power*(.16+.2*beat)*peak(Math.sin(.7*x+.2*y+phase),.38))
    if(edge&&v>.11)dot(x,y,pal[1],power*.35)
   }
  }
  if(mode==='sombra'&&weapon){
   smoke(true)
   for(let j=0;j<4;j++){
    const u=(t+j/4)%1,h=bx+Math.sin(j*3+u*4)*(3+u*5)+Math.cos(j*5)*2
    dot(h,by+3-10*u,pal[1],.95*Math.sin(u*Math.PI))
    dot(h+1,by+2-10*u,pal[2],.8*Math.sin(u*Math.PI))
   }
   if(i.id==='olho-do-ossario'){
    for(let x of [3,7]){dot(x,8,pal[2],.6+beat*.4);dot(x+1,8,pal[3],beat);dot(x+1,7,pal[1],beat)}
   }else spark(bx,by,.28+.62*beat)
  }else if(mode==='raio'&&weapon){
   // O raio segue a lâmina e volta pela outra borda.
   for(let pass=0;pass<2;pass++){
    const b=f-(pass?17:2),sign=pass?-1:1
    if(b<0||b>11)continue
    const q=Math.min(1,(b+1)/6),tail=Math.max(0,(b-5)/6)
    let prev
    for(let j=0;j<=16;j++){
     const u=j/16,k=clamp((q-u)*7+.6)*clamp((u-tail)*5+.5)
     const jitter=rnd(j*709+Math.floor(b/2)*15587+pass*101,5)-2
     const r=sign*(2.7+jitter+(j===6||j===10?2:0))*Math.sin(Math.PI*u)**.56
     const p=axis(u,r)
     if(prev&&k>0){
      for(let z of [-1,1])line([prev[0]+z,prev[1]],[p[0]+z,p[1]],pal[1],k*.91)
      line(prev,p,j%4===1?pal[2]:pal[3],k)
      if(j===6||j===12){
       const branch=axis(u+.08,r+sign*3),end=axis(u+.19,r+sign*4)
       line(p,branch,pal[2],k);line(branch,end,pal[2],k*.7)
      }
     }
     prev=p
    }
    spark(...axis(q),.89*peak(b-5,6),pal[2],2)
   }
  }else if(mode==='fogo'&&weapon){
   for(let j=0;j<6;j++){
    const u=(t*2+j/6)%1,offset=i.id==='talho-de-brasa'?-5:0
    const [x,y]=axis(.36+.61*rnd(seed+j*348,101)/100,offset+Math.sin(phase*2+j)*3)
    const k=Math.sin(Math.PI*u)*power
    dot(x,y-u*10,pal[1],k);dot(x+.5,y-u*10-1,pal[2],k)
   }
   for(const {x,y,v} of pixels)if(v>.26){
    const a=.48*Math.sin((x+y)*.32+phase)**6
    dot(x,y,pal[2],a);if(v>.58)dot(x,y,pal[3],a)
   }
  }else{
   spark(primary.x,primary.y,peak(f-13,5)*(high||gem ? .98 : .75),pal[3],gem||myth?3:2)
   if(myth||gem&&rank>=3)spark(second.x,second.y,.88*peak(f-24,4),pal[3],2)
   // Flocos de gelo nas bordas da arma. A posição vem das duas facetas do metal.
   if(weapon&&mode==='gelo'){
    for(let j=0;j<2;j++){
     const u=(t+.5*j)%1,c=j?second:primary,x=c.x+(c.x<16?5:-5)+Math.sin(u*tau)*1.3,y=c.y-4+10*u
     const a=Math.sin(u*Math.PI)**3*power
     spark(x,y,a,pal[3],2)
     dot(x,y+2,pal[2],a*.7);dot(x,y-2,pal[2],a*.7)
    }
   }
   if(!['metal','joia'].includes(mode)){
    for(let j=0;j<(weapon?5:3);j++){
     const u=(t+j*.35)%1,point=facets[rnd(seed+j*131,Math.max(1,facets.length))]||primary
     const x=point.x+(point.x<16?-1:1)*(2+u*2)+Math.sin(j+u*6),y=point.y+3-8*u
     const k=Math.sin(u*Math.PI)*power
     if(mode==='gelo'||mode==='luz')spark(x,y,k*.87,pal[3],1)
     else{dot(x,y,pal[2],k);dot(x-1,y+1,pal[1],k*.7)}
    }
   }
  }
  return dst
 }
}


// Há aliases de espólio, de conjunto e de Eco. O mesmo desenho ocupa uma única
// linha, inclusive depois da forja ou da aplicação de uma marca individual.
const list=new Map()
for(const i of [...entries,...sets]){
 const [x,y]=sheet[i.id],cell=y*12+x
 if(list.has(cell))continue
 const rank=i.rank??i.rarity
 if(rank>=3||i.source&&i.slot||kind(i)==='joia')list.set(cell,{...i,rank})
}
const idx=Array(1+Math.max(...list.keys())).fill(-1)
let page=0,block=[]
function flush(){
 if(!block.length)return
 const bytes=Buffer.concat(block),name='vivos-'+String.fromCharCode(97+page)+'.webp'
 const data=convert(['-size',W+'x'+block.length*32,'-depth','8','rgba:-','-define','webp:lossless=true','-define','webp:method=5','webp:-'],bytes)
 fs.writeFileSync(path.join(__dirname,name),data)
 console.log(name,block.length,data.length)
 page++;block=[]
}
function add(item,image,n){
 const art=draw(item,image,n)
 const row=Buffer.alloc(32*4*W)
 for(let k=0;k<frames;k++){
  const cell=art(k)
  for(let j=0;j<32;j++)cell.copy(row,4*(j*W+32*k),128*j,128*(j+1))
 }
 block.push(row)
 if(block.length===rows)flush()
}
for(const [n,item] of [...list.entries()].sort(([a],[b])=>a-b)){
 idx[n]=page*rows+block.length
 add(item,cut(atlas,12,n%12,Math.floor(n/12)),n)
}
// Os seis troféus de Eco compartilham a silhueta, com esmaltes distintos.
// Só o reflexo transparente é reaproveitado.
const trofeu=page*rows+block.length
const cup=Buffer.alloc(4096),tones={'#':'181720',1:'6e391e',2:'b46a32',3:'ffc563',4:'fff2c2',a:'52dbed',b:'434173'}
const glyph=JSON.parse(read('eco-itens.js').match(/trofeu:(\[.*?\])/)[1].replaceAll("'",'"'))
glyph.forEach((line,y)=>[...line].forEach((v,x)=>{
 if(!tones[v])return
 for(let u=0;u<2;u++)for(let w=0;w<2;w++)cup.set([...rgb(tones[v]),255],at(4+x*2+u,4+y*2+w))
}))
add({id:'trofeu',rank:4},cup,trofeu)
flush()
const joias=page*rows
for(let i=0;i<64;i++)add({id:'gema-'+i,gem:true,rank:i%4+1},cut(gems,8,i%8,Math.floor(i/8)),i+1000)
flush()
fs.writeFileSync(path.join(web,'itens-vivos.json'),JSON.stringify({idx,trofeu,joias,rows})+'\n')
console.log((list.size+1)+' desenhos de itens e 64 joias em '+page+' folhas.')

