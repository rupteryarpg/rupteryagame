// A volta para casa pela tela, no jogo de verdade contra o servidor local: vestir o melhor, vender em lote no Ferreiro, repor as poções da barra,
// guardar os materiais no depot, anunciar vários iguais no Mercado e voltar para a última caçada. Computador e celular.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',M=n=>String(n).repeat(24).slice(0,24)
let j,p
const sql=(q,v)=>j.banco.sql(q,v),conta=()=>j.contas[0].id,heroi=async()=>(await sql(`select data->'characters'->'glad' c from ${P}world_accounts where user_id=$1`,[conta()]))[0].c
const ate=async(fn,arg,ms=12000)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await p.evaluate(fn,arg))return;await p.waitForTimeout(80)}throw Error('esperou demais: '+fn+' '+JSON.stringify(arg??null))}
const ficha=async o=>{await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[conta(),JSON.stringify(o)]);if(o.bag)await ate(n=>rupteryaRPG.bag().length===n,o.bag.length)}
const conta1=(l,id)=>l.filter(x=>x===id).length
async function rodada(celular){
 j=await iniciar(celular?{tela:{width:390,height:844,celular:true,escala:2}}:{});p=j.pagina;p.setDefaultTimeout(9000);const onde=celular?'celular: ':'computador: ',toca=l=>celular?l.tap():l.click()
 try{
  await j.entrar(p,'glad','Rupttor')
  // ── Vestir o melhor: enche os espaços vazios e troca o que é pior. Nunca veste o que tira Poder.
  await ficha({level:40,gold:60000,equipment:{},bag:['espada-da-vigilia','colete-de-peles','aro-de-cobre','aro-de-cobre','arco-de-teixo']});await p.keyboard.press('i');await p.waitForSelector('#kt-quick:enabled');assert.equal(await p.locator('#kt-quick').innerText(),'Vestir o melhor')
  await toca(p.locator('#kt-quick'));await ate(()=>Object.keys(rupteryaRPG.equipment()).length===4);assert.deepEqual(Object.keys((await heroi()).equipment).sort(),['chest','ring','ring2','weapon']);assert.equal(await p.locator('#kt-quick').isDisabled(),true,'nada melhor na mochila')
  const boa=(await sql(`select id from ${P}cat_itens where slot='weapon' and base=id and kit and not premium and not eco and fonte is null and maos=1 and nivel between 20 and 40 and 'glad'=any(classes) order by (atributos->>'atk')::numeric desc limit 1`))[0].id,poder=await p.evaluate(()=>Armory.meuPoder());
  await ficha({bag:['arco-de-teixo',boa]});await p.waitForSelector('#kt-quick:enabled');await toca(p.locator('#kt-quick'));await ate(b=>rupteryaRPG.equipment().weapon===b,boa);assert(await p.evaluate(()=>Armory.meuPoder())>poder);assert.deepEqual((await heroi()).bag,['arco-de-teixo','espada-da-vigilia'],'a peça antiga volta para a mochila')
  // A bolsa maior também entra, e a venda em lote a deixa de fora enquanto for melhor que a do corpo.
  await ficha({bag:['mochila-de-couro','arco-de-teixo']});await ate(()=>rupteryaRPG.bag().includes('mochila-de-couro'));assert.deepEqual(await p.evaluate(()=>RPLote.monta().l.map(o=>[o.i.starBase||o.i.id,o.g>0]).sort()),[['arco-de-teixo',false],['mochila-de-couro',true]])
  // Quem está bem vestido: peça fraca não leva seta nem entra, mesmo antes de a ficha do servidor chegar (aqui ela ainda é a de antes). Tipo de peça que saiu do jogo também não.
  const forte=(await sql(`select id from ${P}cat_itens where slot='chest' and base=id and kit and not premium and not eco and fonte is null and nivel between 30 and 40 and 'glad'=any(classes) order by (atributos->>'def')::numeric desc nulls last limit 1`))[0].id
  await ficha({equipment:{chest:forte},bag:['colete-de-peles','colete-de-peles','bracelete-de-prata']});await ate(()=>rupteryaRPG.bag().includes('bracelete-de-prata'));assert.deepEqual(await p.evaluate(()=>RPLote.monta().l.map(o=>[o.i.id,o.g>0])),[['colete-de-peles',false],['colete-de-peles',false],['bracelete-de-prata',false]]);await ate(()=>document.querySelector('#kt-quick').disabled)
  await ficha({bag:['mochila-de-couro','arco-de-teixo'],equipment:{weapon:boa}});await ate(()=>rupteryaRPG.bag().includes('mochila-de-couro'))
  await p.waitForSelector('#kt-quick:enabled');await toca(p.locator('#kt-quick'));await ate(()=>!!rupteryaRPG.equipment().bag);assert.deepEqual((await heroi()).bag,['arco-de-teixo']);await ate(()=>document.querySelector('#kt-quick').disabled)
  await p.keyboard.press('i')
  // ── Vender em lote
  const enc={q:1,l:[{k:'hp',v:5,r:1}]};await ficha({bag:['arco-de-teixo','colete-de-peles','machado-de-freixo','ramo-das-fontes','cetro-das-novicas','ferro-ritual'],starKeys:{equipment:{},bag:{1:M('a'),2:M('b'),3:M('c')}},joias:{[M('a')]:{s:1,p:['joia-fogo-1']},[M('b')]:{s:0,p:[],en:enc},[M('c')]:{s:0,p:[]}},locks:{[M('c')]:true}})
  await ate(()=>!!p.locks?.[Object.keys(p.locks||{})[0]]);await p.evaluate(()=>Frontier.trade('w_blacksmith'));await toca(p.locator('#vt-rows .vt-row',{hasText:'Vender em lote'}).locator('button'));await p.waitForSelector('#kt-encanto.of-lote[open]')
  assert.equal(await p.locator('.of-lote .of-peca').count(),2);assert.match(await p.locator('.of-lote .dp-nota').innerText(),/1 trancada/);assert.match(await p.locator('.of-lote .dp-nota').innerText(),/1 com jóia/);assert.match(await p.locator('.of-lote .dp-nota').innerText(),/1 encantada/)
  // Tocar tira da venda; tocar de novo devolve. A faixa de raridade liga e desliga todas.
  await toca(p.locator('.of-lote .of-peca').first());assert.match(await p.locator('.lt-vende').innerText(),/Vender 1 peça /);await toca(p.locator('.lt-faixas button').first());assert.equal(await p.locator('.lt-vende').isDisabled(),true);await toca(p.locator('.lt-faixas button').first());assert.match(await p.locator('.lt-vende').innerText(),/Vender 2 peças/)
  const antes=await heroi();await toca(p.locator('.lt-vende'));await ate(()=>/2 peças vendidas/.test(document.querySelector('.of-lote .of-st').textContent));let h=await heroi();assert.deepEqual(h.bag,['colete-de-peles','machado-de-freixo','ramo-das-fontes','ferro-ritual']);assert.equal(h.gold-antes.gold,20);assert.deepEqual(Object.keys(h.locks),[M('c')])
  await toca(p.locator('.of-lote .of-x'));await ate(()=>!RPLote.aberto())
  // ── Repor a barra: completa as duas poções até 100, numa compra
  await ficha({bag:[...Array(30).fill('pocao-de-vida-grande'),...Array(95).fill('pocao-de-mana-grande')],gold:60000,starKeys:{equipment:{},bag:{}},joias:{},locks:{}});await p.evaluate(()=>{RPConsumiveis.por('pocao-de-vida-grande',0);RPConsumiveis.por('pocao-de-mana-grande',1)})
  await p.evaluate(()=>Frontier.trade('w_alchemist'));const repor=p.locator('#vt-rows .vt-row',{hasText:'Repor a barra'});assert.match(await repor.innerText(),/30 → 100[\s\S]*95 → 100[\s\S]*6\.100/);await toca(repor.locator('button'));await ate(()=>rupteryaRPG.bag().length===200);h=await heroi();assert.deepEqual([conta1(h.bag,'pocao-de-vida-grande'),conta1(h.bag,'pocao-de-mana-grande'),h.gold],[100,100,53900])
  assert.equal(await repor.locator('button').isDisabled(),true);assert.equal(await p.locator('#vt-rows .vt-tem').first().innerText().then(t=>+t>0),true)
  await toca(p.locator('#vt-rows .vt-row',{hasText:'Poção de Vida Pequena'}).locator('button').nth(2));await ate(()=>p.pots>=100);assert.equal((await heroi()).gold,53460);await p.keyboard.press('Escape')
  // ── Ferreiro: funde de uma vez todas as jóias iguais que dá, e o resultado fica escrito
  await ficha({bag:[...Array(13).fill('joia-fogo-1'),'joia-gelo-2'],gold:60000});await p.evaluate(()=>RPOficios.abrir('joias'));const fogo=p.locator('#kt-encanto .of-row',{hasText:'×13'});assert.deepEqual((await fogo.locator('button').allInnerTexts()).map(t=>t.trim().toLowerCase()),['fundir 4','fundir 12'])
  await toca(fogo.locator('button').nth(1));await ate(()=>/^12 jóias viraram 3 × /.test(document.querySelector('#kt-enc-s').textContent)&&rupteryaRPG.bag().length===5);assert.deepEqual((await heroi()).bag.slice().sort(),['joia-fogo-1','joia-fogo-2','joia-fogo-2','joia-fogo-2','joia-gelo-2']);await toca(p.locator('#kt-enc-x'))
  // ── Depot: materiais, selos e jóias de uma vez; o resto fica
  await ficha({bag:['arco-de-teixo',...Array(12).fill('ferro-ritual'),'selo-raro','selo-raro','joia-fogo-1','pocao-de-mana','gosma-de-ossyr']});await p.evaluate(()=>RPDepot.abrir());await p.waitForSelector('.dp-tudo:enabled');await toca(p.locator('.dp-tudo'));await ate(()=>/15 materiais no depot/.test(document.querySelector('.of-depot .of-st').textContent))
  assert.deepEqual((await heroi()).bag,['arco-de-teixo','pocao-de-mana','gosma-de-ossyr']);assert.equal(await p.locator('.dp-tudo').isDisabled(),true);await toca(p.locator('.of-depot .of-x'));await ate(()=>!RPDepot.aberto())
  // ── Vender espólio: a conta da tela é a do servidor (os selos não entram)
  await ficha({bag:['gosma-de-ossyr','gosma-de-ossyr','selo-comum','selo-raro','ferro-ritual']});await p.evaluate(()=>Frontier.showGuide());const v=(await sql(`select venda from ${P}cat_itens where id='gosma-de-ossyr'`))[0].venda;assert.match((await p.locator('#ol-sell').innerText()).replace(/\./g,''),new RegExp('\\+'+v*2+'$'))
  // ── A Casa de Caça abre na caçada do nível
  assert.equal(await p.locator('#ol-dest [aria-pressed=true]').getAttribute('data-nivel'),'certo');await p.keyboard.press('Escape')
  // ── Mercado: 40 iguais num anúncio
  await ficha({bag:Array(40).fill('ferro-ritual'),gold:5000});await p.evaluate(()=>RPMercado.abre());await toca(p.locator('#rp-mercado [data-aba=vender]'));const linha=p.locator('#rp-mercado .mk-lote');assert.equal(await p.locator('#rp-mercado .mk-row').count(),1);await linha.locator('.mk-quanto').fill('25');await linha.locator('input').nth(1).fill('1000');assert.match(await linha.locator('small').innerText(),/40 cada/)
  await toca(linha.locator('button'));await ate(()=>/25 × Ferro ritual anunciado/.test(document.querySelector('#mk-s').textContent));assert.equal((await heroi()).bag.length,15);await toca(p.locator('#rp-mercado [data-aba=meus]'));assert.match(await p.locator('#rp-mercado .mk-row').innerText(),/25 × Ferro ritual[\s\S]*40 cada/)
  await toca(p.locator('#rp-mercado .mk-row button'));await ate(()=>rupteryaRPG.bag().length===40);await toca(p.locator('#mk-x'))
  // ── Voltar: depois de uma caçada, o segundo botão da cidade leva de volta para ela
  await ate(()=>Frontier.town(p));assert.equal(await p.locator('#rp-voltar').isHidden(),true,'sem caçada lembrada o botão não aparece');await p.evaluate(()=>Frontier.go(5));await ate(()=>Frontier.huntAt(p)?.key&&!Frontier.town(p));await ate(()=>/IR PARA A CIDADE/.test(document.querySelector('#rp-casa').textContent));const nome=await p.evaluate(()=>Frontier.huntAt(p).name)
  await p.evaluate(()=>{p.batalhaEm=null});await toca(p.locator('#rp-casa'));await ate(()=>Frontier.town(p));await ate(n=>document.querySelector('#rp-voltar').textContent==='VOLTAR · '+n.toUpperCase(),nome);await toca(p.locator('#rp-voltar'));await ate(n=>Frontier.huntAt(p)?.name===n,nome)
  // Escolher o mapa PvP na janela e fechar não vale para o botão VOLTAR: ele leva ao mapa normal.
  await p.evaluate(()=>{p.batalhaEm=null});await toca(p.locator('#rp-casa'));await ate(()=>Frontier.town(p));await ficha({level:60});await ate(()=>p.level===60);await p.evaluate(()=>Frontier.showGuide());await ate(()=>!document.querySelector('#ol-guide').hidden);await toca(p.locator('#ol-pvp'));assert.equal(await p.locator('#ol-pvp').getAttribute('aria-pressed'),'true');await p.keyboard.press('Escape');
  await ate(()=>document.querySelector('#ol-guide').hidden);await p.evaluate(()=>{const v=RPWorld.viajaCom;window.mapaPedido='';RPWorld.viajaCom=(m,f)=>{window.mapaPedido=m;return v(m,f)}});await toca(p.locator('#rp-voltar'));await ate(()=>window.mapaPedido);assert.equal(await p.evaluate(()=>window.mapaPedido),'pve');await ate(n=>Frontier.huntAt(p)?.name===n,nome)
  // ── Avisos da mochila cheia
  await p.evaluate(()=>rupteryaRPG.received({modo:'sala',itens:[],perdidos:['gosma-de-ossyr','nucleo-de-ruptura'],depot:['selo-raro','selo-raro'],troca:12},p));const reg=await p.evaluate(()=>document.querySelector('#log')?.textContent||'');assert.match(reg,/no depot: 2 × Selo Raro/i);assert.match(reg,/virou 12 ouro/);assert.match(reg,/perdido: Núcleo/i)
  assert.deepEqual(j.erros,[]);console.log(onde+'vestir o melhor, lote, repor, materiais, espólio, Mercado, voltar e avisos: OK')
 }catch(e){console.log('FALHOU '+onde+String(e.stack||e).slice(0,1100),JSON.stringify(j.erros).slice(0,300));await p.screenshot({path:'/tmp/volta-ui.png'}).catch(()=>{});process.exitCode=1}
 await j.fechar()
}
;(async()=>{for(const c of process.argv[2]==='pe'?[true]:process.argv[2]==='pc'?[false]:[false,true])await rodada(c);console.log('Volta para casa '+(process.exitCode?'FALHOU':'OK'));process.exit(process.exitCode||0)})()
