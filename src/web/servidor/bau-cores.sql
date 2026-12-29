-- AS CORES DAS JÓIAS DO BAÚ DO PREMIER (pedido do dono, 29/12/2026: "todo bau de dg da um joia sombria da enseadas ?" e, das duas mudanças abaixo, "Sim
-- quero sim").
--  1. O Campanário Partido passa a ter cores. As duas entradas dele (Altheon e Morvane) não estavam em `areas`: a jóia saía sempre Prismática, e a Grande,
--     nenhuma. cat_config 'joias' → `bau` (joias.json) diz a região delas: Altheon, Céus; Morvane, Descida. Só o baú lê isso: as caçadas ficam iguais.
--  2. O baú não dá a cor que veio no último baú do mesmo herói, enquanto houver outra. As cores do último ficam no herói (`bauJoias`). Num baú com mais
--     sorteios do que cores novas, as do último voltam a valer. Tamanho, quantidade e todo o resto do baú não mudam.
-- Não mexe em conta, herói nem item. Rode depois de xp-do-55.sql, e de novo se um script recriar dungeon_bau ou o cat_config 'joias'. Rodar de novo não muda
-- nada. Se um trecho não bater, nada é aplicado. Volta: desfazer-bau-cores.sql. Teste: teste/bau-cores.cjs.
do $migracao$
declare src text; k int; pares text[][];
begin
  src:=pg_get_functiondef('rp_pixel_private.dungeon_bau(jsonb,text,jsonb,int,int)'::regprocedure);
  if position('bau-cores' in src)=0 then
    pares:=array[
      [$a$regiao text[]; tamanho int;$a$,$b$regiao text[]; tamanho int; ultimas jsonb:=case when jsonb_typeof(c->'bauJoias')='array' then c->'bauJoias' else '[]' end; /* bau-cores */$b$],
      [$a$coalesce(cfg->'regioes'->(cfg->'areas'->>(select z.chave from rp_pixel_private.cat_areas z where z.id=p_mapa)),'[]')$a$,$b$coalesce((select cfg->'regioes'->coalesce(cfg->'areas'->>z.chave,cfg->'bau'->>z.chave) from rp_pixel_private.cat_areas z where z.id=p_mapa),'[]')$b$],
      [$a$order by 'joia-'||x||'-'||tamanho=any(ids),random() limit 1;$a$,$b$order by 'joia-'||x||'-'||tamanho=any(ids),ultimas ? x,random() limit 1;$b$],
      [$a$  else ids:=ids||array['ferro-ritual','ferro-ritual','ferro-ritual']; end if;$a$,$b$    c:=c||jsonb_build_object('bauJoias',coalesce((select jsonb_agg(distinct split_part(z,'-',2)) from unnest(ids) z where z like 'joia-%'),ultimas));
  else ids:=ids||array['ferro-ritual','ferro-ritual','ferro-ritual']; end if;$b$]];
    for k in 1..array_length(pares,1) loop
      if length(src)-length(replace(src,pares[k][1],''))<>length(pares[k][1]) then raise exception 'bau-cores: o trecho % de dungeon_bau mudou',k; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
end $migracao$;
update rp_pixel_private.cat_config set valor=valor||'{"bau":{"olimpo":"ceus","legacy":"descida"}}' where chave='joias';
