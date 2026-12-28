// Copia de premios.json para servidor/premios.sql o que o servidor precisa: os itens que só vêm de quest (com os graus de forja), os afixos deles e
// o que cada quest paga (também para quests-ganhos.sql). As linhas dos itens saem de catalogo.sql (rode npm run catalogo antes).
// Uso: node servidor/gerar-premios.cjs   (servidor/teste/premios.cjs confere que estão iguais)
'use strict'
const fs=require('node:fs'),path=require('node:path'),ler=(...f)=>fs.readFileSync(path.join(__dirname,...f),'utf8'),SQL=path.join(__dirname,'premios.sql')
const G=JSON.parse(ler('..','premios.json')),A=require('../afixos.js')
// As peças como o jogo as monta (premios-itens.js), para os afixos saírem do mesmo lugar.
function pecas(){
 const RP=new Function('window',ler('..','premios-itens.js').replace('/* @json premios.json */null',()=>JSON.stringify(G))+';return RPPremios')({}),l=[],nomes=['Comum','Incomum','Raro','Épico','Lendário','Mítico']
 RP.entradas(l,[],nomes.map(name=>({name})));return l
}
const afixos=()=>Object.fromEntries(pecas().map(i=>[i.id,A.gerar(i)]).filter(([,a])=>a))
const regras=()=>({versao:G.versao,quests:Object.fromEntries(Object.entries(G.quests).map(([id,q])=>[id,{...(q.itens?{itens:Object.keys(q.itens)}:{}),...(q.leva?{leva:q.leva}:{}),...(q.pets?.length?{pets:q.pets}:{})}])),ganhos:G.ganhos})
const COL=['id','base','slot','nivel','classes','maos','kit','premium','eco','eco_de','fonte','chance','raridade','grupo','loja','preco','venda','forja','forja_custo','mana','atributos'],cols=COL.join(',')
const muda='\n  on conflict(id) do update set '+COL.slice(1).map(c=>c+'=excluded.'+c).join(',')+';\n'
function itens(){
 const cat=ler('catalogo.sql'),grupos=Object.fromEntries([...cat.slice(cat.indexOf('left join (values ')).split('\n')[0].matchAll(/\('(\d+)','(\{[^}]*\})'::text\[\]\)/g)].map(m=>[m[1],m[2]]))
 const linhas=cat.split('$itens$')[1].split('\n').map(l=>l.split('|')).filter(l=>l[11]==='quest')
 return 'insert into rp_pixel_private.cat_itens('+cols+') values\n'+linhas.map(([id,slot,nivel,cl,maos,,rar,,,venda,,fonte,,,at])=>"  ('"+[id,id,slot].join("','")+"',"+nivel+",'"+grupos[cl]+"',"+(maos||0)+",true,false,false,null,'"+fonte+"',null,"+rar+",null,null,0,"+(venda||0)+",null,null,null,'"+at+"')").join(',\n')+muda
  +`insert into rp_pixel_private.cat_itens(${cols})
select i.id||'~'||j,i.id,i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,i.raridade,i.grupo,null,i.preco,i.venda,
 case when j<10 then i.id||'~'||(j+1) end,case when j<10 then round((10+10*i.nivel)*(j+1)*(j+1)*(1+.5*i.raridade)) end,i.mana,
 i.atributos||jsonb_build_object(k.k,(i.atributos->>k.k)::numeric+greatest(j*case when k.k in('hp','mp') then 5 else 1 end,floor((i.atributos->>k.k)::numeric*.04*j+.5)))
from rp_pixel_private.cat_itens i cross join generate_series(1,10) j
cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o) where coalesce((i.atributos->>k)::numeric,0)<>0 order by o limit 1) k
where i.fonte='quest' and i.id=i.base`+muda+"update rp_pixel_private.cat_itens i set forja=i.id||'~1',forja_custo=round((10+10*i.nivel)*(1+.5*i.raridade)) where i.fonte='quest' and i.id=i.base;\n"
}
const BLOCOS={itens,afixos:()=>'novos jsonb:=$afixos$'+JSON.stringify(afixos())+'$afixos$;\n',regras:()=>"insert into rp_pixel_private.cat_config(chave,valor) values('premios',$cfg$"+JSON.stringify(regras())+'$cfg$)\n  on conflict(chave) do update set valor=excluded.valor;\n'}
const montar=s=>Object.entries(BLOCOS).reduce((s,[k,f])=>s.replace(new RegExp('(-- \\['+k+'\\]\\n)[\\s\\S]*?(-- \\[/'+k+'\\])'),(_,a,b)=>a+f()+b),s)
const GANHOS=path.join(__dirname,'quests-ganhos.sql') // a mesma tabela, no script que ensina o servidor a pagar XP, ouro e poções
if(require.main===module){for(const f of [SQL,GANHOS])fs.writeFileSync(f,montar(fs.readFileSync(f,'utf8')));console.log('premios.sql ·',pecas().length,'peças ·',Object.keys(G.quests).length,'quests')}
module.exports={pecas,afixos,regras,montar}
