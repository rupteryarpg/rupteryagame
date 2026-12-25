// Censo: milhares de operações ao acaso (mochila, loja, forja, jóias, encanto, Mercado, depot, ajuda, troca e exclusão de personagem), com pedidos
// certos e errados. Depois de cada uma, conta TODOS os itens e TODO o ouro das contas e compara com o que a resposta disse que aconteceu.
// Item ou ouro que aparece, some ou muda de dono fora disso reprova, e o teste mostra a operação e a semente para repetir.
// Uso: node servidor/teste/censo.cjs [quantas] [semente]
// Com RP_PG_URL (PostgreSQL de verdade): rajadas de pedidos no mesmo instante, da mesma conta e de contas diferentes.
'use strict'
const assert=require('node:assert/strict'),{criar}=require('./banco.cjs'),P='rp_pixel_private.'
const QUANTAS=+process.argv[2]||2500,SEMENTE=+process.argv[3]||20261224,URL=process.env.RP_PG_URL
let s=SEMENTE>>>0;const sorte=()=>{s=s+0x6D2B79F5>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const ate=n=>Math.floor(sorte()*n),um=l=>l[ate(l.length)],talvez=p=>sorte()<p
const HEROIS=['glad','mage','arch'],LUGARES=['weapon','offhand','helmet','chest','legs','boots','hands','ring','ring2','neck','bag']
const MATERIAL={poison:'gosma-de-ossyr',magic:'chifre-de-satiro',holy:'pena-de-harpia',dark:'osso-de-nerethis',ice:'lasca-de-golem',fire:'escama-de-dragao'}
let b,CAT,JOIAS,LOJA,CHEFES
const mais=(o,k,n)=>{if(n){o[k]=(o[k]||0)+n;if(!o[k])delete o[k]}return o}

// Tudo o que existe: quantos de cada item (vestido, mochila, depot, anúncio, jóia encaixada, pet adotado), o ouro de cada conta, o ouro guardado
// (venda a receber, ajuda aberta, crédito) e, por marca, onde a peça está e os dados dela.
async function censo(){
 const [r]=await b.sql(`select
  (select jsonb_object_agg(user_id,data->'characters') from ${P}world_accounts) contas,
  (select coalesce(jsonb_object_agg(user_id,itens),'{}') from ${P}deposito) deposito,(select coalesce(jsonb_object_agg(user_id,trancados),'{}') from ${P}deposito) trancada,
  (select coalesce(jsonb_agg(jsonb_build_array(vendedor,item,marca,joias,marca_dados,quantas)),'[]') from ${P}mercado where vendido is null) anuncios,
  (select coalesce(jsonb_object_agg(vendedor,t),'{}') from (select vendedor,sum(preco) t from ${P}mercado where vendido is not null and not recebido group by 1) q) receber,
  (select coalesce(jsonb_object_agg(dono,t),'{}') from (select dono,sum(ouro) t from ${P}boss_ajuda where estado='aberta' group by 1) q) ajuda,
  (select coalesce(jsonb_object_agg(user_id,t),'{}') from (select user_id,sum(ouro) t from ${P}ouro_pendente group by 1) q) pendente,
  (select coalesce(jsonb_object_agg(owner_id||'/'||hero,jsonb_build_object('m',marks,'d',dust)),'{}') from ${P}star_wallets) carteiras`)
 const itens={},ouro={},guardado={},marcas={},repetida=[],pocoes={},poeira={}
 const peca=(id,marca,joia,estrela,cadeado,onde)=>{
  mais(itens,id,1);for(const j of joia?.p||[])mais(itens,j,1)
  if(marca){if(marcas[marca])repetida.push([marca,marcas[marca].onde,onde]);marcas[marca]={onde,id,joia:JSON.stringify(ordem(joia??null)),estrela:JSON.stringify(ordem(estrela??null)),cadeado:!!cadeado}}
 }
 for(const [u,cs] of Object.entries(r.contas||{})){
  const os=Object.values(cs||{}).map(c=>c.gold??0);assert(new Set(os).size<=1,'ouro diferente entre os personagens da conta: '+os);ouro[u]=os[0]??0
  for(const [h,c] of Object.entries(cs||{})){
   const est=r.carteiras[u+'/'+h]?.m||{},k=c.starKeys||{}
   mais(pocoes,u,c.pots||0);mais(poeira,u,r.carteiras[u+'/'+h]?.d||0)
   for(const [e,id] of Object.entries(c.equipment||{})){const m=k.equipment?.[e];peca(id,m,m&&c.joias?.[m],m&&est[m],m&&c.locks?.[m],u+'/'+h+'/corpo')}
   ;(c.bag||[]).forEach((id,n)=>{const m=k.bag?.[n];peca(id,m,m&&c.joias?.[m],m&&est[m],m&&c.locks?.[m],u+'/'+h+'/mochila')})
   for(const p of c.pets?.tem||[])mais(itens,'pet-'+p,1)
  }
 }
 for(const [u,l] of Object.entries(r.deposito))for(const [id,m,n,d] of l){assert(n>0,'depot com quantidade '+n);if(m)peca(id,m,d?.j,d?.m,d?.t,u+'/depot');else mais(itens,id,n)}
 for(const [u,l] of Object.entries(r.trancada))for(const [id,m,n,d] of l){assert.equal(n,1,'bolsa trancada com quantidade '+n);peca(id,m,d?.j,null,false,u+'/trancada')}
 for(const [u,id,m,j,e,n] of r.anuncios)if(n>1){assert(!m,'anúncio de várias peças com marca');mais(itens,id,n)}else peca(id,m,j,e,false,u+'/mercado')
 for(const o of [r.receber,r.ajuda,r.pendente])for(const [u,n] of Object.entries(o))mais(guardado,u,+n)
 assert.deepEqual(repetida,[],'a mesma peça em dois lugares')
 return {itens,ouro,guardado,marcas,pocoes,poeira,contas:r.contas}
}
const ordem=o=>o&&typeof o==='object'?Array.isArray(o)?o.map(ordem):Object.fromEntries(Object.keys(o).sort().map(k=>[k,ordem(o[k])])):o
const muda=(a,z)=>{const d={};for(const k of new Set([...Object.keys(a),...Object.keys(z)]))if((z[k]||0)!==(a[k]||0))d[k]=(z[k]||0)-(a[k]||0);return d}

// O que a resposta diz que mudou.
function efeito(u,op,r,dados){
 const it={},x={itens:it,ouro:0,guardado:0,pocoes:0,poeira:0},d=r.detalhe||{},n=d.quantas||0
 if(r.erro)return x
 if(op==='vender'){mais(it,d.item,-n);x.ouro=d.ganho;assert.equal(d.ganho,CAT[d.item].venda*n)}
 else if(op==='vender_lote'){const l=d.pecas.map(e=>Array.isArray(e)?e:[e,1]);assert.equal(l.reduce((a,[,q])=>a+q,0),d.itens);for(const [id,q] of l)mais(it,id,-q);x.ouro=d.ganho;assert.equal(d.ganho,l.reduce((a,[id,q])=>a+CAT[id].venda*q,0))}
 else if(op==='trancada_tirar')x.ouro=-d.custo
 else if(op==='trancada_descartar')mais(it,d.item,-1)
 else if(op==='descartar')mais(it,d.item,-n)
 else if(op==='usar')mais(it,d.item,-1)
 else if(op==='comprar'){mais(it,d.item,n);x.ouro=-d.custo;assert.equal(d.custo,CAT[d.item].preco*n)}
 else if(op==='comprar_pocao'){x.pocoes=n;x.ouro=-d.custo}
 else if(op==='pocao')x.pocoes=-1
 else if(op==='forjar'){mais(it,'ferro-ritual',-(d.grau<=3?1:d.grau<=6?2:3));if(d.material)mais(it,d.material,-1);if(!d.falhou){mais(it,d.antes,-1);mais(it,d.item,1)}x.ouro=-d.custo}
 else if(op==='encantar'||op==='infundir'){mais(it,MATERIAL[d.elemento],-10);x.ouro=-d.custo}
 else if(op==='fundir_joia'){mais(it,d.joia,-n);mais(it,d.nova,1);x.ouro=-d.custo}
 else if(op==='encantar_rolar'){if(d.selo)mais(it,d.selo,-1);x.ouro=-d.custo}
 else if(op==='selar'){if(d.selada)mais(it,'selo-arcano',-1)}
 else if(op==='inscrever'){x.ouro=-d.custo;x.poeira=-d.poeira}
 else if(['reencantar','encaixar','tirar_joia','abencoar','refazer_graus'].includes(op))x.ouro=-(d.custo||0)
 else if(op==='mercado_anunciar')x.ouro=-d.taxa
 else if(op==='mercado_comprar')x.ouro=-d.preco
 else if(op==='mercado_receber'){x.ouro=d.recebeu;x.guardado=-d.recebeu}
 else if(op==='ajuda_pedir'){x.ouro=(d.devolvido||0)-d.ouro;x.guardado=-x.ouro}
 else if(op==='ajuda_cancelar'){x.ouro=d.ouro;x.guardado=-d.ouro}
 return x
}
// Pedidos ao acaso: quase sempre plausíveis; o resto, posição, item, marca e quantidade errados.
const NUM=()=>talvez(.8)?1+ate(6):um([0,-3,1.5,100,1e6,'2','abc',null,99999999999])
function pedido(u,c){
 const bag=c.bag||[],k=c.starKeys||{},eq=c.equipment||{},n=talvez(.94)&&bag.length?ate(bag.length):um([-1,-2,bag.length,bag.length+3,999,null,'x']),item=talvez(.96)?bag[n]:um(Object.keys(CAT)),lugar=talvez(.95)&&Object.keys(eq).length?um(Object.keys(eq)):um([...LUGARES,'nada',null])
 const pecas=[...bag.map((id,p)=>({i:CAT[id],jo:c.joias?.[k.bag?.[p]],d:{posicao:p,item:id,marca:k.bag?.[p]}})),...Object.entries(eq).map(([e,id])=>({i:CAT[id],jo:c.joias?.[k.equipment?.[e]],d:{slot:e,item:id,marca:k.equipment?.[e]}}))]
 // Um alvo que serve para a operação (nove em dez) ou um qualquer, às vezes com o item trocado.
 const alvo=t=>{const l=talvez(.9)?pecas.filter(t):[],d={...(l.length?um(l):um(pecas)||{d:{posicao:0,item:'x'}}).d};if(talvez(.03))d.item=um(Object.keys(CAT));if(talvez(.02))d.marca='f'.repeat(24);if(talvez(.02)&&'posicao' in d)d.posicao=um([-1,999]);return d}
 const veste=x=>x.i?.slot,naBolsa=t=>alvo(x=>'posicao' in x.d&&t(x)),onde=t=>{const l=bag.map((id,p)=>[id,p]).filter(([id])=>t(id));return l.length?um(l):[item,n]}
 const joia=onde(id=>/^joia-/.test(id))[0]
 return um([
  ()=>['equipar',{...naBolsa(x=>x.i.slot&&(!x.i.classes||x.i.classes.includes(u.heroi))&&x.i.nivel<=c.level),...(talvez(.3)?{slot:'ring2'}:{})}],()=>['retirar',{slot:lugar}],()=>['auto_equipar',{}],
  ()=>['vender',{...naBolsa(()=>true),quantas:NUM()}],()=>['vender',{...naBolsa(x=>!x.i.slot),quantas:NUM()}],()=>['descartar',{...naBolsa(()=>true),quantas:NUM()}],()=>['vender_espolio',{}],
  ...Array(2).fill(()=>{const l=pecas.filter(x=>'posicao' in x.d&&x.i.slot&&(talvez(.95)||c.locks?.[x.d.marca])&&!c.locks?.[x.d.marca]&&!x.jo?.p?.length&&talvez(.5)).map(x=>[x.d.posicao,x.d.item]);
   // O que empilha vai com a quantidade: a que tem, menos, ou (às vezes) mais do que tem.
   for(const id of new Set(bag.filter(id=>!CAT[id].slot&&!c.locks?.['#'+id])))if(talvez(.3)){const tem=bag.filter(v=>v===id).length;l.push([bag.indexOf(id),id,talvez(.95)?1+ate(tem):tem+1])}
   if(talvez(.1)&&l.length)l.push(talvez(.5)?l[0]:[um([0,999,'x',-1]),item]);return ['vender_lote',{pecas:talvez(.05)?um([[],'x',null,[[]],[[0]]]):l}]}),
  ()=>['usar',naBolsa(x=>x.i.grupo==='Consumíveis')],()=>['comprar',{item:talvez(.9)?um(LOJA):item,quantas:NUM()}],()=>['comprar_pocao',{quantas:um(['1','5','x',12,100,-4,1e6])}],()=>['pocao',{}],
  ()=>['trancar',alvo(()=>true)],()=>['destrancar',alvo(x=>c.locks?.[x.d.marca]||c.locks?.['#'+x.d.item])],...Array(3).fill(()=>['forjar',alvo(x=>x.i.forja)]),
  ...Array(3).fill(()=>['encaixar',{...alvo(x=>x.jo&&(x.jo.p||[]).length<x.jo.s),joia}]),...Array(2).fill(()=>['tirar_joia',{...alvo(x=>x.jo?.p?.length),indice:um([0,0,0,1,2,7,-1,'a'])}]),()=>['fundir_joia',{joia}],
  ...Array(2).fill(()=>['encantar_rolar',{...alvo(x=>x.i.slot&&x.i.slot!=='bag'&&!x.i.eco),selo:um([null,'selo-comum','selo-raro','selo-lendario','ferro-ritual'])}]),...Array(2).fill(()=>['encantar_escolher',{...alvo(x=>x.jo?.pe),novo:talvez(.5)}]),
  ()=>['reencantar',alvo(x=>'slot' in x.d)],()=>{const d=alvo(x=>'slot' in x.d&&x.jo?.a);return ['selar',{...d,linha:um([...Object.keys(c.joias?.[d.marca]?.a||{}),'hp','crit'])}]},()=>['infundir',{slot:'weapon',item:eq.weapon,elemento:um([...Object.keys(MATERIAL).filter(e=>bag.includes(MATERIAL[e])),'x'])}],
  ()=>['encantar',{slot:um(['weapon','chest','legs','helmet']),elemento:um([...Object.keys(MATERIAL).filter(e=>bag.includes(MATERIAL[e])),'x'])}],()=>['inscrever',{...alvo(veste),escolha:um(['power','critical','vitality','mana','physical'])}],
  ...Array(3).fill(()=>['mercado_anunciar',{...naBolsa(x=>x.i.slot?talvez(.5):talvez(.7)),preco:talvez(.85)?1+ate(60):um([999,0,-4,1e9,'x']),...(talvez(.6)?{quantas:NUM()}:{})}]),
  ...Array(4).fill(()=>['mercado_comprar',{id:um(OFERTAS)||1}]),...Array(2).fill(()=>['mercado_cancelar',{id:um(OFERTAS)||1}]),()=>['mercado_receber',{}],()=>['mercado_listar',{}],
  ...Array(3).fill(()=>['depot_guardar',{...naBolsa(()=>true),quantas:NUM()}]),...Array(3).fill(()=>['depot_tirar',(([id,m])=>({item:id,marca:m,quantas:NUM()}))(um(DEPOT[u.id]||[])||['x',null])]),()=>['depot_abrir',{}],
  ...Array(3).fill(()=>{const l=TRANCADA[u.id]||[],q=ate(l.length||1),[id,m]=l[q]||['x',null];return ['trancada_tirar',{posicao:talvez(.95)?q:um([-1,999,q+1]),item:id,marca:talvez(.97)?m:'f'.repeat(24)}]}),()=>{const l=TRANCADA[u.id]||[],q=ate(l.length||1),[id,m]=l[q]||['x',null];return ['trancada_descartar',{posicao:q,item:id,marca:m}]},()=>['trancada_abrir',{}],
  ...Array(2).fill(()=>['ajuda_pedir',{boss:um([...CHEFES,'x']),ouro:um([1000,1500,2000,5,'x'])}]),()=>['ajuda_cancelar',{}],
  ()=>['pet_adotar',naBolsa(x=>/^pet-/.test(x.d.item))],()=>['pet_chamar',{pet:um([...(c.pets?.tem||[]),null,'x'])}],()=>['pet_guardar',{pet:um([...(c.pets?.tem||[]),...(c.pets?.tem||[]),null,'x'])}],
  ()=>['aprender',{tecla:um(['q','e','r','f','z'])}],()=>['refazer_graus',{}],()=>['abencoar',{}]
 ])()
}
let OFERTAS=[],DEPOT={},TRANCADA={}
async function reler(){OFERTAS=(await b.sql(`select id::int id from ${P}mercado where vendido is null`)).map(r=>r.id);const d=await b.sql(`select user_id,itens,trancados from ${P}deposito`);DEPOT=Object.fromEntries(d.map(r=>[r.user_id,r.itens]));TRANCADA=Object.fromEntries(d.map(r=>[r.user_id,r.trancados]))}
// Mochila sortida, ouro e Poeira, para nunca faltar assunto. Não conta como mudança.
async function abastece(u,h){
 const pecas=Object.values(CAT).filter(i=>i.slot&&!i.premium&&!i.eco),bag=[],chaves={},joias={},locks={}
 for(let k=0;k<5+ate(7);k++){const i=um(pecas);if(talvez(.6)){const m=Array.from({length:24},()=>'0123456789abcdef'[ate(16)]).join('');chaves[bag.length]=m;joias[m]={s:ate(4),p:[]};for(let q=0;q<joias[m].s;q++)if(talvez(.5))joias[m].p.push(um(JOIAS));if(talvez(.15))locks[m]=true}bag.push(i.id)}
 for(const [id,n] of [['ferro-ritual',6],['aco-estelar',3],['nucleo-de-ruptura',2],['selo-arcano',2],['selo-comum',1],['selo-raro',1],['selo-lendario',1],[um(JOIAS),4],[um(Object.values(MATERIAL)),10],['pocao-de-mana',4],[um(Object.keys(CAT).filter(k=>/^pet-/.test(k))),1]])for(let k=0;k<n;k++)bag.push(id)
 await b.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,h,JSON.stringify({level:um([15,60,120,200]),gold:um([200,5000,90000]),bag,starKeys:{equipment:{},bag:chaves},equipment:{},joias,locks,pots:3})])
 // Peças valiosas que não couberam, com a marca de cada uma; às vezes a conta tem Premium em dia.
 const valiosas=Object.keys(CAT).filter(k=>CAT[k].slot&&CAT[k].raridade>=3&&!CAT[k].premium&&!CAT[k].eco);for(let k=0;k<2+ate(3);k++)await b.como(u,`select ${P}sobra($1)`,[um(valiosas)])
 await b.sql(`update ${P}deposito set premium_ate=case when $2 then now()+interval '1 day' end where user_id=$1`,[u.id,talvez(.3)])
 await b.sql(`insert into ${P}star_wallets(owner_id,hero,dust) values($1,$2,60) on conflict(owner_id,hero) do update set dust=60`,[u.id,h])
 await b.sql(`update ${P}combate set ficha_ate=now(),estado='{}' where user_id=$1`,[u.id])
}
const sentinela=async u=>b.sql(`update ${P}players set x=1040,y=784,hp=100,joined_world=true,updated_at=now(),last_hit='-infinity',last_hurt='-infinity' where user_id=$1`,[u.id])
async function entra(u,h){await u.jogo('join',{class_id:h,nick:u.nome});u.heroi=h;if(!u.andou){await u.jogo('sync',{class_id:h,x:1040,y:784,dir:3,vida:100,poses:[]}).catch(()=>{});u.andou=true}await sentinela(u)}
const livro=async u=>+(await b.sql(`select coalesce(sum(valor),0) v from ${P}livro_razao where user_id=$1`,[u.id]))[0].v

