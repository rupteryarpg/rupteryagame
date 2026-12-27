'use strict'
// Gerador offline. Requer sharp. O cliente recebe somente as folhas WebP.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),sharp=require('sharp')
const {W,H,ax,foot}=require('./pixel.cjs')
const SOLTA=.7059,quadros=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const comum={idle:24,walk:16,start:4,stop:4,stop2:4,hurt:7,death:11}
const tempos={clerig:{attack:.45,lance:.444,heal:.34/.95,ground:.3/.8,miracle:.42/1.15},arch:{attack:SOLTA,alto:SOLTA}}
const marcos=(n,k,t)=>quadros(n,i=>+(i<k?t*(i+1)/k:t+(1-t)*(i+1-k)/(n-k)).toFixed(6))
const raw=(width,height)=>({width,height,channels:4})
const webp=async img=>'data:image/webp;base64,'+(await img.webp({lossless:true,effort:6}).toBuffer()).toString('base64')
async function gerar(id){
 const arch=id==='arch',modelo=require(arch?'./arqueiro.cjs':'./cleriga.cjs')
 const {frame,P}=modelo,anims={},origem={},lista={...comum}
 if(arch)lista.salto=8
 else lista.stop=lista.stop2=4*lista.walk/2
 for(const k in tempos[id]){lista[k]=arch?24:16;lista['out_'+k]=4}
 for(const [k,n] of Object.entries(lista)){
  const partes=quadros(n,i=>{
   const {out,points:q}=frame(k,i)
   const at=([x,y])=>out[foot+y][ax+x]
   const indice=[id,k,i].join(' ')
   if(q.dying==null||q.dying<6){
    assert.equal(at(q.hand),'b',indice+' empunhadura')
    assert.equal(at(q.free),'a',indice+' mão livre')
    assert.equal(q.neck[1]-q.head[1],arch?5:6,indice+' pescoço')
    if(!q.close&&!(k==='idle'&&i===20)){
     for(const dx of [0,3])assert.equal(at([q.x+(arch?3:2)+dx,q.y-(arch?28:30)]),arch?'I':'V',indice+' olhos')
    }
    if(!arch){
     const [x,y]=q.hand,[bx,by]=q.base
     const emPe=Math.abs(by-y)>=Math.abs(bx-x)
     // As duas fileiras da extremidade precisam coincidir para não
     // formar um gancho quando o cajado muda de inclinação.
     for(let j=0;j<2;j++){
      const u=emPe?bx:bx+j,v=emPe?by-j:by
      assert.equal(at([u,v]),'h',indice+' base do cajado')
      assert.equal(at(emPe?[u-1,v]:[u,v-1]),'o',indice+' luz da haste')
     }
     for(const lado of [-1,1]){
      assert('abcd'.includes(at([x+lado,y])),indice+' dedos na haste')
     }
     if(['walk','start','stop','stop2'].includes(k)){
      // A ponta da mão livre não pode se reduzir a um pixel solto.
      // O indicador cobre a haste sem uma abertura junto ao polegar.
      const [fx,fy]=q.free,pele=(x,y)=>'abcd'.includes(at([x,y]))
      const ponta=fy+(fx-q.nearElbow[0]<=2&&fy>q.nearElbow[1]?2:1)
      assert(pele(fx,ponta)&&(pele(fx-1,ponta)||pele(fx+1,ponta)),indice+' dedos da mão livre')
      assert(pele(x,y-1)&&pele(x+1,y-1)&&pele(x+2,y-1),indice+' indicador')
      assert(!pele(x+2,y-2),indice+' contorno do indicador')
     }
     const orelha=out.slice(foot+q.y-31,foot+q.y-26).flatMap(row=>row.slice(ax+q.x-5,ax+q.x))
     assert.equal(orelha.filter(c=>'abcd'.includes(c)).length,2,indice+' orelha')
    }
    if(k!=='salto')assert(q.legs.some(l=>l.sole[1]===-1),indice+' apoio dos pés')
   }
   if(arch&&tempos[id][k]&&i===16){
    assert.deepEqual(q.string,q.free)
    const [x,y]=q.ponta
    origem[k]={x:x+.5,y:y+.5,ang:k==='alto'?-45:0,solta:SOLTA}
   }
   if(!arch&&i===8&&['attack','lance'].includes(k))assert.deepEqual(q.cruz,k==='attack'?[16,-24]:[27,-20])
   assert(out.some(r=>r.some(c=>c!=='.')),indice+' vazio')
   const input=Buffer.alloc(W*H*4)
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let c=out[y][x]
    if(c==='.')continue
    assert(x&&y&&x<W-1&&y<H-1,indice+' recorte')
    input.writeUInt32BE(parseInt(P[c]+'ff',16),4*(y*W+x))
   }
   return {input,raw:raw(W,H),left:i*W,top:0}
  })
  const img=sharp({create:{...raw(n*W,H),background:'#00000000'}}).composite(partes)
  const a=anims[k]={n,w:W,h:H,src:await webp(img)}
  if(tempos[id][k])a.marcos=marcos(n,arch?17:8,tempos[id][k])
 }
 const kit={w:W,foot,ax,height:arch?35:37,width:arch?24:27,scale:1.3,mirror:false,lift:0,four:false,
  portrait:arch?[48,48,20]:[46,41,23],contorno:true,fps:arch?{idle:10,walk:20}:{idle:7,walk:22},anims}
 let texto=' const '+id+'Kit='+JSON.stringify({[id]:kit})+';\n'
 if(arch){
  const pixels=['ii...................si.','rd'+'R'.repeat(19)+'sww','wi...................si.']
  const data=Buffer.from(pixels.join('').split('').map(c=>c==='.'?'00000000':P[c]+'ff').join(''),'hex')
  const flecha={w:24,h:3,x:23.5,y:1.5,src:await webp(sharp(data,{raw:raw(24,3)}))}
  texto+=' const archArco='+JSON.stringify({...origem,flecha,solar:flecha})+';\n'
 }
 console.log(id,lista,origem)
 return [path.join(__dirname,'../../sprites-'+id+'.js'),texto]
}
Promise.all(['clerig','arch'].map(gerar)).then(files=>{for(const [p,s] of files)fs.writeFileSync(p,s)})
