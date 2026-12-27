// xp-55-a-100.sql: a curva nova, a mesma no jogo e no servidor; ninguém perde nível nem vê a barra andar; e a volta. Num banco local.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const jogo=ler('../game.js'),xpDoNivel=new Function(jogo.match(/function xpDoNivel\(n\)\{[^\n]+\}/)[0].replace(/function needXP[\s\S]*/,'')+';return xpDoNivel')(),velha=n=>50*n*n-150*n+200
;(async()=>{
 const b=await criar({ordem:ULTIMOS.filter(s=>s!=='xp-55-a-100')}),um=async(q,v)=>(await b.sql(q,v))[0],sql=ler('xp-55-a-100.sql'),volta=ler('desfazer-xp-55-a-100.sql')
 const NIVEIS=[1,30,54,55,56,60,61,75,99,100,101,105,111,112,150,200],PARTES=[0,.001,.37,.5,.999],contas=[]
 for(const n of NIVEIS){const u=await b.usuario();await u.jogo('join',{class_id:'glad',nick:'Barra '+n});contas.push(u)
  await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters}',$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,JSON.stringify(Object.fromEntries(['glad','arch','mage','monk','pyro'].map((c,i)=>[c,{level:n,xp:Math.floor(velha(n)*PARTES[i]),gold:7}])))])}
 const herois=async()=>(await b.sql(`select w.user_id,w.data->'characters' c,w.rev from ${P}world_accounts w`)).filter(r=>contas.some(u=>u.id===r.user_id))
 const antes=await herois();await b.db.exec(sql);const depois=await herois()
 let mexidas=0;for(const a of antes){const d=depois.find(r=>r.user_id===a.user_id),n=a.c.glad.level;for(const c of Object.keys(a.c)){assert.equal(d.c[c].level,n,'ninguém muda de nível');assert.equal(d.c[c].gold,7)
   if(n<55||n>111)assert.equal(d.c[c].xp,a.c[c].xp,'fora da faixa nada muda');else{assert(Math.abs(d.c[c].xp/xpDoNivel(n)-a.c[c].xp/velha(n))<1e-4,'a barra fica no lugar: '+n+' '+c);assert(d.c[c].xp<xpDoNivel(n)&&d.c[c].xp>=a.c[c].xp)}}
  if(d.rev!==a.rev)mexidas++}
 assert.equal(mexidas,NIVEIS.filter(n=>n>=55&&n<=111).length,'só mexe em quem está do 55 ao 111')
 await b.db.exec(sql);assert.deepEqual(await herois(),depois,'rodar de novo não mexe em ninguém')
 // A curva: 5% no 55, 25% no 100, sempre subindo, igual no jogo e no servidor, e a de sempre fora da faixa.
 const curva=await b.sql(`select n,${P}proximo_nivel(n) x,${P}casa_xp_total(n,0) t from generate_series(1,400) n order by n`);let soma=0
 for(const {n,x,t} of curva){assert.equal(x,xpDoNivel(n),'jogo e servidor no nível '+n);assert.equal(Number(t),soma,'total até o '+n);soma+=x;if(n<55||n>111)assert.equal(x,velha(n));else assert(x>velha(n)-1);if(n>1)assert(x>=curva[n-2].x,'nunca custa menos que o nível anterior: '+n)}
 const mais=n=>curva[n-1].x/velha(n)-1;assert(Math.abs(mais(55)-.05)<1e-4);assert(Math.abs(mais(100)-.25)<1e-4);for(let n=56;n<=100;n++)assert(mais(n)>mais(n-1)-1e-5)
 // Subir de nível no servidor, com a curva nova.
 const u=contas[NIVEIS.indexOf(60)];await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad,xp}',to_jsonb($2::int)),rev=rev+1 where user_id=$1`,[u.id,velha(60)+1]);await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3})
 assert.equal((await um(`select (data#>>'{characters,glad,level}')::int l from ${P}world_accounts where user_id=$1`,[u.id])).l,60,'a XP do nível antigo já não basta')
 await b.sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad,xp}',to_jsonb(floor($2::numeric*${P}proximo_nivel(60)/$3)::int)),rev=rev+1 where user_id=$1`,[u.id,Math.floor(velha(60)*PARTES[0]),velha(60)])
 // A volta: a barra e o nível de antes.
 await b.db.exec(volta);const fim=await herois();for(const a of antes){const f=fim.find(r=>r.user_id===a.user_id);for(const c of Object.keys(a.c)){assert.equal(f.c[c].level,a.c[c].level);assert(Math.abs(f.c[c].xp-a.c[c].xp)<=1,'volta '+a.c[c].level+' '+c+' '+a.c[c].xp+' '+f.c[c].xp)}}
 for(const n of [55,80,100,111])assert.equal((await um(`select ${P}proximo_nivel($1) x`,[n])).x,velha(n));await b.db.exec(volta);assert.deepEqual(await herois(),fim)
 console.log('XP do 55 ao 100: +5% no 55, +25% no 100, '+NIVEIS.length*PARTES.length+' heróis com o nível e a barra no lugar, ida, volta e reaplicação certas');await b.fechar()
})().catch(e=>{console.error(String(e.stack||e).slice(0,1500));process.exit(1)})
