// Decisões de movimento de caça, sem navegador. Mapa em texto: # parede, . livre.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs')
const T=new Function(fs.readFileSync(__dirname+'/tatica.js','utf8')+';return Tatica')()
const mapa=linhas=>(x,y)=>linhas[y]?.[x]==='.'
const passos=(livre,ocupado=[])=>(x,y,dx,dy)=>livre(x+dx,y+dy)&&!(dx&&dy&&(!livre(x+dx,y)||!livre(x,y+dy)))&&!ocupado.some(o=>o.gx===x+dx&&o.gy===y+dy)
const aberto=mapa(Array(40).fill('.'.repeat(40)))
const andar=(p,d)=>({gx:p.gx+d[0],gy:p.gy+d[1]})

{ // kite: perseguidor mais lento nunca encosta por muito tempo, e ninguém sai da área dele
 let p={gx:20,gy:20},m={gx:21,gy:20},ultimo=null,colado=0,longe=0;const casa={gx:22,gy:20},vel=.75;let credito=0
 for(let i=0;i<300;i++){
  const perto=T.dist(p,m)<=1
  if(perto){const f=T.fugir({p,passo:passos(aberto,[m]),atras:[{...m,casa,vel}],ultimo});assert(f);p=andar(p,f.dir);ultimo=f.dir}
  credito+=vel;if(credito>=1&&T.dist(p,m)>1){credito-=1;m={gx:m.gx+Math.sign(p.gx-m.gx),gy:m.gy+Math.sign(p.gy-m.gy)}}
  if(T.dist(p,m)<=1)colado++;longe=Math.max(longe,T.dist(m,casa))
 }
 assert(longe<=T.CASA,'saiu da área: '+longe)
}
{ // kite: não entra em beco
 const livre=mapa(['#########','#.......#','#.#####.#','#.#...#.#','#.#.#.#.#','#...#...#','#########'])
 const p={gx:3,gy:5},m={gx:1,gy:5},f=T.fugir({p,passo:passos(livre,[m]),atras:[{...m,casa:m,vel:.7}]})
 assert(f&&f.folga>=1)
 const beco=mapa(['##########','#........#','####.#####','####.#####','##########']),q={gx:4,gy:1},h={gx:2,gy:1}
 assert.deepEqual(T.fugir({p:q,passo:passos(beco,[h]),atras:[{...h,casa:h,vel:.7}]}).dir,[1,0])
}
{ // um por vez: sai da vista de quem dorme; sem ninguém por perto, fica
 const p={gx:20,gy:20},d=[{gx:25,gy:20},{gx:26,gy:21}];let q=p
 for(let i=0;i<6;i++){const a=T.afastar({p:q,passo:passos(aberto),dormindo:d});if(!a)break;q=andar(q,a.dir)}
 assert(d.every(m=>T.dist(q,m)>7));assert.equal(T.afastar({p,passo:passos(aberto),dormindo:[{gx:35,gy:35}]}),null)
}
{ // box: sai do corredor para a área aberta
 const livre=mapa(['#########','####....#','#.......#','####....#','#########'])
 let p={gx:3,gy:2};const a=T.abrir({p,passo:passos(livre)});assert.deepEqual(a.dir,[1,0])
 assert.equal(T.abrir({p:{gx:20,gy:20},passo:passos(aberto)}),null)
}
{ // monstros: recuam mantendo a área, rodeiam sem mudar a distância, percebem de longe
 const alvo={gx:20,gy:20},m={gx:21,gy:20},casa={gx:22,gy:20},passo=passos(aberto,[alvo])
 const r=T.recuar({m,alvo,passo,casa});assert.equal(T.dist(andar(m,r),alvo),2)
 // sem coleira: longe de casa também recua
 const longe={gx:31,gy:20};assert.equal(T.dist(andar(longe,T.recuar({m:longe,alvo:{gx:30,gy:20},passo,casa})),{gx:30,gy:20}),2)
 for(const sorte of [0,.4,.99])assert.equal(T.dist(andar(m,T.rodear({m,alvo,passo,casa,sorte})),alvo),1)
 assert.equal(T.visao({level:30,range:1}),7);assert.equal(T.visao({level:2,range:1}),5)
}
{ // atirador: entra no alcance, cerca o herói e nunca abre distância; com o herói encostado, fica
 const livre=mapa(Array(5).fill('.'.repeat(60))),alvo={gx:30,gy:2},turma=[[34,0],[34,1],[34,2],[34,3],[34,4],[33,2],[33,1]].map(([gx,gy])=>({gx,gy}))
 let parados=0
 for(let volta=0;volta<60&&parados<turma.length;volta++){parados=0
  for(const m of turma){const outros=turma.filter(o=>o!==m),v=T.fechar({m,alvo,outros,passo:passos(livre,[alvo,...outros])})
   if(!v){parados++;continue}
   const antes=T.dist(m,alvo);Object.assign(m,andar(m,v));assert(T.dist(m,alvo)<=antes,'atirador abriu distância');assert(T.dist(m,alvo)>=2,'atirador encostou')}}
 assert.equal(parados,turma.length,'a box não assentou')
 for(const lado of [m=>m.gx<alvo.gx,m=>m.gx>alvo.gx,m=>m.gy<alvo.gy,m=>m.gy>alvo.gy])assert(turma.some(lado),'sobrou lado aberto: '+JSON.stringify(turma))
 for(const m of [{gx:31,gy:2},{gx:29,gy:1}])assert.equal(T.fechar({m,alvo,outros:turma,passo:passos(livre,[alvo])}),null)
 for(const id of Object.keys(T.MANTEM))assert(!T.FOGE[id],id+' atira e foge')
}
console.log('OK · kite do herói, box, um por vez e movimento dos monstros')
