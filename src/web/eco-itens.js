// Cada Eco tem espólios próprios e cópias independentes dos três equipamentos do chefe.
// A referência de cada joia vem do catálogo atual. Não altera os originais.
const ecos=window.RPEcosDados={
 w_gryphon:['Grifo do Zênite','Bico de Gavião','Pluma do Zênite','dos Ventos','anel-de-inverno','asas-de-safira',173,'#63e3ed','bico'],
 w_rider:['Cavaleiro do Ocaso','Espora do Cavaleiro','Crina do Ocaso','do Ocaso','anel-da-fornalha','medalha-do-sol',96,'#b5a0ff','espora'],
 w_minotaur:['Minotauro de Bronze','Chifre do Minotauro','Casco de Bronze','do Labirinto','selo-de-esmeralda','gota-de-jade',191,'#66d9c9','chifre'],
 w_medusa:['Medusa de Âmbar','Presa da Medusa','Escama de Âmbar','da Serpente','olho-da-penumbra','lagrima-astral',235,'#ffc871','presa'],
 w_dragon:['Dragão Glacial','Garra do Dragão','Escama Glacial','do Degelo','anel-de-inverno','medalha-do-sol',181,'#7dcaff','garra'],
 w_demon:['Arauto da Fenda','Chifre do Arauto','Cinza da Fenda','da Fenda','olho-da-penumbra','amuleto-do-ossario',280,'#ee91ed','chifre']
}
const quarto=v=>typeof v==='number'?v/4:v&&typeof v==='object'?
 Object.fromEntries(Object.entries(v).map(([k,n])=>[k,quarto(n)])):v
for(const [id,[nome,parte,comum,titulo,anel,amuleto,angulo,cor,forma]] of Object.entries(ecos)){
 const source='eco-'+id.slice(2),boss='Eco · '+nome
 // 102 vira nível 50 (nivelItem, em armory.js): o mesmo nível em que os Ecos abrem (salas.json → eco.nivel).
 const base={kit:true,echo:true,source,boss,level:102,minLevel:102,price:0,premium:false,cor,angulo}
 function add(tipo,name,sellGold,rank,chance,glyph){
   entries.push({...base,id:source+'-'+tipo,name,slot:null,allowed:Object.keys(role),classes:Object.keys(role),
     rank,rarity:rarities[rank].name,sellGold,chance,stats:{},group:tipo==='trofeu'?'Troféus':'Partes de criatura',
     subtype:'Ferreiro · '+sellGold.toLocaleString('pt-BR')+' ouro',values:{},glyph,hands:0,stackLimit:1,weight:1})
 }
 add('trofeu','Troféu · '+nome,100000,4,.03,'trofeu')
 add('parte',parte,25000,2,.22,forma)
 add('vestigio',comum,1500,1,.75,'cristal')
 function gear(art,tipo,name,rank,chance,universal=false){
   const original=entries.find(i=>i.id===art),key=source+'-'+tipo
   const item={...original,...base,id:key,name:'Eco · '+name,rank,rarity:rarities[rank].name,chance:Math.round(chance*4000)/10000,
     echoOf:art,stats:quarto(original.stats),values:quarto(original.values),setId:null,enchantSlots:0,
     sellGold:[0,0,0,4500,9500,18000][rank]}
   if(universal)item.allowed=item.classes=Object.keys(role)
   sheet[key]??=sheet[art] // Eco com desenho próprio já tem casa na folha
   entries.push(item)
 }
 for(const m of entries.filter(v=>v.source===id)){
   const rank=Math.max(3,m.rank)
   gear(m.id,m.id,m.name,rank,rank===5?.002:rank===4?.006:.012)
 }
 gear(anel,'anel','Anel '+titulo,3,.02,true)
 gear(amuleto,'amuleto','Amuleto '+titulo,4,.01,true)
}
// Ícones originais em pixels inteiros. O esmalte segue a cor da variante.
const ecoPixels={
 trofeu:['..########..','.#43333334#.','#1#244442#1#','#2#34aa34#2#','.213abba312.','..123aa321..','...123321...','....#32#....','....#32#....','...#2442#...','..#233332#..','.1111111111.'],
 bico:['......####..','....#43432#.','...#4433221#','..#44332221#','.#44333321#.','#44333211#..','#33221111#..','#21##..12#..','#1#....12#..','#......11#..','.......##...'],
 espora:['.......#2#..','..#...#32#..','.#2#.#321#..','.#23#342#...','..#4322#....','##3abba32##.','..#3ba3#....','..#43232#...','.#32#.#21#..','.#2#...##...','..#.........'],
 chifre:['.........#4#','........#32#','........#31#','.......#431#','......#432#.', '.....#4331#.','..###4321#..','.#244332#...','#ba22321#...','#abb221#....','.#1111#.....'],
 presa:['..#######...','.#322abb2#..','.##344332#..','..#34432#...','..#34432#...','..#34321#...','..#34321#...','...#4321#...','...#432#....','....#42#....','.....#2#....','......##....'],
 garra:['...####.....','..#abba##...','.#a34433#...','.#3444332#..','.#43223321#.','.#21##3321#.','..##..#321#.','......#321#.','.....#432#..','....#431#...','....###.....'],
 cristal:['.....##.....','....#4a#....','...#44ab#...','..#44aab2#..','..#4aaa32#..','..#aaaa32#..','..#baa322#..','..#bb3321#..','...#b321#...','....#21#....','.....##.....']
}
const ecoIcons=new Map()
function ecoIcon(out,i){
 if(!ecoIcons.has(i.id)){
  const cv=document.createElement('canvas'),g=cv.getContext('2d')
  cv.width=cv.height=32
  const pal={'#':'#181720',1:'#6e391e',2:'#b46a32',3:'#ffc563',4:'#fff2c2',a:i.cor,b:'#434173'}
  ecoPixels[i.glyph].forEach((row,y)=>[...row].forEach((v,x)=>{
   if(pal[v]){g.fillStyle=pal[v];g.fillRect(4+x*2,4+y*2,2,2)}
  }))
  ecoIcons.set(i.id,'url('+cv.toDataURL()+')')
 }
 out.style.backgroundImage=ecoIcons.get(i.id)
 out.style.backgroundSize='32px 32px';out.style.backgroundPosition='center';out.style.backgroundRepeat='no-repeat'
 return out
}
