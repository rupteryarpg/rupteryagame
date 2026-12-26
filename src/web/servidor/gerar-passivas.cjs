// Gera servidor/passiva-do-set.sql, servidor/set-completo.sql e as duas voltas a partir de passivas.json e do modelo. Uso: node servidor/gerar-passivas.cjs
'use strict'
const fs=require('node:fs'),path=require('node:path'),ler=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const C=JSON.parse(ler('../passivas.json')),{D,E}=require('../ferramentas/confere-donos.cjs')
const PADRAO='^(arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(%s)$'
function gera(){
 const grupos={},pecas={},sets=new Map(D.sets.map(s=>[s.id,s])),por=new Map(D.entries.map(i=>[i.id,i]))
 // O servidor só recebe o que a conta usa: sem nome, frase e lista de peças.
 for(const [k,g] of Object.entries({...C.chefes,...C.sets})){const {nome,faz,sinal,ids,pecas,...conta}=g;grupos[k]=conta}
 for(const [k,g] of Object.entries(C.sets)){
  for(const id of [...g.ids.flatMap(s=>{const c=sets.get(s);if(!c)throw Error('conjunto que não existe: '+s);return D.entries.filter(i=>i.setId===s&&i.slot).map(i=>i.id)}),...g.pecas||[]]){
   const i=por.get(id);if(!i||!i.slot)throw Error('peça que não existe: '+id);if(i.rank<C.rank)throw Error('peça abaixo do Lendário: '+id);if(pecas[id])throw Error('peça em dois conjuntos: '+id);pecas[id]=k}}
 const antes=ler('classes-itens.sql'),pega=(de,ate)=>{const a=antes.indexOf(de),b=antes.indexOf(ate,a);if(a<0||b<0)throw Error('classes-itens.sql mudou: '+de);return antes.slice(a,b)}
 const ida=ler('passiva-do-set.modelo.sql').replace('[[PASSIVAS]]',()=>JSON.stringify({versao:C.versao,rank:C.rank,teto:C.teto,grupos})).replace('[[PECAS]]',()=>Object.entries(C.sets).map(([k,g])=>{
  // Conjunto de classe: as nove peças têm o nome do espaço e o do conjunto, então vai só o nome dele. Os outros vão peça por peça.
  const todas=Object.keys(pecas).filter(id=>pecas[id]===k),nomes=g.ids.map(i=>i.slice(4)),re=new RegExp(PADRAO.replace('%s',nomes.join('|'))),classe=todas.every(id=>re.test(id))
  if(!classe&&todas.some(id=>re.test(id)))throw Error('conjunto misturado: '+k)
  return `(\'${k}\',\'${classe?PADRAO.replace('%s',nomes.join('|')):'^('+todas.join('|')+')$'}\')`}).join(',\n '))
 const volta=`-- Volta de passiva-do-set.sql: as passivas só nas peças de chefe, com a força de antes (classes-itens.sql). Gerado por servidor/gerar-passivas.cjs.
begin;
${pega("insert into rp_pixel_private.cat_config(chave,valor) values('passivas'",'-- Quanto o golpe cresce').trim()}
${pega('create or replace function rp_pixel_private.passiva_golpe','create or replace function rp_pixel_private.fazer_ficha').trim()}
revoke all on function rp_pixel_private.passiva_ficha(jsonb,jsonb),rp_pixel_private.passiva_golpe(jsonb,jsonb,text,text,numeric,numeric),rp_pixel_private.passiva_uso(jsonb,jsonb,numeric) from public,anon,authenticated;
do $migration$ begin execute replace(pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure),'rp_pixel_private.passiva_uso(st,f,k,agora)','rp_pixel_private.passiva_uso(st,f,agora)'); end $migration$;
drop function if exists rp_pixel_private.passiva_uso(jsonb,jsonb,text,numeric);
delete from rp_pixel_private.cat_config where chave='passivas_pecas';
update rp_pixel_private.combate set ficha_ate=now(),estado=estado-'pas';
commit;
`
 return {ida,volta,pecas,...completo(ida,sets)}
}
// set-completo.sql: a mesma passiva_ficha, com o conjunto inteiro, e as duas trocas da mana em registrar_usos.
const TROCAS=[
 ["mp numeric; maximo numeric:=(f->>'mp')::numeric;","mp numeric; maximo numeric:=(f->>'mp')::numeric; cheio jsonb:=f->'cheio';"],
 ["  mp:=least(maximo,coalesce((st->>'mp')::numeric,maximo)+greatest(0,least(30,passou))*(f->>'regen')::numeric);",
  "  if cheio is not null and coalesce((select pl.hunt_pvp from rp_pixel_private.players pl where pl.user_id=auth.uid()),false) then cheio:=null; end if; -- set-completo\n  mp:=least(maximo,coalesce((st->>'mp')::numeric,maximo)+greatest(0,least(30,passou))*((f->>'regen')::numeric+coalesce((cheio->>'fonte')::numeric,0)));"],
 ["when 'f' then .05 else 0 end) else 0 end;","when 'f' then .05 else 0 end) else 0 end;\n    if cheio->'poupa' is not null then custo:=round(custo*(1-(cheio->>'poupa')::numeric/100)); end if;"]]
