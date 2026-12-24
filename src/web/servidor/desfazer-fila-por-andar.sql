-- Volta de fila-por-andar.sql: a trava única para o jogo inteiro e as três funções como eram. Não mexe em contas, itens nem monstros.
begin;
CREATE OR REPLACE FUNCTION rp_pixel_private.elite_grade(spawn_id integer, gen integer)
 RETURNS integer
 LANGUAGE sql
 STABLE STRICT
 SET search_path TO ''
AS $$
  select case when spawn_id between 20000 and 21199 then case when spawn_id%100=75 then 4 else least(3,1+(spawn_id%100)/25) end
    when exists(select 1 from rp_pixel_private.olimpo_spawns v join rp_pixel_private.cat_criaturas c on c.id=v.kind where v.i=spawn_id and c.nivel<10) then 0
    when n<20 then 4 when n<100 then 3 when n<300 then 2 when n<800 then 1 else 0 end
  from (select (pg_catalog.hashtextextended(spawn_id::text||'/'||gen::text,74297)&2147483647)%10000 n) s
$$;

CREATE OR REPLACE FUNCTION rp_pixel_private.olimpo_safe(px double precision, py double precision)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE STRICT
 SET search_path TO ''
AS $$ select py<2048 $$;

CREATE OR REPLACE FUNCTION rp_pixel_private.dungeon_entrada(p_mapa integer, t timestamp with time zone)
 RETURNS TABLE(janela bigint, faixa integer, coluna integer, abre timestamp with time zone, fecha timestamp with time zone)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $$
  with g as (select valor v from rp_pixel_private.cat_config where chave='dungeons'),
   m as (select v->'mapas'->p_mapa::text z,(v->>'janelaMin')::int*60 jan,(v->>'abertaMin')::int*60 dura,(v->>'chance')::int chance from g),
   j as (select m.*,floor(extract(epoch from t)/jan)::bigint n from m where z is not null),
   h as (select j.*,(pg_catalog.hashtextextended(p_mapa::text||'/'||n::text,51807)&2147483647)::bigint r from j)
  select n,1+(r%2)::int,(z->'vaos'->(r%2)::int->>((r/2)%jsonb_array_length(z->'vaos'->(r%2)::int))::int)::int,
    to_timestamp(n*jan+(r/128)%(jan-dura+1)),to_timestamp(n*jan+(r/128)%(jan-dura+1)+dura)
  from h where (r/16)%100<chance
$$;

do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('fila-por-andar.sql' in src)>0 then
    antes:=src;src:=replace(src,$b$  -- sync: compartilha a trava geral e trava só o andar de onde sai e o de onde chega, sempre do menor para o maior (fila-por-andar.sql).
  if op='sync' then
    perform pg_advisory_xact_lock_shared(89263452);
    select greatest(0,least(99,floor(coalesce(pl.y,0)/2048)))::int into n from (select me id) eu left join rp_pixel_private.players pl on pl.user_id=eu.id;
    golpe:=case when jsonb_typeof(payload->'y')='number' then greatest(0,least(99,floor((payload->>'y')::numeric/2048)))::int else n end;
    -- O andar 0 (a casa) não tem monstro nem saque: cada um só mexe na própria linha, então ninguém espera ninguém.
    if least(n,golpe)>0 then perform pg_advisory_xact_lock(892634,least(n,golpe)); end if;
    if n<>golpe then perform pg_advisory_xact_lock(892634,greatest(n,golpe)); end if;
  elsif op in('join','leave','team','hit','respawn','dungeon') then perform pg_advisory_xact_lock(89263452); end if;$b$,$a$  if op in('join','sync','leave','team','hit','respawn','dungeon') then perform pg_advisory_xact_lock(89263452); end if;$a$);
    if src=antes then raise exception 'desfazer-fila-por-andar: a trava de jogo_command mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('fila-por-andar.sql' in src)>0 then
    antes:=src;src:=replace(src,$b$ if op is distinct from 'sync' then perform pg_advisory_xact_lock(89263452); end if; -- a do sync vem de jogo_command (fila-por-andar.sql)$b$,$a$ perform pg_advisory_xact_lock(89263452);$a$);
    if src=antes then raise exception 'desfazer-fila-por-andar: a trava de world_command mudou'; end if;
    execute src;
  end if;
end $migration$;
commit;
