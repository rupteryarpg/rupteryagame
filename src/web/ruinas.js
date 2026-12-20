// Ruínas de Cnossos (pacote do usuário): Átrio do Sol, Pátio das Estátuas, Templo Partido e Labirinto de Astério.
// Arte em 16 px por casa (piso de 1024 × 768 com escadarias, estátuas e aberturas), desenhada em dobro.
// Dados: ruinas-dados.json, por andar { z, solidos (64 × 48), fonte [x,y] em pixels da arte (só no Átrio) }
// Por cima do piso: o brilho da água na fonte do Átrio e a poeira dourada que flutua nos quatro andares.
const RU=(()=>{
 const D=/* @json ruinas-dados.json */null
 // Casas bloqueadas: 3072 bits em base64 (um por casa, 64 × 48).
 for(const k in D)if(typeof D[k]?.solidos==='string'){const b=atob(D[k].solidos),l=[];for(let i=0;i<3072;i++)if(b.charCodeAt(i>>3)>>(i&7)&1)l.push(i);D[k].solidos=l}
 const {round,min,max,floor,ceil,cos,sin,PI}=Math,T=PI*2,AW=1024,AH=768
 const api={ok:false,tem:id=>!!D[id],solidos:id=>D[id]?.solidos||[]}
 let img={},ctx=null,cena=null,fixo=null,fixoId='',ultimo=''
 const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return g}
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(round(x),round(y),w,h)}
 function pintar(id,t,sx,sy,sw,sh){
  const a=D[id],p=T*((t%7.2)/7.2)
  ctx.save();ctx.beginPath();ctx.rect(sx,sy,sw,sh);ctx.clip();ctx.clearRect(sx,sy,sw,sh)
  ctx.drawImage(img['piso'+a.z],sx,sy,sw,sh,sx,sy,sw,sh)
  if(a.fonte){
   const [x,y]=a.fonte
   for(let n=0;n<26;n++){
    const k=n*28.3,r=7+n%7*4,l=sin(p*5+k);if(l<0)continue
    ctx.globalAlpha=l*.78
    const u=x+r*cos(k)+sin(p*2+k)*2,v=y+sin(k)*r*.7
    rect(u,v,l>.91?4:2,1,'#fffed9');if(n%4===0&&l>.84)rect(u+1,v-1,1,3,'#ffffff')
   }
  }
  for(let i=0;i<98;i++){
   const s=p+i*77.21,v=(i*137+33+25*sin(s)+AH)%AH,u=(i*281+85+28*cos(s)*1.8+AW)%AW,k=sin(s*2)
   if(k<0||u<sx-4||u>sx+sw+4||v<sy-4||v>sy+sh+4)continue
   ctx.globalAlpha=.72*k
   if(i%6===0){rect(u,v,3,1,'#9d6829');rect(u+1,v-1,2,1,'#edd076')}else rect(u,v,1+(i%2),1,'#fffee6')
  }
  ctx.globalAlpha=1;ctx.restore()
 }
 async function abrir(){
  const carregar=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})
  const nomes=Object.keys(RU_ARTE),lista=await Promise.all(nomes.map(n=>carregar(RU_ARTE[n])))
  nomes.forEach((n,i)=>img[n]=lista[i])
  ctx=tela(AW,AH);cena=ctx.canvas
  api.ok=true
 }
 // Chão fixo (minimapa e terreno), em dobro.
 function preparar(id){
  if(fixoId===id)return
  fixoId=id;ultimo=''
  fixo??=tela(AW*2,AH*2);fixo.clearRect(0,0,AW*2,AH*2);fixo.drawImage(img['piso'+D[id].z],0,0,AW*2,AH*2)
 }
 api.tile=(g,x,y,id)=>{preparar(id);g.clearRect(x*32,y*32,32,32);g.drawImage(fixo.canvas,x*32,y*32,32,32,x*32,y*32,32,32)}
 api.desenha=(g,ox,oy,w,h,agora,id)=>{
  preparar(id)
  const sx=max(0,floor(ox/2)),sy=max(0,floor(oy/2)),sw=min(AW-sx,ceil(w/2)+2),sh=min(AH-sy,ceil(h/2)+2)
  if(sw<=0||sh<=0)return
  const q=floor(agora*20),chave=[id,q,sx,sy,sw,sh].join()
  if(chave!==ultimo){ultimo=chave;pintar(id,q/20,sx,sy,sw,sh)}
  g.drawImage(cena,sx,sy,sw,sh,sx*2-ox,sy*2-oy,sw*2,sh*2)
 }
 api.pronto=abrir().catch(e=>console.error('Ruínas de Cnossos',e))
 return api
})()
