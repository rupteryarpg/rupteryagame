-- Uma tentativa de DG de hunt por jogador e janela. O comando já trava a linha do jogador.
-- A porta de teste (janela negativa), as quests e as rupturas têm fluxos próprios.
do $dg$
declare
  voltar constant boolean := false;
  par text[]; fn text; texto text; alterado text;
begin
  foreach par slice 1 in array array[
    ['dungeon_command',$antes$    if e.janela is null or t<e.abre or t>=e.fecha then return '{"erro":"fechada"}'; end if;$antes$,$depois$    if e.janela is null or t<e.abre or t>=e.fecha then return '{"erro":"fechada"}'; end if;
    -- dg-tentativa.sql. A visita é registrada apenas depois de uma entrada válida.
    if e.janela is not null and exists(select from rp_pixel_private.dungeon_visitas usada
      where usada.user_id=me and usada.janela=e.janela and usada.mapa between 1 and 20)
    then return '{"erro":"ja_foi"}'; end if;$depois$],
    ['dungeon_estado',$antes$  select * into e from rp_pixel_private.dungeon_entrada(area,t);$antes$,$depois$  select * into e from rp_pixel_private.dungeon_entrada(area,t);
  -- dg-tentativa.sql. A visita é registrada apenas depois de uma entrada válida.
  if e.janela is not null and exists(select from rp_pixel_private.dungeon_visitas usada
    where usada.user_id=me and usada.janela=e.janela and usada.mapa between 1 and 20)
  then return '{}'; end if;$depois$]
  ] loop
    fn:=par[1];
    select pg_get_functiondef(p.oid) into strict texto from pg_proc p
      where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=fn;
    if position(par[3] in texto)>0 then
      if not voltar then continue; end if;
      alterado:=replace(texto,par[3],par[2]);
    else
      if position('dg-tentativa.sql' in texto)>0 or array_length(string_to_array(texto,par[2]),1) is distinct from 2 then
        raise exception 'Trecho divergente em %',fn;
      end if;
      if voltar then continue; end if;
      alterado:=replace(texto,par[2],par[3]);
    end if;
    execute alterado;
  end loop;
end $dg$;
