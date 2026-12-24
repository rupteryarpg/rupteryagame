// Copia do jogo para o servidor: itens, criaturas, classes, habilidades e áreas.
// Uso: npm run build && npm run catalogo. Gera servidor/catalogo.sql. Rode de novo sempre que mudar item, criatura, classe ou mapa.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const por=JSON.parse(fs.readFileSync(path.join(__dirname,'habilidades.json'),'utf8'))
const P='rp_pixel_private.',ESQUEMA=['id','base','slot','nivel','classes','maos','kit','premium','eco','eco_de','fonte','chance','raridade','grupo','loja','preco','venda','forja','forja_custo','mana','atributos']
// Roda dentro da página do jogo.
function ler(){
 const limpo=o=>JSON.parse(JSON.stringify(o,(k,v)=>typeof v==='function'?undefined:v))
 return limpo({itens:rupteryaRPG.items,mobs:MOB_TYPES,tipos:rupteryaRPG.monsterTypes,base:rupteryaRPG.classBase,
  classes:classes.map(c=>({id:c.id,hp:c.hp,mp:c.mp,dmg:c.dmg,rate:c.rate,range:rangeSQM(c)})),
  espolio:Armory.espolio,joias:RPJoias.C,livro:RPCombat.book,inicio:Armory.starting,ecos:Object.keys(RPEcosDados),
  areas:Frontier.special.filter(z=>!z.room).map(z=>({id:z.id,chave:z.key,nivel:parseInt(z.level,10)||1,caca:z.id>0&&z.spawns.length>0,perfil:HuntRules.profile(z)})),
  criaturas:Frontier.everyMob().filter(m=>!m.passive).map(m=>[m.index,m.id,m.home.gx,m.home.gy,m.cfg.units,m.seconds])})
}
// Como cada item precisa ficar no banco.
const linhas=d=>d.itens.map(i=>{
 // Loja: só o básico. Equipamento até o nível 20 e bolsas até a azul (Raro); acima disso, só caindo dos monstros ou no Mercado entre jogadores.
 const loja=i.kit&&(i.slot&&(i.slot==='bag'?(i.rank??0)<=2:(i.level||1)<=20)||i.id==='ferro-ritual'||i.group==='Consumíveis')&&!i.baseId&&!i.source&&!i.premium&&!i.caca&&i.price?'catalogo':!i.kit&&i.slot==='neck'?'encantadora':null
 if(i.stats.kind)assert.equal(i.slot,'weapon',i.id+' define tipo de dano fora da arma')
 return {id:i.id,base:i.id.split('~')[0],slot:i.slot||null,nivel:i.level||1,classes:i.allowed?i.allowed.slice().sort():null,maos:i.hands||0,kit:!!i.kit,premium:!!i.premium,eco:!!i.echo,eco_de:i.echoOf||null,
  fonte:i.source||null,chance:i.chance??null,raridade:i.rank??0,grupo:i.group==='Consumíveis'?i.group:null,loja,preco:loja==='encantadora'?(i.level===1?24:85):i.price??0,
  venda:i.kit?i.sellGold:Math.min(35,5+3*i.level),forja:i.forge?.id||null,forja_custo:i.forge?.cost??null,mana:i.values?.refill??null,atributos:i.stats}
})
const q=v=>v==null?'null':typeof v==='number'||typeof v==='boolean'?String(v):Array.isArray(v)?"'{"+v.join(',')+"}'":typeof v==='object'?"'"+JSON.stringify(v)+"'":"'"+String(v).replace(/'/g,"''")+"'"
const tabela=(nome,colunas,l)=>'delete from '+P+nome+';\ninsert into '+P+nome+'('+colunas.join(',')+') values\n'+l.map(v=>'('+v.map(q).join(',')+')').join(',\n')+';\n'
function montar(d){
 const itens=linhas(d),proprios=itens.filter(i=>!i.id.includes('~')),grupos=[]
 const classe=c=>{if(!c)return '';const k=c.join(',');if(!grupos.includes(k))grupos.push(k);return grupos.indexOf(k)+1}
 const texto=proprios.map(i=>[i.id,i.slot,i.nivel,classe(i.classes),i.maos||'',(i.kit?'k':'')+(i.premium?'p':'')+(i.eco?'e':'')+(i.grupo?'c':''),i.raridade,i.loja?.[0],i.preco,i.venda===Math.floor(i.preco/2)?'':i.venda,i.mana,i.fonte,i.chance,i.eco_de,
  i.eco_de?'':Object.keys(i.atributos).length?JSON.stringify(i.atributos):''].map(v=>v??'').join('|')).sort().join('\n')
 const criaturas=Object.entries(d.mobs).filter(([id,m])=>!m.passive&&d.tipos[id]).map(([id,m])=>{
  const t=d.tipos[id],chefe=!!m.boss&&!m.quest // chefe de quest: vida de chefe, saque de monstro comum
  return [id,m.level||t.level||1,m.xp,m.gold,chefe,m.hp,Math.round(m.hp*(m.boss?1.4:1.25)),t.def,t.mdef,t.resist||{},d.ecos.includes(id)]
 }).sort((a,b)=>a[0]<b[0]?-1:1)
 const herois=d.classes.map(c=>[c.id,c.hp,c.mp,c.dmg,c.rate,c.range,...d.base[c.id],d.inicio[c.id]||[]])
 const habilidades=d.classes.flatMap(c=>['a','q','e','r','f'].map(k=>{
  const s=d.livro[c.id][k];assert(k==='a'||s,c.id+' sem '+k);assert(por[c.id]?.[k]!=null,'habilidades.json sem '+c.id+'/'+k)
  return [c.id,k,k==='a'?0:s.cost,k==='a'?c.rate:s.cd,por[c.id][k]]
 }))
 return `-- Gerado por servidor/gerar-catalogo.cjs a partir do jogo. Não edite à mão.
begin;
delete from ${P}cat_itens;
-- id|espaço|nível|classes|mãos|k kit, p premium, e eco, c consumível|raridade|loja|preço|venda (vazio: metade)|mana|fonte|chance|eco de|atributos
insert into ${P}cat_itens(${ESQUEMA.join(',')})
select l[1],l[1],nullif(l[2],''),l[3]::int,g.c,coalesce(nullif(l[5],'')::int,0),l[6] like '%k%',l[6] like '%p%',l[6] like '%e%',nullif(l[14],''),nullif(l[12],''),nullif(l[13],'')::numeric,l[7]::int,
 case when l[6] like '%c%' then 'Consumíveis' end,case l[8] when 'c' then 'catalogo' when 'e' then 'encantadora' end,l[9]::int,coalesce(nullif(l[10],'')::int,l[9]::int/2),null,null,nullif(l[11],'')::int,coalesce(nullif(l[15],''),'{}')::jsonb
from regexp_split_to_table($itens$${texto}$itens$,E'\\n') x cross join lateral string_to_array(x,'|') l
left join (values ${grupos.map((g,i)=>"('"+(i+1)+"','{"+g+"}'::text[])").join(',')}) g(n,c) on g.n=l[4];
-- Equipamento Eco: um quarto dos atributos da peça original.
update ${P}cat_itens e set atributos=(select jsonb_object_agg(key,case jsonb_typeof(value) when 'number' then to_jsonb(value::text::numeric/4)
  when 'object' then (select jsonb_object_agg(k,v::numeric/4) from jsonb_each_text(value) y(k,v)) else value end) from jsonb_each(o.atributos))
 from ${P}cat_itens o where o.id=e.eco_de;
-- Forja: dez graus no primeiro atributo da lista. Cada grau soma 4% dele (no mínimo +1; +5 em vida e mana). Custo = (10 + 10 × nível) × grau² × (1 + raridade/2).
insert into ${P}cat_itens(${ESQUEMA.join(',')})
select i.id||'~'||j,i.id,i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,i.raridade,i.grupo,null,i.preco,i.venda,
 case when j<10 then i.id||'~'||(j+1) end,case when j<10 then round((10+10*i.nivel)*(j+1)*(j+1)*(1+.5*i.raridade)) end,i.mana,
 i.atributos||jsonb_build_object(k.k,(i.atributos->>k.k)::numeric+greatest(j*case when k.k in('hp','mp') then 5 else 1 end,floor((i.atributos->>k.k)::numeric*.04*j+.5)))
from ${P}cat_itens i cross join generate_series(1,10) j
cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o) where coalesce((i.atributos->>k)::numeric,0)<>0 order by o limit 1) k
where i.kit and i.slot is not null and not i.premium and not i.eco;
update ${P}cat_itens i set forja=i.id||'~1',forja_custo=round((10+10*i.nivel)*(1+.5*i.raridade)) from ${P}cat_itens g where g.id=i.id||'~1';

`+[
  tabela('cat_criaturas',['id','nivel','xp','ouro','chefe','unidades','vida','def','mdef','resist','eco'],criaturas),
  tabela('cat_espolio',['criatura','item','chance'],Object.entries(d.espolio).flatMap(([m,l])=>l.map(([i,c])=>[m,i,+c.toFixed(5)]))),
  tabela('cat_herois',['id','hp','mp','dano','ritmo','alcance','def','mdef','tipo','inicio'],herois),
  tabela('cat_habilidades',['heroi','tecla','custo','recarga','por_alvo'],habilidades),
  // Jóias (joias.json), salas de chefe (salas.json: vida ×5, horários, recompensa por ajuda) dungeons (dungeon.json), pets (pets.json) e a regra das quedas (saque.json).
  'create table if not exists '+P+'cat_config(chave text primary key, valor jsonb not null);\n'+tabela('cat_config',['chave','valor'],[['joias',d.joias],['salas',JSON.parse(fs.readFileSync(path.join(__dirname,'..','salas.json'),'utf8'))],['dungeons',JSON.parse(fs.readFileSync(path.join(__dirname,'..','dungeon.json'),'utf8'))],['pets',JSON.parse(fs.readFileSync(path.join(__dirname,'..','pets.json'),'utf8'))],['saque',JSON.parse(fs.readFileSync(path.join(__dirname,'..','saque.json'),'utf8'))]]),
  tabela('cat_areas',['id','chave','nivel','caca','xp','ouro'],d.areas.map(a=>[a.id,a.chave,a.nivel,a.caca,a.perfil.xp,a.perfil.gold]))
 ].join('\n')+'commit;\n'
}
// O que está no banco é, campo a campo, o que o jogo usa?
async function conferir(d,sql){
 const banco=new Map((await sql('select * from '+P+'cat_itens')).map(r=>[r.id,r])),n=v=>typeof v==='string'&&v!==''&&!isNaN(v)?+v:v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort().map(([k,x])=>[k,n(x)])):v
 const jogo=linhas(d);assert.equal(banco.size,jogo.length,'quantidade de itens')
 for(const i of jogo)for(const k of ESQUEMA)assert.deepEqual(n(banco.get(i.id)[k]),n(i[k]),i.id+' · '+k)
 return jogo.length
}
if(require.main===module)(async()=>{
 const n=await require('./teste/navegador.cjs').abrir()
 try{
  const d=await n.pagina.evaluate(ler),texto=montar(d)
  fs.writeFileSync(path.join(__dirname,'catalogo.sql'),texto)
  fs.writeFileSync(path.join(__dirname,'teste','criaturas.json'),JSON.stringify(d.criaturas)+'\n')
  const b=await require('./teste/banco.cjs').criar()
  console.log('catalogo.sql ·',await conferir(d,b.sql),'itens conferidos no banco ·',d.criaturas.length,'criaturas no mapa ·',(texto.length/1024).toFixed(0)+' KB')
  await b.fechar()
 }finally{await n.fechar()}
})().catch(e=>{console.error(e.message,e.where||'');process.exitCode=1})
module.exports={ler,montar,conferir}
