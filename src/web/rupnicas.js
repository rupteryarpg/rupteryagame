// Os índices (1–40) são permanentes. A marca aleatória das armas antigas acompanha a peça.
const RUPNICAS=/* @json rupnicas.json */null
function rupnica(i){
 if(i?.slot!=='weapon'||i.tier!==12)return
 const n=p?.joias?.[i.starTag]?.r12
 if(Number.isInteger(n)&&RUPNICAS[n-1])return RUPNICAS[n-1]
 if(!i.starTag)return
 return RUPNICAS[parseInt(i.starTag.slice(-8),16)%40]
}

// O servidor confirma cada disparo. Convertemos os vencimentos para o relógio local monotônico.
window.RPRecargas=(()=>{
 let ultimo=-1,heroi,ate=0,n=0,runas=[],cura=0
 const cores={fogo:'#ff9b66',gelo:'#90eaff',vida:'#94ed99',sagrada:'#ffe785',sombra:'#fa90bc',veneno:'#b5ec70',terra:'#e6ba85',impacto:'#c4adff'}
 function receber(r){
  const a=r?.relogio
  if(!a||!p)return
  if(heroi!==p.id){ultimo=-1;heroi=p.id;cura=0}
  if(a.t<=ultimo)return
  ultimo=a.t;window.RPPets?.relogio(a)
  const agora=performance.now()/1000
  ate=agora+Math.max(0,(a.p||0)-a.t);n=a.id
  runas=Object.entries(a.r).filter(([k])=>cores[k]).map(([k,v])=>[k,agora+(v-a.t)])
  if(r.curaRuna&&+a.r.vida>cura){cura=+a.r.vida;window.RPRunas?.abateu(null,true)}
 }
 function desenhar(ctx,x,y,esq,top,w){
  if(!p)return
  const agora=performance.now()/1000,mesmo=p.id===heroi,ativa=mesmo&&ate>agora
  const passiva=ativa?RUPNICAS[n-1]:rupnica(book.get(raw()?.equipment?.weapon))
  const linhas=[]
  if(passiva)linhas.push([passiva[0],ativa?Math.ceil(ate-agora)+'s':'Pronta',ativa?'#d8acff':'#ffdc89'])
  if(mesmo)for(const [k,t] of runas)if(t>agora)linhas.push([window.RPRunas?.T[k]?.[0]||k,Math.ceil(t-agora)+'s',cores[k]])
  const pet20=window.RPPets?.aviso20();if(pet20)linhas.push(pet20)
  if(!linhas.length)return
  ctx.save();ctx.font='12px Jersey,monospace';ctx.textAlign='left';ctx.textBaseline='middle'
  const filas=[[]],limite=Math.min(w-4,280)
  let ocupado=0
  for(const l of linhas){
   const largura=Math.ceil(ctx.measureText(l[0]+' '+l[1]).width)+15
   if(ocupado&&ocupado+largura>limite){filas.push([]);ocupado=0}
   filas.at(-1).push([...l,largura]);ocupado+=largura+1
  }
  const lado=y-14*filas.length<top
  if(lado)y=top+14*filas.length+1
  for(const fila of filas){
   const total=fila.reduce((s,l)=>s+l[3]+1,0)
   const inicio=lado?(x-esq<w/2?x+40:x-40-total):x-total/2
   let l=Math.round(Math.max(esq+1,Math.min(esq+w-total-1,inicio)))
   y-=14
   for(const [nome,tempo,cor,largura] of fila){
    ctx.fillStyle='#130e20';ctx.fillRect(l,y,largura,14);ctx.fillStyle=cor;ctx.fillRect(l+2,y+2,2,10)
    ctx.fillText(nome,l+6,y+7);ctx.fillStyle='#fff4dd';ctx.fillText(tempo,l+largura-4-ctx.measureText(tempo).width,y+7)
    l+=largura+1
   }
  }
  ctx.restore()
 }
 return {receber,desenhar}
})()
