'use strict'
// Rig compartilhado. Coordenadas internas das peças Mattz, chão em y=70.
// Os 8 tempos das folhas de referência têm poses intermediárias. A queda
// da cabeça em pixels vai do apoio ao passo aberto e se repete no outro pé.
const {sin,cos,PI,round,abs,hypot,min,max,sqrt}=Math
const perfis={
 arch:{eixo:48,escala:1.3,guia:'Knight',queda:[0,1,2,1],ombro:42,altura:49},
 clerig:{eixo:47,escala:1.4,guia:'Viking',queda:[0,1,1,0],ombro:41,altura:52}
}
const lista=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const desloca=([x,y],a,b)=>[x+a,y+b]
const mistura=(a,b,t)=>a+(b-a)*t
// O joelho dobra para a frente e o cotovelo para trás. A terceira
// coordenada mantém o comprimento quando a dobra sai do plano de perfil.
function junta([x,y],[u,v],a,b,polo,abertura){
 const dx=u-x,dy=v-y,d=hypot(dx,dy)
 if(!(d>abs(a-b)&&d<=a+b))throw Error('Alcance excedido '+[x,y,u,v,d,a+b])
 const l=(d*d+a*a-b*b)/(2*d),r=sqrt(max(0,a*a-l*l))
 // No balanço, a canela recua. O joelho fica acima do tornozelo.
 const limite=polo<0&&dx<0?max(0,(dy*(d-l)-d)/-dx):r
 const h=polo*min(r,abertura,limite)
 return [x+(l*dx-h*dy)/d,y+(l*dy+h*dx)/d,sqrt(max(0,r*r-h*h))]
}
function perna(p,longe,i,y){
 const j=(i+(longe?8:0))%16,dist=32/p.escala
 const sobe=j>8?sin(PI*(j-8)/8):0
 // A sola acompanha exatamente o terreno no apoio. A distância em projeção
 // é menor na troca entre calcanhar e bico.
 const x=j<=8?dist*(.5-j/8):-dist*.5*cos(PI*(j-8)/8)
 const sola=[p.eixo+round(x),69-round(sobe*(p.eixo===47?3:4))]
 const quadril=[p.eixo+(longe?1:-1),57+y]
 const tornozelo=desloca(sola,x< -8?0:-1,x< -8?-4:-3)
 const joelho=junta(quadril,tornozelo,8.7,8.3,-1,1.6+sobe*2.4)
 return {quadril,joelho,tornozelo,sola,ponta:j>=7&&j<=11,calcanhar:j===0||j===15}
}
function braco(ombro,punho,a,b,dobra){
 return {ombro,cotovelo:junta(ombro,punho,a,b,1,dobra),punho}
}
function pose(id,i,entrada=false){
 const p=perfis[id],arch=id==='arch'
 const fase=(i+4)%16,a=fase*PI/8,t=(fase+4)%8
 const y=Math.floor(mistura(p.queda[t>>1],p.queda[((t>>1)+1)%4],(t%2)/2))
 const ambiente={aureola:[0,0,0,1,1,1,1,0][i%8],esq:[66,66,66,66,67,67,67,66][i%8],dir:[66,66,66,67,67,67,66,66][i%8]}
 const peso=entrada?(i+1)/4:1
 const balanco=-cos(a-.18)*peso
 const peito=[p.eixo+(arch?1:0),p.altura+y]
 const cabeca=desloca(peito,arch?3:0,arch?-8:-6)
 const perto=braco([p.ombro,p.altura+y],
   arch?[41+round(6*balanco),60+y-round(2*balanco*balanco+balanco)]:
        [40+round(5*balanco),59+y-round(2*balanco*balanco+balanco)],6.8,6.7,1.7+balanco*.65)
 const mao=arch?[61-round(1.6*balanco),58+y-round(max(0,balanco))]:
                 [57-round(balanco),53+y]
 const longe=arch?braco([54,50+y],mao,6.5,6.6,1.75):braco([49,53+y],mao,4.8,4.7,1.1)
 const arma=arch?{pivo:mao,graus:entrada?[62,48,35,25][i]:20-round(3*sin(a+.32))}:
                  {pivo:mao,topo:desloca(mao,0,-6),base:desloca(mao,0,13)}
 return {id,i,peito,cabeca,y,ambiente,perto,longe,arma,
  pernas:[perna(p,false,fase,y),perna(p,true,fase,y)],
  a,capa:.56+.13*cos(2*a-.95),vento:round(1.65*sin(a-.65))}
}
// Desenho em faixas de cor ao longo dos ossos, sem girar a malha de pixels.
function linha([x,y],[u,v],tons){
 const n=max(1,Math.ceil(max(abs(u-x),abs(v-y)))),m=new Map()
 const deitado=abs(u-x)>abs(v-y)
 for(let i=0;i<=n;i++){
   const f=i/n,s=typeof tons==='string'?tons:tons(f),a=round(mistura(x,u,f)),b=round(mistura(y,v,f))
   for(let j=0;j<s.length;j++){
     const k=j-Math.floor(s.length/2),px=a+(deitado?0:k),py=b+(deitado?k:0)
     m.set(px+py*96,[px,py,s[j]])
   }
 }
 return [...m.values()]
}
function mapa(...partes){
 const pts=partes.flat(),x=min(...pts.map(p=>p[0])),y=min(...pts.map(p=>p[1]))
 const rows=lista(max(...pts.map(p=>p[1]))-y+1,()=>Array(max(...pts.map(p=>p[0]))-x+1).fill('.'))
 for(const [a,b,c] of pts)rows[b-y][a-x]=c
 return [x,y,rows.map(r=>r.join(''))]
}
function calca({quadril,joelho,tornozelo,sola:[x,y],ponta,calcanhar}){
 const coxa=linha(quadril,joelho,'111223'),canela=linha(joelho,tornozelo,'11223')
 const [a,b,r]=mapa(coxa,canela)
 const linhas=r.map((s,i)=>[b+i,a+s.search(/[^.]/),s.replace(/^\.+|\.+$/g,'').replaceAll('.','2')])
 if(ponta)return linhas.concat([[y-4,x-2,'LLLlm'],[y-3,x-2,'LLlm'],[y-2,x-2,'LLlm'],[y-1,x-2,'LLLlm'],[y,x,'LLlm']])
 if(calcanhar)return linhas.concat([[y-4,x-3,'LLLlm'],[y-3,x-3,'LLlm'],[y-2,x-3,'LLlm'],[y-1,x-3,'LLLLlm'],[y,x-3,'LLlm']])
 return linhas.concat([[y-4,x-3,'LLLlm'],[y-3,x-3,'LLlm'],[y-2,x-3,'LLm'],[y-1,x-3,'LLllm'],[y,x-3,'LLLLlm']])
}
function manga({ombro,cotovelo,punho},longe){
 const [x,y]=punho,perto=!longe
 const ombreira=perto?[[39,ombro[1]-2,'...wwv.'],[39,ombro[1]-1,'..wWWwv'],[39,ombro[1],'.wvvvAA'],[39,ombro[1]+1,'vvAAAB.']]:[]
 const braco=mapa(linha(ombro,cotovelo,'gDDqk'),
   ombreira.flatMap(([u,v,s])=>[...s].flatMap((c,i)=>c==='.'?[]:[[u+i,v,c]])))
 const antebraco=mapa(linha(cotovelo,punho,t=>t<.46?'SSst':t<.7?'oolm':'llmM'))
 const mao=longe?[x-2,y-2,['.SSs.','SSsst','sSstm','.sttm','..ss.']]:[x-1,y-1,['SSs.','SSst','.St.','.t..']]
 return [braco,antebraco,mao]
}
function pecas(r){
 const {id,y,perto,longe}=r
 const faixas=r.pernas.map(calca)
 if(id==='arch'){
   const [b,f,m]=manga(perto,false),[l,h,n]=manga(longe,true)
   return {faixas,bracos:{braco_perto:b,antebraco_perto:f,mao_perto:m,braco_longe:l,antebraco_longe:h,mao_longe:n}}
 }
 const [x,v]=perto.punho
 const ante=mapa(linha(desloca(perto.ombro,-1,1),perto.cotovelo,'2667'),
  linha(perto.cotovelo,perto.punho,t=>t<.68?'2667':'4841'))
 return {faixas,livre:[ante,[x-1,v-1,['ACH','ACI','AH.']]]}
}
function ciclo(id){
 if(!perfis[id])throw Error('Herói sem perfil')
 function ficha(i,entrada){
   const r=pose(id,i,entrada)
   return {...r,...pecas(r)}
 }
 const dados={walk:lista(16,i=>ficha(i,false)),start:lista(4,i=>ficha(i,true))}
 validar(id,dados)
 return dados
}
// Validação dos dois lados antes de o empacotador gravar a folha.
function validar(id,{walk,start}){
 const test=require('node:assert/strict')
 const dist=([x,y,z=0],[u,v,w=0])=>hypot(x-u,y-v,z-w)
 const mede=(p,q,n)=>test(abs(dist(p,q)-n)<.001,'comprimento do osso')
 for(const quadros of [start,walk])for(const r of quadros){
   const prox=quadros[r.i+1]||walk[(r.i+1)%16]
   const nome=id+' quadro '+r.i
   test.deepEqual(r.arma.pivo,r.longe.punho,nome+' empunhadura')
   test.deepEqual(desloca(r.cabeca,0,prox.y-r.y),prox.cabeca,nome+' pescoço')
   test(r.pernas.some(p=>p.sola[1]===69),nome+' sem apoio')
   for(const [j,p] of r.pernas.entries()){
     mede(p.quadril,p.joelho,8.7);mede(p.joelho,p.tornozelo,8.3)
     test(p.joelho[1]<p.tornozelo[1]&&p.sola[1]<=69,nome+' dobra do joelho')
     const q=prox.pernas[j]
     if(p.sola[1]===69&&q.sola[1]===69)
       test(abs((p.sola[0]-q.sola[0])*perfis[id].escala-4)<=1.4,nome+' deslizamento')
   }
   for(const k of ['perto','longe']){
     const b=r[k],a=k==='perto'?[6.8,6.7]:id==='arch'?[6.5,6.6]:[4.8,4.7]
     mede(b.ombro,b.cotovelo,a[0]);mede(b.cotovelo,b.punho,a[1])
     test(dist(b.punho,prox[k].punho)<=2.5,nome+' salto de punho')
   }
   if(id==='arch'){
     const [x,y]=r.bracos.mao_longe
     test.deepEqual([x+2,y+2],r.arma.pivo,nome+' mão fora do arco')
   }else{
     mede(r.arma.topo,r.arma.base,19)
     test(r.arma.pivo[0]>=55&&r.arma.pivo[0]<=58,nome+' fora da manga')
   }
 }
}
module.exports={ciclo,perfis,pose}
if(require.main===module)process.stdout.write(JSON.stringify(ciclo(process.argv[2])))
