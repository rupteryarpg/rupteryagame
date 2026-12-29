-- Volta de bau-cores.sql: dungeon_bau palavra por palavra como estava. `bauJoias` fica no herói e ninguém mais lê. Nenhum item some. Rodar de novo não muda
-- nada. Roda antes de desfazer-bau-premier.sql.
do $migracao$
declare src text; k int; pares text[][];
begin
  src:=pg_get_functiondef('rp_pixel_private.dungeon_bau(jsonb,text,jsonb,int,int)'::regprocedure);
  if position('bau-cores' in src)>0 then
    pares:=array[
      [$a$regiao text[]; tamanho int; ultimas jsonb:=case when jsonb_typeof(c->'bauJoias')='array' then c->'bauJoias' else '[]' end; /* bau-cores */$a$,$b$regiao text[]; tamanho int;$b$],
      [$a$coalesce((select cfg->'regioes'->coalesce(cfg->'areas'->>z.chave,cfg->'bau'->>z.chave) from rp_pixel_private.cat_areas z where z.id=p_mapa),'[]')$a$,$b$coalesce(cfg->'regioes'->(cfg->'areas'->>(select z.chave from rp_pixel_private.cat_areas z where z.id=p_mapa)),'[]')$b$],
      [$a$order by 'joia-'||x||'-'||tamanho=any(ids),ultimas ? x,random() limit 1;$a$,$b$order by 'joia-'||x||'-'||tamanho=any(ids),random() limit 1;$b$],
      [$a$    c:=c||jsonb_build_object('bauJoias',coalesce((select jsonb_agg(distinct split_part(z,'-',2)) from unnest(ids) z where z like 'joia-%'),ultimas));
  else ids:=ids||array['ferro-ritual','ferro-ritual','ferro-ritual']; end if;$a$,$b$  else ids:=ids||array['ferro-ritual','ferro-ritual','ferro-ritual']; end if;$b$]];
    for k in 1..array_length(pares,1) loop
      if length(src)-length(replace(src,pares[k][1],''))<>length(pares[k][1]) then raise exception 'desfazer bau-cores: o trecho % de dungeon_bau mudou',k; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
end $migracao$;
update rp_pixel_private.cat_config set valor=valor-'bau' where chave='joias';
