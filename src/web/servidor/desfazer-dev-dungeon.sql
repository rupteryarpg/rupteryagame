-- Volta de dev-dungeon.sql: sai a dungeon de teste do menu DEV. As de teste ainda abertas fecham; as entradas sorteadas não são tocadas.
-- O site novo com o banco assim continua funcionando, só o botão do menu Dev deixa de abrir.
update rp_pixel_private.dungeons set fecha=least(fecha,clock_timestamp()) where janela<0 and mapa<100;
create or replace function rp_pixel_private.dungeon_mundo(p_mapa int,p_janela bigint) returns int language sql stable set search_path='' as $$
  select case when h.r%100<(c.valor->'visita'->>'chance')::int then ((h.r/128)%jsonb_array_length(c.valor->'visita'->'mundos'))::int end
    from rp_pixel_private.cat_config c cross join (select (pg_catalog.hashtextextended(p_mapa::text||'/mundo/'||p_janela::text,51807)&2147483647)::bigint r) h
    where c.chave='dungeons' and c.valor ? 'visita' and p_janela is not null
$$;
create or replace function rp_pixel_private.dungeon_visita(p_vaga int) returns jsonb language sql stable set search_path='' as $$
  select coalesce((select jsonb_build_object('w',x.o-1) from rp_pixel_private.olimpo_spawns s join rp_pixel_private.cat_config c on c.chave='dungeons'
    cross join lateral jsonb_array_elements(c.valor->'visita'->'mundos') with ordinality x(v,o) where s.i=20075+p_vaga*100 and x.v->>'premier'=s.kind),'{}')
$$;
do $migration$
declare src text; nome text; troca text[][]; k int; f regprocedure;
begin
  foreach nome in array array['jogo_command','dungeon_command','dungeon_estado','lugar_de','seguir_lider'] loop
    select p.oid::regprocedure into f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    if f is null then continue; end if;
    src:=pg_get_functiondef(f);
    if position('dev-dungeon' in src)=0 then continue; end if;
    troca:=case nome
-- [trocas]
     when 'jogo_command' then array[
      [$t$ where pl.user_id=any(quem) on conflict do nothing;$t$,$t$ where pl.user_id=any(quem) and not rp_pixel_private.dungeon_de_teste(mob.i) /* dev-dungeon */ on conflict do nothing;$t$]]
     when 'dungeon_command' then array[
      [E'\n  if payload->>''acao''=''entrar'' then',E'\n  if payload->>''acao''=''testar'' or payload ? ''teste'' then return rp_pixel_private.dungeon_teste(me,ch,payload); end if; -- dev-dungeon.sql\n  if payload->>''acao''=''entrar'' then']]
     when 'dungeon_estado' then array[
      [E'\n  select * into e from rp_pixel_private.dungeon_entrada(area,t);',E'\n  if rp_pixel_private.dungeon_teste_porta(me,area,t) is not null then return jsonb_build_object(''dg'',rp_pixel_private.dungeon_teste_porta(me,area,t)); end if; -- dev-dungeon.sql\n  select * into e from rp_pixel_private.dungeon_entrada(area,t);']]
     when 'lugar_de' then array[
      [$t$'teste',coalesce(d.evento ? 'teste',false));$t$,$t$'teste',coalesce(d.evento ? 'teste',false))||case when d.janela<0 and d.mapa<100 then rp_pixel_private.dungeon_visita(d.vaga) else '{}' end; -- dev-dungeon.sql$t$]]
     when 'seguir_lider' then array[
      [E'\n    if tipo=''dungeon'' then\n      select * into e from rp_pixel_private.dungeon_entrada(d.mapa,t);',E'\n    if tipo=''dungeon'' and d.janela<0 then -- dev-dungeon.sql: a de teste, pela entrada que o menu DEV abriu
      update rp_pixel_private.players p set x=d.saida_x,y=d.saida_y,hunt_pvp=p.hunt_pvp and floor(p.y/2048)=floor(d.saida_y/2048),
        team=case when floor(p.y/2048)=floor(d.saida_y/2048) then p.team else ''none'' end where p.user_id=me;
      r:=rp_pixel_private.dungeon_command(me,ch,jsonb_build_object(''acao'',''entrar'',''teste'',true,''v'',d.vaga));
    elsif tipo=''dungeon'' then\n      select * into e from rp_pixel_private.dungeon_entrada(d.mapa,t);']]
    end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][2]),1) is distinct from 2 then raise exception 'desfazer-dev-dungeon: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][2],troca[k][1]);
    end loop;
    execute src;
  end loop;
end $migration$;
drop function if exists rp_pixel_private.dungeon_teste(uuid,text,jsonb);
drop function if exists rp_pixel_private.dungeon_teste_porta(uuid,int,timestamptz);
drop function if exists rp_pixel_private.dungeon_de_teste(int);
