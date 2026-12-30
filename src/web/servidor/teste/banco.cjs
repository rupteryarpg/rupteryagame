// Banco local (PGlite) com a mesma estrutura da produção. Nada aqui fala com o Supabase.
'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const ler=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
// Adaptador para um PostgreSQL de verdade, com várias conexões. Usado em concorrencia.cjs.
async function conectar(url){
 const {Pool}=require('pg'),pool=new Pool({connectionString:url,max:80})
 const nome='rp_teste_'+Date.now();await pool.query('create database '+nome);await pool.end()
 const u=new URL(url);u.pathname='/'+nome
 const p=new Pool({connectionString:u.href,max:80});p.on('error',()=>{})
 return {exec:q=>p.query(q),query:(q,v)=>p.query(q,v),close:()=>p.end(),varias:true,
  transaction:async fn=>{const c=await p.connect();try{await c.query('begin');const r=await fn({query:(q,v)=>c.query(q,v),exec:q=>c.query(q)});await c.query('commit');return r}catch(e){await c.query('rollback').catch(()=>{});throw e}finally{c.release()}}}
}
// Os últimos scripts, na ordem em que entram na produção. `ordem` troca a lista, para testar outra sequência.
// hunts-60-a-100 troca trechos que hunts-party escreveu: sem ela, também não entra. defesas e filtro-de-itens trocam trechos de várias: só entram com a lista inteira.
const ULTIMOS=['chefes-mecanicas','fila-por-andar','mapas-copias','vigia','monstros-repetidos','chefes-teste','ouro-da-conta','depot','revisao-geral','quests','bolsas-loja','saque-e-dungeon','casa-do-jogador','bolsa-trancada','venda-de-tudo','pets-missao','premios','rupturas','lobisomem','forca-itens','chefes-dificeis','pets-sem-nivel','rupturas-mundos','sempre-para-a-direita','inferno-e-praga','primitivos','classes-itens','segue-lider','dev-nivel-livre','chefes-justos','golpes-que-contam','mais-um-dev','dungeons-tres','dev-dungeon','menos-peso','monge-chi','passiva-do-set','dungeon-raridade','bau-premier','sem-host','hunts-novas','xp-55-a-100','rupturas-pesadelos','set-completo','caderno','carta-e-ranking','hunts-party','runas','hunts-60-a-100','mecanicas-pesadelos','quests-em-ordem','quests-ganhos','xp-do-55','defesas','chat','venda-na-caca','epico-mais-raro','eco-nivel','vip','filtro-de-itens','farm-offline','vitrine','pets-trinta','bau-cores']
async function criar({autoridade=true,trancar=false,mecanicas=true,quests=true,ordem,url,antesDasArmas,camadas=true,faixas=true,varkhun=true}={}){
 const db=url?await conectar(url):new (require('@electric-sql/pglite').PGlite)()
 await db.exec(ler('base.sql'))
 // criaturas-antigas.json: vagas dos mapas vistos de cima, que saíram do jogo. Só entram para as migrações da época rodarem;
 // sem-mapas-antigos.sql tira todas no fim, e os testes usam as de criaturas.json (os mapas de hoje).
 const novas=JSON.parse(ler('criaturas.json')),ids=new Set(novas.map(c=>c[0])),criaturas=[...novas,...JSON.parse(ler('criaturas-antigas.json')).filter(c=>!ids.has(c[0]))]
 // As vagas do Esgoto, dos Céus e das Ruínas (13400–14799) entram pelas próprias migrações, com a vida da época;
 // as de hoje (criaturas.json) só no fim, para a história das migrações não brigar com o catálogo novo.
 const depois=c=>c[0]>=13400&&c[0]<14800||c[0]>=15000||String(c[1]).startsWith('inf_')
 for(const [i,kind,hx,hy,maxhp,cooldown] of criaturas.filter(c=>!depois(c)))
  await db.query('insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values($1,$2,$3,$4,$5,$6)',[i,kind,hx,hy,maxhp,cooldown])
 if(autoridade){await db.exec(ler('../autoridade.sql'));await db.exec(ler('../catalogo.sql'));await db.exec(ler('../seguranca.sql'));await db.exec(ler('../grupo.sql'));await db.exec(ler('../niveis.sql'));await db.exec(ler('../elementos.sql'));await db.exec(ler('../faixas.sql'));await db.exec(ler('../pvp-habilidades.sql'));await db.exec(ler('../graus.sql'));await db.exec(ler('../guildas.sql'));await db.exec(ler('../respawn-tibia.sql'));await db.exec(ler('../party-dev-e-alvo.sql'));await db.exec(ler('../excluir-personagem.sql'));await db.exec(ler('../morte-e-portal.sql'));await db.exec(ler('../esgotos.sql'));await db.exec(ler('../ceus.sql'));await db.exec(ler('../ruinas.sql'));await db.exec(ler('../nivel-200.sql'));await db.exec(ler('../joias.sql'));await db.exec(ler('../joias-fusao.sql'));await db.exec(ler('../poder-e-inspecao.sql'));await db.exec(ler('../joias-drop.sql'));await db.exec(ler('../hunts-niveis.sql'));await db.exec(ler('../bencao.sql'));await db.exec(ler('../salas-horarios.sql'));await db.exec(ler('../respawn-30.sql'));for(const [i,kind,hx,hy,maxhp,cooldown] of criaturas.filter(depois))await db.query('insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values($1,$2,$3,$4,$5,$6) on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown',[i,kind,hx,hy,maxhp,cooldown]);/* protecoes.sql saiu da pilha: ela só gravava dados que o catálogo já traz e exigia as capas, que saíram do jogo */await db.exec(ler('../catalogo.sql'))/* as migrações antigas regravam dados; o catálogo é a palavra final */;await db.exec(ler('../combate-v2.sql'));await db.exec(ler('../afixos.sql'))/* combate v2: papéis, penetração, Poder, PvP e afixos */;await db.exec(ler('../catalogo-forja-afixos.sql'))/* graus de forja com afixo; aqui não muda nada, o catálogo já vem em dia */}
 if(autoridade){await db.exec(ler('../dev-item.sql'));await db.exec(ler('../relatos.sql'));await db.exec(ler('../visao-lateral.sql'));await db.exec(ler('../visao-lateral-hunts.sql'));await db.exec(ler('../dungeon.sql'));await db.exec(ler('../visao-lateral-mapas.sql'));await db.exec(ler('../pvp-batalha.sql'));await db.exec(ler('../salas-lateral.sql'));await db.exec(ler('../chefes-fortes.sql'));await db.exec(ler('../oficios.sql'));await db.exec(ler('../sem-mapas-antigos.sql'));await db.exec(ler('../bicho-longe.sql'));await db.exec(ler('../venda-cadeados.sql'));await db.exec(ler('../luta-junta.sql'));await db.exec(ler('../bigorna.sql'));await db.exec(ler('../pets.sql'));await db.exec(ler('../encantos.sql'));const lista=ordem||ULTIMOS.filter(f=>(mecanicas||f!=='pets-trinta'&&f!=='chefes-mecanicas'&&f!=='chefes-dificeis'&&f!=='inferno-e-praga'&&f!=='classes-itens'&&f!=='monge-chi'&&f!=='passiva-do-set'&&f!=='caderno'&&f!=='runas'&&f!=='hunts-60-a-100'&&f!=='hunts-novas'&&f!=='hunts-party'&&f!=='xp-do-55')&&(quests||f!=='quests'));for(const f of lista.filter(f=>(f!=='hunts-60-a-100'&&f!=='xp-do-55'||lista.includes('hunts-party'))&&(f!=='defesas'&&f!=='filtro-de-itens'||ULTIMOS.every(x=>lista.includes(x)))&&(f!=='eco-nivel'||lista.includes('chefes-dificeis'))&&(f!=='bau-cores'||lista.includes('bau-premier'))))await db.exec(ler('../'+f+'.sql'))}
 // forja-12 vem depois de tudo, também na lista dos testes que tiram um script só para comparar a volta. Ordem da época, sem rupturas: fica de fora.
 if(autoridade&&(!ordem||ordem.includes('rupturas')))await db.exec(ler('../forja-12.sql'))
 // Ordem explícita também monta versões históricas para testar as respectivas reversões.
 if(autoridade&&mecanicas&&quests&&!ordem)await db.exec(ler('../saque-unificado.sql'))
 if(autoridade&&!ordem&&antesDasArmas)await antesDasArmas(db)
 if(autoridade&&mecanicas&&!ordem)await db.exec(ler('../rupnicas.sql'))
 if(autoridade&&mecanicas&&!ordem)await db.exec(ler('../progressao-armas.sql'))
 if(autoridade&&mecanicas&&quests&&!ordem){
  await db.exec(ler('../pets-lendarios.sql'))
  await db.exec(ler('../dg-tentativa.sql'))
  await db.exec(ler('../pets-hunt-cinco.sql'))
  if(camadas)await db.exec(ler('../saque-camadas.sql'))
  if(camadas)await db.exec(ler('../saque-mapas.sql'))
  if(camadas&&faixas)for(const f of ['pets-ecos-faixas','pets-hunts-chefes','pets-epicos-hunts','fenix-bau-dg'])await db.exec(ler('../'+f+'.sql'))
  if(camadas&&faixas)for(const f of ['pets-ecos-faixas','pets-hunts-chefes','pets-epicos-hunts'])await db.exec(ler('../'+f+'.sql'))
  if(camadas&&faixas&&varkhun)await db.exec(ler('../varkhun.sql')) // embrulha fazer_ficha e gvg_command: roda por último
 }
 for(const f of (process.env.SQL_A_MAIS||'').split(',').filter(Boolean))await db.exec(fs.readFileSync(f,'utf8')) // script de outra branch, para conferir se convivem
 if(trancar)await db.exec(ler('../trancar.sql'))
 let fila=Promise.resolve()
 const emFila=db.varias?fn=>fn():fn=>{const r=fila.then(fn,fn);fila=r.catch(()=>{});return r}
 async function usuario(){
  const id=crypto.randomUUID(),sid=crypto.randomUUID()
  await db.query('insert into auth.users values($1)',[id]);await db.query('insert into auth.sessions values($1,$2)',[sid,id])
  const claims=JSON.stringify({sub:id,session_id:sid,role:'authenticated'})
  // Igual ao PostgREST: uma transação por pedido, com o papel de quem está logado.
  const rpc=(fn,args)=>emFila(()=>db.transaction(async tx=>{
   await tx.query("select set_config('request.jwt.claims',$1,true)",[claims]);await tx.exec('set local role authenticated')
   const nomes=Object.keys(args)
   const r=await tx.query('select public.'+fn+'('+nomes.map((n,i)=>n+'=>$'+(i+1)).join(',')+') r',nomes.map(n=>args[n]!==null&&typeof args[n]==='object'?JSON.stringify(args[n]):args[n]))
   // Recusa devolvida como resposta: a transação é gravada e o jogo recebe o erro.
   const s=(await tx.query("select current_setting('response.status',true) s")).rows[0].s
   return {r:r.rows[0].r,s}
  })).then(({r,s})=>{if(s>=400)throw Error(r.message);return r})
  const lease=crypto.randomUUID()
  return {id,sid,lease,rpc,jogo:(op,payload={})=>rpc('rp_jogo',{op,payload:{lease,...payload}})}
 }
 const sql=(q,v)=>emFila(()=>db.query(q,v).then(r=>r.rows))
 // SQL direto com a conta de `u` no pedido: para as funções internas que leem auth.uid().
 const como=(u,q,v)=>emFila(()=>db.transaction(async tx=>{await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:u.id,session_id:u.sid,role:'authenticated'})]);return (await tx.query(q,v)).rows}))
 return {db,sql,como,usuario,criaturas:novas,fechar:()=>db.close(),trancado:trancar,trancar:()=>emFila(()=>db.exec(ler('../trancar.sql'))),
  // Adianta o relógio do combate de um jogador, para testar recarga e mana sem esperar.
  passar:(u,seg)=>sql(`update rp_pixel_private.combate set quando=quando-make_interval(secs=>$2::float8),
    estado=estado||jsonb_build_object('cd',(select coalesce(jsonb_object_agg(key,value::numeric-$2::numeric),'{}') from jsonb_each_text(coalesce(estado->'cd','{}'))),
     'hist',(select coalesce(jsonb_agg(jsonb_build_array((value->>0)::numeric-$2::numeric,value->1) order by o),'[]') from jsonb_array_elements(coalesce(estado->'hist','[]')) with ordinality e(value,o)),
     'luta',coalesce((estado->>'luta')::numeric,0)-$2::numeric) where user_id=$1`,[u.id,seg])}
}
module.exports={criar,ULTIMOS}
