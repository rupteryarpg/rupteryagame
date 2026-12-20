-- Nível de poder com as jóias e inspeção com o boneco.
--  1. poder(f): ataque × 8 × (1 + elementos% + físico%) × (1 + velocidade%) × (1 + roubo de vida%) + defesa × 4 + def. mágica × 3
--     + vida + mana × 0,5 + crítico × 6 + resistências das jóias × 10, tudo × poder (estrelas e impacto). Igual a Armory.poderDe.
--  2. guilda_command('inspecionar') devolve também as jóias das peças vestidas (para o boneco da ficha do jogador).
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
create or replace function rp_pixel_private.poder(f jsonb) returns int language sql immutable set search_path to '' as $$
  select round((
    (f->>'atk')::numeric*8
      *(1+(coalesce((select sum(value::numeric) from jsonb_each_text(case when jsonb_typeof(f->'elementos')='object' then f->'elementos' else '{}' end)),0)
          +coalesce((f->>'fisico')::numeric,0))/100)
      *(1+coalesce((f->'joias'->>'velocidade')::numeric,0)/100)*(1+coalesce((f->>'roubo')::numeric,0)/100)
    +(f->>'def')::numeric*4+(f->>'mdef')::numeric*3+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
    +coalesce((f->>'crit')::numeric,0)*6
    +coalesce((select sum(value::numeric) from jsonb_each_text(case when jsonb_typeof(f->'resist')='object' then f->'resist' else '{}' end)),0)*10
  )*coalesce((f->>'poder')::numeric,1))::int
$$;
revoke all on function rp_pixel_private.poder(jsonb) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.guilda_command(text,jsonb)'::regprocedure);
 if position($q$'joias',(select$q$ in src)=0 then
  antes:=src;src:=replace(src,$a$'marcas',coalesce(c->'starKeys'->'equipment','{}'),$a$,$b$'marcas',coalesce(c->'starKeys'->'equipment','{}'),
      'joias',(select coalesce(jsonb_object_agg(j.key,j.value),'{}') from jsonb_each(case when jsonb_typeof(c->'joias')='object' then c->'joias' else '{}' end) j
        where j.key in (select e.value from jsonb_each_text(case when jsonb_typeof(c->'starKeys'->'equipment')='object' then c->'starKeys'->'equipment' else '{}' end) e)),$b$);
  if src=antes then raise exception 'poder: inspeção mudou'; end if;
  execute src;
 end if;
end $migration$;
