// Regressão histórica da migração anterior. Para a regra atual, veja saque-unificado.cjs.
// Épico mais raro nas hunts (servidor/epico-mais-raro.sql), no sorteio de verdade do servidor: na hunt, `epicoHunt` de cada 100 peças são Épicas e o que sai
// dele cai como Raro, sem mudar quantas peças caem; dungeon, Premier, ruptura, chefe e Eco ficam como estavam; a volta deixa a função igual à de antes.
// Uso: node servidor/teste/epico-mais-raro.cjs   ·   VEZES=40000 abates por caso   ·   TABELA=1 mostra a conta   ·   CHANCES=4.5,6,3 testa outros números
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{criar,ULTIMOS}=require('./banco.cjs'),P='rp_pixel_private.',N=+process.env.VEZES||6000
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),R=JSON.parse(ler('../saque.json')),DEF=`select pg_get_functiondef(oid) d from pg_proc where proname='premiar'`
// A peça vai até o nível do monstro + 3, e a Épica mais baixa é do nível 29: monstro abaixo do 26 só solta Épico quando é Elite.
// [nome, monstro, andar, grau, modo, nível do herói, nível do monstro, grau da queda, risco (PvP), chance de cair peça, é hunt]
const CASOS=[
 ['Hunt, comum','hammer','atrio',0,'caca',45,null,null,false,.08,true],
 ['Hunt, Elite Branco','hammer','atrio',1,'caca',45,null,null,false,.12,true],
 ['Hunt, Elite Azul','hammer','atrio',2,'caca',45,null,null,false,.16,true],
 ['Hunt, Elite Vermelho','hammer','atrio',3,'caca',45,null,null,false,.2,true],
 ['Hunt, Elite Premier','hammer','atrio',4,'caca',45,null,null,false,.24,true],
 ['Hunt do 60 ao 100','ar_atlas','arquivo',0,'caca',96,null,null,false,.08,true],
 ['Hunt, mapa PvP','hammer','atrio',0,'caca',45,null,null,true,.12,true],
 ['Dungeon, Elite','cp_pavio','dg0',4,'caca',60,55,3,false,.3],
 ['Dungeon, Premier','cp_sineiro','dg0',4,'caca',60,60,4,false,.36],
 ['Chefe de sala','w_dragon','',0,'sala',60,null,null,false,.2],
 ['Eco','w_dragon','',0,'eco',60,60,null,false,0]]
