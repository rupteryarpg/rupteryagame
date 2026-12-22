'use strict'
// Componentes de interface de Rupterya, desenhados na grade de pixels.
// Regeneração opcional com Node e ImageMagick. O jogo usa os WebP prontos.
const {execFileSync}=require('node:child_process')
const path=require('node:path')
const out=path.resolve(__dirname,'../entrada')
let seed=481
function rng(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(n*seed/4294967296)}
const hex=c=>parseInt(c,16)
const metal={k:'140e12',s:'392120',t:'633720',b:'975322',c:'c8792d',o:'e49936',g:'ffc958',h:'ffeb9c',w:'fff5ca',d:'0e3732',a:'14665c',v:'21aa83',l:'88f6b0'}
function tela(w,h){
 const pixels=Buffer.alloc(w*h*4)
 function put(x,y,c){
  if(x<0||x>=w||y<0||y>=h||!c)return
  const n=hex(c)
  pixels.writeUInt32BE(n*256+255,4*(y*w+x))
 }
 function rect(x,y,width,height,c){for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)put(i,j,c)}
 function stamp(ax,ay,str,pal=metal,fx=1,fy=1){
  const rows=str.trim().split(/\s+/)
  for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++)put(ax+fx*i,ay+fy*j,pal[rows[j][i]])
 }
 function save(name){
  execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgba:-','-define','webp:lossless=true',path.join(out,name+'.webp')],{input:pixels})
 }
 return {put,stamp,rect,save}
}
// Tábuas contínuas. Os veios contornam os nós e voltam pelo lado oposto.
function madeira(placa){
 const w=144,h=placa?32:96,a=tela(w,h),bh=placa?h:16
 const ramp=(placa?
 '20100d 341b13 482316 582c19 64321b 6c391f 763f23 814626 8e522a a36332 c28544':
 '120d0b 22130e 2d1911 362015 3c2316 422618 492b1b 50301e 593724 65412a 764d2e').split(' ')
 for(let y=0;y<h;y+=bh){
  const tone=4+rng(3)
  a.rect(0,y,w,bh,ramp[tone])
  for(let i=0;i<bh*3;i++){
   let x=rng(w),v=y+rng(bh-4)+2,c=ramp[tone+rng(5)-2],len=4+rng(34)
   for(let j=0;j<len;j++){
    if(rng(14)===0)v=Math.max(y+2,Math.min(y+bh-2,v+1-rng(2)*2))
    a.put((x+j)%w,v,c)
   }
  }
  if(placa||rng(4)!==0){
   const x=12+rng(w-26),v=y+5+rng(bh-9)
   for(let i=-16;i<=16;i++){
    const d=Math.round(3*Math.exp(-i*i/34))
    for(let j=-d;j<=d;j++){
     const r=i*i/7+j*j
     if(Math.abs(j)===d||r<6)a.put((x+i+w)%w,v+j,ramp[Math.abs(j)===d?tone+(j<0?-2:1):r<1.5?2:r<3.5?tone+1:tone-1])
    }
   }
  }
  if(!placa){
   a.rect(0,y,w,1,ramp[0]);a.rect(0,y+1,w,1,ramp[8]);a.rect(0,y+bh-1,w,1,ramp[2])
   const seam=rng(w)
   for(let i=1;i<bh;i++){a.put(seam,y+i,ramp[1]);a.put(seam+1,y+i,ramp[7])}
   for(let i=0;i<6;i++)a.rect(rng(w),y+1,3+rng(23),1,ramp[rng(2)?7:9])
  }
 }
 a.save(placa?'nogueira':'carvalho')
}
madeira(false);madeira(true)
// Moldura em nove partes. As folhas se curvam em volta da pedra central.
{
 const n=48,a=tela(n,n)
 const perfis=['kthgobkstbk','ktgocbksbtk','kstbcoksbtk','kstbcoksbtk']
 for(let i=0;i<n;i++)for(let j=0;j<4;j++)for(let d=0;d<perfis[j].length;d++){
  if(i<d||i>=n-d)continue
  const x=[i,d,n-1-d,i][j],y=[d,i,i,n-1-d][j]
  a.put(x,y,metal[perfis[j][d]])
 }
 const canto=`
 .kkkkk..kkkk....
 khhggbkkghhgkk..
 khobcoghgckbok..
 kgckkbgbktkkcck.
 kgkgggkktccokbk.
 kckglvdkcogkktk.
 .kgkvadkbkk..kk.
 .kgkddkcck......
 kgkckbcghok.....
 khktcokkgbgok...
 khckgkkkcbkbbk..
 kgbck...kbbkkck.
 .kock....kokkck.
 .kkbk.....kbokk.
 ..kkk......kkk..
 ................`
 for(const sx of [1,-1])for(const sy of [1,-1])a.stamp(sx>0?0:n-1,sy>0?0:n-1,canto,metal,sx,sy)
 a.save('cantos')
}
// Frisos das teclas. O miolo permanece vazado para receber a madeira e a cor de estado.
function botao(ouro){
 const w=40,h=24,a=tela(w,h)
 const bevel=ouro?['kthgck','kbgobk','ksbtck','ksbtck']:['ksbotk','kstbsk','ksbtsk','ksbtsk']
 for(let i=0;i<w;i++)for(let j=0;j<h;j++){
  const d=Math.min(i,j,w-1-i,h-1-j)
  if(d>=5)continue
  const side=d===j?0:d===i?1:d===h-1-j?2:3
  a.put(i,j,metal[bevel[side][d]])
 }
 for(const sx of [1,-1])for(const sy of [1,-1]){
  a.stamp(sx>0?0:w-1,sy>0?0:h-1,ouro?`
   ..kkkkkk.
   .kghhggg.
   kghckbbk.
   khckktkk.
   khkkgk...
   kgctk....
   kgbk.....
   kgkk.....`:`
   ..kkkkk.
   .kcbttt.
   kbgkskt.
   kckktk..
   ktktk...
   ktbk....
   kck.....`,metal,sx,sy)
 }
 a.save(ouro?'tecla-mel':'tecla-noz')
}
botao(true);botao(false)
// Casas de item com cantos cortados e engaste de metal nas diagonais.
{
 const n=24,a=tela(n,n)
 const p=['100d0f','211719','312424','4a3630','684a36','936b45','c89152']
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const d=Math.min(x,y,n-1-x,n-1-y),cut=Math.min(x+y,46-x-y)
  let v=d===0?0:d===1?(x===1||y===1?2:4):d===2?1:0
  if(d<=2)a.put(x,y,p[v])
  if(cut<6)a.put(x,y,p[[0,0,3,6,4,0][cut]])
 }
 a.stamp(0,0,`kkktckkk
 kkbocbkk
 kbgckk..
 toct....
 cck.....
 kbk.....
 kk......
 kk......`)
 a.stamp(23,23,`kkktckkk
 kkbocbkk
 kbgckk..
 toct....
 cck.....
 kbk.....
 kk......
 kk......`,metal,-1,-1)
 a.save('encaixe')
}
// Aros de bronze e gemas. Centro transparente para manter a arte da classe.
{
 const n=42,a=tela(n,n)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=x-20.5,dy=y-20.5,r=Math.hypot(dx,dy),v=dx+dy
  if(r>=15.6&&r<19.9)a.put(x,y,metal[r<16.6||r>19?'k':r<17.3?v<0?'b':'g':r>18.4?v<0?'h':'b':v<-12?'g':v>13?'c':'o'])
 }
 const diadema=`
 ......kk......
 ..kk.kghk.kk..
 .khgkglagkghk.
 khbcgkvvkocbbk
 kckkboaaobkkck
 .k..kbggbk..k.
 .....kcck.....
 ......kk......`
 a.stamp(14,0,diadema);a.stamp(14,41,diadema,metal,1,-1)
 for(const s of [1,-1])a.stamp(s===1?0:41,18,'.kk.. kgbk. khgck kgbk. .kk..',metal,s)
 a.save('aro')
}
// Glifos de 16 × 16. Equipamento, atributos, bolsas, catálogo, forja, venda e ouro.
{
 const a=tela(144,16),p={...metal,f:'59586c',m:'8a8c9c',e:'b8c5cb',i:'f8f8dc',r:'c74125',u:'ff8052',n:'3f495c',q:'4775a1',z:'8adbf5'}
 const icons=[
 `............kkk.
 ...........kiek.
 .kk.......kiek..
 khgkk....kiemk..
 .kock...kiemk...
 ..kock.kiemk....
 ...kockiemk.....
 ....kokemk......
 .....kock.......
 ....keokock.....
 ...kfek.kock....
 ..kgck...kock...
 .kgbk.....kbck..
 kgbk.......kgok.
 khk.........kk..
 .k..............`,
 `.......kk.......
 .....kkhgkk.....
 ..kkkhgoocckkk..
 .khgoccbtbccogk.
 .kgcbiieeemkbok.
 .kokmzzqqqnfkbk.
 .kbkmzqhhqnfkbk.
 .kbkmeqggqnfkbk.
 .kckmqqqqqnfkbk.
 ..kbkmeqqnfkbk..
 ..kgckmeefkbck..
 ...kgckmfkbck...
 ....kgckkbck....
 .....kocbck.....
 ......kbck......
 .......kk.......`,
 `.....kkkkkk.....
 ....kocbbcbk....
 ....kbkkkkbk....
 ...kkkkkkkkkk...
 ..khhggoccbbbk..
 .kgogocbgbctttk.
 .kocbbbbbtttstk.
 .kbtkkghkkkttsk.
 kckggkgokkbbkkck
 kokcbkkkktbbkkbk
 kbkhtbbccbtbkkbk
 kbkgtbccbbttkktk
 ktkbtbbbbttskktk
 .kktsttttssskkk.
 ...kkkkkkkkkk...
 ................`,
 `................
 ....kkkkkkkkkk..
 ...khhggggggobk.
 ..kigbbbctcccbk.
 ..kibktttttttbk.
 ..kebktkggkttbk.
 ..kebkkglagktbk.
 ..kebkkovdkttbk.
 ..kebktkcktttbk.
 ..kebktttttttbk.
 ..kebkbbbbbbcbk.
 ..kebkkkkkkkkkk.
 ..khhheeeehhgkk.
 ...kbgbgggbbkk..
 ....kkkkrukk....
 ........kk......`,
 `..........kk....
 .......kkkmmk...
 ......kfmeieek..
 ......kmkmemnk..
 .....kgk.kffk...
 ....kgk...kk....
 ...kgk..........
 ..kkkkkkkkkkkkk.
 .kheeeeeeeemmmk.
 .kfmnnmfmffnnfk.
 ..kkkmfnfnkkk...
 .....kfnnnk.....
 ....kmmfnnfk....
 ...keemmmmfmk...
 ...kffffnnnnk...
 ....kkkkkkkk....`,
 `................
 .......kkkkkk...
 ......khhhhggk..
 ......kggoocck..
 ......kcbcbtbk..
 ...kkkkgggooock.
 ..khhgggkbcbtbk.
 .khgcooogkgock..
 .kgbhhcbckbtbk..
 .kogggobtkock...
 .kocbcbttktbk...
 .kbggooockkk....
 ..kbbccbk.......
 ...kkkkk........
 ................
 ................`,
 `................
 ................
 ......kkkkkk....
 .....khhhgggk...
 .....kgggoock...
 .....kcbcbtbk...
 .....kghggock...
 ..kkkkkbcbtbk...
 .khhhhggkgock...
 .kgggoockbtbk...
 .kcbcbbtkggock..
 .khhgggokbbtbk..
 .kogcoockkkkk...
 .kbcbbttk.......
 ..kkkkkk........
 ................`]
 icons.forEach((glyph,i)=>a.stamp(i*16,0,glyph,p))
 // Ornamento dos dois lados do título, espelhado por CSS.
 a.stamp(112,2,`
  ......................kk........
  .....................kggk.......
  .................kk.kghhokk.....
  ..........kkkkkkkgbkogllgogkk...
  ......kkkkhggggcctkkgvvagckgbk..
  .kkkkkhggoocbbttgggbovdakobkkck.
  kccccccbbbkkk..kcckbkoabcbkkkck.
  .kkkkkkkkk......kk.tkbgcbktkkk..
  ...................kkkobktk.....
  ......................ktk.......
  .......................k........`)
 a.save('icones-carvalho')
}

