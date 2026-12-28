-- Volta de mecanicas-pesadelos.sql: os três chefes de pesadelo lutam como antes, sem timão, tonel nem guincho. Nenhuma conta, personagem ou item é alterado.
-- Aplique ANTES de qualquer outra volta de script da ruptura. O site novo sem este script no banco só não mostra a mecânica.
do $do$
declare nome text; src text; par text[]; pares text[];
begin
  foreach nome in array array['ruptura_tica','ruptura_resumo'] loop
    select pg_get_functiondef(p.oid) into strict src from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    pares:=case nome
-- [trocas]
     when 'ruptura_tica' then array[
      [$t$
  e:=rp_pixel_private.ruptura_mecanica(g,d.mapa,e,p_vaga,t); /* mecanicas-pesadelos */
  if e is distinct from d.evento then$t$,$t$
  if e is distinct from d.evento then$t$]]
     when 'ruptura_resumo' then array[
      [$t$jsonb_build_object('mec',d.evento->'mec' /* mecanicas-pesadelos */,'ev',$t$,$t$jsonb_build_object('ev',$t$]]
-- [/trocas]
    end;
    foreach par slice 1 in array pares loop
      if position(par[1] in src)=0 then continue; end if;
      src:=replace(src,par[1],par[2]);
    end loop;
    execute src;
  end loop;
end $do$;
update rp_pixel_private.cat_config set valor=valor-'mecanicas' where chave='rupturas';
update rp_pixel_private.dungeons set evento=evento-'mec' where evento ? 'mec';
drop function if exists rp_pixel_private.ruptura_mecanica(jsonb,int,jsonb,int,timestamptz);
