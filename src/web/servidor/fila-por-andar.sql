-- Fila por andar (revisão de 24/12/2026): mais jogadores ao mesmo tempo no mesmo banco. Nenhuma regra do jogo muda.
-- Antes, todo `sync` do jogo inteiro passava por uma trava só: quem caçava no Bosque esperava quem caçava em Vorgath.
--  1. O `sync` passa a esperar só quem está no MESMO andar (o de onde sai e o de onde chega). As ações que mexem em mais de um andar ou em
--     outros jogadores (entrar, sair, PvP, party, guilda, dungeon) continuam esperando todos, como antes: elas pedem a trava inteira e o
--     `sync` pede a mesma trava de forma compartilhada. Na casa (andar 0, sem monstros) o `sync` não espera ninguém.
--  2. elite_grade, dungeon_entrada e olimpo_safe dão o mesmo resultado, mas em plpgsql: o banco guarda o plano em vez de refazer a cada
--     chamada. O grau de elite é calculado para cada monstro de cada resposta, dezenas de vezes por pedido.
-- Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-fila-por-andar.sql.
-- Aplicar com pouca gente jogando: enquanto troca as funções, os pedidos esperam.
begin;
create or replace function rp_pixel_private.elite_grade(spawn_id integer,gen integer) returns integer language plpgsql stable strict set search_path to '' as $$
declare n int;
begin
  if spawn_id between 20000 and 21199 then return case when spawn_id%100=75 then 4 else least(3,1+(spawn_id%100)/25) end; end if;
  if exists(select from rp_pixel_private.olimpo_spawns v join rp_pixel_private.cat_criaturas c on c.id=v.kind where v.i=spawn_id and c.nivel<10) then return 0; end if;
  n:=(pg_catalog.hashtextextended(spawn_id::text||'/'||gen::text,74297)&2147483647)%10000;
  return case when n<20 then 4 when n<100 then 3 when n<300 then 2 when n<800 then 1 else 0 end;
end $$;

create or replace function rp_pixel_private.olimpo_safe(px double precision,py double precision) returns boolean language plpgsql immutable strict set search_path to '' as $$
begin return py<2048; end $$;

create or replace function rp_pixel_private.dungeon_entrada(p_mapa integer,t timestamp with time zone)
 returns table(janela bigint,faixa integer,coluna integer,abre timestamp with time zone,fecha timestamp with time zone) language plpgsql stable set search_path to '' as $$
declare v jsonb; z jsonb; jan int; dura int; n bigint; r bigint; ini timestamptz;
begin
  select g.valor into v from rp_pixel_private.cat_config g where g.chave='dungeons';
  z:=v->'mapas'->p_mapa::text;
  if z is null then return; end if;
  jan:=(v->>'janelaMin')::int*60;dura:=(v->>'abertaMin')::int*60;
  n:=floor(extract(epoch from t)/jan)::bigint;
  r:=(pg_catalog.hashtextextended(p_mapa::text||'/'||n::text,51807)&2147483647)::bigint;
  if not coalesce((r/16)%100<(v->>'chance')::int,false) then return; end if;
  ini:=to_timestamp(n*jan+(r/128)%(jan-dura+1));
  return query select n,1+(r%2)::int,(z->'vaos'->(r%2)::int->>((r/2)%jsonb_array_length(z->'vaos'->(r%2)::int))::int)::int,ini,to_timestamp(n*jan+(r/128)%(jan-dura+1)+dura);
end $$;

do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('fila-por-andar.sql' in src)=0 then
    antes:=src;src:=replace(src,$a$  if op in('join','sync','leave','team','hit','respawn','dungeon') then perform pg_advisory_xact_lock(89263452); end if;$a$,$b$  -- sync: compartilha a trava geral e trava só o andar de onde sai e o de onde chega, sempre do menor para o maior (fila-por-andar.sql).
  if op='sync' then
    perform pg_advisory_xact_lock_shared(89263452);
    select greatest(0,least(99,floor(coalesce(pl.y,0)/2048)))::int into n from (select me id) eu left join rp_pixel_private.players pl on pl.user_id=eu.id;
    golpe:=case when jsonb_typeof(payload->'y')='number' then greatest(0,least(99,floor((payload->>'y')::numeric/2048)))::int else n end;
    -- O andar 0 (a casa) não tem monstro nem saque: cada um só mexe na própria linha, então ninguém espera ninguém.
    if least(n,golpe)>0 then perform pg_advisory_xact_lock(892634,least(n,golpe)); end if;
    if n<>golpe then perform pg_advisory_xact_lock(892634,greatest(n,golpe)); end if;
  elsif op in('join','leave','team','hit','respawn','dungeon') then perform pg_advisory_xact_lock(89263452); end if;$b$);
    if src=antes then raise exception 'fila-por-andar: a trava de jogo_command mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('fila-por-andar.sql' in src)=0 then
    antes:=src;src:=replace(src,$a$ perform pg_advisory_xact_lock(89263452);$a$,$b$ if op is distinct from 'sync' then perform pg_advisory_xact_lock(89263452); end if; -- a do sync vem de jogo_command (fila-por-andar.sql)$b$);
    if src=antes then raise exception 'fila-por-andar: a trava de world_command mudou'; end if;
    execute src;
  end if;
end $migration$;
commit;
