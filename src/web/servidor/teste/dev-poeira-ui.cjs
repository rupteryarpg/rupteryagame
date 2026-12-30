// O campo Poeira Estelar do menu DEV, no jogo de verdade contra o servidor local: digitar e tocar em Adicionar (ou Enter) soma no herói em uso sem recarregar,
// valor errado avisa sem pedir nada ao servidor, conta que não é DEV é recusada por ele.  node servidor/teste/dev-poeira-ui.cjs  (CELULAR=1 · FOTOS=pasta)
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',CEL=!!process.env.CELULAR,FOTOS=process.env.FOTOS
;(async()=>{
 // O menu só abre para as contas do dono (um resumo do id): aqui, qualquer conta de teste passa por uma. O servidor continua conferindo.
 const preparar=c=>c.addInitScript(()=>{const i=Array.prototype.includes;Array.prototype.includes=function(x){return typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)||i.apply(this,arguments)};window.__minha=Math.random()})
 const j=await iniciar({trancar:true,preparar,tela:CEL?{width:390,height:844,celular:true,escala:2}:{width:1280,height:720}}),p=j.pagina,{sql}=j.banco;p.setDefaultTimeout(12000)
 const tira=async n=>{if(FOTOS)await p.screenshot({path:FOTOS+'/'+(CEL?'cel':'pc')+'-'+n+'.png',timeout:40000})},caso=t=>console.log('ok · '+(CEL?'celular · ':'')+t)
 try{
  await j.banco.db.exec(fs.readFileSync(path.join(__dirname,'../dev-poeira.sql'),'utf8'));await j.entrar(p,'mage','Poeira');const eu=j.contas[0].id,pagina=await p.evaluate(()=>window.__minha)
  const saldo=async()=>(await sql(`select dust::int n from ${P}star_wallets where owner_id=$1 and hero='mage'`,[eu]))[0]?.n,pedidos=()=>j.trafego.filter(t=>t.op==='dev_poeira').length,tela=()=>p.evaluate(()=>Armory.stars.saldo())
  await p.waitForFunction(()=>document.getElementById('rp-dev-menu')&&!document.getElementById('rp-dev-menu').hidden,null,{polling:100});await p.evaluate(()=>DevMenu.toggle());await p.waitForSelector('.dv-poeira')
  const poe=async(v,enter)=>{await p.fill('.dv-quanta',String(v));if(enter)await p.press('.dv-quanta','Enter');else if(CEL)await p.tap('.dv-poeira [type=submit]');else await p.click('.dv-poeira [type=submit]')},diz=async t=>{await p.waitForFunction(t=>document.querySelector('.dv-diz').textContent===t,t,{polling:50});return p.evaluate(()=>document.querySelector('.dv-diz').classList.contains('bad'))}
  // Conta comum com o menu forçado na tela: quem recusa é o servidor.
  await poe(500);assert.equal(await diz('O servidor só aceita isso da conta do dono.'),true);assert.equal(await saldo(),undefined);assert.equal(await tela(),0);caso('o servidor recusa quem não é DEV')
  await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path='' as 'select true'`)
  const n=pedidos();for(const v of ['0','-5','1.5','100001','']){await p.evaluate(()=>{document.querySelector('.dv-diz').textContent=''});await poe(v);assert.equal(await diz('Digite uma quantidade de 1 a 100.000.'),true)}assert.equal(pedidos(),n);caso('valor errado avisa na hora e não vai ao servidor')
  await poe(1500);assert.equal(await diz('Poeira Estelar: 1.500 neste herói.'),false);assert.equal(await tela(),1500);assert.equal(await saldo(),1500)
  await poe(100000,true);await diz('Poeira Estelar: 101.500 neste herói.');assert.equal(await tela(),101500);assert.equal(await saldo(),101500);assert.equal(await p.evaluate(()=>window.__minha),pagina,'sem recarregar');await p.waitForTimeout(400);await tira('menu-dev')
  const caixa=await p.evaluate(()=>{const f=document.querySelector('.dv-poeira').getBoundingClientRect(),c=document.querySelector('#kt-dev .rw-content')||document.querySelector('#kt-dev'),b=[...document.querySelectorAll('.dv-poeira>*')].map(e=>e.getBoundingClientRect());return {lado:c.scrollWidth-c.clientWidth,fora:b.some(r=>r.right>f.right+1||r.left<f.left-1),linhas:new Set(b.map(r=>Math.round((r.top+r.bottom)/2))).size}});assert(caixa.lado<=1&&!caixa.fora,JSON.stringify(caixa))
  // A mesa da Alquimista mostra o saldo novo, e ele continua lá depois de mais pedidos ao servidor.
  await p.waitForTimeout(1500);assert.equal(await tela(),101500);await p.evaluate(()=>{DevMenu.toggle();Armory.oficios.abrir('poeira')});await p.waitForFunction(()=>/101\.500/.test(document.querySelector('#kt-encanto')?.innerText||''),null,{polling:100});await tira('alquimista');caso('soma na hora, sem recarregar, e a Alquimista mostra o saldo')
  assert.deepEqual(j.erros||[],[]);await j.fechar();console.log('Poeira no menu DEV, tela OK')
 }catch(e){await tira('erro').catch(()=>{});throw e}
})().catch(e=>{console.error(String(e.stack||e).slice(0,1500));process.exit(1)})
