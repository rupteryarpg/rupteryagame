// Os 30 pets da lista de 29/12/2026 no servidor (servidor/pets-trinta.sql): cada efeito dá a conta certa, com o pet e sem ele, e a força fica dentro da raridade.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const C=JSON.parse(fs.readFileSync(path.join(__dirname,'..','..','pets.json'),'utf8')),{novos}=require('../gerar-pets.cjs'),{criar}=require('./banco.cjs'),P='rp_pixel_private.'
const perto=(a,b,t,m)=>assert(Math.abs(a-b)<=t,m+': '+a+' e não '+b)
;(async()=>{
 const b=await criar({url:process.env.PG_URL}),um=async(q,v)=>(await b.sql(q,v))[0],J=JSON.stringify
 assert.equal(novos.length,30);assert.equal(novos.filter(k=>C.pets[k].rank===1).length,16);assert.equal(novos.filter(k=>C.pets[k].rank===2).length,14);assert.equal(novos.filter(k=>C.pets[k].voa).length,10);assert.equal(novos.filter(k=>C.pets[k].loja).length,4)
 // A chance por monstro é a da raridade, e nenhuma passiva mexe em queda de item.
 for(const k of novos){const p=C.pets[k];assert(!('drop' in p.ef),k);for(const [,n] of p.quedas)assert.equal(n,p.rank===1?4000:10000)}
 assert.equal(new Set(novos.map(k=>Object.keys(C.pets[k].ef)[0])).size,30,'passiva repetida')
 // 1. Ficha: um herói de verdade, nível 100, com e sem cada pet.
 const u=await b.usuario(),nome='Trinta';await u.jogo('join',{class_id:'glad',nick:nome});await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,level:1})
 const poe=async o=>{await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,J(o)]);return u.jogo('join',{class_id:'glad',nick:nome})}
 const com=async(k,o={})=>(await poe({level:100,gold:5000,bag:[],pets:{tem:k?[k]:[],ativo:k||null},...o})).ficha,sem=await com(null),n=(f,k)=>+(f[k]||0)
 const soma={escorpiao:'penetra',ossos:'elite',gargula:'firmeza',livro:'habilidade',mamute:'critdano',urubu:'roubo',burrico:'espacos'}
 for(const [k,c] of Object.entries(soma)){const f=await com(k);perto(n(f,c)-n(sem,c),C.pets[k].ef[c],1e-9,k);assert.equal(+f.atk,+sem.atk)}
 assert.equal(+(await com('foca')).hp,Math.round(+sem.hp*1.03));assert.equal(+(await com('caranguejo')).def,Math.round(+sem.def*1.05));perto(+(await com('macaco')).ritmo,+sem.ritmo/1.02,1e-6,'macaco')
 assert.equal(+(await com('salamandra')).elementos.fire,(+sem.elementos?.fire||0)+3)
 // Ficha falsa e pet que não está na coleção não valem.
 assert.equal((await poe({level:100,pets:{tem:['lobo'],ativo:'foca'}})).ficha.pet,undefined)
 // Poder: nenhum Incomum novo passa do Lobo e nenhum Raro novo passa do Dragãozinho; o Rúpnico de antes não muda.
 const poder=async k=>+(await um(`select ${P}poder($1::jsonb) v`,[J(await com(k))])).v,base=await poder(null),ganho={};for(const k of [...novos,'lobo','grifo','leao','cerbero','touro'])ganho[k]=+(100*(await poder(k)/base-1)).toFixed(2)
 const teto=Math.max(ganho.cerbero,ganho.grifo);for(const k of novos)assert(ganho[k]<=teto,k+' dá '+ganho[k]+'% de Poder; Épico dá '+teto+'%')
 // 2. Monstro quase caído: só abaixo de 25%, e multiplica com as passivas dos conjuntos.
 const golpe=async(f,vida)=>+(await um(`select mult m from ${P}passiva_golpe('{}',$1::jsonb,'1','g',$2,0)`,[J(f),vida])).m,jac={pet:C.pets.jacare.ef}
 perto(await golpe(jac,24.9),1.06,1e-9,'jacaré');perto(await golpe(jac,25),1,0,'jacaré em 25%');perto(await golpe({},10),1,0,'sem pet');const g={teto:15,golpes:[{k:'x',v:5,tipo:'fraca',vida:30}]}
 perto(await golpe(g,20),1.05,1e-9,'conjunto');perto(await golpe({...g,...jac},20),1.05*1.06,1e-9,'conjunto e jacaré');perto(await golpe({...g,...jac},28),1.05,1e-9,'conjunto, 28%')
 // 3. Custo de mana e recarga: Q, E, R e F; o ataque comum não muda.
 const uso=async(pet,k)=>{const r=await um(`select st from ${P}registrar_usos('{"mp":1000}',$1,$2::jsonb,$3::jsonb,0)`,['glad',J({mp:1000,regen:0,ritmo:1,nivel:100,...(pet?{pet:C.pets[pet].ef}:{})}),J([[k,0]])]);const agora=Date.now()/1000;return {mp:1000-+r.st.mp,cd:+r.st.cd[k]-agora}}
 for(const k of ['q','e','r','f']){const a=await uso(null,k),m=await uso('cavalomarinho',k),e=await uso('escaravelho',k);perto(m.mp,Math.round(a.mp*.95),.51,'mana de '+k);perto(m.cd,a.cd,.4,'recarga de '+k);perto(e.cd,a.cd*.97,.4,'recarga com o escaravelho '+k);assert.equal(e.mp,a.mp);if(a.cd>10)assert(e.cd<a.cd-.15,k)}
 {const a=await uso(null,'a'),e=await uso('escaravelho','a');perto(e.cd,a.cd,.25,'ataque comum')}
 // 4. Morte: 15% da perda a menos; bênção continua zerando.
 const morre=async(pets,mais={})=>+(await um(`select detalhe->>'perdeu' v from ${P}custo_morte($1::jsonb)`,[J({level:80,xp:0,...(pets?{pets}:{}),...mais})])).v,cheia=await morre(null)
 perto(await morre({tem:['aranha'],ativo:'aranha'}),cheia*.85,1.01,'aranha');assert.equal(await morre({tem:['aranha'],ativo:null}),cheia);assert.equal(await morre({tem:['lobo'],ativo:'aranha'}),cheia);assert.equal(await morre({tem:['aranha'],ativo:'aranha'},{bencao:true}),0)
 // 5. Recompensa: XP em party, ouro do baú e mana do abate.
 const H='{"level":60,"xp":0,"gold":0,"kills":1,"pots":0,"bag":[],"equipment":{}}'
 const media=async(pet,campo,f={},modo='caca')=>+(await um(`select avg((x.premio->>$2)::numeric) m from generate_series(1,2500) g,lateral ${P}premiar(jsonb_build_object('n',g)||$3::jsonb,'{}','glad',jsonb_build_object('espacos',99,'mp',10)||$1::jsonb,'w_centaur',3,0,1,false,$4,null) x`,[J({...f,...(pet?{pet:C.pets[pet].ef}:{})}),campo,H,modo])).m
 const dupla={xpparty:1.25},xp=await media(null,'xp',dupla),so=await media(null,'xp');perto(await media('panda','xp',dupla)/xp,1.03,.004,'panda em party');perto(await media('panda','xp')/so,1,.0005,'panda sozinho');perto(await media('panda','xp',{xpparty:1})/so,1,.0005,'panda sozinho na caçada')
 const abate=async(kills,grau=0,modo='caca')=>(await um(`select x.premio p,x.c from ${P}premiar($1::jsonb,'{}','glad',$2::jsonb,'w_centaur',3,$3,1,false,$4,null) x`,[J({...JSON.parse(H),kills}),J({espacos:99,mp:10,pet:C.pets.mimico.ef}),grau,modo]))
 for(const grau of [0,4]){const r=await abate(99,grau),um_=r.p.ouro-r.p.cofre,mult=[1,1.5,2,3,5][grau];assert(r.p.cofre>0);perto(r.p.cofre,um_*5/mult,1,'cofre no grau '+grau);assert.equal(+r.c.gold,r.p.ouro)}
 assert.equal((await abate(98)).p.cofre,undefined);assert.equal((await abate(100)).p.cofre,undefined);assert.equal((await abate(99,0,'sala')).p.cofre,undefined)
 const mana=async(mp,pet='broto')=>+(await um(`select x.st->>'mp' v from ${P}premiar($1::jsonb,$2::jsonb,'glad',$3::jsonb,'w_centaur',3,0,1,false,'caca',null) x`,[H,J({mp}),J({espacos:99,mp:1000,pet:C.pets[pet].ef})])).v
 assert.equal(await mana(500),510);assert.equal(await mana(995),1000);assert.equal(await mana(500,'lobo'),500)
 // 6. Espólio: 5% a mais nas quatro vendas, só no que cai de monstro. O jogador não escolhe o preço.
 const esp=(await b.sql(`select t.id,t.venda from ${P}cat_itens t join ${P}cat_espolio e on e.item=t.id where t.slot is null and t.venda>=20 and t.grupo is distinct from 'Consumíveis' group by 1,2 order by t.venda desc limit 2`)),peca=await um(`select id,venda from ${P}cat_itens where slot='ring' and kit and base=id and venda>100 and not premium and fonte is null limit 1`)
 const [x,y]=esp,bolsa=[x.id,x.id,y.id,peca.id],tudo=2*x.venda+y.venda
 for(const [pet,m] of [[null,1],['rato',1.05]]){
  await com(pet,{gold:0,bag:bolsa});await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,level:1})
  let r=await u.jogo('vender',{posicao:0,item:x.id,quantas:2});assert.equal(r.erro,undefined);assert.equal(r.detalhe.ganho,Math.floor(2*x.venda*m),'vender '+pet)
  await com(pet,{gold:0,bag:bolsa});r=await u.jogo('vender_lote',{pecas:[[0,x.id,2],[2,y.id,1],[3,peca.id,1]]});assert.equal(r.erro,undefined);assert.equal(+r.detalhe.ganho,Math.floor(tudo*m+peca.venda),'lote '+pet)
  await com(pet,{gold:0,bag:bolsa});r=await u.jogo('vender_espolio',{});assert.equal(+r.detalhe.ganho,Math.floor(tudo*m),'espólio '+pet);assert.equal(r.heroi.gold,Math.floor(tudo*m));assert.deepEqual(r.heroi.bag,[peca.id])
 }
 // Mochila cheia: o espólio que vira ouro na hora também vale 5% a mais.
 const troca=async pet=>+(await um(`select avg((x.premio->>'troca')::numeric) m from generate_series(1,6000) g,lateral ${P}premiar(jsonb_build_object('n',g)||$1::jsonb,'{}','glad',jsonb_build_object('espacos',0,'mp',10)||$2::jsonb,'w_centaur',3,4,1,false,'caca',null) x`,[H,J(pet?{pet:C.pets[pet].ef}:{})])).m,vira=await troca(null);assert(vira>0);perto(await troca('rato')/vira,1.05,.035,'mochila cheia')
 // Farm offline: as duas contas estão na função que paga a volta.
 {const o=(await um(`select pg_get_functiondef(to_regprocedure('${P}offline_pagar(uuid,timestamptz)')) d`)).d;if(o){assert(o.includes("'cofre')::numeric/nullif"));assert(o.includes('espolio_vale(f,i.id,i.venda))::bigint'));assert(!o.includes('q::bigint*i.venda;continue; end if;\n    elsif'))}}
 assert.equal((await um(`select has_function_privilege('authenticated','${P}espolio_vale(jsonb,text,numeric)','execute') t`)).t,false)
 // 7. Caem de onde a tabela diz; os da loja, de nada.
 for(const k of novos.filter(k=>!C.pets[k].loja)){const q=(await um(`select ${P}pet_sorteio($1,1e9) v`,[C.pets[k].quedas[0][0]])).v;assert(q.includes('pet-'+k),k)}
 const nunca=(await b.sql(`select distinct x from ${P}cat_areas a,lateral unnest(${P}pet_sorteio(a.chave,1e9)) x`)).map(r=>r.x);for(const k of novos)assert.equal(nunca.includes('pet-'+k),!C.pets[k].loja,k)
 console.log('30 pets no servidor OK · ganho de Poder (%):',Object.entries(ganho).filter(([,v])=>v).map(([k,v])=>k+' '+v).join(', '));await b.fechar();process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
