// A GvG do Varkhun com os bots de carga, num PostgreSQL LOCAL (nunca o Supabase): quem ganha, quanto cada classe bate, quanto vale um bot que completa e quanto
// o servidor gasta por pedido. Uso: RP_PG_URL=postgres://postgres@127.0.0.1:5499/<molde> node ferramentas/varkhun-carga.cjs [batalhas=1] [ligacoes=10] [atraso_ms=40]
// Cada "batalha" é uma conta diferente com 30 bots ao mesmo tempo: 2 batalhas = 60 lutadores fazendo pedido.
'use strict'
const crypto=require('node:crypto'),path=require('node:path'),{Pool}=require('pg'),URLB=process.env.RP_PG_URL
if(new URL(URLB).hostname!=='127.0.0.1')throw Error('só no banco local')
const [,,NB='1',LIG='10',ATR='40']=process.argv,P='rp_pixel_private.',W=path.join(__dirname,'..'),dorme=ms=>new Promise(r=>setTimeout(r,ms))
const lit=v=>v==null?'null':"'"+String(typeof v==='object'?JSON.stringify(v):v).replace(/'/g,"''")+"'"
;(async()=>{
 const molde=new URL(URLB).pathname.slice(1),nome='varkhun_carga_'+process.pid,raiz=new URL(URLB);raiz.pathname='/postgres'
 const adm=new Pool({connectionString:raiz.href,max:1});await adm.query(`create database ${nome} template ${molde}`)
 const u=new URL(URLB);u.pathname='/'+nome;const direto=new Pool({connectionString:u.href,max:2}),pg=new Pool({connectionString:u.href,max:+LIG})
 const serv=[];let bytes=0,bytesPedido=0
 const rpc=async(claims,op,payload,mede)=>{const c=await pg.connect();try{const s0=performance.now()
  const r=await c.query(`begin;select set_config('request.jwt.claims',${lit(claims)},true),set_config('role','authenticated',true);select public.rp_varkhun(op=>${lit(op)},payload=>${lit(payload)}::jsonb) r,current_setting('response.status',true) s;commit`)
  const l=r[2].rows[0];if(mede){serv.push(performance.now()-s0);bytes+=JSON.stringify(l.r).length;bytesPedido+=JSON.stringify(payload).length+20}if(+l.s>=400){if(!global.disse)console.log('erro',global.disse=l.r.message);throw Error(l.r.message)};return l.r}catch(e){await c.query('rollback').catch(()=>{});throw e}finally{c.release()}}
 const G=JSON.parse(require('node:fs').readFileSync(W+'/varkhun.json','utf8')),regras=require(W+'/varkhun-regras.js').cria(G)
 const hab={};for(const h of (await direto.query(`select heroi,tecla,recarga::float8 recarga,por_alvo::float8 forca from ${P}cat_habilidades`)).rows)(hab[h.heroi]??={})[h.tecla]={recarga:h.recarga,porAlvo:h.forca}
 await direto.query(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable as 'select true'`)
 await direto.query(`update ${P}cat_config set valor=jsonb_set(valor,'{teste,ligado}','true') where chave='varkhun'`)
 const extra=process.env.CFG?JSON.parse(process.env.CFG):null;if(extra){await direto.query(`update ${P}cat_config set valor=valor||${lit(extra)}::jsonb where chave='varkhun'`);Object.assign(G,extra)}
 const grupos=[]
 for(let k=0;k<+NB;k++){
  const id=crypto.randomUUID(),sid=crypto.randomUUID(),claims=JSON.stringify({sub:id,session_id:sid,role:'authenticated'})
  await direto.query(`insert into auth.users values(${lit(id)});insert into auth.sessions values(${lit(sid)},${lit(id)});insert into ${P}players(user_id,nick,class_id,level) values(${lit(id)},'Dono ${k}','glad',5)`)
  const b=await rpc(claims,'teste',{preparo:3});const pede=async(p)=>{await dorme(+ATR/2);const r=await rpc(claims,'passo',p,true);await dorme(+ATR/2);return r}
  const {cria}=require(W+'/varkhun-robos.js');let ultima=null;const robos=cria({regras,habilidades:hab,pede,aoReceber:(x,r)=>{ultima=r;if(process.env.LINHA&&x===grupo.bots[0]&&Math.floor(r.t/5000)!==grupo.seg){grupo.seg=Math.floor(r.t/5000);console.log((r.t/1000).toFixed(0)+'s','vida',r.c,'placar',JSON.stringify(r.g),'selos',JSON.stringify(r.s))}}})
  const grupo=robos.grupo(b);grupo.ultima=()=>ultima;grupo.b=b;grupos.push(grupo)
 }
 await direto.query('create extension if not exists pg_stat_statements').catch(()=>{})
 const t0=Date.now(),cpu=()=>require('node:child_process').execSync("ps -eo comm,time --no-headers | awk '$1==\"postgres\"{split($2,a,\":\");s+=a[1]*3600+a[2]*60+a[3]}END{print s+0}'").toString()*1,c0=cpu()
 const limite=setTimeout(()=>{for(const g of grupos)g.para()},(G.limiteSeg+20)*1000)
 await Promise.all(grupos.map(g=>g.fim));clearTimeout(limite)
 const s=(Date.now()-t0)/1000,gasto=cpu()-c0,q=(l,p)=>{l=l.slice().sort((a,b)=>a-b);return +(l[Math.min(l.length-1,Math.floor(l.length*p))]||0).toFixed(1)}
 console.log(JSON.stringify({batalhas:+NB,bots:grupos.length*30,segundos:+s.toFixed(0),pedidos:serv.length,porSeg:+(serv.length/s).toFixed(1),servMs:[q(serv,.5),q(serv,.95),q(serv,.99)],respostaBytes:Math.round(bytes/serv.length),pedidoBytes:Math.round(bytesPedido/serv.length),cpuPorPedidoMs:+(gasto*1000/serv.length).toFixed(2),erros:grupos.reduce((a,g)=>a+g.bots.reduce((x,b)=>x+b.erros,0),0)}))
 const r=grupos[0].ultima();console.log('fim',JSON.stringify(r?.fim))
 const L=grupos.flatMap(g=>g.bots),porClasse={};const dur=(grupos[0].ms()/1000)
 for(const b of L)(porClasse[b.c]??=[]).push(b.total/dur)
 console.log('dano por segundo de cada classe',JSON.stringify(Object.fromEntries(Object.entries(porClasse).map(([k,v])=>[k,Math.round(v.reduce((a,x)=>a+x,0)/v.length)]))),'média',Math.round(L.reduce((a,b)=>a+b.total/dur,0)/L.length))
 const eq=(await direto.query(`select nome,round(dano)::float8 dano,round(dano_bots)::float8 bots from ${P}varkhun_equipes order by batalha_id,ordem`)).rows;console.log('equipes',JSON.stringify(eq))
 const qd=(await direto.query(`select round(avg(quedas),1)::float8 q,max(quedas) m from ${P}varkhun_lutadores where dono is not null`)).rows[0];console.log('quedas por bot',JSON.stringify(qd),'recusas',L.reduce((a,b)=>a+(b.recusas||0),0),'erros',JSON.stringify([...new Set(L.map(b=>b.erro).filter(Boolean))]))
 await pg.end();await direto.end();await adm.query('drop database '+nome+' with (force)');await adm.end();process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)})
