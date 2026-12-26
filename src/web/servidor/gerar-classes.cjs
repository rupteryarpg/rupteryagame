// Gera servidor/classes-itens.sql e a volta a partir de classes-itens.modelo.sql, comparando o catálogo do jogo de antes com o de agora.
// Uso: npm run build && npm run catalogo && node servidor/gerar-classes.cjs <pasta web do jogo de antes>
'use strict'
const fs=require('node:fs'),path=require('node:path'),P='rp_pixel_private.',AQUI=path.join(__dirname,'..')
const COL=['base','slot','nivel','classes','maos','kit','premium','eco','eco_de','fonte','chance','raridade','grupo','loja','preco','venda','mana','atributos']
const ord=o=>Array.isArray(o)?o.map(ord):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).sort(([a],[b])=>a<b?-1:1).map(([k,v])=>[k,ord(v)])):o,igual=(a,b)=>JSON.stringify(ord(a))===JSON.stringify(ord(b))
async function le(W,ordem){const b=await require(path.join(W,'servidor/teste/banco.cjs')).criar(ordem?{ordem}:{})
 try{return {itens:new Map((await b.sql(`select id,${COL.join(',')} from ${P}cat_itens where id=base`)).map(r=>[r.id,r])),afixos:(await b.sql(`select ${P}afixos_mapa() a`))[0].a}}finally{await b.fechar()}}
const q=v=>v==null?'null':typeof v==='number'||typeof v==='boolean'?String(v):Array.isArray(v)?"'{"+v.join(',')+"}'":typeof v==='object'?"'"+JSON.stringify(v)+"'":/^-?[\d.]+$/.test(v)?v:"'"+String(v).replace(/'/g,"''")+"'"
// Peça e os dez graus da forja, com a mesma conta de catalogo.sql.
const poe=(l,nota)=>{const ids="array['"+l.map(r=>r.id).join("','")+"']",cols='id,'+COL.join(',');return `${nota}
insert into ${P}cat_itens(${cols}) values
${l.map(r=>'('+[r.id,...COL.map(k=>r[k])].map(q).join(',')+')').join(',\n')}
 on conflict(id) do update set ${COL.map(c=>c+'=excluded.'+c).join(',')};
insert into ${P}cat_itens(${cols},forja,forja_custo)
select i.id||'~'||j,i.id,i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,i.raridade,i.grupo,null,i.preco,i.venda,i.mana,
 i.atributos||jsonb_build_object(k.k,(i.atributos->>k.k)::numeric+greatest(j*case when k.k in('hp','mp') then 5 else 1 end,floor((i.atributos->>k.k)::numeric*.04*j+.5))),
 case when j<10 then i.id||'~'||(j+1) end,case when j<10 then round((10+10*i.nivel)*(j+1)*(j+1)*(1+.5*i.raridade)) end
from ${P}cat_itens i cross join generate_series(1,10) j
cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o) where coalesce((i.atributos->>k)::numeric,0)<>0 order by o limit 1) k
where i.id=any(${ids}) and i.kit and i.slot is not null and not i.eco and (not i.premium or exists(select from ${P}cat_itens g where g.id=i.id||'~1'))
 on conflict(id) do update set ${[...COL,'forja','forja_custo'].map(c=>c+'=excluded.'+c).join(',')};
update ${P}cat_itens i set forja=i.id||'~1',forja_custo=round((10+10*i.nivel)*(1+.5*i.raridade)) where i.id=any(${ids}) and exists(select from ${P}cat_itens g where g.id=i.id||'~1');`}
async function gera(antes){
 const [A,A0,B]=await Promise.all([le(antes),le(antes,[]),le(AQUI,[])]),muda=[],volta=[],novas=[]
 for(const [id,b] of B.itens){const a=A.itens.get(id),a0=A0.itens.get(id)
  if(!a){if(!/^(luvas|mao|anel|colar)-|-da-nevasca$/.test(id))throw Error('peça nova fora da lista: '+id);muda.push(b);novas.push(id);continue}
  // Só as colunas que mudaram do catálogo de antes para o de agora; o resto fica como as migrações deixaram.
  const c=a0?COL.filter(k=>!igual(a0[k],b[k])):[];if(c.length){muda.push({...a,...Object.fromEntries(c.map(k=>[k,b[k]]))});volta.push(a)}}
 const fora=[...A.itens.keys()].filter(id=>!B.itens.has(id));if(fora.length)throw Error('peças que sumiram do jogo: '+fora)
 // Os afixos de fábrica de cada peça, como o jogo de agora os soma: o servidor tira estes antes de pôr os sorteados.
 const mapa=Object.fromEntries(require('../ferramentas/confere-donos.cjs').D.entries.filter(i=>i.afixos&&!i.echo&&!i.echoOf&&!igual(i.afixos,A.afixos[i.id])).map(i=>[i.id,i.afixos])),mapaVolta=Object.fromEntries(Object.keys(mapa).filter(k=>A.afixos[k]).map(k=>[k,A.afixos[k]]))
 const afixos=(m,nota)=>`-- ${nota}
do $migration$ begin execute format('create or replace function ${P}afixos_mapa() returns jsonb language sql immutable set search_path to '''' as $f$ select %L::jsonb $f$',(${P}afixos_mapa()||$afixos$${JSON.stringify(m)}$afixos$::jsonb)::text); end $migration$;`
 const T=fs.readFileSync(path.join(__dirname,'classes-itens.modelo.sql'),'utf8').split('-- [[VOLTA]]\n')
 return {novas,mudadas:volta.length,afixos:Object.keys(mapa).length,
  ida:T[0].replace('[[ITENS]]',()=>poe(muda,'-- Peças: '+novas.length+' novas e '+volta.length+' com dono, nível ou força diferente.')+'\n'+afixos(mapa,'Afixos das peças novas e das gerais (só atributo básico).')).replace('[[PASSIVAS]]',()=>JSON.stringify(JSON.parse(fs.readFileSync(path.join(AQUI,'passivas.json'),'utf8'))).replace(/'/g,"''")),
  volta:T[1].replace('[[ANTES]]',()=>poe(volta,'')+`\nupdate ${P}cat_itens set fonte='fora' where base=any(array['${novas.join("','")}']);\n`+afixos(mapaVolta,'Afixos de antes.'))}
}
if(require.main===module)gera(path.resolve(process.argv[2])).then(r=>{fs.writeFileSync(path.join(__dirname,'classes-itens.sql'),r.ida);fs.writeFileSync(path.join(__dirname,'desfazer-classes-itens.sql'),r.volta)
 console.log('classes-itens.sql ·',r.novas.length,'novas ·',r.mudadas,'mudadas ·',r.afixos,'com afixo diferente ·',(r.ida.length/1024|0)+' kB');process.exit()}).catch(e=>{console.error(e.message);process.exit(1)})
module.exports={gera}