function compara(antes,depois,efeitos,rotulo){
 const itens={},ouro={},guardado={},pocoes={},poeira={}
 for(const [u,x] of efeitos){for(const [k,n] of Object.entries(x.itens))mais(itens,k,n);mais(ouro,u,x.ouro);mais(guardado,u,x.guardado);mais(pocoes,u,x.pocoes);mais(poeira,u,x.poeira);for(const [v,n] of Object.entries(x.outros||{}))mais(guardado,v,n)}
 assert.deepEqual(muda(antes.itens,depois.itens),itens,rotulo+' · itens');assert.deepEqual(muda(antes.ouro,depois.ouro),ouro,rotulo+' · ouro')
 assert.deepEqual(muda(antes.guardado,depois.guardado),guardado,rotulo+' · ouro guardado');assert.deepEqual(muda(antes.pocoes,depois.pocoes),pocoes,rotulo+' · poções');assert.deepEqual(muda(antes.poeira,depois.poeira),poeira,rotulo+' · Poeira')
}
const MEXE_NA_PECA=new Set(['forjar','encaixar','tirar_joia','encantar_rolar','encantar_escolher','reencantar','selar','infundir','inscrever','trancar','destrancar'])

async function emSerie(){
 const us=[];for(let k=0;k<3;k++){const u=await b.usuario();u.nome='Censo '+'ABC'[k];await entra(u,um(HEROIS));us.push(u)}
 const conta={},erros={};let feitos=0,antes,base=new Map()
 const recomeca=async()=>{for(const u of us){await abastece(u,u.heroi);await sentinela(u);if(talvez(.8))await u.jogo('auto_equipar',{})}await reler();antes=await censo();for(const u of us)base.set(u,antes.ouro[u.id]-await livro(u))}
 await recomeca()
 for(let n=0;n<QUANTAS;n++){
  if(n%60===59)await recomeca()
  const u=um(us);await sentinela(u);await b.sql(`update ${P}ritmo set pedidos=0 where user_id=$1`,[u.id])
  const t=sorte();let op,dados,r
  if(t<.03){op='trocar';dados={para:um(HEROIS)};const novo=!antes.contas[u.id][dados.para];try{r=await entra(u,dados.para);r={detalhe:{novo}}}catch(e){r={erro:e.message}}}
  else if(t<.035){op='excluir';dados={class_id:um(Object.keys(antes.contas[u.id]))};try{await u.jogo('excluir',dados);r={detalhe:{}}}catch(e){r={erro:e.message}}}
  else{[op,dados]=pedido(u,antes.contas[u.id][u.heroi]);try{r=await u.jogo(op,dados)}catch(e){r={erro:'! '+e.message.slice(0,60)}}}
  const depois=await censo(),rot=`#${n} (semente ${SEMENTE}) ${op} ${JSON.stringify(dados)} → ${JSON.stringify(r.erro||r.detalhe||{}).slice(0,240)}`
  conta[op]=conta[op]||[0,0];conta[op][r.erro?1:0]++;if(r.erro)mais(erros,op+': '+r.erro,1)
  const x=efeito(u,op,r,dados)
  if(!r.erro&&op==='vender_espolio')for(const id of antes.contas[u.id][u.heroi].bag){const i=CAT[id];if(!i.slot&&i.grupo!=='Consumíveis'&&!/^(ferro-ritual|aco-estelar|selo-.+|nucleo-de-ruptura|joia-.+|pet-.+)$/.test(id)&&!antes.contas[u.id][u.heroi].locks?.['#'+id]){mais(x.itens,id,-1);x.ouro+=i.venda}}
  if(!r.erro&&op==='mercado_comprar')x.outros={[(await b.sql(`select vendedor from ${P}mercado where id=$1`,[r.detalhe.oferta]))[0].vendedor]:r.detalhe.preco}
  if(!r.erro&&op==='trocar'&&r.detalhe.novo){for(const id of (await b.sql(`select inicio from ${P}cat_herois where id=$1`,[dados.para]))[0].inicio)mais(x.itens,id,1);x.pocoes=5}
  if(!r.erro&&op==='excluir'){const v=antes.contas[u.id][dados.class_id],k=v.starKeys||{};for(const [lado,o] of [['equipment',Object.entries(v.equipment||{})],['bag',(v.bag||[]).map((id,q)=>[q,id])]])for(const [q,id] of o){mais(x.itens,id,-1);for(const j of v.joias?.[k[lado]?.[q]]?.p||[])mais(x.itens,j,-1)}
   for(const pt of v.pets?.tem||[])mais(x.itens,'pet-'+pt,-1);for(const id of (await b.sql(`select inicio from ${P}cat_herois where id=$1`,[dados.class_id]))[0].inicio)mais(x.itens,id,1);x.pocoes=5-(v.pots||0);x.poeira=depois.poeira[u.id]===undefined?-(antes.poeira[u.id]||0):(depois.poeira[u.id]||0)-(antes.poeira[u.id]||0)}
  compara(antes,depois,[[u.id,x]],rot)
  // A peça leva os dados dela para onde for: só as operações que mexem na peça podem mudar jóia, linha, encanto, imbuimento e cadeado.
  for(const [m,a] of Object.entries(antes.marcas)){const z=depois.marcas[m];if(!z||!r.erro&&MEXE_NA_PECA.has(op))continue
   assert.equal(z.joia,a.joia,rot+' · dados da peça '+m);assert.equal(z.estrela,a.estrela,rot+' · imbuimento da peça '+m);if(!/mercado/.test(op))assert.equal(z.cadeado,a.cadeado,rot+' · cadeado da peça '+m)}
  for(const [id,h] of Object.entries(depois.contas[u.id]))for(const q of [h.gold,h.pots,h.level])assert(Number.isInteger(q)&&q>=0,rot+' · número estranho em '+id+': '+q)
  assert.equal(depois.ouro[u.id]-await livro(u),base.get(u),rot+' · o livro-razão não fecha com o ouro')
  antes=depois;if(!r.erro)feitos++;if(n%10===0)await reler()
 }
 console.log(`Em série: ${QUANTAS} pedidos (${feitos} aceitos, ${QUANTAS-feitos} recusados), itens, ouro, jóias e livro-razão conferidos em cada um: OK`)
 if(process.env.DETALHE){console.log(Object.entries(conta).sort((a,z)=>z[1][0]-a[1][0]).map(([k,[a,z]])=>k+' '+a+'/'+z).join(' · '));console.log(Object.entries(erros).sort((a,z)=>z[1]-a[1]).slice(0,60).map(([k,n])=>n+'× '+k).join('\n'))}
}
async function emRajada(){
 const us=[];for(let k=0;k<4;k++){const u=await b.usuario();u.nome='Rajada '+'ABCD'[k];await entra(u,um(HEROIS));us.push(u)}
 let total=0,aceitos=0;const rodadas=Math.ceil(QUANTAS/40)
 for(let n=0;n<rodadas;n++){
  if(n%6===0)for(const u of us){await abastece(u,u.heroi);await sentinela(u);if(talvez(.8))await u.jogo('auto_equipar',{})}
  for(const u of us)await sentinela(u);await b.sql(`update ${P}ritmo set pedidos=0`);await reler();const antes=await censo(),lote=[]
  // Metade da rajada repete o mesmo pedido: o clique duplo, a rede que reenvia e duas abas no mesmo instante.
  while(lote.length<40){const u=um(us);let [op,dados]=pedido(u,antes.contas[u.id][u.heroi]);if(op==='vender_espolio')continue;for(let k=talvez(.4)?2+ate(6):1;k--;)lote.push([u,op,dados])}
  const rs=await Promise.all(lote.map(([u,op,dados])=>u.jogo(op,dados).catch(e=>({erro:'! '+e.message}))))
  const depois=await censo(),efeitos=[]
  for(const [k,r] of rs.entries()){const [u,op,dados]=lote[k];total++;assert(!/deadlock|serializ/i.test(r.erro||''),op+': '+r.erro);if(r.erro)continue;aceitos++;const x=efeito(u,op,r,dados)
   if(op==='mercado_comprar')x.outros={[(await b.sql(`select vendedor from ${P}mercado where id=$1`,[r.detalhe.oferta]))[0].vendedor]:r.detalhe.preco};efeitos.push([u.id,x])}
  compara(antes,depois,efeitos,'rajada '+n+' (semente '+SEMENTE+') '+JSON.stringify(lote.map(([u,op,d],k)=>rs[k].erro?null:[us.indexOf(u),op,d]).filter(Boolean)).slice(0,900))
 }
 console.log(`Ao mesmo tempo: ${total} pedidos em rajadas de 40 (${aceitos} aceitos), nada duplicou nem sumiu: OK`)
}
(async()=>{
 b=await criar(URL?{url:URL}:{});await b.sql('select setseed($1)',[(SEMENTE%1000)/1000])
 CAT=Object.fromEntries((await b.sql(`select id,slot,grupo,loja,preco,venda,premium,eco,classes,nivel,raridade,forja from ${P}cat_itens`)).map(i=>[i.id,i]));JOIAS=Object.keys(CAT).filter(k=>/^joia-/.test(k));LOJA=Object.values(CAT).filter(i=>i.loja).map(i=>i.id);CHEFES=(await b.sql(`select id from ${P}cat_criaturas where chefe`)).map(r=>r.id)
 await (URL?emRajada():emSerie());await b.fechar().catch(()=>{});process.exit(0)
})().catch(e=>{console.log('FALHOU '+String(e.stack||e).slice(0,2600));process.exit(1)})
