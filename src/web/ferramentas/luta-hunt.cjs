// Mede uma hunt: um herói do nível pedido, com o melhor equipamento até Épico que cai ou se compra, caça sozinho no auto farm, no banco local.
// node ferramentas/luta-hunt.cjs <mapas: 4,9,10,13,3> <classe> <nivel> [segundos=90] [kit=normal|troca]   ·   uma linha por mapa
// normal: a melhor arma da classe, sem jóia nem infusão. troca: a arma, a infusão e quatro jóias Médias (duas na arma, duas na secundária ou no colar) que rendem mais NAQUELA hunt.
// CADERNO=2000 começa com esses abates em toda página do Caderno de Caça (o bônus de cada grau: caderno.json).
// ARMA="id ou nome" veste essa arma no lugar da escolhida.
const {iniciar}=require('../servidor/teste/jogo.cjs')
const mapas=process.argv[2].split(',').map(Number),classe=process.argv[3],nivel=+process.argv[4],SEG=+(process.argv[5]||90),KIT=process.argv[6]||'normal',P='rp_pixel_private.'
const total=(n,x)=>{let t=x;for(let k=1;k<n;k++)t+=custo(k);return t};let custo
;(async()=>{const j=await iniciar({}),p=j.pagina,sql=j.banco.sql,eu=()=>j.contas[0].id;p.setDefaultTimeout(20000);const ate=(f,a,ms=20000)=>p.waitForFunction(f,a,{timeout:ms,polling:200})
 try{
  await j.entrar(p,classe,'Luta');const tab=await p.evaluate(()=>Array.from({length:220},(_,n)=>xpDoNivel(n+1)));custo=n=>tab[n-1]
  for(const mapa of mapas){
   const h=await p.evaluate(([L,mapa,troca,arma])=>{const c=classes.find(c=>c.id===p.c.id),eq={},R=rupteryaRPG,z=Frontier.special[mapa],nota=i=>(i.stats.atk||0)*3+(i.stats.def||0)+(i.stats.mdef||0)*.6+(i.stats.hp||0)/8;p.level=L
    const serve=(i,s)=>i.slot===s&&(i.minLevel||1)<=L&&i.rank<=3&&!i.premium&&!i.dropSource&&!i.echo&&!i.primitivo&&!i.id.includes('~')&&(!i.allowed||i.allowed.includes(c.id)),el0=RPCombate.papel(c.id).elemento,K=el0||R.classBase[c.id][2],fis=k=>['slash','pierce','blunt'].includes(k),tipoDe=i=>el0||(fis(i.stats.kind)?i.stats.kind:K)
    for(const s of Object.keys(Armory.slots)){if(s==='bag'||s==='loot'||s==='extra')continue;const l=R.items.filter(i=>serve(i,s)&&(s!=='weapon'||(el0?!fis(i.stats.kind):fis(i.stats.kind)))).sort((a,b)=>nota(b)-nota(a));if(l.length)eq[s]=l[0].id}
    let pecas=null,escolha='';const ids=z.kinds.filter(id=>!MOB_TYPES[id].passive&&!MOB_TYPES[id].boss),res=id=>R.monsterTypes[id].resist||{}
    if(troca){let m={v:-1};const CORES={fire:'fogo',ice:'gelo',holy:'sagrado',dark:'sombrio',nature:'natureza',poison:'veneno',magic:'magico',physical:'fisico'},J=17.5
     for(const i of R.items)if(serve(i,'weapon'))for(const el of [null,'fire','ice','holy','dark','poison','magic'])for(const cor of Object.keys(CORES)){
      const soma=o=>Object.values(o||{}).reduce((a,b)=>a+b,0),q={[tipoDe(i)]:100};if(el)q[el]=(q[el]||0)+Math.max(10,soma(i.stats.elements));else for(const [k,v] of Object.entries(i.stats.elements||{}))q[k]=(q[k]||0)+v
      if(cor==='physical'){for(const k in q)if(fis(k))q[k]*=1+J/100}else q[cor]=(q[cor]||0)+J
      const base=c.dmg+3*(L-1)+(i.stats.atk||0),v=ids.reduce((a,id)=>a+Object.entries(q).reduce((s,[k,n])=>s+n*(1-(res(id)[k]||0)/100),0),0)/ids.length*base/100;if(v>m.v)m={v,i,el,cor}}
     eq.weapon=m.i.id;const par=eq.offhand?'offhand':'weapon2',j2='joia-'+CORES[m.cor]+'-2',M='a'.repeat(24),N='b'.repeat(24);pecas={joias:{[M]:{s:2,p:[j2,j2],...(m.el?{el:m.el}:{})},...(eq.offhand?{[N]:{s:2,p:[j2,j2]}}:{})},starKeys:{bag:{},equipment:{weapon:M,...(eq.offhand?{offhand:N}:{})}}}
     escolha=m.i.name+' ('+RPCombate.nome(tipoDe(m.i))+')'+(m.el?' + infusão '+RPCombate.nome(m.el):'')+' + jóias '+CORES[m.cor]}
    if(arma){const i=R.items.find(i=>i.id===arma||i.name===arma);eq.weapon=i.id;escolha=i.name}
    return {eq,pocoes:POCOES,pecas,escolha,nome:z.name}},[nivel,mapa,KIT==='troca',process.env.ARMA||''])
   const bolsa=[];for(const t of ['vida','mana'])for(const id of h.pocoes[t])if(id!=='pocoes')for(let k=0;k<25;k++)bolsa.push(id)
   await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2],(data->'characters'->$2)||$1::jsonb),rev=rev+1 where user_id=$3`,[JSON.stringify({level:nivel,xp:0,kills:0,pots:100,equipment:{...h.eq,bag:'mochila-de-couro'},bag:bolsa,gold:5000,starKeys:{bag:{},equipment:{}},joias:{},...(h.pecas||{})}),classe,eu()])
   if(+process.env.CADERNO)await sql(`insert into ${P}caderno select $1,$2,id,$3 from ${P}cat_criaturas on conflict(user_id,heroi,criatura) do update set n=excluded.n`,[eu(),classe,+process.env.CADERNO]);const lido=async()=>(await sql(`select coalesce(sum(n),0)::int n from ${P}caderno where user_id=$1 and heroi=$2`,[eu(),classe]))[0].n,c0=await lido()
   await sql(`update ${P}players set x=1040,y=784 where user_id=$1`,[eu()])
   await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,classe);await ate(L=>p.level===L,nivel)
   await p.waitForTimeout(800);const s0=await p.evaluate(()=>{p.hp=p.maxhp;p.mp=p.maxmp;return {vida:p.maxhp,atk:rupteryaRPG.stats().atk}})
   await p.evaluate(i=>Frontier.go(i),mapa);await ate(i=>Frontier.huntAt(p)?.id===i&&monsters.length>5,mapa);await p.waitForTimeout(1200)
   const passa=await p.evaluate(()=>{const h=RPAfinidade.hunt(Frontier.huntAt(p));return h&&Math.round(h.media*100)}),liga=await p.evaluate(()=>{RHUNT.ligar();return RHUNT.farm().on})
   let morreu=0,minimo=100;const pocoes=()=>p.evaluate(()=>p.pots+rupteryaRPG.bag().filter(i=>/^pocao/.test(i)).length),q0=await pocoes(),t0=Date.now()
   while(liga&&Date.now()-t0<SEG*1000){const s=await p.evaluate(()=>({morto:p.dead,hp:Math.round(100*p.hp/p.maxhp),on:RHUNT.farm().on}));if(s.hp<minimo)minimo=s.hp;if(s.morto){morreu=Math.round((Date.now()-t0)/1000);break}if(!s.on)await p.evaluate(()=>RHUNT.ligar());await p.waitForTimeout(400)}
   const seg=(Date.now()-t0)/1000,gasto=q0-await pocoes();await p.evaluate(()=>RHUNT.desligar());await p.waitForTimeout(1500);const f=await j.personagem(0,classe),xp=total(f.level,f.xp)-total(nivel,0)
   console.log([h.nome,classe,nivel,KIT,'passa '+passa+'%','atk '+s0.atk,'vida '+s0.vida,liga?f.kills+' abates ('+(await lido()-c0)+' no caderno)':'farm recusado',liga?Math.round(xp/seg*3600)+' XP/h':'',liga?Math.round((f.gold-5000)/seg*3600)+' ouro/h':'',morreu?'MORREU aos '+morreu+' s':'vida mín '+minimo+'%','poções '+gasto,h.escolha].join(' · '))
   if(morreu)await p.evaluate(()=>document.querySelector('#respawn,#rp-respawn')?.click()).catch(()=>{})}
 }catch(e){console.log('erro '+classe+' '+String(e.message||e).slice(0,300)+' '+JSON.stringify(j.erros).slice(0,300))}finally{await j.fechar();process.exit(0)}})()
