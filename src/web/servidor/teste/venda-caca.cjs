// Venda na caçada, só o servidor (servidor/venda-na-caca.sql): vende fora da cidade pelo preço do Ferreiro, recusa tudo o que o jogador cuidou, não cria ouro
// com pedido torto, repetido ou ao mesmo tempo, e a volta deixa o servidor como era.  node servidor/teste/venda-caca.cjs
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',J=JSON.stringify,ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),caso=t=>console.log('ok · '+t),M=n=>String(n).repeat(24).slice(0,24)
const JOGO=`select pg_get_functiondef('${P}jogo_command(text,jsonb)'::regprocedure) d`
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL,trancar:true}),{sql}=b,um=async(q,v)=>(await sql(q,v))[0]
 const u=await b.usuario();await u.jogo('join',{class_id:'glad',nick:'Vende na Hunt'});await u.jogo('sync',{class_id:'glad',x:1040,y:784,dir:3,vida:150})
 const heroi=async()=>(await um(`select data->'characters'->'glad' c from ${P}world_accounts where user_id=$1`,[u.id])).c
 const poe=o=>sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,J(o)])
 const onde=y=>sql(`update ${P}players set x=1040,y=$2 where user_id=$1`,[u.id,y]),vende=(pecas,op='vender_caca')=>u.jogo(op,{pecas})
 const id=async(q,v)=>(await um(`select id from ${P}cat_itens where ${q} order by nivel,id limit 1`,v))?.id,preco=async i=>(await um(`select venda from ${P}cat_itens where id=$1`,[i])).venda
 const peca=r=>id(`base=id and kit and not premium and not eco and fonte is null and slot='boots' and raridade=${r}`),[comum,incomum,raro,epico]=await Promise.all([0,1,2,3].map(peca))
 const loot=await id(`slot is null and grupo is null and venda>0 and raridade<3 and fonte is null and eco_de is null and id not like 'joia-%' and id not like 'selo-%' and id not in('ferro-ritual','aco-estelar','nucleo-de-ruptura','pedra-da-guarda')`),HUNT=2048+800,PRACA=784
 await onde(HUNT)

 // 1. Na caçada: várias de uma vez, peça e o que empilha, pelo mesmo preço do Ferreiro
 const bag=[comum,...Array(7).fill(loot),raro,'joia-fogo-1','joia-fogo-1','joia-fogo-2','pocao-de-mana'];await poe({level:50,gold:1000,bag,equipment:{},starKeys:{equipment:{},bag:{8:M('a')}},joias:{[M('a')]:{s:2,p:[],a:{atk:1}}},locks:{},presets:[]})
 assert.equal((await vende([[0,comum]],'vender_lote')).erro,'longe_da_vila','a venda do Ferreiro continua só na cidade')
 let r=await vende([[0,comum],[1,loot,5],[8,raro],[9,'joia-fogo-1',2]]);const soma=await preco(comum)+5*await preco(loot)+await preco(raro)+2*await preco('joia-fogo-1')
 assert.equal(r.detalhe.ganho,soma);assert.equal(r.detalhe.itens,9);assert.deepEqual(r.heroi.bag,[loot,loot,'joia-fogo-2','pocao-de-mana']);let h=await heroi();assert.equal(Number(h.gold),1000+soma);assert.equal(h.joias[M('a')],undefined,'a marca vendida saiu')
 const [l]=await sql(`select * from ${P}livro_razao where user_id=$1 and tipo='vender_caca' order by id desc limit 1`,[u.id]);assert.equal(Number(l.valor),soma);assert.equal(Number(l.depois)-Number(l.antes),soma);assert(J(l.detalhe).includes(raro),'o livro diz o que saiu')
 await onde(PRACA);await poe({bag:[comum],gold:0,starKeys:{equipment:{},bag:{}}});r=await vende([[0,comum]],'vender_lote');assert.equal(r.detalhe.ganho,await preco(comum));caso('vende na caçada pelo preço do Ferreiro, e o livro-razão guarda o que saiu')

 // 2. Só na caçada: na cidade é com o Ferreiro
 await poe({bag:[comum],gold:0});assert.equal((await vende([[0,comum]])).erro,'fora_da_caca');await onde(HUNT);caso('na cidade a operação da caçada não vale')

 // 3. O que o jogador cuidou não sai, mesmo se a página pedir. Nada da lista sai junto.
 const fica=async(nome,o,erro='fica',item=raro,marca=M('b'))=>{await poe({gold:500,bag:[comum,item],equipment:{},starKeys:{equipment:{},bag:marca?{1:marca}:{}},joias:{},locks:{},presets:[],...o});const a=await vende([[0,comum],[1,item]]);assert.equal(a.erro,erro,nome);h=await heroi();assert.equal(Number(h.gold),500,nome);assert.deepEqual(h.bag,[comum,item],nome)}
 await fica('trancado',{locks:{[M('b')]:true}},'trancado');await fica('trancado pelo tipo',{locks:{['#'+loot]:true}},'trancado',loot,null);await fica('com jóia',{joias:{[M('b')]:{s:1,p:['joia-fogo-1']}}},'tem_joias')
 await fica('encantado',{joias:{[M('b')]:{s:0,p:[],en:{l:[]}}}});await fica('encantamento à espera',{joias:{[M('b')]:{s:0,p:[],pe:{l:[]}}}});await fica('Pedra da Guarda',{joias:{[M('b')]:{s:0,p:[],g:1}}})
 await fica('peça de um preset',{presets:[{n:'Um',e:{boots:[raro,M('b')]}}]});await fica('épico',{},'fica',epico);await fica('forjado',{},'fica',await id(`base=$1 and id<>$1`,[raro]))
 await sql(`insert into ${P}star_wallets(owner_id,hero,marks) values($1,'glad',$2::jsonb) on conflict(owner_id,hero) do update set marks=excluded.marks`,[u.id,J({[M('b')]:{piece:raro,slot:'boots',choice:'stride',resta:900}})]);await fica('imbuído',{})
 await sql(`update ${P}star_wallets set marks=$2::jsonb where owner_id=$1`,[u.id,J({[M('b')]:{piece:raro,slot:'boots',choice:'stride',resta:0}})]);await poe({gold:0,bag:[raro],starKeys:{equipment:{},bag:{0:M('b')}},joias:{},presets:[]});assert((await vende([[0,raro]])).ok,'imbuimento que já acabou não segura');assert.deepEqual((await um(`select marks m from ${P}star_wallets where owner_id=$1 and hero='glad'`,[u.id])).m,{},'a marca sai da carteira')
 for(const [nome,q] of [['de chefe',`fonte is not null and eco_de is null and slot is not null and raridade<=2 and base=id`],['poção',`grupo='Consumíveis' and venda>0`],['pet',`id like 'pet-%' and venda>0`],['selo',`id like 'selo-%' and raridade<=2`],['jóia grande',`id like 'joia-%' and raridade=3`]]){const i=await id(q);if(i)await fica(nome,{},'fica',i,null);else console.log('  sem item para o caso',nome)}
 for(const i of ['ferro-ritual','aco-estelar','nucleo-de-ruptura','pedra-da-guarda'])await fica(i,{},'fica',i,null)
 caso('trancado, com jóia, encantado, forjado, imbuído, de preset, com Pedra da Guarda, de chefe, acima de Raro, poção, material, selo e pet: nada sai')

 // 4. Pedido torto, repetido ou de uma mochila que mudou: nada muda
 await poe({gold:0,bag:[comum,incomum,loot,loot],equipment:{},starKeys:{equipment:{},bag:{}},joias:{},locks:{},presets:[]});const antes=J(await heroi())
 for(const [nome,l] of [['posição trocada',[[1,comum]]],['a mesma peça duas vezes',[[0,comum],[0,comum]]],['mais do que tem',[[2,loot,3]]],['o mesmo monte duas vezes',[[2,loot,1],[2,loot,1]]],['item que não existe',[[0,'nao-existe']]],['quantidade negativa',[[2,loot,-2]]],['quantidade com fração',[[2,loot,1.5]]],['posição fora',[[99,comum]]],['vazio',[]],['texto','tudo'],['nulo',null]]){assert.equal((await vende(l)).erro,'mudou',nome);assert.equal(J(await heroi()),antes,nome)}
 assert.equal((await u.jogo('vender_caca',{pecas:[[0,comum]],ganho:999999,venda:999999,ouro:999999})).detalhe.ganho,await preco(comum),'preço mandado pela página não vale')
 caso('pedido torto não vende nem paga a mais')

 // 5. Vinte pedidos iguais ao mesmo tempo: só um vende
 await poe({gold:0,bag:[comum,...Array(30).fill(loot)]});const rs=await Promise.all(Array.from({length:20},()=>vende([[0,comum],[1,loot,30]])));assert.equal(rs.filter(r=>r.ok).length,1);assert.equal(rs.filter(r=>r.erro==='mudou').length,19);assert.equal(Number((await heroi()).gold),await preco(comum)+30*await preco(loot));caso('vinte pedidos ao mesmo tempo: um vende, dezenove recusados')

 // 6. Dungeon e mapa PvP também são caçada; o teto de ouro da conta vale
 for(const y of [43008+400,2048*14+800]){await onde(y);await poe({gold:0,bag:[comum]});assert((await vende([[0,comum]])).ok,'y '+y)}
 await sql(`update ${P}players set hunt_pvp=true where user_id=$1`,[u.id]);await poe({gold:999999999,bag:[raro]});r=await vende([[0,raro]]);assert.equal(Number(r.heroi.gold),1000000000);caso('dungeon, mapa PvP e teto de ouro')

 // 7. Ida e volta: rodar de novo não muda nada; desfeito, fica igual a um banco que nunca teve
 await b.db.exec(ler('desfazer-pets-trinta.sql'));await b.db.exec(ler('desfazer-filtro-de-itens.sql'))/* entra depois */;const z=await criar({url:process.env.RP_PG_URL,trancar:true,ordem:ULTIMOS.filter(x=>x!=='venda-na-caca'&&x!=='pets-trinta')});await z.db.exec(ler('defesas.sql'))/* criar() só a põe com a lista inteira */;const nunca=(await z.sql(JOGO))[0].d;await z.fechar();const com=(await um(JOGO)).d;await b.db.exec(ler('venda-na-caca.sql'));assert.equal((await um(JOGO)).d,com)
 await b.db.exec(ler('desfazer-venda-na-caca.sql'));await b.db.exec(ler('desfazer-venda-na-caca.sql'));assert.equal((await um(JOGO)).d,nunca);assert.equal((await um(`select to_regprocedure('${P}fica_na_caca(uuid,text,jsonb,jsonb,integer[])') f`)).f,null)
 await poe({gold:0,bag:[comum]});await assert.rejects(vende([[0,comum]]),/invalid_operation/);assert.deepEqual((await heroi()).bag,[comum]);await onde(PRACA);assert((await vende([[0,comum]],'vender_lote')).ok,'o Ferreiro segue vendendo');await b.db.exec(ler('venda-na-caca.sql'));assert.equal((await um(JOGO)).d,com);caso('volta: o servidor fica como era, e o site novo só recebe a recusa')

 // 8. Quem não está logado não chama a função interna
 await assert.rejects(b.db.transaction(async t=>{await t.exec('set local role authenticated');await t.query(`select ${P}fica_na_caca('${u.id}','glad','{}','[]','{0}')`)}),/permission denied/);await b.fechar();console.log('Venda na caçada, servidor: tudo certo')
})().catch(e=>{console.error('FALHOU:',(e.stack||e.message).slice(0,1200));process.exit(1)})
