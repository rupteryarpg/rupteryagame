// Gera servidor/set-completo.sql e a volta a partir de passivas.json e do modelo. Uso: node servidor/gerar-passivas.cjs
// passiva-do-set.sql (a tabela da versão 2 e a primeira passiva_ficha) está no ar desde 26/12/2026 e ficou congelado: número novo entra por aqui.
'use strict'
const fs=require('node:fs'),path=require('node:path'),ler=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const C=JSON.parse(ler('../passivas.json')),{D}=require('../ferramentas/confere-donos.cjs')
const q=x=>'$t$'+x+'$t$'
// Mana por segundo do conjunto inteiro, fora do mapa PvP.
const DE="+greatest(0,least(30,passou))*(f->>'regen')::numeric);",PARA="+greatest(0,least(30,passou))*((f->>'regen')::numeric+case when f->'cheio' ? 'fonte' and not coalesce((select pl.hunt_pvp from rp_pixel_private.players pl where pl.user_id=auth.uid()),false) then (f->'cheio'->>'fonte')::numeric else 0 end)); -- set-completo"
function gera(){
 const grupos={},cheios={},sets=new Map(D.sets.map(s=>[s.id,s])),por=new Map(D.entries.map(i=>[i.id,i]))
 // O servidor só recebe o que a conta usa: sem nome, frase e lista de peças.
 for(const [k,g] of Object.entries({...C.chefes,...C.sets})){const {nome,faz,sinal,ids,pecas,...conta}=g;grupos[k]={...conta,...(C.cheios[ids?.[0]]?{classe:1}:{})}
  for(const [id,para] of Object.entries(g.troca||{}))if(por.get(id)?.source!==C.coringa||!C.chefes[para])throw Error('troca errada: '+id)}
 for(const [id,g] of Object.entries(C.cheios)){const dono=Object.values(C.sets).find(s=>s.ids.includes(id));if(!dono||!sets.has(id))throw Error('conjunto completo sem dono: '+id)
  cheios[id.slice(4)]={n:dono.v.length,media:g.media,...(g.tipo==='fonte'?{fonte:g.v/g.volta}:g.tipo==='fura'?{fura:g.v}:{})}}
 // passiva_golpe é a de passiva-do-set.sql com uma troca: o que só a Rúpnica tem não entra na soma que tem teto.
 const antes=ler('passiva-do-set.sql'),pega=(de,ate)=>{const a=antes.indexOf(de),b=antes.indexOf(ate,a);if(a<0||b<0)throw Error('passiva-do-set.sql mudou: '+de);return antes.slice(a,b).trim()}
 let golpe=pega('-- Quanto o golpe cresce','-- Habilidade aceita');const golpeAntes=golpe
 for(const [a,b] of [['q numeric:=0; n int;','q numeric:=0; fora numeric:=0; n int;'],["(st->'sangra'->alvo->>2)::numeric>agora then q:=q+v; end if;","(st->'sangra'->alvo->>2)::numeric>agora then fora:=fora+v; end if;"],["mult:=1+least((f->>'teto')::numeric,q)/100;","mult:=1+(least((f->>'teto')::numeric,q)+fora)/100;"]]){if(golpe.split(a).length!==2)throw Error('passiva_golpe mudou: '+a);golpe=golpe.replace(a,()=>b)}
 const cheia=ler('set-completo.modelo.sql').replace('[[PASSIVAS]]',()=>JSON.stringify({versao:C.versao,rank:C.rank,teto:C.teto,coringa:C.coringa,grupos,cheios})).replace('[[GOLPE]]',()=>golpe).replace('[[DE]]',()=>q(DE)).replace('[[PARA]]',()=>q(PARA))
 const velha=antes.match(/\('passivas','(\{.*\})'\),/)[1]
 const cheiaVolta=`-- Volta de set-completo.sql: a tabela e as funções de passiva-do-set.sql, sem o efeito do conjunto inteiro e com a Rúpnica como antes. Gerado por servidor/gerar-passivas.cjs.
begin;
update rp_pixel_private.cat_config set valor='${velha}' where chave='passivas';
${pega('-- De qual passiva é cada peça','-- Quanto o golpe cresce')}
${golpeAntes}
do $migration$ begin execute replace(pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure),${q(PARA)},${q(DE)}); end $migration$;
update rp_pixel_private.combate set ficha_ate=now();
commit;
`
 return {cheia,cheiaVolta,cheios}
}
if(require.main===module){const r=gera();fs.writeFileSync(path.join(__dirname,'set-completo.sql'),r.cheia);fs.writeFileSync(path.join(__dirname,'desfazer-set-completo.sql'),r.cheiaVolta);console.log('set-completo.sql ·',Object.keys(r.cheios).length,'conjuntos de classe ·',(r.cheia.length/1024|0)+' kB')}
module.exports={gera}
