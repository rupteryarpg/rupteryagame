-- Volta de bau-premier.sql: o baú de um sorteio só. dungeon_bau fica palavra por palavra como estava em 26/12/2026 (saque-e-dungeon.sql,
-- bolsa-trancada.sql e pets.sql), e os dois trechos de dungeon_command e jogo_command também. O site novo funciona com este banco: mostra o baú na luz da
-- raridade da dungeon, com o prêmio de antes. Nenhuma conta, personagem ou item é alterado.
do $migration$
declare src text; nome text; f regprocedure;
begin
  foreach nome in array array['dungeon_command','jogo_command'] loop
    select p.oid::regprocedure into strict f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    src:=pg_get_functiondef(f);
    execute replace(replace(src,$t$,'dungeon',jsonb_build_object('raridade',to_jsonb(d)->'raridade','ouro',rp_pixel_private.bau_ouro(d.corrida))) /* bau-premier */;$t$,');'),
      $t$f||jsonb_build_object('dungeon',res->'dungeon') /* bau-premier */,$t$,'f,');
  end loop;
end $migration$;
CREATE OR REPLACE FUNCTION rp_pixel_private.dungeon_bau(INOUT c jsonb, ch text, f jsonb, p_nivel integer, p_mapa integer, OUT premio jsonb)
 RETURNS record
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare lv int:=(c->>'level')::int; espaco int:=(f->>'espacos')::int; ouro int:=round((60+p_nivel*14)*(.85+random()*.3)); cfg jsonb; grupo text[]; r numeric:=random(); limite int:=least(lv+3,p_nivel+15);
  itens jsonb:='[]'; perdidos jsonb:='[]'; no_depot jsonb:='[]'; ids text[]:='{}'; achado text; q text;
begin
  select t.id into achado from rp_pixel_private.cat_itens t
    where t.kit and t.base=t.id and t.fonte is null and t.slot<>'bag' and t.slot<>all(array(select jsonb_array_elements_text(s.valor->'fora') from rp_pixel_private.cat_config s where s.chave='saque')) /* saque-e-dungeon.sql */ and not t.premium and t.nivel<=limite
      and (t.classes is null or ch=any(t.classes)) and t.raridade<=case when r<.03 then 5 when r<.18 then 4 when r<.5 then 3 else 2 end
    order by t.raridade desc,(t.nivel>=limite-30) desc,random() limit 1;
  if achado is not null then ids:=ids||achado; end if;
  if p_nivel>=35 then
    select valor into cfg from rp_pixel_private.cat_config where chave='joias';r:=random();
    grupo:=array(select jsonb_array_elements_text(coalesce(cfg->'regioes'->(cfg->'areas'->>(select z.chave from rp_pixel_private.cat_areas z where z.id=p_mapa)),'[]')))
      ||case when r>=.04 and (cfg->>'universalAte')::int>=2 or r>=.25 then array(select jsonb_array_elements_text(cfg->'universal')) else '{}'::text[] end;
    if cardinality(grupo)>0 then ids:=ids||('joia-'||grupo[1+floor(random()*cardinality(grupo))::int]||'-'||case when r<.04 then 3 when r<.25 then 2 else 1 end); end if;
  else ids:=ids||array['ferro-ritual','ferro-ritual','ferro-ritual']; end if;
  foreach q in array ids loop
    if rp_pixel_private.cheia(c->'bag',q,espaco+3) then
      -- Peça valiosa: bolsa trancada (bolsa-trancada.sql); o resto, sobra_no_depot.
      if rp_pixel_private.sobra(q) then no_depot:=no_depot||to_jsonb(q); else perdidos:=perdidos||to_jsonb(q); end if;
    elsif q like 'joia-%' then c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(q));itens:=itens||to_jsonb(q);
    else c:=rp_pixel_private.guardar(c,q);itens:=itens||to_jsonb(q); end if;
  end loop;
  foreach q in array rp_pixel_private.pet_sorteio('bau',1+coalesce((f->'pet'->>'drop')::numeric,0)/100) loop
    c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(q));itens:=itens||to_jsonb(q);
  end loop;
  c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+ouro));
  premio:=jsonb_build_object('modo','bau','xp',0,'raw',0,'ouro',ouro,'niveis',0,'itens',itens,'perdidos',perdidos,'depot',no_depot,'troca',0,'serie',0,'partes',1);
end $function$;
drop function if exists rp_pixel_private.bau_ouro(uuid);
delete from rp_pixel_private.cat_config where chave='bau';
