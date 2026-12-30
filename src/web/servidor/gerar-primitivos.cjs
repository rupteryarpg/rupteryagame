// Copia de primitivos.json para servidor/primitivos.sql o que o servidor precisa: as oito peças do T-Rex Rubro (com os graus de forja), os afixos
// delas, os três espólios e a chance de cada um. As linhas dos itens saem de catalogo.sql (rode npm run catalogo antes).
// Uso: node servidor/gerar-primitivos.cjs   (servidor/teste/primitivos.cjs confere que estão iguais)
'use strict'
const forja=require('../forja.json'),graus=forja.chance.length-1
const fs=require('node:fs'),path=require('node:path'),ler=(...f)=>fs.readFileSync(path.join(__dirname,...f),'utf8'),SQL=path.join(__dirname,'primitivos.sql')
const G=JSON.parse(ler('..','primitivos.json')),J=JSON.parse(ler('..','joias.json')),A=require('../afixos.js')
// As peças como o jogo as monta (primitivos-itens.js), para os afixos saírem do mesmo lugar.
function pecas(){
 const RP=new Function('window',ler('..','primitivos-itens.js').replace('/* @json primitivos.json */null',()=>JSON.stringify(G))+';return RPPrimitivos')({}),l=[],r=[]
 for(let n=0;n<=G.raridade;n++)r[n]={name:n===G.raridade?'Primitivo':'r'+n};RP.entradas(l,r,{});return l.filter(i=>i.slot)
}
const afixos=()=>Object.fromEntries(pecas().map(i=>[i.id,A.gerar(i)]).filter(([,a])=>a))
const COL=['id','base','slot','nivel','classes','maos','kit','premium','eco','eco_de','fonte','chance','raridade','grupo','loja','preco','venda','forja','forja_custo','mana','atributos'],cols=COL.join(',')
const muda='\n  on conflict(id) do update set '+COL.slice(1).map(c=>c+'=excluded.'+c).join(',')+';\n',todos=()=>[...Object.keys(G.itens),...Object.keys(G.espolio)]
function itens(){
 const cat=ler('catalogo.sql'),grupos=Object.fromEntries([...cat.slice(cat.indexOf('left join (values ')).split('\n')[0].matchAll(/\('(\d+)','(\{[^}]*\})'::text\[\]\)/g)].map(m=>[m[1],m[2]]))
 const linhas=cat.split('$itens$')[1].split('\n').map(l=>l.split('|')).filter(l=>todos().includes(l[0]))
 if(linhas.length!==todos().length)throw Error('catalogo.sql está velho: '+linhas.length+' de '+todos().length+' itens')
 const txt=v=>v?"'"+v+"'":'null'
 return 'insert into rp_pixel_private.cat_itens('+cols+') values\n'+linhas.map(([id,slot,nivel,cl,maos,,rar,,,venda,,fonte,chance,,at])=>"  ('"+id+"','"+id+"',"+txt(slot)+','+nivel+",'"+(grupos[cl]||'{}')+"',"+(maos||0)+',true,false,false,null,'+txt(fonte)+','+(chance||'null')+','+rar+',null,null,0,'+(venda||0)+",null,null,null,'"+(at||'{}')+"')").join(',\n')+muda
  +`insert into rp_pixel_private.cat_itens(${cols})
select i.id||'~'||j,i.id,i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,i.raridade,i.grupo,null,i.preco,i.venda,
 case when j<${graus} then i.id||'~'||(j+1) end,case when j<${graus} then round((10+10*i.nivel)*(j+1)*(j+1)*(1+.5*i.raridade)) end,i.mana,
 i.atributos||jsonb_build_object(k.k,(i.atributos->>k.k)::numeric+greatest(j*case when k.k in('hp','mp') then 5 else 1 end,floor((i.atributos->>k.k)::numeric*(case when k.k in ('hp','def','mdef') then array[${forja.protecao.slice(1)}] else array[${forja.principal.slice(1)}] end)[j]/100+.5)))
from rp_pixel_private.cat_itens i cross join generate_series(1,${graus}) j
cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o) where coalesce((i.atributos->>k)::numeric,0)<>0 order by o limit 1) k
where i.fonte='${G.chefe}' and i.slot is not null and i.id=i.base`+muda+`update rp_pixel_private.cat_itens i set forja=i.id||'~1',forja_custo=round((10+10*i.nivel)*(1+.5*i.raridade)) where i.fonte='${G.chefe}' and i.slot is not null and i.id=i.base;\n`
}
const BLOCOS={itens,espolio:()=>'insert into rp_pixel_private.cat_espolio(criatura,item,chance) values\n'+Object.entries(G.espolio).map(([id,e])=>`  ('${G.chefe}','${id}',${e.chance})`).join(',\n')+'\n  on conflict(criatura,item) do update set chance=excluded.chance;\n',
 encaixes:()=>"update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{slotsPorRaridade}','"+JSON.stringify(J.slotsPorRaridade)+"') where chave='joias';\n",
 casa:()=>"update rp_pixel_private.cat_config set valor=valor||'"+JSON.stringify({itens:G.casa})+"' where chave='casa';\n",
 afixos:()=>'novos jsonb:=$afixos$'+JSON.stringify(afixos())+'$afixos$;\n'}
const montar=s=>Object.entries(BLOCOS).reduce((s,[k,f])=>s.replace(new RegExp('(-- \\['+k+'\\]\\n)[\\s\\S]*?(-- \\[/'+k+'\\])'),(_,a,b)=>a+f()+b),s)
if(require.main===module){fs.writeFileSync(SQL,montar(fs.readFileSync(SQL,'utf8')));console.log('primitivos.sql ·',pecas().length,'peças ·',Object.keys(G.espolio).length,'espólios')}
module.exports={G,pecas,afixos,montar}
