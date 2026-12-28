// Mede uma box: os monstros de uma espécie cercam a party ao mesmo tempo, e o auto farm luta até o último cair. No banco local.
// node ferramentas/luta-box.cjs <mapa> <espécie> <classe:nivel,classe:nivel,...> [quantos=5] [boxes=5] [trecho=0]
// Cada um veste o melhor equipamento até Épico do nível dele. HEROIS=<arquivo> usa heróis prontos, [{c,n,eq,graus,sk,joias,pets}] (fora do Git), no lugar da lista de classes.
// CFG='{"nivel":{"folga":2}}' troca os números de cat_config 'calibragem' antes de começar. Quem passa de 12% de vida para baixo conta uma queda e volta com a vida cheia, para medir a luta inteira.
// Sai uma linha por box (segundos até o último cair, quedas e vida mínima de cada um) e a média no fim.
const {iniciar}=require('../servidor/teste/jogo.cjs'),fs=require('fs'),P='rp_pixel_private.'
const mapa=+process.argv[2],especie=process.argv[3],N=+(process.argv[5]||5),BOXES=+(process.argv[6]||5),TRECHO=+(process.argv[7]||0)
const H=process.env.HEROIS?JSON.parse(fs.readFileSync(process.env.HEROIS,'utf8')):process.argv[4].split(',').map(x=>x.split(':')).map(([c,n])=>({c,n:+n}))
if(process.env.SO)H.splice(0,H.length,H[+process.env.SO])
if(process.env.NIVEIS)process.env.NIVEIS.split(',').forEach((n,k)=>H[k].n=+n)
;(async()=>{const j=await iniciar({}),sql=j.banco.sql,ate=(q,f,a,ms=25000)=>q.waitForFunction(f,a,{timeout:ms,polling:200})
 try{
  if(process.env.CFG){const c=JSON.parse(process.env.CFG);for(const k in c)await sql(`update ${P}cat_config set valor=jsonb_set(valor,array[$1],coalesce(valor->$1,'{}')||$2::jsonb) where chave='calibragem'`,[k,JSON.stringify(c[k])])}
  for(const [k,h] of H.entries()){
   const q=h.q=k?await j.aba(k):j.pagina;q.setDefaultTimeout(25000);await j.entrar(q,h.c,'Heroi '+'ABC'[k])
   const e=await q.evaluate(L=>{const eq={},R=rupteryaRPG,c=p.c,nota=i=>(i.stats.atk||0)*3+(i.stats.def||0)+(i.stats.mdef||0)*.6+(i.stats.hp||0)/8,el0=RPCombate.papel(c.id).elemento,fis=k=>['slash','pierce','blunt'].includes(k)
    const serve=(i,s)=>i.slot===s&&(i.minLevel||1)<=L&&i.rank<=3&&!i.premium&&!i.dropSource&&!i.echo&&!i.primitivo&&!i.id.includes('~')&&(!i.allowed||i.allowed.includes(c.id))
    for(const s of Object.keys(Armory.slots)){if(s==='bag'||s==='loot'||s==='extra')continue;const l=R.items.filter(i=>serve(i,s)&&(s!=='weapon'||(el0?!fis(i.stats.kind):fis(i.stats.kind)))).sort((a,b)=>nota(b)-nota(a));if(l.length)eq[s]=l[0].id}
    return {eq,pocoes:POCOES}},h.n)
   const bolsa=[];for(const t of ['vida','mana'])for(const id of e.pocoes[t])if(id!=='pocoes')for(let i=0;i<25;i++)bolsa.push(id)
   const d={level:h.n,xp:0,kills:0,pots:100,equipment:h.eq||{...e.eq,bag:'mochila-de-couro'},bag:bolsa,gold:5000,graus:h.graus||{}};if(h.sk)d.starKeys={equipment:h.sk,bag:{}};if(h.joias)d.joias=h.joias;if(h.pets)d.pets=h.pets
   await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2],(data->'characters'->$2)||$1::jsonb),rev=rev+1 where user_id=$3`,[JSON.stringify(d),h.c,j.contas[k].id])
   await q.evaluate(()=>document.querySelector('#rp-logout').click());await q.waitForSelector('body[data-cover]');await j.entrar(q,h.c);await ate(q,L=>p.level===L,h.n)}
  if(H.length>1){const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(const k of H.keys())await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,j.contas[k].id]);for(const h of H)await ate(h.q,()=>RPWorld.party())}
  for(const h of H){await h.q.evaluate(i=>Frontier.go(i),mapa);await ate(h.q,i=>Frontier.huntAt(p)?.id===i&&monsters.length>5,mapa)
   const f=await h.q.evaluate(()=>{const s=rupteryaRPG.stats();return {vida:p.maxhp,atk:Math.round(s.atk),def:Math.round(s.def),mdef:Math.round(s.mdef)}});console.log(h.c,h.n,JSON.stringify(f))}
  if(TRECHO){const y=await H[0].q.evaluate(([m,t])=>{const z=Frontier.special[m];return z.base+Lateral.zonas[z.key].faixas[t].y0+2},[mapa,TRECHO]);await Promise.all(H.map((h,k)=>j.por(h.q,20+k,y,k)))}
  for(const h of H)await h.q.evaluate(()=>{window.__b={min:1,q:0,perda:0};let a=p.hp;setInterval(()=>{if(p.hp<a)__b.perda+=(a-p.hp)/p.maxhp;const v=p.hp/p.maxhp;if(v<__b.min)__b.min=v;if(v<.12){__b.q++;p.dead=false;p.hp=p.maxhp}a=p.hp},25)
   // Quem sobra do lugar fica parado em casa: só a box luta.
   window.__box=null;const longe=setInterval(()=>{if(!window.__box)return;for(const m of monsters)if(!m.dead&&!m.passive&&!__box.includes(m.index)&&!RPWorld.mirror(m)&&tileDistance(m,p)<14&&tileDistance(m,m.home)<3){Object.assign(m,center(m.home.gx,m.home.gy));m.aggro=false;m.step=null;m.route=[]}},120)})
  const R=[]
  for(let b=0;b<BOXES;b++){
   if(b){await sql(`update ${P}olimpo_spawns set wakes=now()-interval '1 second' where hp=0 or wakes>now()`);await H[0].q.waitForTimeout(1500)}
   // Os n mais próximos da espécie, ou de qualquer uma se ela for "*".
   let l=[];for(let i=0;i<120&&l.length<N;i++){l=await H[0].q.evaluate(([e,n])=>monsters.filter(m=>!m.dead&&!m.passive&&(e==='*'||m.id===e)&&!(m.cfg.elite>0)).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p)).slice(0,n).map(m=>m.index),[especie,N]);if(l.length<N)await H[0].q.waitForTimeout(500)}
   if(l.length<N){console.log('faltaram monstros',l.length);break}
   for(const h of H)await h.q.evaluate(()=>{p.hp=p.maxhp;p.mp=p.maxmp;__b.min=1;__b.q=0;__b.perda=0})
   // A casa deles passa a ser em volta do primeiro herói enquanto a box dura, para nenhum voltar no meio.
   const alvo=await H[0].q.evaluate(()=>[p.gx,p.gy])
   const puxa=()=>Promise.all(H.map(h=>h.q.evaluate(([l,[gx,gy]])=>{window.__box=l;const D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];l.forEach((i,k)=>{const m=monsters.find(m=>m.index===i);if(!m||m.dead||m.__casa)return;const [a,c]=D[k%8],n=nearestFree(m,center(gx+a*(1+(k>>3)),gy+c*(1+(k>>3))));m.__casa=m.home;m.home={...m.home,...n};if(!RPWorld.mirror(m)){Object.assign(m,n);m.step=null;m.route=[];m.returning=false}m.aggro=true})},[l,alvo])))
   await puxa();for(const h of H)await h.q.evaluate(()=>{if(!RHUNT.farm().on)RHUNT.ligar()});const t0=Date.now();let fim=0;const caiu=new Set()
   while(Date.now()-t0<90000){for(const i of await H[0].q.evaluate(l=>l.filter(i=>{const m=monsters.find(m=>m.index===i);return !m||m.dead}),l))caiu.add(i);const v=N-caiu.size;if(!v){fim=(Date.now()-t0)/1000;break}if(process.env.OLHO>1&&(Date.now()-t0)%5000<220)console.log(((Date.now()-t0)/1000).toFixed(0),JSON.stringify(await Promise.all(H.map(h=>h.q.evaluate(l=>[Math.round(100*p.hp/p.maxhp),RHUNT.farm().on,...l.map(i=>{const m=monsters.find(m=>m.index===i);return [m.dead?'x':Math.round(100*m.hp/m.maxhp),tileDistance(m,p),RPWorld.mirror(m)?'esp':'dono',m.aggro?1:0].join('/')})],l)))));await H[0].q.waitForTimeout(150)}
   const s=await Promise.all(H.map(h=>h.q.evaluate(()=>({min:Math.round(100*__b.min),q:__b.q,perda:+__b.perda.toFixed(2)}))));R.push({fim:fim||90,s});for(const h of H)await h.q.evaluate(()=>{window.__box=null;RHUNT.desligar();for(const m of monsters)if(m.__casa){m.home=m.__casa;delete m.__casa}})
   if(process.env.OLHO)console.log('box '+(b+1)+': '+(fim?fim.toFixed(1)+' s':'não acabou em 90 s')+' · '+s.map((x,k)=>H[k].c+' mín '+x.min+'% quedas '+x.q+' perdeu '+x.perda).join(' · '));await H[0].q.waitForTimeout(500)}
  const med=f=>R.reduce((a,r)=>a+f(r),0)/R.length
  const m=await H[0].q.evaluate(e=>{const m=monsters.find(m=>e==='*'?!m.passive:m.id===e);return m&&{nome:m.cfg.name,nivel:rupteryaRPG.monsterTypes[m.id].level,vida:m.maxhp,golpe:m.cfg.dmg,vale:+RPCalibragem.contra(m).toFixed(2),pesa:+RPCalibragem.apanha(m).toFixed(2)}},especie)
  console.log([N+' '+(m?m.nome+' nível '+m.nivel+' (vida '+m.vida+', golpe '+m.golpe+', seu golpe vale '+m.vale+', o dele pesa '+m.pesa+')':especie),R.length+' boxes','média '+med(r=>r.fim).toFixed(1)+' s',...H.map((h,k)=>h.c+' '+h.n+': mín '+Math.round(med(r=>r.s[k].min))+'%, '+med(r=>r.s[k].q).toFixed(1)+' quedas, perdeu '+med(r=>r.s[k].perda).toFixed(1)+' vidas')].join(' · '))
  if(j.erros?.length)console.log('erros '+JSON.stringify(j.erros).slice(0,300))
 }catch(e){console.log('erro '+String(e.message||e).slice(0,400)+' '+JSON.stringify(j.erros).slice(0,300))}finally{await j.fechar();process.exit(0)}})()
