-- XP DO 55 AO 100 (pedido do dono, 26/12/2026: "aumentar gradualmente a experiência necessária para subir de nível, começando com 5% a mais no level 55 e
-- chegando a 25% a mais próximo do 100").
--  · Do 55 ao 100, cada nível pede 5% a 25% a mais, subindo em linha reta: 1,05 no 55, 1,25 no 100.
--  · Do 101 ao 111 o custo fica parado no do nível 100 (606.500) até a conta antiga alcançar: um nível nunca custa menos que o anterior. Do 112 em diante é
--    a conta de sempre.
--  · Ninguém perde nível. Quem está entre o 55 e o 111 tem a XP guardada da barra multiplicada pelo mesmo tanto, então a barra fica na mesma porcentagem.
-- O cliente usa a mesma conta (game.js → needXP). A morte continua a tirar 10% (2% com bênção) do que o nível pede. Roda uma vez só: quando a curva já é a
-- nova, não mexe em ninguém. Volta: desfazer-xp-55-a-100.sql.
do $migration$
declare n int:=0; velha boolean:=rp_pixel_private.proximo_nivel(100)=485200;
begin
  if not velha and rp_pixel_private.proximo_nivel(100)<>606500 then raise exception 'xp-55-a-100: a curva de XP mudou'; end if;
  if velha then
    update rp_pixel_private.world_accounts w set rev=rev+1,data=jsonb_set(w.data,'{characters}',(select jsonb_object_agg(c.key,case
        when jsonb_typeof(c.value)='object' and (c.value->>'level')::int between 55 and 111 and (c.value->>'xp')::numeric>0
        then jsonb_set(c.value,'{xp}',to_jsonb(floor((c.value->>'xp')::numeric*q.nova/q.velha)::bigint)) else c.value end)
      from jsonb_each(w.data->'characters') c left join lateral (select b.velha,case when b.l<=100 then (b.velha*(945+4*(b.l-55))+450)/900 else 606500 end nova
        from (select l,50*l*l-150*l+200 velha from (select (c.value->>'level')::bigint l where jsonb_typeof(c.value)='object') z) b) q on true))
      where jsonb_typeof(w.data->'characters')='object' and exists(select from jsonb_each(w.data->'characters') e where jsonb_typeof(e.value)='object' and (e.value->>'level')::int between 55 and 111);
    get diagnostics n=row_count;
  end if;
  create or replace function rp_pixel_private.proximo_nivel(nivel int) returns int language sql immutable set search_path to '' as $$
    select case when nivel between 55 and 100 then ((50::bigint*nivel*nivel-150*nivel+200)*(945+4*(nivel-55))+450)/900 when nivel between 101 and 111 then 606500 else 50::bigint*nivel*nivel-150*nivel+200 end::int $$;
  -- XP total desde o nível 1 (a soma de proximo_nivel): a conta fechada de sempre e, por cima, o que o 55 ao 111 pede a mais.
  create or replace function rp_pixel_private.casa_xp_total(p_nivel int,p_xp bigint) returns bigint language sql immutable set search_path to '' as $$
    select (50*(n*(n+1)*(2*n+1)/6)-150*(n*(n+1)/2)+200*n+coalesce(p_xp,0)+case when n<55 then 0 else (select sum(rp_pixel_private.proximo_nivel(g)-(50*g*g-150*g+200)) from generate_series(55,least(n,111)::int) g) end)::bigint
    from (select greatest(0,coalesce(p_nivel,1)-1)::bigint n) q $$;
  raise notice 'xp-55-a-100: % contas com herói do 55 ao 111',n;
end $migration$;
