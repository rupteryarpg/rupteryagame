// Gera servidor/forca-itens.sql (e a volta): os atributos novos de anéis, colares, peças de chefe e Ecos e a regra do despertar.
// Uso: node servidor/gerar-forca.cjs <pasta do jogo de antes>. Rode depois de npm run catalogo, se forca-itens.js ou eco.json mudar.
'use strict'
const fs=require('node:fs'),path=require('node:path'),P='rp_pixel_private.',ORDEM=['atk','def','mdef','hp','mp','crit']
const q="select id,base,atributos from "+P+"cat_itens order by id",ord=o=>o&&typeof o==='object'?Object.fromEntries(Object.entries(o).sort(([a],[b])=>a<b?-1:1).map(([k,v])=>[k,ord(v)])):o,igual=(a,b)=>JSON.stringify(ord(a))===JSON.stringify(ord(b))
;(async()=>{
 const antes=path.resolve(process.argv[2]),n=await require('./teste/navegador.cjs').abrir()
 const desperto=await n.pagina.evaluate(()=>Object.fromEntries(Armory.entries.filter(i=>i.desperto).map(i=>[i.id,i.desperto])));const jogo=await n.pagina.evaluate(()=>JSON.parse(JSON.stringify(rupteryaRPG.items.filter(i=>i.slot&&!i.id.includes('~')).map(i=>({id:i.id,base:i.id,atributos:i.stats})))));await n.fechar()
 const v=await require(path.join(antes,'servidor/teste/banco.cjs')).criar(),velho=new Map((await v.sql(q)).map(r=>[r.id,r.atributos]));await v.fechar()
 const ida={},volta={};for(const r of jogo)if(velho.has(r.id)&&!igual(r.atributos,velho.get(r.id))){ida[r.id]=r.atributos;volta[r.id]=velho.get(r.id);const k=ORDEM.find(k=>+r.atributos[k]),k0=ORDEM.find(k=>+velho.get(r.id)[k]);if(k!==k0&&velho.has(r.id+'~1'))throw Error('a forja muda de atributo em '+r.id)}
 const C=JSON.parse(fs.readFileSync(path.join(__dirname,'..','eco.json'),'utf8')),cfg={desligado:C.desligado,desperto:C.desperto,horas:C.horas,recarga:C.recarga,ouro:C.ouro,pecas:desperto}
 // Os graus de forja (~1 a ~10) somam no atributo principal novo, com a mesma conta do catálogo.
 const itens=(m,nota)=>`${nota}
with m(id,a) as (select key,value from jsonb_each($itens$${JSON.stringify(m)}$itens$::jsonb))
update ${P}cat_itens i set atributos=case when i.id=i.base then m.a else m.a||coalesce((select jsonb_build_object(k,(m.a->>k)::numeric+greatest(j*case when k in('hp','mp') then 5 else 1 end,floor((m.a->>k)::numeric*.04*j+.5)))
  from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o),(select split_part(i.id,'~',2)::int j) g where coalesce((m.a->>k)::numeric,0)<>0 order by o limit 1),'{}') end
from m where i.base=m.id;
`
 const T=fs.readFileSync(path.join(__dirname,'forca-itens.modelo.sql'),'utf8').split('-- [[VOLTA]]\n')
 const poe=t=>t.replace('[[CONFIG]]',()=>JSON.stringify(cfg)).replace('[[ITENS]]',()=>itens(ida,'-- Atributos novos: '+Object.keys(ida).length+' peças.')).replace('[[ANTES]]',()=>itens(volta,'-- Atributos de antes.'))
 fs.writeFileSync(path.join(__dirname,'forca-itens.sql'),poe(T[0]));fs.writeFileSync(path.join(__dirname,'desfazer-forca-itens.sql'),poe(T[1]))
 console.log(Object.keys(ida).length,'peças mudam;',Object.keys(desperto).length,'Ecos')
})().catch(e=>{console.error(e.message);process.exitCode=1})
