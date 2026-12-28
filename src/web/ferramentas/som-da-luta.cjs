// Anota tudo o que o jogo manda tocar numa luta contra um chefe de pesadelo, sem placa de som: um AudioContext de mentira guarda cada som, a hora, o volume, o
// lado e a velocidade, e ferramentas/som-da-luta.py mistura os arquivos de verdade nesses lugares, para medir e ouvir a luta inteira.
// node ferramentas/som-da-luta.cjs <lago|tear|serra> <saida.json> [segundos=60] · monte antes (node build.cjs)
'use strict'
const fs=require('node:fs'),path=require('node:path'),{iniciar}=require('../servidor/teste/jogo.cjs'),{execFileSync}=require('node:child_process'),P='rp_pixel_private.',espera=ms=>new Promise(ok=>setTimeout(ok,ms))
const [,,mundo,saida,SEG='60']=process.argv,web=path.join(__dirname,'..'),boss={lago:'q_carrasco',tear:'q_tecelao',serra:'q_acougueiro'}[mundo]
// Quanto dura cada arquivo que pode tocar aqui (o MP3 tem taxa fixa: bytes por segundo).
const dur={};for(const g of ['pesadelos','bestiario','ambientes','suspense','combate','magia','passos','lugares','efeitos'])for(const [id,b] of Object.entries(JSON.parse(fs.readFileSync(path.join(web,'audio-'+g+'.json'),'utf8')))){if(g==='suspense'&&!id.includes(mundo)||g==='ambientes'&&!id.includes(mundo)||g==='bestiario'&&!id.includes(boss))continue;const f=path.join(require('node:os').tmpdir(),'som-'+process.pid+path.extname(id));if(/pesadelos|q_|ambientes|suspense|lugares/.test(id)){fs.writeFileSync(f,Buffer.from(b,'base64'));dur[id]=+execFileSync('ffprobe',['-v','0','-show_entries','format=duration','-of','csv=p=0',f]);fs.unlinkSync(f)}}
;(async()=>{const j=await iniciar({}),p=j.pagina,sql=j.banco.sql,eu=()=>j.contas[0].id;p.setDefaultTimeout(25000);const ate=(f,a)=>p.waitForFunction(f,a,{polling:60})
 try{
  await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as 'select true'`)
  await j.entrar(p,'glad','Prova');await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$3::text],(data->'characters'->$3::text)||$1::jsonb),rev=rev+1 where user_id=$2`,[JSON.stringify({level:60}),eu(),'glad']);await ate(()=>p.level===60)
  await p.evaluate(()=>{setInterval(()=>{if(p&&!p.dead)p.hp=p.maxhp},30);auto=false});await p.evaluate(k=>RPRuptura.testar(k),mundo);await ate(()=>!!RPRuptura.chefe())
  await p.evaluate(([dur,ordem])=>{ // nos testes o banco de sons vem vazio: cada arquivo vira o próprio nome
   const t0=performance.now(),nos=window.__nos=[],agora=()=>(performance.now()-t0)/1000
   const par=v=>{const l=[['v',0,v]];let atual=v;return {l,get value(){return atual},set value(x){atual=x;l.push(['v',agora(),x])},setTargetAtTime(x,t,c){atual=x;l.push(['alvo',t,x,c])},setValueAtTime(x,t){atual=x;l.push(['v',t,x])},linearRampToValueAtTime(x,t){atual=x;l.push(['reta',t,x])},cancelScheduledValues(t){l.push(['corta',t])}}}
   const no=(tipo,o)=>{const n={tipo,i:nos.length,para:null,connect(d){n.para=d?.i??-1},disconnect(){},...o};nos.push(n);return n}
   const AC=window.AudioContext=function(){return {state:'running',destination:{i:-1},get currentTime(){return agora()},resume:async()=>{},suspend:async()=>{},createGain:()=>no('gain',{gain:par(1)}),createStereoPanner:()=>no('pan',{pan:par(0)}),createDynamicsCompressor:()=>no('limite',{threshold:par(0),knee:par(0),ratio:par(1),attack:par(0),release:par(0)}),
    createBufferSource:()=>no('fonte',{playbackRate:par(1),loop:false,start(t,o){this.ini=t||agora();this.off=o||0;this.id=this.buffer?.id;if(!this.loop)setTimeout(()=>this.onended?.(),1000*(this.buffer?.duration||.5))},stop(t){this.fim=t??agora();if(this.loop)setTimeout(()=>this.onended?.(),500)}}),
    decodeAudioData:async b=>{const id=String.fromCharCode(...new Uint8Array(b));return {id,duration:dur[id]||.6}}}}
   window.OfflineAudioContext=undefined;window.RP_BANK=Object.fromEntries(ordem.map(id=>[id,btoa(id)]));RPSom.activate();window.__t=()=>agora()},[dur,JSON.parse(fs.readFileSync(path.join(web,'audio-order.json'),'utf8'))])
  await sql(`update ${P}olimpo_spawns set wakes=null where i between 20000 and 21199 and wakes<now()+interval '1 minute'`);await ate(()=>!RPRuptura.chefe().dead)
  const ini=await p.evaluate(()=>__t()),golpes=[];await p.evaluate(()=>{const g=window.__g=[];let w=null;setInterval(()=>{const m=RPRuptura.chefe();if(m?.wind&&m.wind!==w){w=m.wind;g.push([__t()-(worldTime-w.from),w.skill.type,w.fases.map(f=>+f.t.toFixed(2))])}const v=RPRupMec.ver();const k=v.M?.n+'/'+v.grau+'/'+v.fraco+'/'+v.armada;if(k!==window.__k){window.__k=k;g.push([__t(),'mec',k])}},20)})
  // j.por deixa a presença do herói velha por um instante, e com a arena vazia o servidor troca a peça de lugar: aqui a presença continua nova.
  const poe=async(x,y)=>{for(let k=0;k<6;k++){await sql(`update ${P}players set x=$2,y=$3,updated_at=now() where user_id=$1`,[eu(),x*32+16,y*32+16]);await p.evaluate(([x,y])=>{path=[];walkGoal=null;place(p,x,y)},[x,y]);await espera(450);const [s]=await sql(`select x,y from ${P}players where user_id=$1`,[eu()]);if(Math.abs(s.x-x*32-16)<40&&Math.abs(s.y-y*32-16)<40)return}}
  const T=Date.now();while(Date.now()-T<+SEG*1000){
   const e=await p.evaluate(()=>{const v=RPRupMec.ver(),m=RPRuptura.chefe();return {o:v.M?.o,arm:v.armada,g:v.grau,c:v.M?.c,b:[m.gx,m.gy],k:v.M?.k,base:Frontier.huntAt(p).base,eu:[p.gx,p.gy]}})
   if(e.arm&&e.g>=1){for(const [i,o] of e.o.entries()){if(e.c[i])continue;const x=o[0]>>5,y=o[1]>>5;await poe(x,y+e.base);if(e.k==='guincho')await p.evaluate(([x,y])=>place(RPRuptura.chefe(),x,y),[x+(o[0]<1024?3:-3),y+e.base]);await ate(i=>RPRupMec.ver().fraco||RPRupMec.ver().M?.c?.[i],i)}}
   else if(Math.abs(e.b[0]-e.eu[0])>5)await poe(Math.max(2,Math.min(61,e.b[0]+(e.b[0]>32?-2:2))),e.b[1])
   await espera(250)}
  const r=await p.evaluate(()=>({nos:__nos.map(n=>({tipo:n.tipo,i:n.i,para:n.para,id:n.id,ini:n.ini,off:n.off,fim:n.fim,loop:n.loop,ls:n.loopStart,le:n.loopEnd,dur:n.buffer?.duration,g:n.gain?.l,p:n.pan?.l,r:n.playbackRate?.l})),g:__g,t:__t(),stats:RPSom.stats}));r.de=ini;fs.writeFileSync(saida,JSON.stringify(r))
  const q={};for(const n of r.nos)if(n.id)q[n.id]=(q[n.id]||0)+1;console.log(mundo,'fontes',r.nos.filter(n=>n.id).length,JSON.stringify(q));console.log('golpes',JSON.stringify(r.g).slice(0,900));if(j.erros.length)console.log('erros',[...new Set(j.erros)].slice(0,3))
 }catch(e){console.log('FALHOU',String(e.stack||e).slice(0,700),j.erros.slice(0,3))}finally{await j.fechar();process.exit(0)}})()
