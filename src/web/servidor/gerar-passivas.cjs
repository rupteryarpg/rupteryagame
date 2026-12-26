// Gera servidor/passiva-do-set.sql e a volta a partir de passivas.json e do modelo. Uso: node servidor/gerar-passivas.cjs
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
 return {ida,volta,pecas}
}
if(require.main===module){const r=gera();fs.writeFileSync(path.join(__dirname,'passiva-do-set.sql'),r.ida);fs.writeFileSync(path.join(__dirname,'desfazer-passiva-do-set.sql'),r.volta);console.log('passiva-do-set.sql ·',Object.keys(r.pecas).length,'peças de conjunto ·',(r.ida.length/1024|0)+' kB')}
module.exports={gera}
