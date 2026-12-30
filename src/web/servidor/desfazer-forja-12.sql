-- Volta a forja ao +10 (30/12/2026): a conta de 4% por grau, a chance antiga (100% até o +4; 85% no +5, menos 10 por grau) e os afixos
-- sem reforço. Desfaz forja-12.sql e pode rodar de novo. As linhas ~11 e ~12 FICAM no catálogo: a peça que já chegou lá continua com
-- o dono, com o mesmo grau, valendo +44% ou +48% na conta antiga; só não dá para forjar outra. Nenhuma conta, marca, energia, joia ou
-- encantamento é tocado. Volte o site junto, para um que já conheça o +11 e o +12 (de 0789115 em diante): um site mais antigo não
-- sabe desenhar essas peças.
begin;
with base as (
 select i.*,x.k from rp_pixel_private.cat_itens i
 cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality a(k,n)
  where coalesce((i.atributos->>k)::numeric,0)<>0 order by n limit 1) x
 where i.base=i.id and i.kit and i.slot is not null and not i.premium and not i.eco and i.forja is not null
), antigo as (
 select i.id||'~'||g id,g,i.atributos||jsonb_build_object(i.k,(i.atributos->>i.k)::numeric
  +greatest(g*case when i.k in('hp','mp') then 5 else 1 end,floor((i.atributos->>i.k)::numeric*.04*g+.5))) atributos
 from base i cross join generate_series(4,12) g
)
update rp_pixel_private.cat_itens d set atributos=a.atributos,
 forja=case when a.g>=10 then null else d.forja end,forja_custo=case when a.g>=10 then null else d.forja_custo end
from antigo a where d.id=a.id and (d.atributos is distinct from a.atributos or a.g>=10 and d.forja is not null);

do $mig$
declare
 src text:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
 inicio text:='  -- forja-12: usa o grau confirmado'; fim text:=$q$  if a is null or jo is null or jsonb_typeof(jo)<>'object' then$q$;
 de int:=position(inicio in src); ate int:=position(fim in src);
 novo text:=$q$falhou:=grau>=4 and coalesce((jo->>'e')::int,0)<100
       and random()*100 >= (rp_pixel_private.forja_curva()->'chance'->>grau)::int;$q$;
 antigo text:=$q$falhou:=grau>=5 and coalesce((jo->>'e')::int,0)<100 and random()>=(85-10*(grau-5))/100.0;$q$;
 brilho text:=$q$else v||jsonb_build_object('forja12',coalesce((
      select (wa.data->'characters'->(v->>'class_id')->'equipment'->>'weapon') like '%~12'
      from rp_pixel_private.world_accounts wa where wa.user_id=(v->>'id')::uuid),false))
      end /* rupturas.sql: quem a tela já conhece$q$;
begin
 if de>0 then
  if ate<=de then raise exception 'forja-12: trecho incompleto em atributos_peca'; end if;
  execute substr(src,1,de-1)||substr(src,ate);
 end if;
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('rp_pixel_private.forja_curva()' in src)>0 then
  if array_length(string_to_array(src,novo),1)<>2 then raise exception 'forja-12: confira a chance em jogo_command'; end if;
  src:=replace(src,novo,antigo);
 end if;
 if position('''forja12''' in src)>0 then
  if array_length(string_to_array(src,brilho),1)<>2 then raise exception 'forja-12: confira a aparência dos aliados'; end if;
  src:=replace(src,brilho,'else v end /* rupturas.sql: quem a tela já conhece');
 end if;
 execute src;
end $mig$;
drop function if exists rp_pixel_private.forja_afixos(jsonb,int);
drop function if exists rp_pixel_private.forja_curva();
commit;
