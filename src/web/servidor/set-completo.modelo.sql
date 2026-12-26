-- Efeito do conjunto completo e Rúpnica coringa (26/12/2026). Pedidos do dono: "podia também criar passivas diferentes para sets diferentes nao precisava ser
-- só dano [...] o set de mago por exemplo equipando todo o set poderia da mais dano magico regen de mana ou um um escudo"; "os itens rupnicos eles podem ter
-- passivas completa sem depender de set de bonus e ainda aservir para ocmpletar o set de bonus [...] item coringa"; "pode colocar passiva penetração magica".
-- Gerado por servidor/gerar-passivas.cjs a partir de passivas.json: não editar à mão.
--  1. cat_config 'passivas': a tabela inteira, agora com `cheios` (quantas peças cada conjunto de classe pede, quanto vale no Poder e o que muda na conta do
--     servidor), `coringa` e a Rúpnica no máximo com uma peça. 'passivas_pecas' não muda.
--  2. passiva_ficha: diz qual conjunto está inteiro (`cheio`), conta a Rúpnica como mais uma peça do conjunto da classe e soma em `pen` a defesa mágica ignorada.
--  3. passiva_golpe: a passiva do sangramento (só Rúpnica) fica fora do teto da soma.
--  4. registrar_usos: soma a mana por segundo (`fonte`). No mapa PvP não vale, como o resto dos efeitos do conjunto.
-- Vida, escudo e esquiva ficam no jogo de cada um, como os dos pets e das armaduras (a vida contra monstro não passa pelo servidor).
-- Roda depois de passiva-do-set.sql (e de novo se ele rodar de novo). Rodar de novo não muda nada. Nenhuma conta ou item é alterado. Volta: desfazer-set-completo.sql.
-- Desligar todas as passivas: update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{rank}','9') where chave='passivas';
begin;
update rp_pixel_private.cat_config set valor='[[PASSIVAS]]' where chave='passivas';
-- De qual passiva é cada peça vestida: a do chefe que a solta (o Eco dele também) ou a do conjunto. Acende com uma peça da raridade `rank` ou melhor.
create or replace function rp_pixel_private.passiva_ficha(f jsonb,c jsonb) returns jsonb language plpgsql stable set search_path to '' as $f$
declare cf jsonb; pe jsonb; r record; v numeric; dano numeric:=0; fora numeric:=0; pas jsonb:='{}'; gol jsonb:='[]'; g jsonb; ch text; mais int; pen numeric:=0;
begin
  if f is null then return null; end if;
  f:=f-'passivas'-'passiva'-'golpes'-'teto'-'cheio';
  if jsonb_typeof(c->'equipment') is distinct from 'object' or c->'equipment'='{}' then return f; end if;
  select valor into cf from rp_pixel_private.cat_config where chave='passivas';
  select valor into pe from rp_pixel_private.cat_config where chave='passivas_pecas';
  -- Peça Rúpnica: conta como mais uma do conjunto da classe.
  mais:=(exists(select from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value where i.slot is not null and i.fonte=cf->>'coringa'))::int;
  for r in select z.k,count(*)::int n,max(z.raridade) maior from (
      select case when i.fonte ~ '^(w_|eco-|d_)' and cf->'grupos' ? regexp_replace(i.fonte,'^(w_|eco-|d_)','')
          then coalesce(cf->'grupos'->regexp_replace(i.fonte,'^(w_|eco-|d_)','')->'troca'->>i.base,regexp_replace(i.fonte,'^(w_|eco-|d_)','')) else pe->>i.base end k,i.raridade
      from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value where i.slot is not null) z where z.k is not null group by 1 order by 1 loop
    if r.maior<(cf->>'rank')::int then continue; end if;
    g:=cf->'grupos'->r.k; v:=(g->'v'->>(least(jsonb_array_length(g->'v'),r.n+case when g ? 'classe' then mais else 0 end)-1))::numeric; pas:=pas||jsonb_build_object(r.k,v);
    if g->>'tipo' in('cura','sangra','fura') then fora:=fora+v*(g->>'media')::numeric; else dano:=dano+v*(g->>'media')::numeric; end if;
    if g->>'tipo'='fura' then pen:=pen+v; elsif g->>'tipo'<>'cura' then gol:=gol||jsonb_build_array((g-'v'-'media'-'classe'-'troca')||jsonb_build_object('k',r.k,'v',v)); end if;
  end loop;
  if pas='{}' then return f; end if;
  -- Conjunto inteiro do mesmo nome: `fonte` vira mana por segundo aqui, porque a ficha já sabe a mana máxima.
  select z.k into ch from (select substring(i.base from '^(?:arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(.+)$') k,i.base from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value where i.slot is not null) z
    where cf->'cheios' ? z.k group by z.k having count(distinct z.base)+mais>=(cf->'cheios'->z.k->>'n')::int limit 1;
  if ch is not null then g:=cf->'cheios'->ch; fora:=fora+(g->>'media')::numeric; pen:=pen+coalesce((g->>'fura')::numeric,0);
    f:=f||jsonb_build_object('cheio',jsonb_build_object('k',ch)||case when g ? 'fonte' then jsonb_build_object('fonte',round((f->>'mp')::numeric*(g->>'fonte')::numeric/100,3)) else '{}' end); end if;
  if pen>0 then f:=f||jsonb_build_object('pen',coalesce((f->>'pen')::numeric,0)+pen); end if;
  return f||jsonb_build_object('passivas',pas,'passiva',round(least((cf->>'teto')::numeric,dano)+fora,2),'teto',cf->'teto','golpes',gol);
end $f$;
[[GOLPE]]
do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure); a text:=[[DE]]; b text:=[[PARA]];
begin
  if position('set-completo' in src)=0 then
    if (length(src)-length(replace(src,a,'')))<>length(a) then raise exception 'set-completo: registrar_usos mudou'; end if;
    execute replace(src,a,b);
  end if;
end $migration$;
-- As fichas em uso são refeitas no próximo pedido de cada jogador.
update rp_pixel_private.combate set ficha_ate=now();
commit;
