-- Bolsa trancada (pedido do dono, 24/12/2026): "loot valioso fica em uma pouch que fica trancada, exemplo item épico pra cima ele vai para lá
-- caso o cara não tenha espaço na mochila; para ele tirar o item de lá ele vai ter que pagar pelo menos 30 mil ouro por item, a não ser que
-- seja premium, aí fica de graça".
--  1. Com a mochila cheia, peça de vestir Épica, Lendária ou Mítica que cai (monstro, Elite, chefe, Eco e baú da dungeon) vai para a bolsa
--     trancada da conta. Antes, a de chefe e a do baú iam para o depot, e a comum da caçada nem caía. Material, selo e jóia continuam indo
--     para o depot, sem custo; peça abaixo de Épico continua sem cair com a mochila cheia.
--  2. Tirar custa 30.000 de ouro por item, em qualquer lugar, e é de graça com Premium em dia (deposito.premium_ate).
--     Jogar fora não custa nada. A bolsa guarda até 100 peças; cheia, a peça que cair se perde, e o jogo avisa.
--  3. A peça vai e volta inteira (linhas, encaixes e marca). Cada movimento entra no livro-razão.
-- Os números ficam em cat_config 'trancada' {raridade, preco, espacos}: mudar ali vale na hora, sem mexer em código.
--   deposito.trancados: [[item, marca ou null, 1, {j: jóias e linhas} ou null], …], na ordem em que caíram
-- Entra depois de depot.sql e revisao-geral.sql. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada.
-- Nenhuma conta, personagem ou item é alterado. Volta: desfazer-bolsa-trancada.sql.
alter table rp_pixel_private.deposito add column if not exists trancados jsonb not null default '[]';
insert into rp_pixel_private.cat_config(chave,valor) values('trancada','{"raridade":3,"preco":30000,"espacos":100}') on conflict(chave) do nothing;

-- Um item que não coube na mochila: peça de vestir valiosa vai para a bolsa trancada; o resto, para o depot (sobra_no_depot, de
-- revisao-geral.sql). Falso quando não cabe em lugar nenhum.
create or replace function rp_pixel_private.sobra(p_item text) returns boolean language plpgsql set search_path to '' as $$
declare me uuid:=auth.uid(); i rp_pixel_private.cat_itens%rowtype; tr jsonb; x jsonb; marca text;
begin
  select * into i from rp_pixel_private.cat_itens where id=p_item;
  select s.valor into tr from rp_pixel_private.cat_config s where s.chave='trancada';
  if i.slot is null or tr is null or i.raridade<(tr->>'raridade')::int then return rp_pixel_private.sobra_no_depot(p_item); end if;
  if me is null then return false; end if;
  insert into rp_pixel_private.deposito(user_id) values(me) on conflict(user_id) do nothing;
  perform 1 from rp_pixel_private.deposito where user_id=me for update;
  -- A peça ganha marca, encaixes e linhas como as que caem na mochila.
  x:=rp_pixel_private.guardar('{"bag":[]}',i.id); marca:=x->'starKeys'->'bag'->>'0';
  update rp_pixel_private.deposito set trancados=trancados||jsonb_build_array(jsonb_build_array(i.id,marca,1,case when marca is not null then jsonb_build_object('j',x->'joias'->marca) end)),mudou=clock_timestamp()
    where user_id=me and jsonb_array_length(trancados)<(tr->>'espacos')::int;
  return found;
end $$;

-- Abre, tira ou joga fora. Recebe a ficha (c) e a mochila aberta (b) e devolve as duas como ficaram, ou o erro.
create or replace function rp_pixel_private.trancada_mexe(me uuid,op text,payload jsonb,c jsonb,b jsonb,espaco int) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare d rp_pixel_private.deposito%rowtype; i rp_pixel_private.cat_itens%rowtype; tr jsonb; premium boolean; preco bigint; n int; x jsonb; marca text; feito boolean:=false;
begin
  insert into rp_pixel_private.deposito(user_id) values(me) on conflict(user_id) do nothing;
  select * into d from rp_pixel_private.deposito where user_id=me for update;
  select s.valor into tr from rp_pixel_private.cat_config s where s.chave='trancada';
  premium:=coalesce(d.premium_ate>clock_timestamp(),false); preco:=case when premium then 0 else (tr->>'preco')::bigint end;
  if op<>'trancada_abrir' then
    -- `posicao` na bolsa trancada, conferida com `item` e `marca`: se a lista mudou, nada acontece.
    n:=case when payload->>'posicao' ~ '^[0-9]{1,4}$' then (payload->>'posicao')::int end; x:=d.trancados->n; marca:=x->>1;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    if n is null or i.id is null or i.id is distinct from payload->>'item' or marca is distinct from nullif(payload->>'marca','') then return '{"erro":"mudou"}'; end if;
    if op='trancada_tirar' then
      if (c->>'gold')::bigint<preco then return '{"erro":"sem_ouro"}'; end if;
      if rp_pixel_private.cheia(rp_pixel_private.ids(b->'bolsa'),i.id,espaco) then return '{"erro":"cheia"}'; end if;
      b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(i.id,marca)));
      if x->3 ? 'j' then c:=c||jsonb_build_object('joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')||jsonb_build_object(marca,x->3->'j')); end if;
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-preco);
    end if;
    d.trancados:=d.trancados-n; feito:=true;
    update rp_pixel_private.deposito set trancados=d.trancados,mudou=clock_timestamp() where user_id=me;
  end if;
  return jsonb_build_object('c',c,'b',b,'detalhe',jsonb_strip_nulls(jsonb_build_object('item',i.id,'marca',marca,'custo',case when feito and op='trancada_tirar' then preco end))
    ||jsonb_build_object('trancados',d.trancados,'tirar',(tr->>'preco')::bigint,'limite',(tr->>'espacos')::int,'premium',premium));
