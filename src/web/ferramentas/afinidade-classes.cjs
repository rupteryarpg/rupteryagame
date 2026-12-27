// Quanto do golpe de cada classe passa em cada hunt de hunts.json, só na conta (sem lutar): node ferramentas/afinidade-classes.cjs [nivel=62]
// Três jeitos: a melhor arma da classe como ela vem; trocando arma, infusão e quatro jóias Médias de uma cor; e trocando também para armas de chefe, de Eco e Rúpnicas do nível.
const {iniciar}=require('../servidor/teste/jogo.cjs'),nivel=+(process.argv[2]||62)
;(async()=>{const j=await iniciar({}),p=j.pagina;try{await j.entrar(p,'glad')
 for(const l of await p.evaluate(L=>{const R=rupteryaRPG,fis=k=>['slash','pierce','blunt'].includes(k),n=RPCombate.nome,soma=o=>Object.values(o||{}).reduce((a,b)=>a+b,0),CORES=['fire','ice','holy','dark','nature','poison','magic','physical'],J=17.5,out=[]
  for(const c of classes)for(const z of Frontier.special.filter(z=>window.RP_HUNTS.hunts[z.key])){const el0=RPCombate.papel(c.id).elemento,K=el0||R.classBase[c.id][2],tipoDe=i=>el0||(fis(i.stats.kind)?i.stats.kind:K),ids=z.kinds.filter(id=>!MOB_TYPES[id].passive&&!MOB_TYPES[id].boss),res=ids.map(id=>R.monsterTypes[id].resist||{})
   const armas=(tudo)=>R.items.filter(i=>i.slot==='weapon'&&(i.minLevel||1)<=L&&!i.id.includes('~')&&!i.premium&&(!i.allowed||i.allowed.includes(c.id))&&(tudo||i.rank<=3&&!i.dropSource&&!i.echo&&!i.primitivo))
   const passa=q=>res.reduce((a,r)=>a+Object.entries(q).reduce((s,[k,v])=>s+v*(1-(r[k]||0)/100),0),0)/res.length
   const parte=(i,el,cor)=>{const q={[tipoDe(i)]:100};if(el)q[el]=(q[el]||0)+Math.max(10,soma(i.stats.elements));else for(const [k,v] of Object.entries(i.stats.elements||{}))q[k]=(q[k]||0)+v;if(cor==='physical'){for(const k in q)if(fis(k))q[k]*=1+J/100}else if(cor)q[cor]=(q[cor]||0)+J;return q}
   const forca=i=>c.dmg+3*(L-1)+(i.stats.atk||0),nat=armas().filter(i=>el0||fis(i.stats.kind)===fis(K)).sort((a,b)=>forca(b)-forca(a))[0],ref=forca(nat)
   const melhor=tudo=>{let m={v:-1};for(const i of armas(tudo))for(const el of [null,'fire','ice','holy','dark','poison','magic'])for(const cor of CORES){const v=passa(parte(i,el,cor))*forca(i)/ref;if(v>m.v)m={v,i,el,cor}}return m}
   const a=melhor(),b=melhor(true),t=m=>Math.round(m.v)+'% ('+m.i.name+', '+n(tipoDe(m.i))+(m.el?', infusão '+n(m.el):'')+', jóias '+n(m.cor)+')'
   out.push([z.name,c.name,'como vem '+Math.round(passa(parte(nat)))+'%','trocando '+t(a),'com chefe/Eco '+t(b)].join(' · '))}return out.sort()},nivel))console.log(l)
}catch(e){console.log('erro',e.message)}finally{await j.fechar();process.exit()}})()
