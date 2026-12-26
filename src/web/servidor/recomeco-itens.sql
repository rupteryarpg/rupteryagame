-- RECOMEÇO DOS EQUIPAMENTOS (pedido do dono, 26/12/2026: "Atualmente o jogo é apenas um teste, a gnt pode tirar tudo de todo mundo e formula").
-- Tira arma, mão secundária, armadura, anel, colar, brinco e afins de todas as contas: do corpo, da mochila, do depósito e dos anúncios do mercado.
-- Ficam: nível, experiência, ouro, poções, materiais, jóias soltas, mochilas, pets, casa, Poeira, graus das habilidades e quests. Cada personagem volta
-- vestido com o equipamento inicial da classe dele (cat_herois.inicio). Peça que veio de quest também fica, na mochila: quest não se repete, e quem a
-- perdesse não teria como pegar outra. Linhas próprias, grau, encantamento, jóia encaixada e trava das peças que ficam vão junto com elas.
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
    select jsonb_object_agg(c.key,c.value||jsonb_build_object(
      'equipment',coalesce((select jsonb_object_agg(i.slot,i.id) from rp_pixel_private.cat_herois h cross join lateral unnest(h.inicio) k join rp_pixel_private.cat_itens i on i.id=k where h.id=c.key and i.slot is not null and i.slot<>'bag'),'{}')
        ||case when x.eq->>'bag' is null then '{}'::jsonb else jsonb_build_object('bag',x.eq->'bag') end,
      'bag',coalesce(f.bag,'[]'),
      -- O que é de cada peça que fica (linhas próprias, jóia encaixada, trava) vai junto, na posição nova dela na mochila.
      'starKeys',jsonb_build_object('equipment',case when x.me->>'bag' is null then '{}'::jsonb else jsonb_build_object('bag',x.me->'bag') end,'bag',coalesce(f.marcas,'{}')),
      'joias',(select coalesce(jsonb_object_agg(j.key,j.value),'{}') from jsonb_each(case when jsonb_typeof(c.value->'joias')='object' then c.value->'joias' else '{}' end) j where j.key=x.me->>'bag' or j.key=any(f.chaves)))
      ||case when jsonb_typeof(c.value->'locks')='object' then jsonb_build_object('locks',(select coalesce(jsonb_object_agg(j.key,j.value),'{}') from jsonb_each(c.value->'locks') j where j.key like '#%' or j.key=x.me->>'bag' or j.key=any(f.chaves))) else '{}' end)
    from jsonb_each(w.data->'characters') c
    cross join lateral (select case when jsonb_typeof(c.value->'equipment')='object' then c.value->'equipment' else '{}' end eq,
      case when jsonb_typeof(c.value->'starKeys'->'equipment')='object' then c.value->'starKeys'->'equipment' else '{}' end me) x
    cross join lateral (select jsonb_agg(z.v order by z.n) bag,jsonb_object_agg((z.n-1)::text,z.m) filter(where z.m is not null) marcas,coalesce(array_agg(z.m) filter(where z.m is not null),'{}') chaves
      from (select y.v,y.m,row_number() over(order by y.t,y.o,y.s) n from (
        select 1 t,e.o,'' s,e.value v,c.value->'starKeys'->'bag'->>((e.o-1)::text) m from jsonb_array_elements(case when jsonb_typeof(c.value->'bag')='array' then c.value->'bag' else '[]' end) with ordinality e(value,o)
        union all select 2,0,q.key,q.value,x.me->>q.key from jsonb_each(x.eq) q where q.key<>'bag') y
        left join rp_pixel_private.cat_itens i on i.id=y.v#>>'{}' where i.fonte='quest' or y.t=1 and (i.slot is null or i.slot='bag')) z) f))
  where jsonb_typeof(w.data->'characters')='object' and w.data->'characters'<>'{}'::jsonb;
  get diagnostics n=row_count;
  update rp_pixel_private.star_wallets w set marks=(select coalesce(jsonb_object_agg(m.key,m.value),'{}') from jsonb_each(w.marks) m where m.key=any(k.chaves)),
    active_tag=case when w.active_tag=any(k.chaves) then w.active_tag end,activated=case when w.active_tag=any(k.chaves) then w.activated end,revision=revision+1
  from (select o.owner_id,o.hero,array(select e.value from rp_pixel_private.world_accounts a cross join lateral jsonb_each_text(coalesce(a.data->'characters'->o.hero->'starKeys'->'bag','{}')||coalesce(a.data->'characters'->o.hero->'starKeys'->'equipment','{}')) e where a.user_id=o.owner_id) chaves from rp_pixel_private.star_wallets o) k
  where k.owner_id=w.owner_id and k.hero=w.hero and (w.marks<>'{}'::jsonb or w.active_tag is not null);
  update rp_pixel_private.deposito d set mudou=now(),itens=(select coalesce(jsonb_agg(e.value order by e.o),'[]') from jsonb_array_elements(d.itens) with ordinality e(value,o)
      left join rp_pixel_private.cat_itens i on i.id=e.value->>0 where i.slot is null or i.slot='bag' or i.fonte='quest'),
    trancados=(select coalesce(jsonb_agg(e.value order by e.o),'[]') from jsonb_array_elements(d.trancados) with ordinality e(value,o)
      left join rp_pixel_private.cat_itens i on i.id=e.value->>0 where i.slot is null or i.slot='bag' or i.fonte='quest');
  delete from rp_pixel_private.mercado o using rp_pixel_private.cat_itens i where i.id=o.item and i.slot is not null and i.slot<>'bag' and i.fonte is distinct from 'quest' and o.vendido is null;
  update rp_pixel_private.combate set ficha_ate=now();
  raise notice 'recomeco-itens: % contas',n;
end $recomeco$;
