// Pets no servidor (servidor/pets.sql): dados iguais aos do jogo, quem cai onde e com que chance, coleção, nível 20, Mercado e efeitos. Pets de quest (servidor/pets-missao.sql).
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const C=JSON.parse(fs.readFileSync(path.join(__dirname,'..','..','pets.json'),'utf8')),{criar}=require('./banco.cjs'),P='rp_pixel_private.'
;(async()=>{
 // As migrações de armas não têm reversão. Guarde as funções que elas substituem para o teste histórico do passo 5.
 let anteriores
 const b=await criar({camadas:false,antesDasArmas:async db=>{
  anteriores=(await db.query("select pg_get_functiondef(oid) src from pg_proc where pronamespace='rp_pixel_private'::regnamespace and prokind='f' and proname in ('guardar','atributos_peca','jogo_command','runa_ficha','runa_golpe')")).rows
 }}),um=async(q,v)=>(await b.sql(q,v))[0]
 const preFaixas=await b.sql("select pg_get_functiondef(oid) src from pg_proc where pronamespace='rp_pixel_private'::regnamespace and prokind='f' and proname in ('premiar','offline_pagar','jogo_command','pet_sorteio')")
 for(const f of ['saque-camadas.sql','pets-ecos-faixas.sql','pets-hunts-chefes.sql'])await b.db.exec(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))
 // 1. A mesma tabela nos dois lados.
 assert.deepEqual((await um(`select valor from ${P}cat_config where chave='pets'`)).valor,C)
 const itens=await b.sql(`select id,raridade,venda,slot,loja,nivel from ${P}cat_itens where id like 'pet-%'`);assert.equal(itens.length,Object.keys(C.pets).length)
 for(const i of itens){const p=C.pets[i.id.slice(4)];assert.equal(i.raridade,p.rank);assert.equal(i.venda,p.missao?0:C.venda[p.rank]);assert.equal(i.nivel,p.nivel||C.nivel);assert.equal(!!(p.missao||p.loja),!p.quedas.length);assert.equal(i.slot,null);assert.equal(i.loja,null)}
 const chaves=new Set((await b.sql(`select chave from ${P}cat_areas where caca`)).map(r=>r.chave)),chefes=new Set((await b.sql(`select id from ${P}cat_criaturas where chefe`)).map(r=>r.id))
 for(const [id,p] of Object.entries(C.pets))for(const [onde,n] of p.quedas)assert(chaves.has(onde)||chefes.has(onde)||onde==='eco'||onde==='bau',id+' cai em '+onde),assert(n>=20)
 // 2. Conta, herói e mochila.
 const u=await b.usuario();await u.jogo('join',{class_id:'glad',nick:'Dono de Pet'})
 const heroi=async()=>(await um(`select data->'characters'->'glad' c from ${P}world_accounts where user_id=$1`,[u.id])).c
 const poe=async o=>{await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,JSON.stringify(o)]);return u.jogo('join',{class_id:'glad',nick:'Dono de Pet'})}
 await poe({level:1,bag:['pet-lobo','pet-fenix','pet-lobo'],gold:5000,equipment:{},starKeys:{},joias:{}})
 await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,level:1})
 // Sem nível de uso: herói de nível 1 já adota.
 let r;const semPet=(await poe({level:1})).ficha;assert.equal(semPet.pet,undefined)
 r=await u.jogo('pet_adotar',{posicao:1,item:'pet-lobo'});assert.equal(r.erro,'mudou')
 r=await u.jogo('pet_adotar',{posicao:0,item:'pet-lobo'});assert.equal(r.ok,true);assert.deepEqual(r.heroi.pets,{tem:['lobo'],ativo:'lobo'});assert.deepEqual(r.heroi.bag,['pet-fenix','pet-lobo'])
 assert.equal(+r.ficha.poder,+semPet.poder*1.03);assert.equal(r.ficha.pet.id,'lobo')
 r=await u.jogo('pet_adotar',{posicao:1,item:'pet-lobo'});assert.equal(r.erro,'pet_repetido')
 r=await u.jogo('pet_chamar',{pet:'fenix'});assert.equal(r.erro,'sem_pet')
 r=await u.jogo('pet_adotar',{posicao:0,item:'pet-fenix'});assert.equal(r.heroi.pets.ativo,'lobo')
 r=await u.jogo('pet_chamar',{pet:'fenix'});assert.equal(r.ficha.pet.id,'fenix');assert.equal(+r.ficha.poder,+semPet.poder)
 r=await u.jogo('pet_chamar',{pet:null});assert.equal(r.heroi.pets.ativo,null);assert.equal(r.ficha.pet,undefined)
 r=await u.jogo('pet_guardar',{pet:'fenix'});assert.deepEqual(r.heroi.pets.tem,['lobo']);assert.deepEqual(r.heroi.bag,['pet-lobo','pet-fenix'])
 r=await u.jogo('pet_guardar',{pet:'fenix'});assert.equal(r.erro,'sem_pet')
 // O jogador não ganha pet mandando o pedido por conta própria, e a ficha falsa é ignorada.
 await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,level:1,pets:{tem:['dragao'],ativo:'dragao'},character:{pets:{tem:['dragao'],ativo:'dragao'}}});assert.deepEqual((await heroi()).pets,{tem:['lobo'],ativo:null})
 // Venda de espólio não leva pet; o Mercado leva.
 await poe({bag:['pet-lobo','osso-antigo']});r=await u.jogo('vender_espolio',{});assert.deepEqual(r.heroi.bag,['pet-lobo'])
 r=await u.jogo('mercado_anunciar',{posicao:0,item:'pet-lobo',preco:1000});assert.equal(r.detalhe.anunciou,'pet-lobo');assert.deepEqual(r.heroi.bag,[])
 const v=await b.usuario();await v.jogo('join',{class_id:'glad',nick:'Comprador'});await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad,gold}','5000'),rev=rev+1 where user_id=$1`,[v.id]);await v.jogo('join',{class_id:'glad',nick:'Comprador'});await v.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,level:1})
 const lista=await v.jogo('mercado_listar',{}),of=lista.detalhe.ofertas.find(o=>o[1]==='pet-lobo');r=await v.jogo('mercado_comprar',{id:of[0]});assert(r.heroi.bag.includes('pet-lobo'))
 // 3. Dano verdadeiro: soma o mesmo, seja qual for a defesa.
 const f={atk:200,poder:1.1,kind:'slash',elementos:{},bonus:{},fisico:0},dif=async(def,res)=>{const q=await um(`select ${P}forca($1::jsonb,m) a,${P}forca($1::jsonb||'{"pet":{"verdadeiro":8}}',m) b from (select (jsonb_populate_record(c,jsonb_build_object('def',$2::int,'resist',$3::jsonb))).* from ${P}cat_criaturas c limit 1) m`,[JSON.stringify(f),def,JSON.stringify(res)]);return +(q.b-q.a).toFixed(6)}
 assert.equal(await dif(0,{}),17.6);assert.equal(await dif(300,{slash:100}),17.6)
 // 4. Ouro e XP na média, e a chance de cair na conta certa (chances aumentadas só neste banco de teste).
 const media=async(pet,campo,modo='caca')=>+(await um(`select avg((x.premio->>$2)::numeric) m from generate_series(1,1500) g,lateral ${P}premiar(jsonb_build_object('n',g)||'{"level":60,"xp":0,"gold":0,"kills":1,"pots":0,"bag":[],"equipment":{}}','{}','glad',jsonb_build_object('espacos',99,'mp',10,'pet',$1::jsonb),'w_centaur',3,0,1,false,$3,null) x`,[JSON.stringify(pet),campo,modo])).m
 for(const [k,campo] of [['ouro','ouro'],['xp','xp']]){const a=await media({},campo),c=await media({[k]:10},campo);assert(Math.abs(c/a-1.1)<.03,k+' '+c/a)}
 await b.sql(`update ${P}cat_config set valor=jsonb_set(valor,'{pets,cervo,quedas}','[["ceu",10]]') where chave='pets'`)
 const cai=async(grau,risco,pet={})=>+(await um(`select avg((x.premio->'itens' ? 'pet-cervo')::int) m from generate_series(1,2500) g,lateral ${P}premiar(jsonb_build_object('n',g)||'{"level":60,"xp":0,"gold":0,"kills":1,"pots":0,"bag":[],"equipment":{}}','{}','glad',jsonb_build_object('espacos',99,'mp',10,'pet',$3::jsonb),'w_centaur',3,$1,1,$2,'caca',null) x`,[grau,risco,JSON.stringify(pet)])).m
 for(const [g,ri,pet,esp] of [[0,false,{},.1],[0,true,{},.15],[1,false,{},.105],[0,false,{drop:50},.15],[4,false,{},.125]]){const m=await cai(g,ri,pet);assert(Math.abs(m-esp)<.032,'queda '+[g,ri,m,esp])}
 // Força a queda para testar o destino sem depender da sorte.
 await b.sql(`update ${P}cat_config set valor=jsonb_set(valor,'{pets,cervo,quedas}','[["ceu",1]]') where chave='pets'`)
 // Fora da hunt dela, nunca. Mochila cheia não perde o pet.
 assert.equal(+(await um(`select count(*) n from generate_series(1,800) g,lateral ${P}premiar(jsonb_build_object('n',g)||'{"level":60,"xp":0,"gold":0,"kills":1,"pots":0,"bag":[],"equipment":{}}','{}','glad','{"espacos":99,"mp":10}','w_centaur',2,4,1,false,'caca',null) x where x.premio->'itens' ? 'pet-cervo'`)).n,0)
 assert.equal((await um(`select x.c->'bag' ? 'pet-cervo' t from ${P}premiar('{"level":60,"xp":0,"gold":0,"kills":1,"pots":0,"bag":[],"equipment":{}}','{}','glad','{"espacos":0,"mp":10}','w_centaur',3,4,1,false,'caca',null) x`)).t,true)
 for(const [onde,pet] of [['w_dragon','dragao'],['w_gryphon','grifo']]){await b.sql(`update ${P}cat_config set valor=jsonb_set(valor,$1::text[],$2::jsonb) where chave='pets'`,[['pets',pet,'quedas'],JSON.stringify([[onde,1]])]);assert((await um(`select x.premio->'itens' i from ${P}premiar('{"level":60,"xp":0,"gold":0,"kills":1,"pots":0,"bag":[],"equipment":{}}','{}','glad','{"espacos":99,"mp":10}',$1,-1,0,1,false,'sala',null) x`,[onde])).i.includes('pet-'+pet))}
 await b.sql(`update ${P}cat_config set valor=jsonb_set(valor,'{pets,fenix,quedas}','[["bau",1]]') where chave='pets'`)
 assert((await um(`select x.premio->'itens' i from ${P}dungeon_bau('{"level":60,"xp":0,"gold":0,"bag":[],"equipment":{}}','glad','{"espacos":99}',40,2) x`)).i.includes('pet-fenix'))
 // O bônus de drop vale no equipamento do chefe: no próprio dele (chance da peça) e no comum (20%). Sem pet, nada muda; nunca passa de 100%.
 await b.sql(`update ${P}cat_itens set chance=.4 where fonte='w_dragon' and base=id`)
 const chefe=async drop=>await um(`select avg((exists(select from jsonb_array_elements_text(x.premio->'itens') i join ${P}cat_itens t on t.id=i where t.id=(select min(id) from ${P}cat_itens where fonte='w_dragon' and base=id)))::int)::float8 dele,
   avg((exists(select from jsonb_array_elements_text(x.premio->'itens') i join ${P}cat_itens t on t.id=i where t.fonte is null and t.slot is not null))::int)::float8 comum
   from generate_series(1,1500) g,lateral ${P}premiar(jsonb_build_object('n',g)||'{"level":60,"xp":0,"gold":0,"kills":1,"pots":0,"bag":[],"equipment":{}}','{}','glad',$1::jsonb,'w_dragon',-1,0,1,false,'sala',null) x`,[JSON.stringify({espacos:99,mp:10,...(drop?{pet:{drop}}:{})})])
 for(const [drop,dele,comum] of [[0,.4,.2],[50,.6,.3],[400,1,1]]){const m=await chefe(drop);assert(Math.abs(m.dele-dele)<.045&&Math.abs(m.comum-comum)<.04,'chefe '+JSON.stringify([drop,m]))}
 // 4b. Pets de quest: nível 10, um sorteado entre os que faltam, efeito certo em cada herói, sem venda e fora de toda queda.
 {const Q=Object.keys(C.pets).filter(k=>C.pets[k].missao).sort();assert.deepEqual(Q,['camaleao','lebre','mariposa'])
  const dar=async(c,n=1)=>b.sql(`select x.item,x.c from generate_series(1,${n}) g,lateral ${P}pet_missao_dar($1::jsonb||jsonb_build_object('n',g)) x`,[JSON.stringify(c)])
  const conta={};for(const {item} of await dar({bag:['osso-antigo']},1500))conta[item]=(conta[item]||0)+1
  assert.deepEqual(Object.keys(conta).sort(),Q.map(k=>'pet-'+k));for(const k in conta)assert(Math.abs(conta[k]/1500-1/3)<.05,'sorteio '+k+' '+conta[k])
  let [x]=await dar({bag:['pet-lebre'],pets:{tem:['mariposa','lobo'],ativo:null}});assert.equal(x.item,'pet-camaleao');assert.deepEqual(x.c.bag,['pet-lebre','pet-camaleao'])
  ;[x]=await dar({bag:x.c.bag,pets:x.c.pets});assert.equal(x.item,null);assert.deepEqual(x.c.bag,['pet-lebre','pet-camaleao'])
  ;[x]=await dar({});assert.equal(x.c.bag.length,1)
  for(const [classe,canal] of [['glad','fisico'],['arch','fisico'],['monk','fisico'],['dwarf','fisico'],['viking','fisico'],['mage','magico'],['pyro','magico'],['clerig','magico']]){
   const w=await b.usuario(),nome='Quest '+classe;await w.jogo('join',{class_id:classe,nick:nome});await w.jogo('sync',{class_id:classe,x:1040,y:784,dir:3,level:1})
   const poeQ=async o=>{await b.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$3::text],(data->'characters'->$3::text)||$2::jsonb),rev=rev+1 where user_id=$1`,[w.id,JSON.stringify(o),classe]);return w.jogo('join',{class_id:classe,nick:nome})}
   await poeQ({level:9,bag:['pet-camaleao','pet-lebre','pet-mariposa','pet-lobo'],gold:5000,equipment:{},starKeys:{},joias:{}});await w.jogo('sync',{class_id:classe,x:1040,y:784,dir:3,level:1})
   const sem=(await poeQ({level:10})).ficha
   assert.equal((await w.jogo('vender',{posicao:0,item:'pet-camaleao'})).erro,'pet_missao');assert.equal((await w.jogo('mercado_anunciar',{posicao:0,item:'pet-camaleao',preco:10})).erro,'pet_missao')
   let q=await w.jogo('pet_adotar',{posicao:0,item:'pet-camaleao'});assert.equal(q.heroi.pets.ativo,'camaleao');assert.equal(+(q.ficha[canal]||0),+(sem[canal]||0)+1,classe);const outro=canal==='fisico'?'magico':'fisico';assert.equal(+(q.ficha[outro]||0),+(sem[outro]||0))
   // No golpe: 1% a mais, na defesa que for.
   const forca=async f=>+(await um(`select ${P}forca($1::jsonb,m) v from (select c.* from ${P}cat_criaturas c where id='w_skull') m`,[JSON.stringify(f)])).v
   assert(Math.abs(await forca(q.ficha)/await forca(sem)-1.01)<.0002,classe+' golpe')
   await w.jogo('pet_adotar',{posicao:0,item:'pet-lebre'});q=await w.jogo('pet_chamar',{pet:'lebre'});assert.equal(+q.ficha.vidaseg,+(sem.vidaseg||0)+.3);assert.equal(+q.ficha.regen,+sem.regen);assert.equal(+(q.ficha[canal]||0),+(sem[canal]||0))
   await w.jogo('pet_adotar',{posicao:0,item:'pet-mariposa'});q=await w.jogo('pet_chamar',{pet:'mariposa'});assert.equal(+(+q.ficha.regen-sem.regen).toFixed(6),.5);assert.equal(+q.ficha.poder,+sem.poder);assert.equal(+(q.ficha.vidaseg||0),+(sem.vidaseg||0))
   const novo=(await poeQ({level:1})).ficha;assert.equal(novo.pet.id,'mariposa','pet conta desde o nível 1')
  }
  // O jogador não chega à função que dá o pet.
  assert.equal((await um(`select has_function_privilege('authenticated','${P}pet_missao_dar(jsonb)','execute') t`)).t,false)
 }
 // 5. Rodar de novo não muda nada; desfazer devolve as funções; aplicar outra vez funciona e a coleção continua.
 const retrato=async()=>(await um(`select md5(string_agg(pg_get_functiondef(p.oid),'' order by p.oid::regprocedure::text)) m from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.prokind='f'`)).m
 const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),final=await retrato(),donos=(await heroi()).pets
 // Retira as probabilidades forçadas nos casos anteriores, depois as migrações posteriores à tabela de pets.
 await b.sql(`update ${P}cat_config set valor=$1::jsonb where chave='pets'`,[JSON.stringify(require('./pets-antes-faixas.json'))])
 for(const {src} of preFaixas)await b.db.exec(src)
 for(const f of ['pets-hunt-cinco','dg-tentativa','pets-lendarios'])await b.db.exec(ler('desfazer-'+f+'.sql'))
 for(const {src} of anteriores)await b.db.exec(src)
 await b.db.exec(ler('desfazer-saque-unificado.sql'))
 const antes=await retrato()
 // pets-missao.sql refaz pet_ficha: pets-trinta.sql vai sempre depois dele.
 await b.db.exec(ler('pets-trinta.sql'));assert.equal(await retrato(),antes);await b.db.exec(ler('pets-missao.sql'));await b.db.exec(ler('pets-trinta.sql'));assert.equal(await retrato(),antes)
 const T=require('../gerar-pets.cjs');assert.equal(ler('pets-trinta.sql'),T.montar());assert.equal(ler('desfazer-pets-trinta.sql'),T.desfazer())
 await b.db.exec(ler('desfazer-pets-trinta.sql'));assert.deepEqual((await um(`select valor from ${P}cat_config where chave='pets'`)).valor.pets.rato,undefined);assert.equal((await um(`select count(*)::int n from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.prokind='f' and pg_get_functiondef(p.oid) ~ 'pets-trinta|espolio_vale'`)).n,0);const base=await retrato()
 await b.db.exec(ler('desfazer-pets-missao.sql'));assert.equal((await um(`select count(*)::int n from ${P}cat_config s,lateral jsonb_each(s.valor->'pets') where s.chave='pets'`)).n,Object.keys(C.pets).length-T.novos.length-3)
 await b.db.exec(ler('pets.sql'));await b.db.exec(ler('pets-missao.sql'));assert.equal(await retrato(),base)
 await b.db.exec(ler('pets-chefes.sql'));assert.equal(await retrato(),base)
 // inferno-e-praga.sql, rupturas.sql, venda-de-tudo.sql, bolsa-trancada.sql e saque-e-dungeon.sql mexem no mesmo trecho de premiar: saem antes, na ordem inversa; classes-itens.sql e segue-lider.sql, antes de todos.
 await b.db.exec(ler('desfazer-forja-12.sql'))/* entra por último */;await b.db.exec(ler('desfazer-bau-cores.sql'));await b.db.exec(ler('desfazer-vitrine.sql'))/* entra por último */;await b.db.exec(ler('desfazer-farm-offline.sql'));await b.db.exec(ler('desfazer-filtro-de-itens.sql'));await b.db.exec(ler('desfazer-vip.sql'));await b.db.exec(ler('desfazer-eco-nivel.sql'));await b.db.exec(ler('desfazer-epico-mais-raro.sql'))/* entra por último */;await b.db.exec(ler('desfazer-venda-na-caca.sql'));await b.db.exec(ler('desfazer-defesas.sql'));await b.db.exec(ler('desfazer-xp-do-55.sql'));await b.db.exec(ler('desfazer-quests-ganhos.sql'));await b.db.exec(ler('desfazer-quests-em-ordem.sql'));await b.db.exec(ler('desfazer-mecanicas-pesadelos.sql'));await b.db.exec(ler('desfazer-hunts-60-a-100.sql'));await b.db.exec(ler('desfazer-runas.sql'));await b.db.exec(ler('desfazer-hunts-party.sql'));await b.db.exec(ler('desfazer-caderno.sql'));await b.db.exec(ler('desfazer-hunts-novas.sql'));await b.db.exec(ler('desfazer-sem-host.sql'));await b.db.exec(ler('desfazer-bau-premier.sql'));await b.db.exec(ler('desfazer-dungeon-raridade.sql'));await b.db.exec(ler('desfazer-monge-chi.sql'));await b.db.exec(ler('desfazer-chat.sql'));await b.db.exec(ler('desfazer-menos-peso.sql'));await b.db.exec(ler('desfazer-dev-dungeon.sql'));await b.db.exec(ler('desfazer-dev-nivel-livre.sql'));await b.db.exec(ler('desfazer-segue-lider.sql'));await b.db.exec(ler('desfazer-classes-itens.sql'));await b.db.exec(ler('desfazer-inferno-e-praga.sql'));await b.db.exec(ler('desfazer-rupturas-mundos.sql'));await b.db.exec(ler('desfazer-chefes-dificeis.sql'));await b.db.exec(ler('desfazer-forca-itens.sql'));await b.db.exec(ler('desfazer-rupturas.sql'));await b.db.exec(ler('desfazer-venda-de-tudo.sql'));await b.db.exec(ler('desfazer-bolsa-trancada.sql'));await b.db.exec(ler('desfazer-saque-e-dungeon.sql'));const sem=await retrato()
 await b.db.exec(ler('desfazer-pets-chefes.sql'));assert.notEqual(await retrato(),sem);await b.db.exec(ler('pets-chefes.sql'));assert.equal(await retrato(),sem)
 // encantos.sql, chefes-mecanicas.sql, fila-por-andar.sql, mapas-copias.sql e quests.sql vieram depois e mexem nas mesmas funções: saem antes, na ordem inversa.
 await b.db.exec("drop function rp_pixel_private.pet_escolher(jsonb,text,numeric,numeric),rp_pixel_private.pet_lote(jsonb,text,numeric,int),rp_pixel_private.pet_faixas(jsonb,text,numeric)")
 await b.db.exec(ler('desfazer-premios.sql'));await b.db.exec(ler('desfazer-pets-missao.sql'));await b.db.exec(ler('desfazer-quests.sql'));await b.db.exec(ler('desfazer-mapas-copias.sql'));await b.db.exec(ler('desfazer-fila-por-andar.sql'));await b.db.exec(ler('desfazer-chefes-mecanicas.sql'));await b.db.exec(ler('desfazer-encantos.sql'));await b.db.exec(ler('desfazer-pets.sql'));assert.equal((await um(`select count(*)::int n from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and pg_get_functiondef(p.oid) ~ 'pet_' and p.prokind='f'`)).n,0)
 assert.equal((await u.jogo('join',{class_id:'glad',nick:'Dono de Pet'})).ficha.pet,undefined)
 for(const f of ['pets.sql','encantos.sql','chefes-mecanicas.sql','fila-por-andar.sql','mapas-copias.sql','ouro-da-conta.sql','depot.sql','revisao-geral.sql','quests.sql','saque-e-dungeon.sql','bolsa-trancada.sql','venda-de-tudo.sql','pets-missao.sql','premios.sql','rupturas.sql','forca-itens.sql','chefes-dificeis.sql','rupturas-mundos.sql','sempre-para-a-direita.sql','inferno-e-praga.sql','classes-itens.sql','segue-lider.sql','dev-nivel-livre.sql','golpes-que-contam.sql','mais-um-dev.sql','dungeons-tres.sql','dev-dungeon.sql','menos-peso.sql','monge-chi.sql','passiva-do-set.sql','dungeon-raridade.sql','bau-premier.sql','sem-host.sql','hunts-novas.sql','set-completo.sql','caderno.sql','hunts-party.sql','runas.sql','hunts-60-a-100.sql','mecanicas-pesadelos.sql','quests-em-ordem.sql','quests-ganhos.sql','xp-do-55.sql','defesas.sql','chat.sql','venda-na-caca.sql','epico-mais-raro.sql','eco-nivel.sql','vip.sql','filtro-de-itens.sql','farm-offline.sql','vitrine.sql','pets-trinta.sql','bau-cores.sql','forja-12.sql','saque-unificado.sql','rupnicas.sql','progressao-armas.sql','pets-lendarios.sql','dg-tentativa.sql','pets-hunt-cinco.sql','saque-camadas.sql','pets-ecos-faixas.sql','pets-hunts-chefes.sql'])await b.db.exec(ler(f));assert.equal(await retrato(),final);assert.deepEqual((await heroi()).pets,donos)
 console.log('Pets no servidor OK · '+itens.length+' pets, coleção, nível, Mercado, efeitos, chances e volta');await b.fechar();process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
