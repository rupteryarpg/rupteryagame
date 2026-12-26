// Dois jogadores ao mesmo tempo, cada um na sua tela, com o servidor de teste no meio: o que um vê e sofre, o outro também (luta-junta.js).
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.'
const casos=[],caso=(nome,fn)=>casos.push([nome,fn]),espera=ms=>new Promise(ok=>setTimeout(ok,ms))
let j,a,b,sql
// Heróis que não morrem no teste: o dano é contado, não descontado. Cada golpe e cada efeito que aparece fica anotado.
const vigiar=q=>q.evaluate(()=>{
 window.__ev=[];damagePlayer=function(n,m){__ev.push({t:Date.now(),k:'dano',i:m?.index})};setInterval(()=>{p.maxmp=Math.max(p.maxmp,900);p.hp=p.maxhp;p.mp=p.maxmp},40);
 const up=update,visto=new WeakMap();update=function(dt){up(dt);for(const m of monsters){if(m.passive||m.dead)continue;for(const k of ['bite','wind']){const h=m[k];if(h&&visto.get(m)?.[k]!==h){visto.set(m,{...visto.get(m),[k]:h});__ev.push({t:Date.now(),fim:Date.now()+(h.end-worldTime)*1000,k,i:m.index,copia:!!h.copia,nome:h.skill?.name,em:h.at.gx+','+h.at.gy%64})}}}}
})
const junto=async(q,f,x,ms=9000)=>q.waitForFunction(f,x,{timeout:ms,polling:50})
// Pares do mesmo golpe nas duas telas
function pares(x,y,k){const r=[];let so=0;for(const e of x.filter(e=>!e.copia&&e.k===k)){const o=y.find(o=>o.copia&&o.i===e.i&&o.k===k&&(k==='bite'||o.nome===e.nome&&o.em===e.em)&&o.t>=e.t-30&&o.t<e.t+1000&&!o.usado);if(o){o.usado=1;r.push(Math.abs(o.fim-e.fim))}else so++}return {n:r.length,so,fim:r.sort((a,b)=>a-b)}}
const eventos=()=>Promise.all([a,b].map(q=>q.evaluate(()=>__ev.splice(0))))

