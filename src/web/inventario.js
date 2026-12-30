// Compartilha o relógio de refresh do inventário. Mede a silhueta uma vez por
// folha, em todos os quadros de repouso, para o personagem não saltar no painel.
const silhuetas={helmet:'elmo-do-vigia',chest:'cota-do-vigia',hands:'manoplas-do-vigia',legs:'grevas-do-vigia',boots:'botas-do-vigia',neck:'gota-de-jade',ring:'anel-da-fagulha'}
const recortes=new WeakMap()
function limites(im,w,h,n){
 if(recortes.has(im))return recortes.get(im)
 const folha=el('canvas');folha.width=w*n;folha.height=h
 const ctx=folha.getContext('2d')
 ctx.drawImage(im,0,0)
 const px=ctx.getImageData(0,0,folha.width,h).data
 let l=w,r=-1,t=h,b=-1
 for(let y=0;y<h;y++)for(let x=0;x<folha.width;x++){
  if(!px[(y*folha.width+x)*4+3])continue
  l=Math.min(l,x%w);r=Math.max(r,x%w);t=Math.min(t,y);b=Math.max(b,y)
 }
 const v=r<0?[0,0,w,h]:[l,t,r-l+1,b-t+1]
 recortes.set(im,v);return v
}
// Uma nova ficha online pode chegar depois de a janela já mostrar as peças.
let ultimaFicha
function atualizarPoder(placa){
 ultimaFicha=window.rpFicha
 const valor=meuPoder(),texto=curto(valor)
 if(placa.firstElementChild.textContent!==texto)placa.firstElementChild.replaceChildren(numeroPoder(valor,texto))
 const dica='Poder '+fmt(valor)+' · Ver atributos e cálculo'
 if(placa.title!==dica)placa.title=dica
}
function vitals(){
 if(!shown(gearWin)||gearWin.folded||document.hidden)return
 if(ultimaFicha!==window.rpFicha&&get('power'))atualizarPoder(get('power'))
 const nome=p.nick?p.nick+' · '+p.c.name:p.c.name,tag=get('nick')
 if(tag.textContent!==nome)tag.textContent=tag.title=nome
 for(const [key,v,max,label] of [['life',p.hp,p.maxhp,'Vida'],['mana',p.mp,p.maxmp,'Mana']]){
  const bar=get(key),txt=Math.ceil(v)+' / '+max
  if(bar.textContent===txt)continue
  bar.textContent=txt;bar.title=label+' · '+txt
  bar.style.setProperty('--fill',bound(100*v/(max||1),0,100)+'%')
 }
}
// O botão em Equipado ainda pode pausar ou retomar só o personagem.
const animado=()=>layout.idle??(document.documentElement.dataset.rpAnimar!=='nao')
function animarHeroi(){
 if(!p||!shown(gearWin)||gearWin.folded||document.hidden)return
 const canvas=get('avatar'),id=costumes[p.id]||p.id,info=RAW[id],an=info?.anims?.idle,im=imgs[id]?.idle
 const btn=get('idle'),ativo=animado()
 if(btn.dataset.ativo!==String(ativo)){
  btn.dataset.ativo=ativo
  btn.title=ativo?'Pausar animação do personagem':'Animar personagem'
  btn.setAttribute('aria-label',btn.title)
 }
 if(!canvas||!im?.naturalWidth||!an)return
 const chave=id+'/'+(p.forja12?12:0)+'/'
 if(!ativo&&canvas.dataset.pose?.startsWith(chave))return
 const f=ativo?Math.floor(performance.now()*6/1000)%an.n:0
 const pose=chave+f
 if(canvas.dataset.pose===pose)return
 canvas.dataset.pose=pose
 if(an.h<2){
  const icon=window.RPArte?.tecla(p.id,'space')
  if(icon){icon.className='rw-avatar';canvas.replaceWith(icon)}
  return
 }
 const [x,y,w,h]=limites(im,info.w,an.h,an.n)
 canvas.width=w;canvas.height=h;canvas.style.width=Math.round(w*3*info.scale/RAW.monk.scale)+'px'
 const g=canvas.getContext('2d');g.imageSmoothingEnabled=false
 if(info.mirror??drawnFacingLeft.has(id)){g.translate(w,0);g.scale(-1,1)}
 const luz=p.forja12&&RPFio.quadro(im,id,'idle',f,info.w,an.h,info.ax,info.foot,f*info.w,0)
 if(luz){
  g.drawImage(luz.c,x,y,w,h,0,0,w,h)
  if(ativo){g.translate(-x,-y);RPFio.reflexo(g,luz,performance.now()/1000)}
 }else g.drawImage(im,f*info.w+x,y,w,h,0,0,w,h)
}
