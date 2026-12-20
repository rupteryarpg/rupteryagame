// Cidade nova (Praça da Fonte): chão com canais, fachadas, interiores, objetos e árvores em 16 px, desenhados em dobro.
// As casas ficam nos mesmos lotes do mapa antigo (map-inicial.json), com a porta no mesmo lugar.
// Dados: cidade-nova-dados.json
//  objs   [folha, quadro, x, base, espelhado] em pixels da arte (x = borda esquerda, base = pé do desenho)
//  casas  [portaX, portaY, fachada, interior, loja, x, base]
//  solidos casas bloqueadas (paredes, água, móveis, troncos e o telhado atrás de cada casa)
// O lugar do comerciante atrás do balcão fica livre: os NPCs do jogo ficam ali (game.js → syncMaps, back = 4).
// Chão, água, árvores, arbustos e flores usam o motor do Bosque (Vento em bosque-vento.js): a água ondula, as plantas
// balançam com o vento e caem folhas. CN cuida das casas, das pontes e dos objetos (lampiões, fonte, bancos…).
const CN=(()=>{
 const D=/* @json cidade-nova-dados.json */null
 const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return g}
 const api={ok:false,solidos:D.solidos}
 // nome, largura, altura e colunas de cada folha
 const FOLHAS=[['cidade',96,96,4],['arvores',80,96,2],['detalhes',32,32,4],['extras',80,96,2]]
 const PLANOS=new Set([8,9]) // pontes: deitadas no chão, por baixo de quem passa
 const objs=D.objs.filter(o=>o[0]===0).map(([s,f,x,y,flip])=>({s,f,x:x*2,y:y*2,flip:!!flip,plano:PLANOS.has(f)}))
 // Folhas do Vento: 0 árvores, 1 extras, 2 detalhes (aqui 1, 3 e 2).
 const VF={1:0,3:1,2:2}
 const plantas=D.objs.filter(o=>o[0]!==0).map(([s,f,x,y,flip])=>[VF[s],f,x*2,y*2,1,flip])
 const CV=Vento({solidos:[],plantas},{terreno:CN_ARTE.chao,arvores:CN_ARTE.arvores,extras:CN_ARTE.extras,detalhes:CN_ARTE.detalhes},'Cidade ao vento')
 api.vento=CV
 const casas=new Map(D.casas.map(([px,py,fa,it])=>[px+','+py,{fa,it}]))
 let img={}
 const cache=new Map()
 function sprite(o){
  const key=o.s+'.'+o.f+'.'+o.flip
  if(cache.has(key))return cache.get(key)
  const [nome,w,h,cols]=FOLHAS[o.s],g=tela(w*2,h*2)
  if(o.flip){g.translate(w*2,0);g.scale(-1,1)}
  g.drawImage(img[nome],(o.f%cols)*w,Math.floor(o.f/cols)*h,w,h,0,0,w*2,h*2)
  cache.set(key,g.canvas);return g.canvas
 }
 async function abrir(){
  const carregar=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})
  const nomes=['cidade','fachadas','interiores'],lista=await Promise.all(nomes.map(n=>carregar(CN_ARTE[n])))
  nomes.forEach((n,i)=>img[n]=lista[i])
  await CV.pronto;if(!CV.ok)throw new Error('vento da cidade')
  for(const o of objs)o.sp=sprite(o)
  api.ok=true
 }
 api.tile=(g,x,y)=>CV.tile(g,x,y)
 // Pontes: desenhadas logo depois do chão.
 api.planos=(g,ox,oy,w,h)=>{for(const o of objs)if(o.plano){const x=o.x-ox,y=o.y-oy;if(x>w||x+o.sp.width<0||y<0||y-o.sp.height>h)continue;g.drawImage(o.sp,x,y-o.sp.height)}}
 // Objetos e árvores entram na lista do editor e são ordenados pela base, junto com as casas.
 api.objetos=(lista,ox,oy,w,h)=>{for(const o of objs){if(o.plano)continue;const x=o.x-ox,y=o.y-oy
  if(x>w+8||x+o.sp.width<-8||y<-8||y-o.sp.height>h+8)continue;lista.push({cn:o,ax:x,ay:y,z:y-4})}}
 api.objeto=(g,o,x,y)=>g.drawImage(o.sp,x,y-o.sp.height)
 // Casa: fachada por fora, térreo por dentro. (x, base) é a porta na tela: centro da casa e pé da parede da frente.
 api.casa=(g,o,x,base,dentro)=>{
  const c=casas.get(o.x+','+o.y);if(!c)return false
  const k=dentro?c.it:c.fa,folha=dentro?img.interiores:img.fachadas
  g.drawImage(folha,(k%5)*128,Math.floor(k/5)*160,128,160,x-128,base-320,256,320)
  return true
 }
 api.temCasa=o=>casas.has(o.x+','+o.y)
 api.pronto=abrir().catch(e=>console.error('Cidade nova',e))
 return api
})()