{
 const a=tela(24,10)
 a.rect(0,0,24,1,metal.b);a.rect(0,9,24,1,metal.t)
 for(const i of [1,-1]){
  a.stamp(i>0?0:23,0,`
  kkkbbc
  kgotkk
  khbk..
  kok...
  kbk...
  kck...
  kok...
  kbck..
  kbobkk
  kkkttt`,metal,i)
 }
 a.save('ponteira')
}

// Uma asa de ferro com a nervura em bronze. A outra ponta é o mesmo desenho espelhado.
{
 const a=tela(24,32)
 a.stamp(0,0,`
 ..................kkk...
 ................kkhck...
 ..............kkgobk....
 ............kkgobtk.....
 ..........kkhocbtkk.....
 .........khoctkksk......
 ........kgcskk432k......
 .......kgck54322k.......
 ......kgck543221k.......
 .....kock5432221kk......
 .....kgk543221kktk......
 ....kock4321kkboock.....
 ...kock432kkcgbktck.....
 ...kgk432kbogts13kk.....
 ..kock32kcgts11342k.....
 ..kgk32kcgts113432k.....
 .kock3kcos11234321k.....
 .kck23kgt112343211kk....
 .kck2kbt11233211kkctk...
 kbk12kc1123211kkgbkgck..
 kbk1kbk12311kkobt131kck.
 ktk1kbk121kktcs12321kbk.
 ktk1ktk11kct11233211ktk.
 ksk1ktk1kt11233211kktkk.
 ksk1kskkb1123211kkbotk..
 kskkkskt112211kkcoktk...
 kkk.ktk11211kkbgkctk....
 .k..ktk111kkocbkktk.....
 ....ksk1kkbcttkkok......
 ....kskkbskkttbtk.......
 ....kkktk...kkbk........
 .....kk.......kk........
 `,{...metal,1:'24212a',2:'34313d',3:'514b52',4:'827672',5:'bcac92'})
 a.save('asa-hud')
}
