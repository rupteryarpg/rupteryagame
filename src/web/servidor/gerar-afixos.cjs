// Afixos para o banco: os mesmos de afixos.js, aplicados às peças do catálogo atual.
// Uso: node servidor/gerar-afixos.cjs. Gera servidor/afixos.sql. Rode de novo se mudar afixos.js ou os itens de armory.js.
// Quando o catálogo for gerado de novo pelo navegador (npm run catalogo), os afixos já vêm nos atributos com a marca
// "afixos" e este arquivo não muda mais nada (só soma em peça sem a marca).
'use strict'
const fs=require('node:fs'),path=require('node:path')
const A=require('../afixos.js')
const linha=fs.readFileSync(path.join(__dirname,'..','armory.js'),'utf8').split('\n')[1]
const dados=JSON.parse(linha.slice(linha.indexOf('=')+1).replace(/;\s*$/,''))
const mapa={}
for(const i of dados.entries){const a=A.gerar(i);if(a)mapa[i.id]=a}
Object.assign(mapa,require('./gerar-premios.cjs').afixos()) // peças que só vêm de quest
const json=JSON.stringify(mapa)
const sql=`-- Gerado por servidor/gerar-afixos.cjs a partir de afixos.js. Não edite à mão.
-- Afixos pela raridade: soma as linhas a mais em cada peça (e nos graus de forja dela) e um quarto delas nos Ecos da peça.
-- Só mexe em peça sem a marca "afixos"; rodar de novo não muda nada. Não altera contas, personagens nem mochilas.
create or replace function rp_pixel_private.somar_afixos(a jsonb,x jsonb,f numeric) returns jsonb
language sql immutable set search_path to '' as $$
  select a||(select coalesce(jsonb_object_agg(k,case jsonb_typeof(v)
      when 'number' then to_jsonb(coalesce((a->>k)::numeric,0)+v::text::numeric*f)
      else coalesce(case when jsonb_typeof(a->k)='object' then a->k end,'{}'::jsonb)
        ||(select jsonb_object_agg(e,coalesce((a->k->>e)::numeric,0)+n::numeric*f) from jsonb_each_text(v) y(e,n))
    end),'{}') from jsonb_each(x) w(k,v))||jsonb_build_object('afixos',f)
$$;
-- Mapa dos afixos (para desfazer-combate-v2.sql saber o que tirar).
create or replace function rp_pixel_private.afixos_mapa() returns jsonb language sql immutable set search_path to '' as $f$ select $afixos$${json}$afixos$::jsonb $f$;
-- Ao desfazer: tira as chaves (e elementos) que os afixos criaram e que ficaram em zero.
create or replace function rp_pixel_private.sem_zeros(a jsonb,x jsonb) returns jsonb language sql immutable set search_path to '' as $$
  select coalesce(jsonb_object_agg(k,v2),'{}') from (
    select k,case when jsonb_typeof(v)='object' and x ? k then (select coalesce(jsonb_object_agg(e,n),'{}') from jsonb_each(v) y(e,n)
        where not (n::text::numeric=0 and x->k ? e)) else v end v2
    from jsonb_each(a) z(k,v) where not (jsonb_typeof(v)='number' and v::text::numeric=0 and x ? k)) w
  where not (v2='{}'::jsonb and x ? k)
$$;
revoke all on function rp_pixel_private.somar_afixos(jsonb,jsonb,numeric),rp_pixel_private.afixos_mapa(),rp_pixel_private.sem_zeros(jsonb,jsonb) from public,anon,authenticated;
with m(id,x) as (select key,value from jsonb_each(rp_pixel_private.afixos_mapa()))
update rp_pixel_private.cat_itens i set atributos=rp_pixel_private.somar_afixos(i.atributos,m.x,1)
from m where i.base=m.id and i.eco_de is null and not i.atributos ? 'afixos';
with m(id,x) as (select key,value from jsonb_each(rp_pixel_private.afixos_mapa()))
update rp_pixel_private.cat_itens i set atributos=rp_pixel_private.somar_afixos(i.atributos,m.x,.25)
from m where i.eco_de=m.id and not i.atributos ? 'afixos';
`
fs.writeFileSync(path.join(__dirname,'afixos.sql'),sql)
const n=Object.keys(mapa).length,linhas=Object.values(mapa).reduce((s,a)=>s+Object.keys(a).length,0)
console.log('afixos.sql: '+n+' peças, '+linhas+' linhas a mais')
