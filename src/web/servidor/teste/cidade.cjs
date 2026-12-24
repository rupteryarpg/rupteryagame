// A cidade num navegador de verdade, com dois jogadores: chegada na praça, um andando na tela do outro, casa, mercado a pé, portão, Encantadora,
// troca de língua, caçada e volta (rode o build antes).
//   node servidor/teste/cidade.cjs            FOTOS=pasta guarda as telas · CELULAR=1 · TELA=390x844 · ATRASO=60 ms de rede
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),{iniciar}=require('./jogo.cjs'),E=process.env,espera=ms=>new Promise(ok=>setTimeout(ok,ms))
const [W,H]=(E.TELA||(E.CELULAR?'390x844':'1280x720')).split('x').map(Number)
;(async()=>{
 const j=await iniciar({tela:{width:W,height:H,celular:!!E.CELULAR,escala:1},atraso:+(E.ATRASO||40)}),a=j.pagina,b=await j.aba(1)
 if(E.FOTOS)fs.mkdirSync(E.FOTOS,{recursive:true});let n=0
 const foto=async(q,nome)=>{if(E.FOTOS)await q.screenshot({path:E.FOTOS+'/'+String(++n).padStart(2,'0')+'-'+nome+'.png'})}
 const onde=q=>q.evaluate(()=>{const z=Frontier.huntAt(p);return {cena:Lateral.faixa(z,p)?.cena,gx:p.gx,gy:p.gy,x:p.x,y:p.y,z:z?.key}})
 const ve=q=>q.evaluate(()=>RPWorld.peerActors().map(a=>{const o=Object.values(a).find(x=>x&&typeof x==='object'&&x.rx!==undefined)||a;return {x:Math.round(o.rx),y:Math.round(o.ry)}}))
 const ate=async(f,ms,diz)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return Date.now()-t;await espera(80)}throw Error(diz+' '+JSON.stringify([await onde(a),await onde(b),await ve(a),await ve(b)]))}
 const anda=(q,x,y)=>q.evaluate(([x,y])=>{walkGoal=center(x,y);path=pathfind(p,walkGoal,0,true);return path.length},[x,y])
 const casa=q=>q.evaluate(()=>document.querySelector('#rp-casa').click())
 try{
  for(const q of [a,b])q.setDefaultTimeout(30000)
  await j.entrar(a,'glad','Aurora');await j.entrar(b,'mage','Bento')
  await ate(async()=>(await onde(a)).cena==='cidade1'&&(await onde(b)).cena==='cidade1',8000,'chegam na praça');await ate(async()=>(await ve(a)).length===1&&(await ve(b)).length===1,8000,'um vê o outro')
  await espera(1500);await foto(a,'praca');console.log('ok os dois chegam na praça e se veem')
  // B anda; na tela de A ele anda junto, sem salto.
  const B0=await onde(b);await anda(b,B0.gx+6,B0.gy);const am=[];for(const t=Date.now();Date.now()-t<3200;){const [v]=await ve(a);if(v)am.push(v.x);await espera(60)}
  const salto=Math.max(...am.map((x,i)=>i?Math.abs(x-am[i-1]):0)),fim=(await onde(b)).x;assert(am.length>20&&am.at(-1)-am[0]>150,'A vê B andar '+[am[0],am.at(-1)]);assert(salto<70,'sem salto: '+salto);await ate(async()=>Math.abs((await ve(a))[0].x-fim)<40,3000,'chega no mesmo lugar')
  await foto(a,'praca-com-outro');console.log('ok A vê B andar '+(am.at(-1)-am[0])+' px, maior passo '+salto+' px')
  // Casa: some da praça, não vê ninguém, e volta.
  await casa(b);await ate(async()=>(await onde(b)).cena==='casa',5000,'B em casa');const some=await ate(async()=>!(await ve(a)).length,4000,'some da praça');assert.equal((await ve(b)).length,0,'em casa ninguém');await espera(700);await foto(b,'casa')
  await casa(b);await ate(async()=>(await onde(b)).cena==='cidade1'&&(await ve(a)).length===1,6000,'B volta');console.log('ok casa: some da praça em '+some+' ms e volta')
  // Mercado a pé, os dois.
  await anda(a,63,23);await anda(b,63,23);await ate(async()=>(await onde(a)).cena==='cidade2'&&(await onde(b)).cena==='cidade2',30000,'mercado a pé');await ate(async()=>(await ve(a)).length===1&&(await ve(b)).length===1,5000,'se veem no mercado')
  await anda(a,30,36);await anda(b,34,35);await ate(async()=>(await onde(a)).gx>=29,15000,'andam no mercado');await espera(900);await foto(a,'mercado');console.log('ok mercado a pé, um vê o outro')
  // Portão das Caçadas, tocado na tela.
  await anda(a,54,36);await ate(async()=>(await onde(a)).gx>=53,15000,'chega ao portão');await espera(600);await foto(a,'portao')
  const alvo=await a.evaluate(()=>{const z=Frontier.huntAt(p),f=Lateral.faixa(z,p),r=cv.getBoundingClientRect(),x=Lateral.origem(f)+1740,y=f.y0*32-20;return [r.left+(x-camera.x)/viewport.width*r.width,r.top+(y-camera.y)/viewport.height*r.height]})
  await (E.CELULAR?a.touchscreen.tap(...alvo):a.mouse.click(...alvo));await a.waitForSelector('#ol-guide:not([hidden])',{timeout:8000});await espera(500);await foto(a,'lista-de-cacadas');await a.evaluate(()=>document.getElementById('ol-close').click());console.log('ok o portão abre a lista de caçadas')
  // Encantadora e a troca de língua na cidade.
  await b.evaluate(()=>Armory.oficios.abrir('encanto'));await espera(1200);await foto(b,'encantadora');await b.evaluate(()=>{for(const x of document.querySelectorAll('#kt .rw-window:not([hidden]) .rw-x,dialog[open] .rw-x'))x.click();for(const d of document.querySelectorAll('dialog[open]'))d.close()})
  await casa(b);await espera(500);await casa(b);await ate(async()=>(await onde(b)).cena==='cidade1',6000,'B na praça');for(const l of ['en','ru','zh']){await b.evaluate(l=>RPIdioma.trocar(l),l);await b.waitForFunction(l=>RPIdioma.atual===l,l);await espera(700);await foto(b,'praca-'+l)}
  const falta=await b.evaluate(()=>[...(RPIdioma.falta||[])]);console.log('sem tradução na cidade:',JSON.stringify(falta).slice(0,400));await b.evaluate(()=>RPIdioma.trocar('pt'));await b.waitForFunction(()=>RPIdioma.atual==='pt')
  // Caçada e volta.
  await a.evaluate(()=>Frontier.go(6));await ate(async()=>!/^cidade|^casa/.test((await onde(a)).cena||''),8000,'caçada');await espera(2500);await foto(a,'cacada');await a.evaluate(()=>{p.batalhaEm=null});await ate(async()=>{await casa(a);await espera(400);return (await onde(a)).cena==='cidade1'},45000,'volta da caçada');await ate(async()=>(await ve(a)).length===1,6000,'reencontra B');console.log('ok caçada e volta para a praça')
  assert.deepEqual(j.erros,[]);console.log('Cidade no navegador OK')
 }catch(e){console.error(String(e.stack).slice(0,1200));for(const [i,q] of [a,b].entries())await q.screenshot({path:'/tmp/cidade-falha-'+i+'.png'}).catch(()=>{});process.exitCode=1}finally{await j.fechar()}process.exit()
})()
