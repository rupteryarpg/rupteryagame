// ajuste-sets-e-hunts.sql (27/12/2026): sets até 15%, os nove monstros do Cais, da Fundição e do Pomar na curva do nível, golpe do monstro bem abaixo do herói,
// a volta letra por letra e a troca da imunidade por resistência, com um golpe de verdade. Uso: node servidor/teste/ajuste.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{criar}=require('./banco.cjs'),arq=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),P='rp_pixel_private.',C=JSON.parse(arq('../passivas.json')),K=JSON.parse(arq('../calibragem.json')),H=JSON.parse(arq('../hunts.json')),J=JSON.stringify
;(async()=>{const b=await criar({}),{sql}=b,ids=Object.keys(H.monstros)
 try{
  // Testa a migração anterior com o catálogo que existia antes de ritmo-cais.
  await b.db.exec(arq('desfazer-ritmo-cais.sql'))
  const tudo=async()=>J([await sql(`select chave,valor from ${P}cat_config where chave in('passivas','calibragem') order by 1`),await sql(`select * from ${P}cat_criaturas order by id`),await sql(`select i,kind,maxhp from ${P}olimpo_spawns order by i`)]),F=async()=>J(await sql(`select proname,md5(prosrc) h from pg_proc where pronamespace='rp_pixel_private'::regnamespace order by 1,2`)),novo=await tudo(),fun=await F()
  await b.db.exec(arq('desfazer-ajuste-sets-e-hunts.sql'));const velho=await tudo();assert.notEqual(velho,novo)
  const v=async(q)=>(await sql(q))[0].v,pas=await v(`select valor v from ${P}cat_config where chave='passivas'`);assert.equal(pas.teto,30);assert.equal(pas.grupos.viking.v.at(-1),25);assert.equal(await v(`select vida v from ${P}cat_criaturas where id='fs_golem'`),2376);assert.equal((await v(`select valor v from ${P}cat_config where chave='calibragem'`)).nivel.abaixo,undefined)
  // um número calibrado por ele no banco não se perde com o ajuste
  await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{party,vida,1}','200') where chave='calibragem'`);await b.db.exec(arq('ajuste-sets-e-hunts.sql'));assert.equal((await v(`select valor v from ${P}cat_config where chave='calibragem'`)).party.vida[1],200)
  await sql(`update ${P}cat_config set valor=jsonb_set(valor,'{party,vida,1}','180') where chave='calibragem'`);assert.equal(await tudo(),novo);await b.db.exec(arq('ajuste-sets-e-hunts.sql'));assert.equal(await tudo(),novo)
  // das funções, só jogo_command muda (imune leva zero), e a volta devolve o texto dela letra por letra
  const f2=await F(),dif=(x,y)=>{const Y=new Map(JSON.parse(y).map(e=>[e.proname+e.h,1]));return JSON.parse(x).filter(e=>!Y.has(e.proname+e.h)).map(e=>e.proname)};assert.deepEqual(dif(f2,fun),['jogo_command']);await b.db.exec(arq('desfazer-ajuste-sets-e-hunts.sql'));assert.equal(await F(),fun);await b.db.exec(arq('ajuste-sets-e-hunts.sql'));assert.equal(await F(),f2);assert.equal(await tudo(),novo)
  // o que está no banco é o que está nos arquivos do jogo
  const p2=await v(`select valor v from ${P}cat_config where chave='passivas'`),c2=await v(`select valor v from ${P}cat_config where chave='calibragem'`);assert.equal(p2.teto,C.teto);for(const [k,g] of Object.entries({...C.chefes,...C.sets}))assert.deepEqual(p2.grupos[k].v,g.v,k);for(const k of ['party','nivel','imunidade','pocao'])assert.deepEqual(c2[k],K[k],k)
  assert.equal((await sql(`select count(*)::int n from ${P}olimpo_spawns s join ${P}cat_criaturas c on c.id=s.kind where s.kind=any($1) and (s.maxhp<>c.unidades or s.hp>s.maxhp)`,[ids]))[0].n,0)
  // imunidade vira resistência: o mesmo monstro, sem mexer em fraqueza
  const r=async id=>v(`select resist v from ${P}cat_criaturas where id='${id}'`),a=await r('cs_guarda');assert.equal(a.slash,100);await b.db.exec(arq('imunidade-vira-resistencia.sql'));const d=await r('cs_guarda'),g=await r('fs_golem');assert.deepEqual([d.slash,d.physical,d.holy,g.fire,g.blunt],[40,40,-50,40,-50]);assert.equal((await v(`select valor v from ${P}cat_config where chave='calibragem'`)).imunidade,40)
  for(const l of arq('imunidade-vira-resistencia.sql').split('\n').filter(l=>l.startsWith('--   update')))await sql(l.slice(5).replace(/;$/,''));assert.equal(await tudo(),novo)
  await b.fechar();console.log('Ajuste dos sets e das hunts: números do banco iguais aos do jogo, calibragem dele preservada, volta, reaplicação e troca da imunidade certas');process.exit()
 }catch(e){console.log('FALHOU',e.stack||e);process.exit(1)}
})()
