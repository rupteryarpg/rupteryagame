-- Efeito do conjunto completo (26/12/2026). Pedido do dono: "podia também criar passivas diferentes para sets diferentes nao precisava ser só dano [...]
-- o set de mago por exemplo equipando todo o set poderia da mais dano magico regen de mana ou um um escudo".
-- Gerado por servidor/gerar-passivas.cjs a partir de passivas.json (`cheios`): não editar à mão.
--  1. cat_config 'passivas' ganha `cheios`: quantas peças cada conjunto de classe pede, quanto vale no Poder e, em dois deles, o que muda na mana.
--  2. passiva_ficha diz na ficha qual conjunto está inteiro (`cheio`).
--  3. registrar_usos soma a mana por segundo (`fonte`) e tira do custo (`poupa`). No mapa PvP não vale, como o resto do efeito.
-- Vida, escudo e esquiva ficam no jogo de cada um, como os dos pets e das armaduras (a vida contra monstro não passa pelo servidor).
-- Roda depois de passiva-do-set.sql (e de novo se ele rodar de novo). Rodar de novo não muda nada. Nenhuma conta ou item é alterado. Volta: desfazer-set-completo.sql.
-- Desligar só estes efeitos: update rp_pixel_private.cat_config set valor=valor-'cheios' where chave='passivas'; (o jogo segue mostrando; o efeito local sai com a volta do site)
begin;
update rp_pixel_private.cat_config set valor=valor||jsonb_build_object('cheios','{"guarda-real-de-eldravya":{"n":9,"media":3},"campeao-de-eldravya":{"n":9,"media":5},"jarl-de-skaldheim":{"n":9,"media":3},"trovao-de-skaldheim":{"n":9,"media":5},"mestre-ferreiro-de-thrundar":{"n":8,"media":3},"forja-viva-de-thrundar":{"n":8,"media":5},"mestre-de-ryukuzan":{"n":9,"media":3},"dragao-de-ryukuzan":{"n":9,"media":5},"luar-de-sylvaren":{"n":9,"media":3},"crepusculo-de-sylvaren":{"n":9,"media":5},"magistrado-de-arka":{"n":9,"media":3,"fonte":0.5},"arquimago-de-arka":{"n":9,"media":5},"incendiario-de-arka":{"n":9,"media":3,"poupa":20},"senhor-das-cinzas":{"n":9,"media":5},"sacerdotisa-de-kadesh-ael":{"n":9,"media":3},"anjo-hazael":{"n":9,"media":5}}'::jsonb) where chave='passivas';
-- De qual passiva é cada peça vestida: a do chefe que a solta (o Eco dele também) ou a do conjunto. Acende com uma peça da raridade `rank` ou melhor.
create or replace function rp_pixel_private.passiva_ficha(f jsonb,c jsonb) returns jsonb language plpgsql stable set search_path to '' as $f$
declare cf jsonb; pe jsonb; r record; v numeric; dano numeric:=0; cura numeric:=0; pas jsonb:='{}'; gol jsonb:='[]'; g jsonb; ch text;
begin
  if f is null then return null; end if;
  f:=f-'passivas'-'passiva'-'golpes'-'teto'-'cheio';
  if jsonb_typeof(c->'equipment') is distinct from 'object' or c->'equipment'='{}' then return f; end if;
  select valor into cf from rp_pixel_private.cat_config where chave='passivas';
  select valor into pe from rp_pixel_private.cat_config where chave='passivas_pecas';
  for r in select z.k,count(*)::int n,max(z.raridade) maior from (
      select case when i.fonte ~ '^(w_|eco-|d_)' and cf->'grupos' ? regexp_replace(i.fonte,'^(w_|eco-|d_)','') then regexp_replace(i.fonte,'^(w_|eco-|d_)','') else pe->>i.base end k,i.raridade
      from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value where i.slot is not null) z where z.k is not null group by 1 order by 1 loop
    if r.maior<(cf->>'rank')::int then continue; end if;
    g:=cf->'grupos'->r.k; v:=(g->'v'->>(least(jsonb_array_length(g->'v'),r.n)-1))::numeric; pas:=pas||jsonb_build_object(r.k,v);
    if g->>'tipo'='cura' then cura:=cura+v*(g->>'media')::numeric; else dano:=dano+v*(g->>'media')::numeric; gol:=gol||jsonb_build_array((g-'v'-'media')||jsonb_build_object('k',r.k,'v',v)); end if;
  end loop;
  if pas='{}' then return f; end if;
  -- Conjunto inteiro do mesmo nome: `fonte` vira mana por segundo aqui, porque a ficha já sabe a mana máxima.
  select z.k into ch from (select substring(i.base from '^(?:arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(.+)$') k,i.base from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value where i.slot is not null) z
    where cf->'cheios' ? z.k group by z.k having count(distinct z.base)>=(cf->'cheios'->z.k->>'n')::int limit 1;
  if ch is not null then g:=cf->'cheios'->ch; cura:=cura+(g->>'media')::numeric;
    f:=f||jsonb_build_object('cheio',jsonb_build_object('k',ch)||(g-'n'-'media'-'fonte')||case when g ? 'fonte' then jsonb_build_object('fonte',round((f->>'mp')::numeric*(g->>'fonte')::numeric/100,3)) else '{}' end); end if;
  return f||jsonb_build_object('passivas',pas,'passiva',round(least((cf->>'teto')::numeric,dano)+cura,2),'teto',cf->'teto','golpes',gol);
end $f$;
do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure); t text[];
begin
  if position('set-completo' in src)=0 then
    foreach t slice 1 in array array[
      [$t$mp numeric; maximo numeric:=(f->>'mp')::numeric;$t$,$t$mp numeric; maximo numeric:=(f->>'mp')::numeric; cheio jsonb:=f->'cheio';$t$],
      [$t$  mp:=least(maximo,coalesce((st->>'mp')::numeric,maximo)+greatest(0,least(30,passou))*(f->>'regen')::numeric);$t$,$t$  if cheio is not null and coalesce((select pl.hunt_pvp from rp_pixel_private.players pl where pl.user_id=auth.uid()),false) then cheio:=null; end if; -- set-completo
  mp:=least(maximo,coalesce((st->>'mp')::numeric,maximo)+greatest(0,least(30,passou))*((f->>'regen')::numeric+coalesce((cheio->>'fonte')::numeric,0)));$t$],
      [$t$when 'f' then .05 else 0 end) else 0 end;$t$,$t$when 'f' then .05 else 0 end) else 0 end;
    if cheio->'poupa' is not null then custo:=round(custo*(1-(cheio->>'poupa')::numeric/100)); end if;$t$]
    ] loop
      if (length(src)-length(replace(src,t[1],'')))<>length(t[1]) then raise exception 'set-completo: registrar_usos mudou em %',t[1]; end if;
      src:=replace(src,t[1],t[2]);
    end loop;
    execute src;
  end if;
end $migration$;
-- As fichas em uso são refeitas no próximo pedido de cada jogador.
update rp_pixel_private.combate set ficha_ate=now();
commit;
