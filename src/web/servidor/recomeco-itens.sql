-- RECOMEÇO DOS EQUIPAMENTOS (pedido do dono, 26/12/2026: "Atualmente o jogo é apenas um teste, a gnt pode tirar tudo de todo mundo e formula").
-- Tira arma, mão secundária, armadura, anel, colar, brinco e afins de todas as contas: do corpo, da mochila, do depósito e dos anúncios do mercado.
-- Ficam: nível, experiência, ouro, poções, materiais, jóias soltas, mochilas, pets, casa, Poeira, graus das habilidades e quests. Cada personagem volta
-- vestido com o equipamento inicial da classe dele (cat_herois.inicio). Peça que veio de quest também fica, na mochila: quest não se repete, e quem a
-- perdesse não teria como pegar outra.
-- Rode uma vez só, depois de classes-itens.sql, fora das salas de chefe e das rupturas, com o sim do dono. Antes de mexer, tudo é copiado para
-- rp_pixel_private.copia_antes_do_reset com o nome 'recomeco:<tabela>'. Volta: desfazer-recomeco-itens.sql (devolve só os equipamentos).
do $recomeco$
declare n int;
begin
  if exists(select from rp_pixel_private.copia_antes_do_reset where tabela like 'recomeco:%') then raise exception 'recomeco-itens: já foi feito'; end if;
  insert into rp_pixel_private.copia_antes_do_reset(tabela,linha) select 'recomeco:contas',jsonb_build_object('user_id',user_id,'data',data) from rp_pixel_private.world_accounts;
  insert into rp_pixel_private.copia_antes_do_reset(tabela,linha) select 'recomeco:poeira',to_jsonb(w) from rp_pixel_private.star_wallets w;
  insert into rp_pixel_private.copia_antes_do_reset(tabela,linha) select 'recomeco:deposito',to_jsonb(d) from rp_pixel_private.deposito d;
  insert into rp_pixel_private.copia_antes_do_reset(tabela,linha) select 'recomeco:mercado',to_jsonb(o) from rp_pixel_private.mercado o where o.vendido is null;
  update rp_pixel_private.world_accounts w set rev=rev+1,saved_at=now(),data=jsonb_set(w.data,'{characters}',(
    select jsonb_object_agg(c.key,(c.value-'locks')||jsonb_build_object(
      'equipment',coalesce((select jsonb_object_agg(i.slot,i.id) from rp_pixel_private.cat_herois h cross join lateral unnest(h.inicio) k join rp_pixel_private.cat_itens i on i.id=k where h.id=c.key and i.slot is not null and i.slot<>'bag'),'{}')
        ||case when c.value->'equipment'->>'bag' is null then '{}'::jsonb else jsonb_build_object('bag',c.value->'equipment'->'bag') end,
      'bag',coalesce((select jsonb_agg(e.value order by e.o) from jsonb_array_elements(case when jsonb_typeof(c.value->'bag')='array' then c.value->'bag' else '[]' end) with ordinality e(value,o)
        left join rp_pixel_private.cat_itens i on i.id=e.value#>>'{}' where i.slot is null or i.slot='bag' or i.fonte='quest'),'[]')
        ||coalesce((select jsonb_agg(q.value order by q.key) from jsonb_each(case when jsonb_typeof(c.value->'equipment')='object' then c.value->'equipment' else '{}' end) q
        join rp_pixel_private.cat_itens i on i.id=q.value#>>'{}' where i.fonte='quest'),'[]'),
      'starKeys','{"equipment":{},"bag":{}}'::jsonb,'joias','{}'::jsonb))
    from jsonb_each(w.data->'characters') c))
  where jsonb_typeof(w.data->'characters')='object' and w.data->'characters'<>'{}'::jsonb;
  get diagnostics n=row_count;
  update rp_pixel_private.star_wallets set marks='{}',active_tag=null,activated=null,revision=revision+1 where marks<>'{}'::jsonb or active_tag is not null;
  update rp_pixel_private.deposito d set mudou=now(),itens=(select coalesce(jsonb_agg(e.value order by e.o),'[]') from jsonb_array_elements(d.itens) with ordinality e(value,o)
      left join rp_pixel_private.cat_itens i on i.id=e.value->>0 where i.slot is null or i.slot='bag' or i.fonte='quest'),
    trancados=(select coalesce(jsonb_agg(e.value order by e.o),'[]') from jsonb_array_elements(d.trancados) with ordinality e(value,o)
      left join rp_pixel_private.cat_itens i on i.id=e.value->>0 where i.slot is null or i.slot='bag' or i.fonte='quest');
  delete from rp_pixel_private.mercado o using rp_pixel_private.cat_itens i where i.id=o.item and i.slot is not null and i.slot<>'bag' and i.fonte is distinct from 'quest' and o.vendido is null;
  update rp_pixel_private.combate set ficha_ate=now();
  raise notice 'recomeco-itens: % contas',n;
end $recomeco$;
