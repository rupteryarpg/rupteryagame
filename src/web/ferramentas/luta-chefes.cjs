// Luta de chefe de verdade, com 1 a 5 telas no servidor local: tira quadros da mecânica e diz o que aconteceu (rode o build antes).
//   node ferramentas/luta-chefes.cjs pasta <chefe> [jogadores 1-5] [certo|errado] [golpes]
// certo: cada herói vai para onde deve; errado: ficam parados longe. golpes: espera e fotografa os golpes comuns, sem mecânica.
// Variáveis: Q quadros por segundo (4) · FILME=1 grava todos os quadros e o quadros.txt (ffmpeg -f concat -i quadros.txt luta.gif) · SEG duração da filmagem depois que a mecânica começa · TELA LxA (960x540) · VIDA=1 deixa o herói morrer · ATRASO ms de rede
'use strict'
const fs=require('node:fs'),path=require('node:path'),{iniciar}=require('../servidor/teste/jogo.cjs'),CFG=require('../chefes.json'),{robo}=require('../servidor/teste/robo-chefes.cjs')
const [,,pasta,chefe='w_demon',N='1',modo='certo',extra]=process.argv,n=+N,E=process.env,[W,H]=(E.TELA||'960x540').split('x').map(Number),P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms))
const golpes=modo==='golpes'||extra==='golpes'
;(async()=>{
 fs.mkdirSync(pasta,{recursive:true});const j=await iniciar({tela:{width:W,height:H,celular:!!E.CELULAR,escala:1},atraso:+(E.ATRASO||0)}),sql=j.banco.sql
 try{
  await sql(`insert into ${P}cat_config(chave,valor) values('chefes',$1) on conflict(chave) do update set valor=excluded.valor`,[JSON.stringify(golpes?{ligado:false}:{primeira:2.5,...(E.CFG?JSON.parse(E.CFG):{})})])
  await sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`)
  const H=['glad','arch','mage','clerig','pyro'],g=[j.pagina];for(let i=1;i<n;i++)g.push(await j.aba(i))
  await Promise.all(g.map(async(q,i)=>{q.setDefaultTimeout(40000);await j.entrar(q,H[i],['Aurora','Bento','Caio','Dalva','Enzo'][i])}))
  for(let i=0;i<n;i++)await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text,'level'],'120'),rev=rev+1 where user_id=$1`,[j.contas[i].id,H[i]])
  await Promise.all(g.map(q=>q.evaluate(vivo=>{p.level=120;rupteryaRPG.recalculate?.();p.hp=p.maxhp;window.__ev=[];window.__pct=0;
   const d=danoDireto;setInterval(()=>{if(!vivo){const M=RPMecanicas.estado().M;p.immune=M?.k&&M.fim-RPWorld.relogio()<500||M?.res&&RPWorld.relogio()-M.res.t<700?0:1e9;/* só a mecânica acerta */if(p.hp<p.maxhp*.6&&!p.dead)p.hp=p.maxhp}p.mp=p.maxmp},60);const f=float;float=function(x,y,t,c){if(/VULN|vida|olhou|Protegido|Fora/.test(String(t)))__ev.push(String(t));return f(x,y,t,c)};const no=notify;notify=t=>{__ev.push('» '+t);return no(t)}},!!E.VIDA)))
  if(n>1){const [{id}]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(let i=0;i<n;i++)await sql(`insert into ${P}party_members(user_id,party_id) values($1,$2) on conflict do nothing`,[j.contas[i].id,id]);await espera(900)}
  for(const [i,q] of g.entries()){await q.evaluate(c=>Salas.open(c),chefe);const b=n>1?'#sl-party':'#sl-solo';await q.waitForSelector(b+':enabled');await q.click(b);await q.waitForFunction(()=>Salas.active());await q.evaluate(i=>{const y0=Salas.boss().home.gy-24;place(p,[29,35,27,37,30][i],y0+[24,24,25,23,22][i]);Salas.boss().hp=Salas.boss().maxhp;auto=false},i)}
  await Promise.all(g.map(q=>q.mouse.move(4,300)));/* a janela de ajuda da habilidade cobria o chefe */await espera(700)
  let k=0;const foto=async(rot='')=>{const b=await Promise.all(g.slice(0,+(E.TELAS||1)).map(q=>q.screenshot({type:'png'})));b.forEach((d,i)=>fs.writeFileSync(path.join(pasta,String(k).padStart(3,'0')+(i?'-'+i:'')+(rot?'-'+rot:'')+'.png'),d));k++}
  if(golpes){// cada golpe dele, de perto, na hora em que bate
   const lista=await g[0].evaluate(()=>Salas.boss().cfg.skills.map(s=>s.type));console.log(lista.join(' '))
   for(const [s,tipo] of lista.entries()){
    const r=await g[0].evaluate(async ([s,vivo])=>{const m=Salas.boss();m.nextSkill=m.nextAtk=worldTime+99;m.wind=m.bite=null;const y0=m.home.gy-24;await new Promise(ok=>setTimeout(ok,900));place(m,32,y0+24);place(p,m.gx-4,y0+24);m.flip=true;m.stun=0;p.immune=vivo?0:1e9;/* os chefes de hoje derrubam num golpe só */await new Promise(ok=>setTimeout(ok,200));m.seq=0
     const ok=Frontier.castAt(m,p,m.cfg.skills[s]);const h=m.wind;return ok&&{dur:h.dur,t:h.fases.map(f=>+f.t.toFixed(2)),casas:h.fases.map(f=>f.casas.length)}},[s,!!E.VIDA])
    if(!r){console.log(tipo,'NÃO SAIU');continue}
    const t0=Date.now(),ts=[...new Set([.45,...r.t.filter((t,i,l)=>!i||t-l[i-1]>.2).flatMap(t=>[t-.12,t+.1]),r.dur+.4])].sort((a,b)=>a-b);const relogio=await g[0].evaluate(()=>[worldTime,Salas.boss().wind?.from]);
    for(const t of ts){await g[0].waitForFunction(t=>worldTime>=t,relogio[1]+t,{polling:'raf',timeout:9000}).catch(()=>0);await foto(tipo+'-'+Math.round(t*1000))}
    console.log(tipo,JSON.stringify(r),'fps',await g[0].evaluate(()=>new Promise(ok=>{let n=0;const t=performance.now();const f=()=>{n++;performance.now()-t<500?requestAnimationFrame(f):ok(n*2)};f()})));await espera(1200)
   }
  }else{
   await g[0].evaluate(()=>{pick(Salas.boss(),true)})
   await g[0].waitForFunction(()=>RPMecanicas.estado().M?.k,null,{timeout:12000}).catch(async()=>{console.log('NÃO COMEÇOU',JSON.stringify(await sql(`select boss,health,maxhp,mec from ${P}boss_rooms`)),JSON.stringify(await sql(`select hero,life,versao,seen from ${P}boss_members`)),JSON.stringify(j.trafego.filter(t=>t.op==='sala').slice(-2)).slice(0,900),JSON.stringify(j.erros).slice(0,600))});console.log('começou',await g[0].evaluate(()=>{const {M}=RPMecanicas.estado();return JSON.stringify({k:M.k,fim:M.fim-RPWorld.relogio(),o:M.o})}))
   // Cada herói sabe o que fazer.
   if(modo!=='errado')await Promise.all(g.map((q,i)=>q.evaluate(robo,[i,n])))
   const q=+(E.Q||4),seg=+(E.SEG||(CFG[chefe].seg||12)+3),t0=Date.now()
   if(E.FILME){// o navegador manda cada quadro que desenhou, com a hora; o arquivo quadros.txt (formato concat) diz ao ffmpeg quanto dura cada um
    const c=await g[0].context().newCDPSession(g[0]),l=[];c.on('Page.screencastFrame',f=>{const n=String(l.length).padStart(4,'0')+'.jpg';fs.writeFileSync(path.join(pasta,n),Buffer.from(f.data,'base64'));l.push([n,f.metadata.timestamp]);c.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>0)})
    await c.send('Page.startScreencast',{format:'jpeg',quality:92,everyNthFrame:2});await espera(seg*1000);await c.send('Page.stopScreencast');k=l.length
    fs.writeFileSync(path.join(pasta,'quadros.txt'),l.map(([n,t],i)=>`file '${n}'\nduration ${(l[i+1]?l[i+1][1]-t:.1).toFixed(4)}`).join('\n')+'\n')
   }else while(Date.now()-t0<seg*1000){const a=Date.now();await foto();await espera(Math.max(0,1000/q-(Date.now()-a)))}
   for(const [i,q] of g.entries())console.log(i,H[i],JSON.stringify(await q.evaluate(()=>({ev:__ev,vida:Math.round(p.hp/p.maxhp*100),boss:Salas.boss()&&[Salas.boss().hp,Salas.boss().maxhp,Math.round(Salas.boss().stun-worldTime)],M:RPMecanicas.estado().M&&{...RPMecanicas.estado().M,o:undefined},harpias:RPMecanicas.estado().harpias.size}))))
  }
  const soma={};for(const t of j.trafego)for(const [i,v] of t.corpo?.pecas||[]){const q=H[t.quem]+' '+i;soma[q]=+((soma[q]||0)+v).toFixed(2)}if(Object.keys(soma).length)console.log('golpes nas peças',JSON.stringify(soma));
  console.log('quadros',k);if(j.erros.length)console.log('ERROS',JSON.stringify([...new Set(j.erros)]).slice(0,2500))
 }finally{await j.fechar()}process.exit(0)
})().catch(e=>{console.log(String(e.stack||e).slice(0,1500));process.exit(1)})
