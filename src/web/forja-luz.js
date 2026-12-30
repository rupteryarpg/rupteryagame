// Luz da arma +12. Coordenadas no desenho original a partir do pé, antes do espelhamento.
// Cada região acompanha a arma na própria folha. Não redesenha o corpo ou o cenário.
const RPFio=window.RPFio=(()=>{
 const cache=new WeakMap(),reduzir=window.matchMedia?.('(prefers-reduced-motion: reduce)')
 const quieto=()=>document.documentElement?.dataset?.rpAnimar==='nao'||reduzir?.matches
 function regiao(id,k,f){
  const golpe=k.startsWith('attack'),anda=k==='walk'||k==='run'
  if(k==='death'||k==='dust'||k==='axe'||k==='projectile')return
  // Segmento [ponta x,y, fim x,y, raio, família de cor].
  switch(id){
   case 'clerig':
    if(k==='lance'&&f>=5&&f<=12)return f<=6||f>=11?[22,-27,14,-19,4]:[26,-20,15,-20,4]
    if((k==='miracle'||k==='heal')&&f>4&&f<13)return [14,-31,13,-13,4]
    if(k==='ground'&&f>5&&f<14)return [12,-19,12,-3,3]
    return [14,-23,14,-4,3.8]
   case 'mage':
    if((golpe||k==='melee')&&f>0&&f<9){
     if(f===1)return [-7,-51,-15,-25,3]
     if(f<=3)return [16,-43,12,-42,5]
     return [-30,-12,-18,-18,6]
    }
    return [-17,-31,-15,-7,4.4]
   case 'skel':
    if(golpe&&f>=2&&f<=3)return [-10,-78,26,-73,5]
    if(golpe&&f>=4&&f<=7)return [36,-36,19,-25,7]
    return [20,-60,18,-8,5.5]
   case 'arch':
    if((golpe||k==='alto')&&f>=7&&f<=18)return k==='alto'?[11,-30,19,-19,4]:[15,-29,17,-13,4]
    return [15,-25,16,-7,4.2]
   case 'glad':case 'bright':case 'glow':
    if(k==='attack1'&&(f===1||f===2))return [-20,-32,-11,-21,3.3]
    if(k==='attack2')return f>=4?[-23,-24,-12,-20,3]:null
    if(k==='attack3'&&f<4)return [-14,-38,-11,-26,3]
    if(k==='attack1'&&f>4)return
    if(golpe&&f>=3)return [25,-22,18,-9,5]
    if(k==='thrustattack'&&f>=5&&f<=9)return [33,-14,15,-14,3]
    if(k==='roll'||k==='wallslide')return
    return [-16,-3,-10,-12,3.5]
   case 'viking':
    if(k==='throw'&&f>=4&&f<11||k==='attack1'&&f>4)return
    if(golpe||k==='throw'||k==='dash'){
     const poses=RPFull.fioMachado?.[k]?.[f]
     if(!poses)return
     return [poses[0]-48,poses[1]-57,poses[0]-48,poses[1]-57,7]
    }
    return [anda?-20:-17,-18,anda?-19:-16,-9,4.9]
   case 'dwarf':return golpe&&f>=3?[23,-13,17,-7,7]:[11,anda?-48:-44,20,anda?-31:-27,7]
   case 'monk':
    if(k==='attack'&&f>=2||k==='attack2'&&f>=4)return [33,-22,-23,-37,2.5]
    if(k==='attack')return [-33,-5,20,-26,2.5]
    if(k==='idle')return f<6||f>=12?[-31,-15,23,-33,2.2]:[-31,-12,22,-37,2.7]
    if(!anda&&!golpe&&k!=='idle')return
    return anda?[-29,-10,21,-27,3]:[-29,-9,23,-27,3.5]
   case 'pyro':
    if(golpe&&f>=8&&f<=11)return [-26,-24,-20,-20,4]
    if(golpe&&f>=2&&f<=7)return f<=3?[-16,f===3?-53:-43,-15,f===3?-44:-34,5]:[3,-57,3,-45,4]
    return [-14,-31,-14,-19,5]
  }
 }
 // Um recorte por quadro, liberado junto com a textura.
 function prepara(im,id,k,f,w,h,ax,pie,sx,sy){
  const zona=regiao(id,k,f)
  if(!zona)return null
  const [x,y,finX,finY,radio]=zona,dx=finX-x,dy=finY-y
  const c=document.createElement('canvas');c.width=w;c.height=h
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,sx,sy,w,h,0,0,w,h)
  const a=g.getImageData(0,0,w,h),d=a.data,brasas=[],luz=new Uint8Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const n=4*(j*w+i);if(d[n+3]<96)continue
   const px=i-ax-x,py=j-pie-y,r=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)))
   if((px-r*dx)**2+(py-r*dy)**2>radio*radio)continue
   const br=(d[n]*3+d[n+1]*6+d[n+2])/10
   if(br<30||id==='monk'&&Math.abs(i-ax)<10)continue
   // Prata azulada com o contorno original da arma.
   const t=Math.min(1,br/200)
   d[n]=53+t*185;d[n+1]=126+t*129;d[n+2]=240+t*15;d[n+3]=145+t*90
   brasas.push([i,j,br])
   for(let v=-5;v<=5;v++)for(let u=-5;u<=5;u++){
    if(i+u<0||i+u>=w||j+v<0||j+v>=h)continue
    const q=(j+v)*w+i+u,b=29-u*u-v*v
    if(b>0)luz[q]=Math.max(luz[q],b)
   }
  }
  if(!brasas.length)return null
  for(let q=0;q<luz.length;q++)if(luz[q]&&d[4*q+3]===0){
   const n=q*4,s=luz[q]/29;d[n]=84;d[n+1]=80+140*s;d[n+2]=255;d[n+3]=Math.round(136*s*s)
  }
  g.putImageData(a,0,0)
  return {c,brasas}
 }
 function quadro(im,id,k,f,w,h,ax,pe,sx,sy){
  let mapa=cache.get(im);if(!mapa)cache.set(im,mapa=new Map())
  const chave=k+'/'+f
  if(!mapa.has(chave))mapa.set(chave,prepara(im,id,k,f,w,h,ax,pe,sx,sy))
  return mapa.get(chave)
 }
 function reflexo(g,q,t){
  if(quieto())return
  const l=q.brasas,fase=((t%2.4)+2.4)%2.4/2.4
  const n=Math.floor(fase*l.length),r=Math.max(1,Math.floor(l.length*.13))
  g.fillStyle='#dcffff'
  for(let j=n;j<Math.min(l.length,n+r);j++){const [x,y]=l[j];g.fillRect(x,y,1,1)}
  if(fase<.32){
   const [x,y]=l[Math.floor(l.length*.18)],d=1+Math.round(2*Math.sin(fase/.32*Math.PI))
   g.fillStyle='#f0ffff';g.fillRect(x-d,y,2*d+1,1);g.fillRect(x,y-d-1,1,2*d+3)
  }
 }
 return {quadro,reflexo}
})()
