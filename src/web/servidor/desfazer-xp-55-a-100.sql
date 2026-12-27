-- Volta de xp-55-a-100.sql: a curva de XP de antes, com a barra de cada herói do 55 ao 111 na mesma porcentagem. Ninguém muda de nível. Rodar de novo não muda nada.
do $migration$
begin
  if rp_pixel_private.proximo_nivel(100)=485200 then return; end if;
  update rp_pixel_private.world_accounts w set rev=rev+1,data=jsonb_set(w.data,'{characters}',(select jsonb_object_agg(c.key,case
      when jsonb_typeof(c.value)='object' and (c.value->>'level')::int between 55 and 111 and (c.value->>'xp')::numeric>0
      then jsonb_set(c.value,'{xp}',to_jsonb(least(50*q.l*q.l-150*q.l+199,ceil((c.value->>'xp')::numeric*(50*q.l*q.l-150*q.l+200)/rp_pixel_private.proximo_nivel(q.l::int))::bigint))) else c.value end)
    from jsonb_each(w.data->'characters') c left join lateral (select (c.value->>'level')::bigint l where jsonb_typeof(c.value)='object') q on true))
    where jsonb_typeof(w.data->'characters')='object' and exists(select from jsonb_each(w.data->'characters') e where jsonb_typeof(e.value)='object' and (e.value->>'level')::int between 55 and 111);
  create or replace function rp_pixel_private.proximo_nivel(nivel int) returns int language sql immutable set search_path to '' as $$ select 50*nivel*nivel-150*nivel+200 $$;
  create or replace function rp_pixel_private.casa_xp_total(p_nivel int,p_xp bigint) returns bigint language sql immutable set search_path to '' as $$
  select (50*(n*(n+1)*(2*n+1)/6)-150*(n*(n+1)/2)+200*n+coalesce(p_xp,0))::bigint from (select greatest(0,coalesce(p_nivel,1)-1)::bigint n) q $$;
end $migration$;