caso('entram os dois, com 60 ms de rede',async()=>{
 await j.entrar(a,'mage','Leo');b=await j.aba(1);b.setDefaultTimeout(20000);await j.entrar(b,'glad','Lia')
 for(const [n,c] of ['mage','glad'].entries())await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text,'level'],'120') where user_id=$1`,[j.contas[n].id,c])
 // No mapa normal só a party divide a mesma cópia (mapas-copias.sql): os dois entram nela na cidade e viajam.
 const [g]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);for(const c of j.contas)await sql(`insert into ${P}party_members(party_id,user_id) values($1,$2)`,[g.id,c.id])
 for(const q of [a,b])await junto(q,()=>RPWorld.party())
 // O computador do teste engasga com dois jogos abertos: só a janela aberta passa os monstros adiante (a troca por lentidão está em sem-host.cjs).
 for(const q of [a,b])await q.evaluate(()=>{RPWorld.fraco=()=>paused?2:0})
 for(const q of [a,b]){await vigiar(q);await q.evaluate(()=>{p.level=120;Frontier.go(14)})}
 await espera(2500);j.rede.atraso=60
})
let alvo
caso('caçada: os golpes dos monstros aparecem nas duas telas, no mesmo lugar, e os dois apanham',async()=>{
 const l=await a.evaluate(()=>{const z=Frontier.huntAt(p),l=monsters.filter(m=>m.cfg.zone===z.id&&!m.passive&&!m.dead);let r,n=-1;for(const m of l){const k=l.filter(o=>tileDistance(m.home,o.home)<=7).length;if(k>n&&walkable(m.home.gx+3,m.home.gy)){n=k;r=m}}return {x:r.home.gx,y:r.home.gy}})
 await j.por(a,l.x,l.y,0);await j.por(b,l.x+3,l.y,1);await eventos();await espera(11000)
 const longe=await Promise.all([a,b].map(q=>q.evaluate(()=>Object.fromEntries(monsters.filter(m=>!m.passive&&!m.dead&&tileDistance(m,p)<=8).map(m=>[m.index,[m.gx,m.gy]]))))),[x,y]=await eventos()
 const g=pares(x,y,'bite'),h=pares(y,x,'bite'),n=g.n+h.n,so=g.so+h.so,fim=[...g.fim,...h.fim].sort((p,q)=>p-q);assert(n>=12,'só '+n+' golpes');assert(so<=Math.max(2,n*.12),so+' de '+(n+so)+' não apareceram na outra tela')
 assert(fim[fim.length>>1]<260,'terminam com '+Math.round(fim[fim.length>>1])+' ms de diferença')
 for(const [q,e] of [['A',x],['B',y]])assert(e.some(v=>v.k==='dano'),q+' não apanhou')
 for(const [i,[gx,gy]] of Object.entries(longe[0]))if(longe[1][i])assert(Math.max(Math.abs(longe[1][i][0]-gx),Math.abs(longe[1][i][1]-gy))<=2,'monstro '+i+' em lugares diferentes: '+[gx,gy]+' e '+longe[1][i])
 console.log('  '+n+' golpes nas duas telas, '+so+' só numa · terminam com '+Math.round(fim[fim.length>>1])+' ms de diferença')
})
caso('atordoar e provocar valem no monstro que a tela do outro controla',async()=>{
 const i=await a.evaluate(()=>{const m=monsters.filter(m=>!m.passive&&!m.dead&&!RPWorld.mirror(m)&&tileDistance(m,p)<=8).sort((x,y)=>tileDistance(x,p)-tileDistance(y,p))[0];return m?.index});assert(i>=0,'A não controla nenhum monstro')
 await junto(b,i=>RPWorld.mirror(RPWorld.monstro(i)),i)
 await b.evaluate(i=>RPLuta.estado(RPWorld.monstro(i),'t',2.5),i);await junto(a,i=>RPWorld.monstro(i).stun>worldTime+.5,i,3000)
 await b.evaluate(i=>RPLuta.estado(RPWorld.monstro(i),'p',4),i);await junto(a,i=>{const m=RPWorld.monstro(i);return m.taunter?.par&&m.tauntUntil>worldTime&&(m.stun>worldTime||m.foe===m.taunter)},i,3000)
})
caso('mapa aberto não segura os monstros: eles passam para a tela de quem está lutando',async()=>{
 const i=await a.evaluate(()=>monsters.find(m=>!m.passive&&!m.dead&&!RPWorld.mirror(m)&&tileDistance(m,p)<=8)?.index)
 await a.evaluate(()=>toggleMap(true));await junto(b,i=>{const m=RPWorld.monstro(i);return m.dead||!RPWorld.mirror(m)},i,6000);await a.evaluate(()=>toggleMap(false))
})
// Um monstro só, parado, para olhar as habilidades
const parado=async()=>{
 alvo=await a.evaluate(()=>{const z=Frontier.huntAt(p),m=monsters.filter(m=>m.cfg.zone===z.id&&!m.passive).find(m=>{for(let i=-3;i<=7;i++)if(!walkable(m.home.gx+i,m.home.gy))return false;return true});return {i:m.index,x:m.home.gx,y:m.home.gy}})
 await sql(`update ${P}olimpo_spawns set wakes=case when i%100000=$1 then null else now()+interval '2 hours' end,hp=null where hy/64=14`,[alvo.i]);await sql(`update ${P}olimpo_spawns set maxhp=maxhp*4000,x=null,y=null,owner_id=null,seen=null where i%100000=$1`,[alvo.i])
 for(const q of [a,b])await q.evaluate(i=>{const m=window.__m=RPWorld.monstro(i),up=update;update=function(dt){m.nextAtk=worldTime+9;m.bite=null;m.aggro=false;m.route=[];m.fila=[];if(!m.dead&&(m.gx!==m.home.gx||m.gy!==m.home.gy||m.step))place(m,m.home.gx,m.home.gy);m.hp=m.maxhp;up(dt)}},alvo.i)
 await j.por(a,alvo.x+3,alvo.y,0);await j.por(b,alvo.x+6,alvo.y,1);await junto(b,()=>!__m.dead&&!!RPWorld.pares().length);await espera(400)
}
const usa=async k=>{await a.evaluate(k=>{target=__m;auto=false;path=[];p.nextAtk=0;p.samLock=0;p.cd={q:0,e:0,r:0,f:0};k==='a'?attack():skill(k)},k)}
caso('ataque básico dos magos: o orbe sai do cajado e voa até o monstro na tela do aliado',async()=>{
 await parado()
 for(const classe of ['mage','pyro']){
  // O desenho é o mesmo para as duas classes: aqui o aliado aparece como cada uma
  const r=await b.evaluate(async c=>{const v=RPWorld.pares()[0],antes=v.class_id,l=[];v.class_id=c;const em=RPOlympFX.emit;let pedido;RPOlympFX.emit=function(n,x,y,o){if(/orbe|bola/.test(n))pedido={n,x,y,to:o?.to?{x:o.to.x,y:o.to.y}:null,dur:o?.duration};return em.call(this,n,x,y,o)};
   RPClassFX.cast('a',{id:c,ref:v,tracked:v,get x(){return v.rx},get y(){return v.ry},flip:true,facing:{dx:-1,dy:0},mira:{x:__m.x,y:__m.y},de:{x:v.rx,y:v.ry}},__m);RPOlympFX.emit=em;v.class_id=antes;return {pedido,m:{x:__m.x,y:__m.y},v:{x:v.rx,y:v.ry}}},classe)
  assert(r.pedido?.to,classe+': o orbe não tem destino');assert(Math.hypot(r.pedido.to.x-r.m.x,r.pedido.to.y+20-r.m.y)<3,classe+': destino '+JSON.stringify(r));assert(Math.abs(r.pedido.x-r.v.x)<40&&r.pedido.dur>.1&&r.pedido.dur<.6,classe+': '+JSON.stringify(r.pedido))
 }
 await usa('a');const t0=Date.now();await junto(b,()=>RPClassFX.tocando().includes('arc-orbe'),null,2500);assert(Date.now()-t0<1500)
})
caso('habilidade do aliado cai no lugar mirado e o efeito que veste o corpo anda com ele',async()=>{
 // F do Arcanista: o poço abre onde ele mirou
 await espera(1200);await b.evaluate(()=>{const A=RPArte.mage,v=A.vortice;window.__poco=null;A.vortice=function(x,y,...r){__poco=[x,y];return v.call(this,x,y,...r)}});await usa('f')
 await junto(b,()=>__poco,null,3000);const [x,y]=await b.evaluate(()=>__poco),m=await a.evaluate(()=>[__m.x,__m.y]);assert(Math.hypot(x-m[0],y-m[1])<=24,'poço em '+[x,y]+' e o alvo em '+m)
 // Agora é o Cavaleiro (B) que usa o E e anda: na tela de A a redoma vai junto
 await a.evaluate(()=>{const G=RPArte.glad,e=G.e;window.__redoma=null;G.e=function(o){__redoma=o;return e.call(this,o)}})
 await b.evaluate(()=>{p.cd={q:0,e:0,r:0,f:0};p.samLock=0;skill('e')});await junto(a,()=>__redoma,null,3000)
 const de=await a.evaluate(()=>__redoma.x);assert(await a.evaluate(()=>!!__redoma.tracked),'redoma presa no lugar');await b.evaluate(()=>{keys.d=true});await espera(700);await b.evaluate(()=>{keys.d=false});await espera(500)
 const fim=await a.evaluate(()=>[__redoma.x,RPWorld.pares()[0].rx]);assert(fim[0]>de+40&&fim[0]===fim[1],'a redoma ficou em '+fim)
})
caso('sala de chefe em party: a mesma habilidade nas duas telas, na mesma hora, e os dois levam dano',async()=>{
 await sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`)
 for(const q of [a,b]){await q.evaluate(()=>{Frontier.go(-1)});await espera(900);await q.evaluate(()=>Salas.open('w_dragon'));await q.waitForSelector('#sl-party:enabled');await q.click('#sl-party');await junto(q,()=>Salas.active())}
 await a.evaluate(()=>{const m=Salas.boss();place(p,m.gx-1,m.gy);path=[]});await b.evaluate(()=>{const m=Salas.boss();place(p,m.gx+1,m.gy);path=[]});await eventos()
 // O anel do dragão não pega quem está colado nele: espera até os dois terem apanhado.
 // As habilidades vêm a cada 7 s (FORCA, em salas.js).
 await espera(24000);for(const q of [a,b])await junto(q,()=>__ev.some(e=>e.k==='dano'),null,30000).catch(()=>{})
 const [x,y]=await eventos(),dono=x.some(e=>e.k!=='dano'&&!e.copia)?[x,y]:[y,x],w=pares(...dono,'wind'),g2=pares(...dono,'bite'),n=w.n+g2.n,fim=[...w.fim,...g2.fim].sort((p,q)=>p-q)
 assert(w.n>=3,'só '+w.n+' habilidades na outra tela');assert(w.so+g2.so<=1,(w.so+g2.so)+' golpes não apareceram');assert(fim[fim.length>>1]<260,'diferença de '+Math.round(fim[fim.length>>1])+' ms')
 for(const [q,e] of [['A',x],['B',y]])assert(e.some(v=>v.k==='dano'),q+' não levou dano do chefe '+JSON.stringify(e.map(v=>[v.k,v.nome||0,v.copia?1:0])).slice(0,700)+JSON.stringify(await Promise.all([a,b].map(q=>q.evaluate(()=>{const m=Salas.boss();return [p.dead,p.gx-m.gx,p.gy-m.gy,RPWorld.mirror(m),m.foe?.par?.nick||null,RPLuta.vizinhos().length]})))))
 console.log('  '+w.n+' habilidades e '+g2.n+' golpes nas duas telas · terminam com '+Math.round(fim[fim.length>>1])+' ms de diferença')
})
// O chefe batia só em quem abriu a sala, ou em quem estava colado nele (23/12/2026). Agora ele divide os alvos, e a resposta lenta não tira o golpe de ninguém.
caso('quem entra depois no chefe e fica longe dele também é atacado, e apanha mesmo com a resposta lenta',async()=>{
 for(const q of [a,b]){await q.evaluate(()=>Salas.exit());await junto(q,()=>!Salas.active()&&!Frontier.huntAt(p)?.room)}
 const entra=async q=>{await espera(900);if(await q.evaluate(()=>Salas.active()))return;/* a party segue o líder: já entrou junto */await q.evaluate(()=>Salas.open('w_gryphon'));await q.waitForSelector('#sl-party:enabled');await q.click('#sl-party');await junto(q,()=>Salas.active())}
 await entra(a);await a.evaluate(()=>{const m=Salas.boss();place(p,m.gx-1,m.gy);path=[]});await espera(5000);await entra(b)
 await b.evaluate(()=>{const m=Salas.boss();place(p,m.gx+6,m.gy);path=[]});await espera(2500)
 // De quem é a vez, na tela que controla o chefe.
 for(const q of [a,b])await q.evaluate(()=>{window.__mira={};const c=RPWorld.canal;RPWorld.canal=(n,tipo,...d)=>{if(tipo==='m')__mira[d[11]]=(__mira[d[11]]||0)+1;return c(n,tipo,...d)}})
 await eventos();await espera(14000);j.rede.atraso=1100;await espera(14000);const [copiaA,copia]=await Promise.all([a,b].map(q=>q.evaluate(()=>RPWorld.mirror(Salas.boss()))));j.rede.atraso=60;await espera(2600)
 const [x,y]=await eventos(),miras=await Promise.all([a,b].map(q=>q.evaluate(()=>__mira))),mira=miras.reduce((s,m)=>{for(const [k,n] of Object.entries(m))s[k]=(s[k]||0)+n;return s},{}),[eu,ele]=await Promise.all([a,b].map(q=>q.evaluate(()=>RPWorld.eu()))),levou=[x,y].map(e=>e.filter(v=>v.k==='dano').length)
 // Uma tela só move o chefe. Qual delas é o servidor quem diz: a mais lenta das duas passa a vez (sem-host.sql).
 assert(copia!==copiaA,'com a resposta lenta '+(copia?'nenhuma tela':'as duas telas')+' moviam o chefe')
 assert(mira[eu]>=4&&mira[ele]>=4,'o chefe não dividiu os alvos '+JSON.stringify(mira));assert(levou[0]>=4&&levou[1]>=4,'dano desigual '+levou)
 console.log('  o chefe mirou '+mira[eu]+' vezes em quem abriu a sala e '+mira[ele]+' em quem entrou depois · levaram '+levou.join(' e ')+' golpes')
})
caso('sem erro no jogo de nenhum dos dois',async()=>{assert.deepEqual(j.erros,[])})
;(async()=>{
 j=await iniciar({trancar:true,tela:{width:960,height:540}});a=j.pagina;a.setDefaultTimeout(20000);sql=j.banco.sql;let bons=0
 for(const [nome,fn] of casos){try{await fn();bons++;console.log('ok '+nome)}catch(e){console.log('FALHOU '+nome+'\n  '+String(e.message||e).split('\n').slice(0,6).join('\n  '))}}
 console.log('Dois jogadores: '+bons+'/'+casos.length);await j.fechar();process.exit(bons===casos.length?0:1)
})()
