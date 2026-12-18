-- Elementos no estilo Tibia e elites por nível.
--  1. forca: resistência vai de −100 (dano dobrado) a 100 (imune); antes era de −60 a 80.
--  2. fazer_ficha: Pyromancer (fire) e Clériga (holy) batem com o elemento da classe, qualquer que seja o cajado.
--  3. elite_grade: monstro abaixo do nível 10 não vira elite (as primeiras hunts só têm bichos comuns).
-- O reflexo de dano (ex.: morto-vivo devolve 300% do dano sombrio) é aplicado no jogo, na vida do próprio jogador (rpg-system.js).
-- Preserva as funções instaladas e troca só os trechos abaixo. Se um trecho não for encontrado, tudo é revertido.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.forca(jsonb,rp_pixel_private.cat_criaturas)'::regprocedure);
 if position('greatest(-100,least(100,' in src)=0 then
  antes:=src;src:=replace(src,'greatest(-60,least(80,','greatest(-100,least(100,');
  if src=antes then raise exception 'elementos: forca mudou'; end if;
  execute src;
 end if;
 src:=pg_get_functiondef('rp_pixel_private.fazer_ficha(uuid,text,jsonb)'::regprocedure);
 if position($a$h.tipo in ('fire','holy')$a$ in src)=0 then
  antes:=src;src:=replace(src,$a$'kind',coalesce(s.kind,h.tipo)$a$,$b$'kind',case when h.tipo in ('fire','holy') then h.tipo else coalesce(s.kind,h.tipo) end$b$);
  if src=antes then raise exception 'elementos: fazer_ficha mudou'; end if;
  execute src;
 end if;
end $migration$;

create or replace function rp_pixel_private.elite_grade(spawn_id int, gen int)
returns integer language sql stable strict set search_path='' as $$
  select case when exists(select 1 from rp_pixel_private.olimpo_spawns v join rp_pixel_private.cat_criaturas c on c.id=v.kind where v.i=spawn_id and c.nivel<10) then 0
    when n<20 then 4 when n<100 then 3 when n<300 then 2 when n<800 then 1 else 0 end
  from (select (pg_catalog.hashtextextended(spawn_id::text||'/'||gen::text,74297)&2147483647)%10000 n) s
$$;
revoke all on function rp_pixel_private.elite_grade(int,int) from public,anon,authenticated;