const NOMES=['Comum','Incomum','Raro','Épico','Lendário','Mítico']
;(async()=>{
 const b=await criar({url:process.env.RP_PG_URL,ordem:ULTIMOS}),{sql}=b
 const caso=async(o,[nome,quem,area,grau,modo,hl,nivel,queda,risco])=>{
  // Só as peças comuns do jogo: a peça própria do chefe e a do Eco têm chance delas.
  const r=await sql(`select t.raridade r,count(*)::int n from generate_series(1,$1::int) g cross join lateral (select premio from ${P}premiar(jsonb_build_object('level',$2::int,'xp',0,'gold',0,'kills',g*5+1,'pots',0,'bag','[]'::jsonb),'{}'::jsonb,'clerig','{"espacos":90,"mp":100}'::jsonb||$8::jsonb,$3,
    coalesce((select id from ${P}cat_areas where chave=$4),1),$5,1,$9,$6,$7)) q cross join lateral jsonb_array_elements_text(q.premio->'itens') x(v) join ${P}cat_itens t on t.id=x.v and t.kit and t.slot is not null and t.slot<>'loot' and t.fonte is null and not t.premium group by 1`,[N,hl,quem,area,grau,modo,nivel,JSON.stringify(queda?{queda}:{}),risco])
  o[nome]=[0,0,0,0,0,0];for(const x of r)o[nome][x.r]+=x.n}
 // Com RP_PG_URL são várias conexões: quatro casos por vez.
 const sorteia=async()=>{const o={},fila=[...CASOS];await Promise.all([1,2,3,4].map(async()=>{while(fila.length)await caso(o,fila.shift())}));return o}
 const perto=(nome,n,quer)=>assert(Math.abs(n/N-quer)<=5*Math.sqrt(quer*(1-quer)/N)+1e-9,nome+': esperado '+(quer*100).toFixed(3)+'%, veio '+(n/N*100).toFixed(3)+'%')
 const confere=(rotulo,o,epico)=>{for(const [nome,,,,,,,,,peca,hunt] of CASOS){const l=o[nome],soma=l.reduce((a,c)=>a+c,0);
   if(process.env.TABELA)console.log(rotulo.padEnd(9),nome.padEnd(21),'peça',(100*soma/N).toFixed(2)+'%',NOMES.map((n,r)=>n+' '+(soma?100*l[r]/soma:0).toFixed(1)).join(' · '),l[3]?'· Épico 1 em '+Math.round(N/l[3]):'');
   if(nome==='Eco'){assert.equal(soma,0);continue}
   perto(rotulo+' · '+nome+' · peças',soma,peca);
   if(hunt){perto(rotulo+' · '+nome+' · Épico',l[3],peca*epico/100);perto(rotulo+' · '+nome+' · Raro',l[2],peca*(.22-epico/100));assert.equal(l[4]+l[5],0)}
   else perto(rotulo+' · '+nome+' · Épico',l[3],peca*(nome==='Dungeon, Elite'?.18:nome==='Dungeon, Premier'?.12:.06))}}
 // A regra no banco é a do jogo, e rodar de novo não apaga um número já calibrado.
 const regra=async()=>(await sql(`select valor v from ${P}cat_config where chave='saque'`))[0].v,def=async()=>(await sql(DEF))[0].d
 assert.deepEqual(await regra(),R);assert(R.epicoHunt>=0&&R.epicoHunt<=9,'epicoHunt vai de 0 a 9')
 const agora=await def();for(const v of (process.env.CHANCES||String(R.epicoHunt)).split(',').map(Number)){await sql(`update ${P}cat_config set valor=valor||jsonb_build_object('epicoHunt',$1::numeric) where chave='saque'`,[v]);await b.db.exec(ler('epico-mais-raro.sql'));assert.equal((await regra()).epicoHunt,v);confere(v+'%',await sorteia(),v)}
 assert.equal(await def(),agora)
 // A volta: a função fica palavra por palavra como a de um banco que nunca teve a mudança, e o Épico volta aos 9.
 await b.db.exec(ler('desfazer-pets-trinta.sql'));await b.db.exec(ler('desfazer-filtro-de-itens.sql'))/* entra depois */;const z=await criar({url:process.env.RP_PG_URL,ordem:ULTIMOS.filter(f=>f!=='epico-mais-raro'&&f!=='pets-trinta')});await z.db.exec(ler('defesas.sql'))/* criar() só a põe com a lista inteira */;const nunca=(await z.sql(DEF))[0].d;await z.fechar()
 for(let k=0;k<2;k++)await b.db.exec(ler('desfazer-epico-mais-raro.sql'));assert.equal(await def(),nunca);{const {epicoHunt,...antes}=R;assert.deepEqual(await regra(),antes)}
 confere('antes',await sorteia(),9)
 for(const f of ['epico-mais-raro','filtro-de-itens','pets-trinta'])await b.db.exec(ler(f+'.sql'));assert.equal(await def(),agora);assert.deepEqual(await regra(),R)
 // Sem o número no banco, vale o de antes: a função sozinha não muda nada.
 await sql(`update ${P}cat_config set valor=valor-'epicoHunt' where chave='saque'`);confere('sem número',await sorteia(),9)
 console.log('Épico mais raro nas hunts OK ·',CASOS.length,'casos ·',N,'abates cada ·',R.epicoHunt+'% das peças · volta conferida');await b.fechar();process.exit(0)
})().catch(e=>{console.error(String(e.message).slice(0,900));process.exit(1)})
