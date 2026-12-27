// Mede uma hunt em party: de um a três heróis caçam juntos no auto farm, na mesma cópia do mapa, no banco local.
// node ferramentas/luta-hunt-party.cjs <mapa> <classe:nivel,classe:nivel,...> [segundos=60] [trecho=0]
// Cada um veste o melhor equipamento até Épico que cai ou se compra no nível dele. EQ='{"0":{"weapon":"id",...}}' troca o de um herói (os espaços que
// faltarem ficam vazios); GRAUS='{"0":{"r":5}}' os pontos de habilidade. Uma linha por herói: abates, tempo para matar, XP e ouro por hora, vida mínima, vida média, poções e, sem IMORTAL, se morreu.
// IMORTAL=1: quando a vida passa de 40% para baixo ela volta cheia (conta como socorro), para medir o ritmo inteiro sem a morte no meio.
// CFG='{"party":{"vida":[1,1.8,2.5]}}' troca os números de cat_config 'calibragem' antes de começar (calibragem.json explica cada um). SQL=servidor/imunidade-vira-resistencia.sql roda um script antes de começar. JSON=1: saída em JSON. OLHO=1: a vida e quem está em cima, o tempo todo.
const {iniciar}=require('../servidor/teste/jogo.cjs')
const mapa=+process.argv[2],H=process.argv[3].split(',').map(x=>x.split(':')).map(([c,n])=>({c,n:+n})),SEG=+(process.argv[4]||60),TRECHO=+(process.argv[5]||0),P='rp_pixel_private.',EQ=JSON.parse(process.env.EQ||'{}'),GRAUS=JSON.parse(process.env.GRAUS||'{}')
let custo;const total=(n,x)=>{let t=x;for(let k=1;k<n;k++)t+=custo(k);return t}
;(async()=>{const j=await iniciar({}),sql=j.banco.sql,ate=(q,f,a,ms=25000)=>q.waitForFunction(f,a,{timeout:ms,polling:200}),saida=[]
 try{
  if(process.env.SQL)await sql(require('fs').readFileSync(process.env.SQL,'utf8'))
  if(process.env.CFG){const c=JSON.parse(process.env.CFG);for(const k in c)await sql(`update ${P}cat_config set valor=jsonb_set(valor,array[$1],coalesce(valor->$1,'{}')||$2::jsonb) where chave='calibragem'`,[k,JSON.stringify(c[k])])}
  for(const [k,h] of H.entries()){
   const q=h.q=k?await j.aba(k):j.pagina;q.setDefaultTimeout(25000);await j.entrar(q,h.c,'Heroi '+'ABC'[k])
   if(!custo){const tab=await q.evaluate(()=>Array.from({length:220},(_,n)=>xpDoNivel(n+1)));custo=n=>tab[n-1]}
   const e=await q.evaluate(L=>{const c=classes.find(c=>c.id===p.c.id),eq={},R=rupteryaRPG,nota=i=>(i.stats.atk||0)*3+(i.stats.def||0)+(i.stats.mdef||0)*.6+(i.stats.hp||0)/8,el0=RPCombate.papel(c.id).elemento,fis=k=>['slash','pierce','blunt'].includes(k)
    const serve=(i,s)=>i.slot===s&&(i.minLevel||1)<=L&&i.rank<=3&&!i.premium&&!i.dropSource&&!i.echo&&!i.primitivo&&!i.id.includes('~')&&(!i.allowed||i.allowed.includes(c.id))
    for(const s of Object.keys(Armory.slots)){if(s==='bag'||s==='loot'||s==='extra')continue;const l=R.items.filter(i=>serve(i,s)&&(s!=='weapon'||(el0?!fis(i.stats.kind):fis(i.stats.kind)))).sort((a,b)=>nota(b)-nota(a));if(l.length)eq[s]=l[0].id}
    return {eq,pocoes:POCOES}},h.n)
   if(EQ[k])e.eq=EQ[k]
   const bolsa=[];for(const t of ['vida','mana'])for(const id of e.pocoes[t])if(id!=='pocoes')for(let i=0;i<25;i++)bolsa.push(id)
   await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2],(data->'characters'->$2)||$1::jsonb),rev=rev+1 where user_id=$3`,[JSON.stringify({level:h.n,xp:0,kills:0,pots:100,equipment:{...e.eq,bag:'mochila-de-couro'},bag:bolsa,gold:5000,graus:GRAUS[k]||{}}),h.c,j.contas[k].id])
   await q.evaluate(()=>document.querySelector('#rp-logout').click());await q.waitForSelector('body[data-cover]');await j.entrar(q,h.c);await ate(q,L=>p.level===L,h.n);h.min=100}
  if(H.length>1){const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(const k of H.keys())await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,j.contas[k].id]);for(const h of H)await ate(h.q,()=>RPWorld.party())}
  for(const h of H){h.ficha=await h.q.evaluate(()=>{p.hp=p.maxhp;p.mp=p.maxmp;return {vida:p.maxhp,atk:Math.round(rupteryaRPG.stats().atk)}});await h.q.evaluate(i=>Frontier.go(i),mapa);await ate(h.q,i=>Frontier.huntAt(p)?.id===i&&monsters.length>5,mapa)}
  await H[0].q.waitForTimeout(1200)
  if(TRECHO){const y=await H[0].q.evaluate(([m,t])=>{const z=Frontier.special[m];return z.base+Lateral.zonas[z.key].faixas[t].y0+2},[mapa,TRECHO]);await Promise.all(H.map((h,k)=>j.por(h.q,4+k,y,k)))}
  const pocoes=q=>q.evaluate(()=>p.pots+rupteryaRPG.bag().filter(i=>/^pocao/.test(i)).length),deVida=q=>q.evaluate(()=>p.pots+rupteryaRPG.bag().filter(i=>/^pocao-de-vida/.test(i)).length)
  for(const h of H){h.q0=await pocoes(h.q);h.v0=await deVida(h.q);h.t0=await h.q.evaluate(imortal=>{p.hp=p.maxhp;p.mp=p.maxmp
   // Tempo para matar: do primeiro golpe à queda, na tela deste herói.
   window.__t={ini:new Map(),l:[]};setInterval(()=>{for(const m of monsters){if(m.passive)continue;const k=m.index+'/'+m.wGeneration;if(m.dead){const a=__t.ini.get(m.index);if(a){__t.l.push([m.id,(performance.now()-a.t)/1000,m.cfg.elite||0,a.v]);__t.ini.delete(m.index)}}else if(m.hp<m.maxhp){if(!__t.ini.has(m.index))__t.ini.set(m.index,{t:performance.now(),v:m.maxhp})}else __t.ini.delete(m.index)}},100)
   window.__v={perda:0,socorro:0,a:p.hp,n:0,baixo:0,s:0};setInterval(()=>{if(!p.dead){__v.n++;__v.s+=p.hp/p.maxhp;if(p.hp<p.maxhp*.3)__v.baixo++}if(p.hp<__v.a)__v.perda+=(__v.a-p.hp)/p.maxhp;if(imortal&&!p.dead&&p.hp<p.maxhp*.4){p.hp=p.maxhp;__v.socorro++}__v.a=p.hp},40)
   RHUNT.ligar();return RHUNT.farm().on},!!process.env.IMORTAL)}
  const t0=Date.now()
  while(Date.now()-t0<SEG*1000){
   await Promise.all(H.map(async h=>{if(h.morto)return;const s=await h.q.evaluate(()=>({morto:p.dead,hp:Math.round(100*p.hp/p.maxhp),on:RHUNT.farm().on}));if(s.hp<h.min)h.min=s.hp;if(s.morto){h.morto=Math.round((Date.now()-t0)/1000);return}if(!s.on)await h.q.evaluate(()=>RHUNT.ligar());if(process.env.OLHO)console.log(((Date.now()-t0)/1000).toFixed(0)+' s',h.c,s.hp+'%',await h.q.evaluate(()=>(p.curaAos?'curando '+Math.round(p.curaAos.seg)+'/s':'')+' · '+monsters.filter(m=>!m.dead&&!m.passive&&m.aggro&&tileDistance(m,p)<8).map(m=>m.id+(m.cfg.elite?' ELITE '+m.cfg.elite:'')+' '+Math.round(100*m.hp/m.maxhp)+'% a '+tileDistance(m,p)+' golpe '+m.cfg.dmg).join(', ')))}))
   if(H.every(h=>h.morto))break;await H[0].q.waitForTimeout(300)}
  const seg=(Date.now()-t0)/1000;for(const h of H){h.gasto=h.q0-await pocoes(h.q);h.gastoVida=h.v0-await deVida(h.q);h.ttk=await h.q.evaluate(()=>__t.l);h.v=await h.q.evaluate(()=>__v);await h.q.evaluate(()=>RHUNT.desligar())}
  await H[0].q.waitForTimeout(1500)
  const nome=await H[0].q.evaluate(m=>Frontier.special[m].name,mapa)
  for(const [k,h] of H.entries()){const f=await j.personagem(k,h.c),pr=j.trafego.filter(t=>t.quem===k&&t.op==='sync'&&t.json?.premios).flatMap(t=>t.json.premios).filter(x=>x.modo==='caca'),xp=pr.reduce((a,x)=>a+x.xp,0),ouro=pr.reduce((a,x)=>a+x.ouro,0),com=h.ttk.filter(x=>!x[2]).map(x=>x[1]),med=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0
   saida.push({mapa:nome,trecho:TRECHO,heroi:h.c+' '+h.n,party:H.length,atk:h.ficha.atk,vida:h.ficha.vida,abates:+(pr.length/seg*60).toFixed(1),juntos:pr.filter(x=>x.partes>1||x.juntos>1).length+'/'+pr.length,ttk:+med(com).toFixed(1),xph:Math.round(xp/seg*3.6),ouroh:+(ouro/seg*3.6).toFixed(1),perda:+(h.v.perda/seg*60).toFixed(2),socorro:+(h.v.socorro/seg*60).toFixed(1),min:h.min,pocoes:+(h.gasto/seg*60).toFixed(1),deVida:+(h.gastoVida/(h.morto||seg)*60).toFixed(1),media:Math.round(100*h.v.s/h.v.n),baixo:Math.round(100*h.v.baixo/h.v.n),morreu:h.morto||0,itens:pr.reduce((a,x)=>a+x.itens.length,0),seg:Math.round(seg)})}
  if(process.env.JSON)for(const l of saida)console.log(JSON.stringify(l))
  else for(const l of saida)console.log([l.mapa+(TRECHO?' trecho '+(TRECHO+1):''),l.heroi,'party '+l.party,'atk '+l.atk,'vida '+l.vida,l.abates+' abates/min ('+l.juntos+' juntos)','cai em '+l.ttk+' s',l.xph+' mil XP/h',l.ouroh+' mil ouro/h',l.morreu?'MORREU aos '+l.morreu+' s':'vida mín '+l.min+'%','perde '+l.perda+' vidas/min',process.env.IMORTAL?l.socorro+' socorros/min':'',l.pocoes+' poções/min ('+l.deVida+' de vida)','vida média '+l.media+'%','abaixo de 30% em '+l.baixo+'% do tempo',l.itens+' itens'].join(' · '))
  if(j.erros?.length)console.log('erros '+JSON.stringify(j.erros).slice(0,300))
 }catch(e){console.log('erro '+process.argv.slice(2).join(' ')+' '+String(e.message||e).slice(0,300)+' '+JSON.stringify(j.erros).slice(0,300))}finally{await j.fechar();process.exit(0)}})()
