-- Volta de recomeco-itens.sql: devolve o equipamento, a mochila, as marcas, o depósito e os anúncios como estavam na cópia. Nível, ouro e experiência
-- ganhos depois continuam. O que a pessoa juntou depois do recomeço na mochila e no depósito sai, porque volta o que havia antes. A cópia não é apagada:
-- muda de nome para 'desfeito:<tabela>'.
do $volta$
begin
  if not exists(select from rp_pixel_private.copia_antes_do_reset where tabela='recomeco:contas') then raise exception 'desfazer-recomeco-itens: não há cópia'; end if;
  update rp_pixel_private.world_accounts w set rev=rev+1,saved_at=now(),data=jsonb_set(w.data,'{characters}',(
    select jsonb_object_agg(c.key,case when v.x is null then c.value else (c.value-'locks'-'starKeys'-'joias')||jsonb_strip_nulls(jsonb_build_object('equipment',v.x->'equipment','bag',v.x->'bag','starKeys',v.x->'starKeys','joias',v.x->'joias','locks',v.x->'locks')) end)
    from jsonb_each(w.data->'characters') c left join lateral (select r.linha->'data'->'characters'->c.key x) v on true))
  from rp_pixel_private.copia_antes_do_reset r
  where r.tabela='recomeco:contas' and r.linha->>'user_id'=w.user_id::text and jsonb_typeof(w.data->'characters')='object' and w.data->'characters'<>'{}'::jsonb;
  update rp_pixel_private.star_wallets w set marks=r.linha->'marks',active_tag=r.linha->>'active_tag',activated=(r.linha->>'activated')::timestamptz,revision=w.revision+1
  from rp_pixel_private.copia_antes_do_reset r where r.tabela='recomeco:poeira' and r.linha->>'owner_id'=w.owner_id::text and r.linha->>'hero'=w.hero;
  update rp_pixel_private.deposito d set itens=r.linha->'itens',trancados=r.linha->'trancados',mudou=now()
  from rp_pixel_private.copia_antes_do_reset r where r.tabela='recomeco:deposito' and r.linha->>'user_id'=d.user_id::text;
  insert into rp_pixel_private.mercado overriding system value select (jsonb_populate_record(null::rp_pixel_private.mercado,r.linha)).* from rp_pixel_private.copia_antes_do_reset r where r.tabela='recomeco:mercado' on conflict(id) do nothing;
  update rp_pixel_private.combate set ficha_ate=now();
  update rp_pixel_private.copia_antes_do_reset set tabela='desfeito:'||split_part(tabela,':',2) where tabela like 'recomeco:%';
end $volta$;