function completo(ida,sets){
 const cheios={};for(const [id,g] of Object.entries(C.cheios)){const dono=Object.values(C.sets).find(s=>s.ids.includes(id));if(!dono||!sets.has(id))throw Error('conjunto completo sem dono: '+id)
  cheios[id.slice(4)]={n:dono.v.length,media:g.media,...(g.tipo==='fonte'?{fonte:g.v/g.volta}:g.tipo==='poupa'?{poupa:g.v}:{})}}
 const de=ida.indexOf('-- De qual passiva é cada peça'),ate=ida.indexOf('-- Quanto o golpe cresce');if(de<0||ate<0)throw Error('modelo mudou')
 const antes=ida.slice(de,ate).trim();let ficha=antes
 for(const [a,b] of [["gol jsonb:='[]'; g jsonb;","gol jsonb:='[]'; g jsonb; ch text;"],["f:=f-'passivas'-'passiva'-'golpes'-'teto';","f:=f-'passivas'-'passiva'-'golpes'-'teto'-'cheio';"],
  ["  return f||jsonb_build_object(","  -- Conjunto inteiro do mesmo nome: `fonte` vira mana por segundo aqui, porque a ficha já sabe a mana máxima.\n  select z.k into ch from (select substring(i.base from '^(?:arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(.+)$') k,i.base from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value where i.slot is not null) z\n    where cf->'cheios' ? z.k group by z.k having count(distinct z.base)>=(cf->'cheios'->z.k->>'n')::int limit 1;\n  if ch is not null then g:=cf->'cheios'->ch; cura:=cura+(g->>'media')::numeric;\n    f:=f||jsonb_build_object('cheio',jsonb_build_object('k',ch)||(g-'n'-'media'-'fonte')||case when g ? 'fonte' then jsonb_build_object('fonte',round((f->>'mp')::numeric*(g->>'fonte')::numeric/100,3)) else '{}' end); end if;\n  return f||jsonb_build_object("]]){if(ficha.split(a).length!==2)throw Error('passiva_ficha mudou: '+a);ficha=ficha.replace(a,()=>b)}
 const q=x=>'$t$'+x+'$t$',par=T=>T.map(([a,b])=>`      [${q(a)},${q(b)}]`).join(',\n')
 const cheia=ler('set-completo.modelo.sql').replace('[[CHEIOS]]',()=>JSON.stringify(cheios)).replace('[[FICHA]]',()=>ficha).replace('[[TROCAS]]',()=>par(TROCAS))
 const cheiaVolta=`-- Volta de set-completo.sql: o conjunto inteiro deixa de ter efeito próprio no servidor; as passivas por peça ficam. Gerado por servidor/gerar-passivas.cjs.
begin;
update rp_pixel_private.cat_config set valor=valor-'cheios' where chave='passivas';
${antes}
do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure); t text[];
begin
  if position('set-completo' in src)>0 then
    foreach t slice 1 in array array[
${par(TROCAS.map(([a,b])=>[b,a]))}
    ] loop
      if (length(src)-length(replace(src,t[1],'')))<>length(t[1]) then raise exception 'desfazer-set-completo: registrar_usos mudou em %',t[1]; end if;
      src:=replace(src,t[1],t[2]);
    end loop;
    execute src;
  end if;
end $migration$;
update rp_pixel_private.combate set ficha_ate=now();
commit;
`
 return {cheia,cheiaVolta,cheios}
}
if(require.main===module){const r=gera();fs.writeFileSync(path.join(__dirname,'passiva-do-set.sql'),r.ida);fs.writeFileSync(path.join(__dirname,'desfazer-passiva-do-set.sql'),r.volta);fs.writeFileSync(path.join(__dirname,'set-completo.sql'),r.cheia);fs.writeFileSync(path.join(__dirname,'desfazer-set-completo.sql'),r.cheiaVolta);console.log('passiva-do-set.sql ·',Object.keys(r.pecas).length,'peças de conjunto ·',(r.ida.length/1024|0)+' kB')}
module.exports={gera}
