// defesas.sql: uma defesa por peça, a sorte das duas, a Pedra da Guarda, a armadura dos monstros, o poder mágico do Monge e os presets.
// O jogo de verdade no navegador, ligado ao banco local: a tela e o servidor precisam fazer a mesma conta. node servidor/teste/defesas.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),C=JSON.parse(ler('../defesas.json'))
const ord=o=>o&&typeof o==='object'&&!Array.isArray(o)?Object.fromEntries(Object.entries(o).filter(([,v])=>v!=null&&v!==0).sort(([a],[b])=>a<b?-1:1).map(([k,v])=>[k,ord(v)])):o,igual=(a,b,m)=>assert.deepEqual(ord(a),ord(b),m)
;(async()=>{const j=await iniciar({}),b=j.banco,sql=b.sql,um=async(q,v)=>(await sql(q,v))[0]
 try{
  const q=j.pagina;await j.entrar(q,'monk','Defesa Um')
  const u=await b.usuario();await u.jogo('join',{class_id:'monk',nick:'Defesa Dois'});await u.jogo('sync',{class_id:'monk',x:1040,y:784,dir:3,vida:300})
  // ─── catálogo: a tela e o banco têm os mesmos números, e nenhuma peça tem as duas defesas ───
  const jogo=await q.evaluate(()=>JSON.parse(JSON.stringify(rupteryaRPG.items.filter(i=>i.slot).map(i=>[i.id,i.stats])))),banco=new Map((await sql(`select id,atributos a from ${P}cat_itens`)).map(r=>[r.id,r.a]))
  let n=0;for(const [id,s] of jogo){assert(!((s.def||0)>0&&(s.mdef||0)>0),id+' tem as duas defesas');if(banco.has(id)){igual(banco.get(id),s,id);n+=(s.def||0)>0||(s.mdef||0)>0}}assert(n>1500,'peças de defesa conferidas: '+n)
  const eco=(await um(`select valor->'pecas' p from ${P}cat_config where chave='eco'`)).p;igual(eco,await q.evaluate(()=>JSON.parse(JSON.stringify(Object.fromEntries(Armory.entries.filter(i=>i.desperto).map(i=>[i.id,i.desperto]))))),'Ecos despertos')
  // ─── monstros: todos numa das duas listas, com a mesma defesa nos dois lados, também em outro nível ───
  const tipos=await q.evaluate(()=>Object.entries(rupteryaRPG.monsterTypes).filter(([id])=>MOB_TYPES[id]&&!MOB_TYPES[id].passive).map(([id,t])=>[id,t.def,t.mdef,t.armadura])),cria=new Map((await sql(`select id,def::float8 d,mdef::float8 m,guarda g from ${P}cat_criaturas`)).map(r=>[r.id,r]))
  for(const [id,d,m,a] of tipos){assert(a,id+' sem armadura em defesas.json');const r=cria.get(id);if(!r)continue;assert.deepEqual([r.d,r.m,r.g?.toLowerCase()],[d,m,a],id);if(id[1]!=='_'||id!=='w_rat')assert(a==='f'?d>m:m>d,id+': a armadura forte é a maior')}
  assert.equal(new Set([...C.fisica,...C.magica]).size,C.fisica.length+C.magica.length,'monstro nas duas listas')
  for(const [id,nv] of [['w_golem',90],['cp_pavio',60],['cp_sineiro',80]]){const r=await um(`select (z.m).def::float8 d,(z.m).mdef::float8 m from (select ${P}bicho_no_nivel(c,$2) m from ${P}cat_criaturas c where id=$1) z`,[id,nv]);
   assert.deepEqual([r.d,r.m],Object.values(await q.evaluate(([id,n])=>{const d=k=>Math.floor((k*n+5)/10);return RPDefesas.doMonstro(id,5+d(9),4+d(7),MOB_TYPES[id].boss)},[id,nv])),id+' no nível '+nv)}
  // ─── a peça como ela caiu: as mesmas contas nos dois lados, com afixos, encantamento e forja ───
  const pecas=jogo.filter(([,s])=>(s.def||0)>0||(s.mdef||0)>0).map(([id])=>id).filter(id=>banco.has(id)).filter((_,k)=>k%37===0).slice(0,40),fichas=[{},{d:'a'},{d:'f'},{d:'m'},{g:1},{d:'m',g:1,a:{hp:9}},{d:'a',en:{l:[{k:'mdef',r:1,v:5}]}}]
  for(const id of pecas)for(const f of fichas){const x=await um(`select ${P}atributos_peca(i,$2::jsonb) a from ${P}cat_itens i where id=$1`,[id,JSON.stringify(f)]);
   const {afixos:_,...doBanco}=x.a,{afixos:__,...daTela}=await q.evaluate(([id,f])=>{const t='a'.repeat(24);p.joias={...p.joias,[t]:f};const i={...Armory.book.get(id),starTag:t};return JSON.parse(JSON.stringify(Armory.stars.effective(i).stats))},[id,f]);igual(doBanco,daTela,id+' '+JSON.stringify(f))}
  // ─── o sorteio da queda ───
  const conta=async id=>Object.fromEntries((await sql(`select coalesce(t,'-') t,count(*)::int n from (select ${P}defesa_rolar(i) t from ${P}cat_itens i cross join generate_series(1,4000) where i.id=$1) z group by 1`,[id])).map(r=>[r.t,r.n/40]))
  {const r=await um(`select id,raridade r,(atributos->>'def')::numeric>0 d from ${P}cat_itens where id='peito-guarda-real-de-eldravya'`),c=await conta(r.id),a=C.item.ambas[r.r];assert(Math.abs(c.a-a)<2.5,'as duas: '+c.a);assert(Math.abs(c[r.d?'m':'f']-(100-a)*C.item.trocada/100)<4,'trocada: '+JSON.stringify(c));assert.equal(c[r.d?'f':'m'],undefined)}
  assert.deepEqual(await conta('bastao-de-bambu'),{'-':100},'arma não sorteia defesa')
  // ─── herói com peças: Pedra da Guarda e presets, pela operação de verdade ───
  const marca=k=>k.repeat(24),heroi=async(classe,o)=>{await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2],(data->'characters'->$2)||$1::jsonb),rev=rev+1 where user_id=$3`,[JSON.stringify(o),classe,u.id]);await sql(`update ${P}combate set ficha_ate=now(),estado=estado-'luta' where user_id=$1`,[u.id])}
  const faz=(op,d)=>u.jogo(op,{class_id:'monk',...d}),joia=o=>({s:0,p:[],...o})
  await heroi('monk',{level:60,gold:100000,equipment:{chest:'peitoral-do-colosso-partido',helmet:'elmo-do-colosso-partido',weapon:'bastao-de-bambu'},
   bag:['peitoral-do-colosso-partido','elmo-do-colosso-partido','pedra-da-guarda','pedra-da-guarda','pocao-de-mana'],starKeys:{equipment:{chest:marca('a'),helmet:marca('b')},bag:{0:marca('c'),1:marca('d')}},
   joias:{[marca('a')]:joia({}),[marca('b')]:joia({}),[marca('c')]:joia({d:'m'}),[marca('d')]:joia({d:'a'})}})
  let r=await faz('guarda',{slot:'chest',item:'peitoral-do-colosso-partido',marca:marca('a')});assert.equal(r.erro,undefined);const v=banco.get('peitoral-do-colosso-partido').def;
  assert.equal(r.heroi.joias[marca('a')].g,1);assert.equal(r.heroi.bag.filter(x=>x==='pedra-da-guarda').length,1);assert.equal(r.heroi.gold,100000-C.pedra.ouro[0]-C.pedra.ouro[1]*20)
  assert.equal((await faz('guarda',{slot:'chest',item:'peitoral-do-colosso-partido',marca:marca('a')})).erro,'ja_tem_guarda');assert.equal((await faz('guarda',{posicao:1,item:'elmo-do-colosso-partido',marca:marca('d')})).erro,'ja_tem_guarda')
  assert.equal((await faz('guarda',{slot:'weapon',item:'bastao-de-bambu'})).erro,'sem_defesa');const antes=r.ficha.mdef;
  r=await faz('guarda',{posicao:0,item:'peitoral-do-colosso-partido',marca:marca('c')});assert.equal(r.erro,undefined);assert.equal((await faz('guarda',{slot:'helmet',item:'elmo-do-colosso-partido',marca:marca('b')})).erro,'sem_pedra')
  r=await faz('preset',{acao:'salvar',nome:'  Físico <b>'});assert.equal(r.erro,undefined);assert.deepEqual(r.heroi.presets.map(x=>x.n),['Físico b']);assert.deepEqual(r.heroi.presets[0].e.chest,['peitoral-do-colosso-partido',marca('a')]);assert.equal(r.heroi.presets[0].e.weapon[0],'bastao-de-bambu');assert.match(r.heroi.presets[0].e.weapon[1],/^[a-f0-9]{24}$/);assert.equal(r.heroi.starKeys.equipment.weapon,r.heroi.presets[0].e.weapon[1],'peça sem marca ganha uma')
  // troca na mão, salva o segundo e alterna: nada some e a conta das peças é a mesma
  r=await faz('equipar',{posicao:0,item:'peitoral-do-colosso-partido'});assert.equal(r.erro,undefined);r=await faz('equipar',{posicao:1,item:'elmo-do-colosso-partido'});assert.equal(r.erro,undefined);assert(r.ficha.mdef>antes,'o conjunto mágico defende mais magia: '+antes+' '+JSON.stringify([r.ficha.def,r.ficha.mdef,r.heroi.equipment,r.heroi.starKeys,r.heroi.joias]))
  r=await faz('preset',{acao:'salvar',nome:'Mágico'});const tudo=h=>JSON.stringify([...Object.values(h.equipment),...h.bag].sort()),total=tudo(r.heroi),mag=r.ficha;
  r=await faz('preset',{acao:'vestir',indice:0});assert.deepEqual(r.detalhe,{preset:'Físico b',pecas:2,faltam:0});assert.equal(r.heroi.starKeys.equipment.chest,marca('a'));assert.equal(r.heroi.starKeys.equipment.helmet,marca('b'));assert.equal(tudo(r.heroi),total);assert(r.ficha.def>mag.def&&r.ficha.mdef<mag.mdef,'cada preset defende o seu lado')
  r=await faz('preset',{acao:'vestir',indice:0});assert.equal(r.detalhe.pecas,0,'já vestido');r=await faz('preset',{acao:'vestir',indice:1});assert.equal(r.detalhe.pecas,2);assert.equal(r.heroi.starKeys.equipment.chest,marca('c'));assert.equal(tudo(r.heroi),total);assert.equal(Object.keys(r.heroi.joias).length,4,'as marcas continuam')
  // em luta não troca; peça que saiu da conta só falta; nome, limite e apagar
  await sql(`update ${P}combate set estado=estado||jsonb_build_object('luta',extract(epoch from clock_timestamp())) where user_id=$1`,[u.id]);assert.equal((await faz('preset',{acao:'vestir',indice:0})).erro,'em_combate');await sql(`update ${P}combate set estado=estado-'luta' where user_id=$1`,[u.id])
  {const h=r.heroi,k=h.bag.indexOf('elmo-do-colosso-partido');r=await faz('descartar',{posicao:k,item:'elmo-do-colosso-partido',quantas:1});assert.equal(r.erro,undefined);r=await faz('preset',{acao:'vestir',indice:0});assert.deepEqual([r.detalhe.pecas,r.detalhe.faltam],[1,1]);assert.equal(r.heroi.starKeys.equipment.helmet,marca('d'),'fica a de agora')}
  assert.equal((await faz('preset',{acao:'nome',indice:1,nome:'Holy'})).heroi.presets[1].n,'Holy');for(let k=2;k<6;k++)assert.equal((await faz('preset',{acao:'salvar'})).erro,undefined);assert.equal((await faz('preset',{acao:'salvar'})).erro,'presets_cheios');r=await faz('preset',{acao:'apagar',indice:0});assert.equal(r.heroi.presets.length,5);assert.equal(r.heroi.presets[0].n,'Holy');assert.equal((await faz('preset',{acao:'vestir',indice:9})).erro,'mudou')
  // peça forjada depois de salvar continua no preset (a marca é a mesma)
  // ─── Monge: o poder mágico só entra com o R aceso, e é pequeno ───
  const f=r.ficha,m=async(x,kind)=>+(await um(`select ${P}forca($1::jsonb,c) v from ${P}cat_criaturas c where id=$2`,[JSON.stringify(x),kind])).v,chi=(await um(`select ${P}chi_ficha($1::jsonb,'{"chiAte":10}','monk',5) f`,[JSON.stringify(f)])).f,fim=(await um(`select ${P}chi_ficha($1::jsonb,'{"chiAte":10}','monk',11) f`,[JSON.stringify(f)])).f
  assert.equal(f.chi,Math.floor(C.monge.base+C.monge.porNivel*59));igual(fim,f,'R apagado');const g=await m(chi,'w_golem')/await m(f,'w_golem');assert(g>1.05&&g<1.6,'R no golem: '+g)
  assert.equal((await um(`select ${P}poder_ficha('{"atk":1}','glad','{"level":60}') f`)).f.chi,undefined)
  // ─── cada um caça melhor num lugar: físico contra armadura mágica, mágico contra armadura física ───
  const fis={atk:300,poder:1,kind:'slash'},mago={atk:300,poder:1,kind:'magic',pen:25};assert(await m(fis,'pal')>1.25*await m(fis,'lance'));assert(await m(mago,'lance')>1.1*await m(mago,'pal'))
  assert.deepEqual(j.erros,[],'erros na tela')
  // ─── volta e ida ───
  const fun=async()=>JSON.stringify(await sql(`select p.oid::regprocedure::text n,md5(pg_get_functiondef(p.oid)) d from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.prokind='f' order by 1`)),dados=async()=>JSON.stringify([await sql(`select id,atributos from ${P}cat_itens where id<>'pedra-da-guarda' order by id`),await sql(`select id,def,mdef from ${P}cat_criaturas order by id`),await sql(`select chave,valor from ${P}cat_config where chave in('eco','calibragem') order by 1`)])
  const f1=await fun(),d1=await dados();await b.db.exec(ler('defesas.sql'));assert.equal(await fun(),f1,'rodar de novo');assert.equal(await dados(),d1,'rodar de novo');
  // O banco oficial ainda tem as peças com as duas defesas: a de todos e a de uma classe só, com a melhorada junto.
  const velhas=['elmo-guarda-real-de-eldravya','elmo-sentinela-de-eldravya'],veja=async()=>JSON.stringify(await sql(`select id,atributos from ${P}cat_itens where base=any($1) order by id`,[velhas])),novo=await veja();await sql(`delete from ${P}copia_defesas where tipo='item'`)
  for(const id of velhas)await sql(`update ${P}cat_itens set atributos=atributos-'def'-'mdef'||'{"def":100,"mdef":40}' where base=$1`,[id]);const velho=await veja();await b.db.exec(ler('defesas.sql'));
  for(const id of velhas){const x=await um(`select atributos a,cardinality(classes)=1 so,(select atributos from ${P}cat_itens z where z.id=i.id||'~5') m from ${P}cat_itens i where id=$1`,[id]);assert.deepEqual([x.a.def,x.a.mdef],[100+40*(x.so?C.item.somaClasse:C.item.soma)/100,undefined],id);assert(x.m.def>x.a.def||x.m.atk>x.a.atk,'a melhorada parte da nova')}
  await b.db.exec(ler('desfazer-defesas.sql'));assert.equal(await veja(),velho,'voltou às duas defesas');for(const r of JSON.parse(novo))await sql(`update ${P}cat_itens set atributos=$2 where id=$1`,[r.id,JSON.stringify(r.atributos)])
  assert.equal((await um(`select valor->'nivel'->>'folga' v from ${P}cat_config where chave='calibragem'`)).v,'5');await b.db.exec(ler('defesas.sql'));assert.equal(await fun(),f1,'volta e ida');assert.equal(await dados(),d1,'volta e ida')
  for(const papel of ['anon','authenticated'])for(const x of ['preset_mexe(jsonb,jsonb,text,jsonb)','guarda_mexe(jsonb,jsonb,jsonb)','defesa_rolar('+P+'cat_itens)'])assert.equal((await um('select has_function_privilege($1,$2,\'execute\') v',[papel,P+x])).v,false)
  console.log('Defesas: catálogo ('+n+' peças), '+tipos.length+' monstros, sorteio, Pedra da Guarda, presets, poder do Monge e volta OK')
 }catch(e){console.log('FALHOU',e.message.slice(0,900),(e.stack||'').split('\n').find(l=>/defesas\.cjs/.test(l)));process.exitCode=1}finally{await j.fechar();process.exit()}})()
