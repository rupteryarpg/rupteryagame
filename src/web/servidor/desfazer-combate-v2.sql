-- Desfaz combate-v2.sql e afixos.sql: volta a ficha, o golpe, o Poder, o PvP e os atributos dos itens como eram antes (22/12/2026).
-- Não mexe em contas, personagens nem mochilas. Rodar de novo não muda nada.
do $migration$
declare src text; antes text;
begin
 -- Itens: tira os afixos (e os zeros que sobrarem) de toda peça com a marca.
 if to_regprocedure('rp_pixel_private.somar_afixos(jsonb,jsonb,numeric)') is not null then
  with m(id,x) as (select key,value from jsonb_each(rp_pixel_private.afixos_mapa()))
  update rp_pixel_private.cat_itens i set atributos=rp_pixel_private.sem_zeros(rp_pixel_private.somar_afixos(i.atributos,m.x,-1)-'afixos',m.x)
  from m where i.base=m.id and i.eco_de is null and i.atributos ? 'afixos';
  with m(id,x) as (select key,value from jsonb_each(rp_pixel_private.afixos_mapa()))
  update rp_pixel_private.cat_itens i set atributos=rp_pixel_private.sem_zeros(rp_pixel_private.somar_afixos(i.atributos,m.x,-.25)-'afixos',m.x)
  from m where i.eco_de=m.id and i.atributos ? 'afixos';
 end if;
 -- Ficha
 if to_regprocedure('rp_pixel_private.ficha_v1(uuid,text,jsonb)') is not null then
  drop function rp_pixel_private.fazer_ficha(uuid,text,jsonb);
  alter function rp_pixel_private.ficha_v1(uuid,text,jsonb) rename to fazer_ficha;
  revoke all on function rp_pixel_private.fazer_ficha(uuid,text,jsonb) from public,anon,authenticated;
 end if;
 -- Golpe
 src:=pg_get_functiondef('rp_pixel_private.forca(jsonb,rp_pixel_private.cat_criaturas)'::regprocedure);
 if position($a$f->>'pen'$a$ in src)>0 then
  src:=replace(src,$a$then m.def else m.mdef*(1-least(90,coalesce((f->>'pen')::numeric,0))/100) end$a$,$b$then m.def else m.mdef end$b$);
  execute src;
 end if;
 -- PvP
 src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
 if position('papel_de(a.class_id)' in src)>0 then
  src:=replace(src,$a$dmg:=case rp_pixel_private.papel_de(a.class_id) when 'tanque' then 13 when 'magico' then 19 when 'suporte' then 13 else 18 end;$a$,
   $b$dmg:=case a.class_id when 'hammer' then 22 when 'sam' then 18 when 'lance' then 17 when 'arch' then 14 when 'cent' then 12 when 'pal' then 14 else 16 end;$b$);
  src:=replace(src,$a$dmg:=greatest(1,dmg-case rp_pixel_private.papel_de(b.class_id) when 'tanque' then 4 when 'suporte' then 2 when 'magico' then 0 else 1 end);$a$,
   $b$dmg:=greatest(1,dmg-case b.class_id when 'cent' then 4 when 'pal' then 3 else 1 end);$b$);
  execute src;
 end if;
end $migration$;
-- Poder como era (poder-e-inspecao.sql).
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
