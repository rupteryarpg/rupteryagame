// Medidor de balanceamento: para cada monstro, quanto tempo cada classe leva para matar e quanto do golpe do monstro passa.
// Usa as contas do próprio jogo (rupteryaRPG.calculateDamage, itens, livro de habilidades) em um personagem do nível do monstro
// com o melhor equipamento comum daquele nível. Uso: node ferramentas/balanco.cjs [arquivo.json com {id:nivel} para simular outros níveis]
'use strict'
const {iniciar}=require('../servidor/teste/jogo.cjs'),fs=require('node:fs')
const forcas=require('../servidor/habilidades.json'),troca=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):{}
;(async()=>{const j=await iniciar({}),p=j.pagina;await j.entrar(p,'glad')
 const linhas=await p.evaluate(({forcas,troca})=>{const R=rupteryaRPG,its=R.items,t=R.monsterTypes,js=Math.round
  const F=troca.formula?new Function('n','return '+troca.formula):n=>48+12*n+.29*n*n
  const ficha=(c,n)=>{const base=R.classBase[c.id],m={};
   for(const i of its){if(!i.slot||i.premium||i.echo||i.source||(i.level||1)>n||(i.allowed&&!i.allowed.includes(c.id)))continue;const v=(i.stats.atk||0)*3+(i.stats.def||0)+(i.stats.mdef||0)*.5+(i.stats.hp||0)/10;if(!m[i.slot]||v>m[i.slot].v)m[i.slot]={v,i}}
   const g={atk:0,def:0,mdef:0,hp:0};for(const {i} of Object.values(m))for(const k in g)g[k]+=i.stats[k]||0
   const k=n-1;return {atk:c.dmg+3*k+g.atk,def:base[0]+k+g.def,mdef:base[1]+Math.floor(.8*k)+g.mdef,hp:c.hp+15*k+g.hp,kind:base[2],resist:{}}}
  const ritmo=(c,n)=>{const f=forcas[c.id]||{},b=RPCombat.book[c.id]||{};let s=1/c.rate;for(const [k,min] of [['q',1],['e',5],['r',15],['f',20]])if(n>=min&&f[k]>0&&b[k]?.cd)s+=f[k]/b[k].cd;return s}
  const out=[]
  const lugares=Frontier.special.filter(z=>!z.room).map(z=>({name:z.name,ids:[...new Set(Frontier.everyMob().filter(m=>!m.passive&&(m.cfg.zone===z.id)).map(m=>m.id))]}))
  for(const m of Object.values(window.RPQuests?.G.mapas||{}))lugares.push({name:m.nome,ids:[...new Set(m.monstros.map(q=>q[1]))].filter(id=>!MOB_TYPES[id].boss)}) // rupturas das quests
  for(const z of lugares){const ids=z.ids
   for(const id of ids){const m=MOB_TYPES[id],d=t[id];if(!d)continue;const n=troca[id]||d.level||m.level||1,mudou=!!troca[id]||!!troca.formula
    const hp=mudou&&!troca.fixo?.includes(id)?js(F(n)):m.hp,dmg=mudou?js(7+2.15*n):m.dmg,alvo={def:mudou?5+js(n*.9):d.def,mdef:mudou?4+js(n*.7):d.mdef,resist:{}}
    const r=classes.map(c=>{const s=ficha(c,n),golpe=R.calculateDamage({[s.kind]:s.atk},alvo).total,dps=golpe*ritmo(c,n),mix=d.ataque||{[d.kind]:100},el=Object.entries(mix).filter(([k])=>!['slash','pierce','blunt'].includes(k)).sort((a,b)=>b[1]-a[1])[0]?.[0],golpeM=r=>R.calculateDamage(Object.fromEntries(Object.entries(mix).map(([k,pc])=>[k,dmg*.82*pc/100])),{...s,resist:r},80).total;return {ttk:hp*1.25/dps,pct:100*golpeM({})/s.hp,certo:el?100*golpeM({[el]:34})/s.hp:null,errado:el?100*golpeM({[el]:-17})/s.hp:null,el}})
    const med=k=>r.reduce((a,x)=>a+x[k],0)/r.length
    out.push({zona:z.name,id,nome:m.name,n,vida:js(hp*1.25),ttk:+med('ttk').toFixed(1),ttkMin:+Math.min(...r.map(x=>x.ttk)).toFixed(1),ttkMax:+Math.max(...r.map(x=>x.ttk)).toFixed(1),golpePct:+med('pct').toFixed(1),el:r[0].el,certo:r[0].el?+med('certo').toFixed(1):null,errado:r[0].el?+med('errado').toFixed(1):null})}}
  return out},{forcas,troca})
 await j.fechar();linhas.sort((a,b)=>a.n-b.n)
 for(const l of linhas)console.log(String(l.n).padStart(3),l.nome.padEnd(20),l.zona.padEnd(24),'vida',String(l.vida).padStart(6),'· cai em',String(l.ttk).padStart(5),'s ('+l.ttkMin+'–'+l.ttkMax+') · golpe tira',l.golpePct+'% da vida'+(l.el?' · protegido de '+l.el+' '+l.certo+'% · conjunto oposto '+l.errado+'%':''))
})().catch(e=>{console.error(e.message);process.exit(1)})