end $$;
revoke all on function rp_pixel_private.sobra(text),rp_pixel_private.trancada_mexe(uuid,text,jsonb,jsonb,jsonb,int) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
  -- Saque comum da caçada e do chefe: com a mochila cheia, a peça valiosa também cai, e vai para a bolsa trancada.
  src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
  if position('bolsa-trancada.sql' in src)=0 then
    antes:=src;src:=replace(src,'rp_pixel_private.sobra_no_depot(','rp_pixel_private.sobra(');
    if src=antes then raise exception 'bolsa-trancada: sobra do prêmio mudou'; end if;
    antes:=src;src:=replace(src,$a$    if rp_pixel_private.ocupa(c->'bag')<espaco and random()<(case when m.chefe then$a$,$b$    if random()<(case when m.chefe then$b$);
    if src=antes then raise exception 'bolsa-trancada: saque comum mudou'; end if;
    antes:=src;src:=replace(src,$a$      if found then c:=rp_pixel_private.guardar(c,achado);itens:=itens||to_jsonb(achado); end if;
    end if;
  end if;$a$,$b$      if found and rp_pixel_private.ocupa(c->'bag')<espaco then c:=rp_pixel_private.guardar(c,achado);itens:=itens||to_jsonb(achado);
      -- Mochila cheia: só a peça valiosa cai, na bolsa trancada (bolsa-trancada.sql; o que não é valioso vai por sobra_no_depot). O resto não cai.
      elsif found and exists(select from rp_pixel_private.cat_itens t where t.id=achado and t.raridade>=(select (s.valor->>'raridade')::int from rp_pixel_private.cat_config s where s.chave='trancada')) then
        if rp_pixel_private.sobra(achado) then no_depot:=no_depot||to_jsonb(achado); else perdidos:=perdidos||to_jsonb(achado); end if;
      end if;
    end if;
  end if;$b$);
    if src=antes then raise exception 'bolsa-trancada: entrega do saque mudou'; end if;
    execute src;
  end if;

  src:=pg_get_functiondef('rp_pixel_private.dungeon_bau(jsonb,text,jsonb,integer,integer)'::regprocedure);
  if position('bolsa-trancada.sql' in src)=0 then
    antes:=src;src:=replace(src,$a$      if rp_pixel_private.sobra_no_depot(q) then$a$,$b$      -- Peça valiosa: bolsa trancada (bolsa-trancada.sql); o resto, sobra_no_depot.
      if rp_pixel_private.sobra(q) then$b$);
    if src=antes then raise exception 'bolsa-trancada: baú mudou'; end if;
    execute src;
  end if;

  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('trancada_mexe' in src)=0 then
    antes:=src;src:=replace(src,$a$  elsif op='pet_adotar' then$a$,$b$  elsif op in('trancada_abrir','trancada_tirar','trancada_descartar') then
    -- Bolsa trancada da conta (bolsa-trancada.sql).
    x:=rp_pixel_private.trancada_mexe(me,op,payload,c,b,(f->>'espacos')::int); erro:=x->>'erro';
    if erro is null then
      -- Com ouro gasto, quem anota é o fim da função; de graça ou jogada fora, aqui.
      detalhe:=x->'detalhe';
      if op<>'trancada_abrir' and (x->'c'->>'gold')::bigint=(c->>'gold')::bigint then perform rp_pixel_private.anotar(me,ch,op,(c->>'gold')::bigint,(c->>'gold')::bigint,detalhe-array['trancados','tirar','limite']); end if;
      c:=x->'c'; b:=x->'b';
    end if;
  elsif op='pet_adotar' then$b$);
    if src=antes then raise exception 'bolsa-trancada: operações da mochila mudaram'; end if;
    -- A lista inteira vai para a tela, não para o livro-razão.
    antes:=src;src:=replace(src,$a$    perform rp_pixel_private.anotar(me,ch,op,(c0->>'gold')::bigint,(c->>'gold')::bigint,detalhe);
  end if;
  update rp_pixel_private.world_accounts$a$,$b$    perform rp_pixel_private.anotar(me,ch,op,(c0->>'gold')::bigint,(c->>'gold')::bigint,detalhe-'trancados');
  end if;
  update rp_pixel_private.world_accounts$b$);
    if src=antes then raise exception 'bolsa-trancada: livro-razão mudou'; end if;
    execute src;
  end if;
end $migration$;
