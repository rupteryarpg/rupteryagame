// pets-trinta.sql a partir do catálogo histórico congelado em teste/pets-antes-faixas.json: node servidor/gerar-pets.cjs. Os 30 pets da lista de 29/12/2026, na ordem da tabela.
'use strict'
const fs=require('node:fs'),path=require('node:path'),ler=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const C=JSON.parse(ler('teste/pets-antes-faixas.json')),ids=Object.keys(C.pets),novos=ids.slice(ids.indexOf('rato'))
function montar(){
 const cfg=JSON.stringify(Object.fromEntries(novos.map(k=>[k,C.pets[k]])),null,0).replaceAll('},"','},\n "')
 return ler('pets-trinta.modelo.sql').replace('/*PETS*/',()=>cfg).replace('/*ITENS*/',()=>novos.map(k=>` ('pet-${k}',${C.pets[k].rank},${C.venda[C.pets[k].rank]})`).join(',\n'))
}
// A volta: os mesmos trechos, ao contrário.
function desfazer(){
 const m=ler('pets-trinta.modelo.sql'),lista=m.slice(m.indexOf('array array[')+12,m.indexOf('] loop\n    if to_regprocedure'))
 return `-- Volta de pets-trinta.sql (gerado por gerar-pets.cjs): tira os 30 pets da tabela, os efeitos deles nas contas do servidor e a parte do pet no espólio.
-- Fica como está: os itens pet-<nome> em cat_itens e o que os personagens já têm (sem efeito; aplicar de novo devolve). Vai junto com a volta do site.
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{pets}',(valor->'pets')-array[${novos.map(k=>"'"+k+"'").join(',')}]) where chave='pets';
do $desfazer$
declare src text; t text[]; k int; trocas text[][]:=array[${lista}];
begin
  for k in reverse array_length(trocas,1)..1 loop
    t:=array[trocas[k][1],trocas[k][2],trocas[k][3]];
    if to_regprocedure(t[1]) is null then continue; end if;
    src:=pg_get_functiondef(t[1]::regprocedure);
    if position(t[3] in src)=0 then continue; end if;
    if array_length(string_to_array(src,t[3]),1) is distinct from 2 then raise exception 'desfazer-pets-trinta: trecho de % mudou: %',t[1],left(t[2],70); end if;
    execute replace(src,t[3],t[2]);
  end loop;
end $desfazer$;
drop function if exists rp_pixel_private.espolio_vale(jsonb,text,numeric);
`
}
if(require.main===module){fs.writeFileSync(path.join(__dirname,'pets-trinta.sql'),montar());fs.writeFileSync(path.join(__dirname,'desfazer-pets-trinta.sql'),desfazer());console.log('pets-trinta.sql e a volta ·',novos.length,'pets')}
module.exports={montar,desfazer,novos}
