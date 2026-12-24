-- Revisão geral (pedido do dono, 23/12/2026): o que a leitura e os testes do servidor acharam, e as operações das melhorias da volta para casa.
-- Correções:
--  1. Excluir personagem devolve o kit inicial, que vale ouro, e o ouro agora é da conta: até 3 exclusões por dia (contas do menu Dev sem limite).
--  2. Novo pedido de ajuda no exato momento em que o vencido é pago: o ouro não volta duas vezes (as linhas são travadas antes da soma).
--  3. Mercado: os anúncios de quem abriu a lista aparecem sempre, mesmo com mais de 300 mais novos (senão não dava para cancelar).
--  4. GvG: o dano segue a tabela do PvP do mundo (combate-v2.sql), por papel. Tinha ficado com a tabela antiga.
--  5. Vender ou jogar fora uma peça com imbuimento limpa o registro dela na carteira de Poeira.
--  6. Prêmio da GvG respeita o teto de ouro da conta também no livro-razão.
--  7. Party na sala de chefe: quem está na luta continua online e com a vida certa no painel. Antes o servidor só contava quem caçava: depois
--     de 15 s na sala o painel congelava, e o aliado aparecia desligado com 100% de vida. E Inspecionar diz qual pet está com o jogador.
-- Melhorias:
--  8. Mochila cheia: peça de chefe, material, selo, jóia e saque de Eco que se perderiam vão para o depot da conta, se couber (`depot` no prêmio).
--  9. vender_lote: várias peças da mochila de uma vez, as que o jogador viu na lista.
-- 10. Mercado: anúncio de vários itens iguais de uma vez (`quantas`), vendido inteiro.
-- 11. Poção de vida pequena: de 1 a 100 por compra. De 5 em 5 sai mais barato, como antes.
-- Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-revisao-geral.sql.
alter table rp_pixel_private.mercado add column if not exists quantas integer not null default 1 check(quantas between 1 and 1000);

-- Um item para o depot da conta de quem está pedindo. Falso quando não cabe. A peça ganha marca, encaixes e linhas como as que caem na mochila.
create or replace function rp_pixel_private.sobra_no_depot(p_item text) returns boolean language plpgsql set search_path to '' as $$
declare me uuid:=auth.uid(); d rp_pixel_private.deposito%rowtype; i rp_pixel_private.cat_itens%rowtype; cfg jsonb; espacos int; x jsonb; marca text; onde int;
begin
  select * into i from rp_pixel_private.cat_itens where id=p_item;
  select s.valor into cfg from rp_pixel_private.cat_config s where s.chave='deposito';
  if me is null or i.id is null or cfg is null then return false; end if;
  insert into rp_pixel_private.deposito(user_id) values(me) on conflict(user_id) do nothing;
  select * into d from rp_pixel_private.deposito where user_id=me for update;
  espacos:=(case when coalesce(d.premium_ate>clock_timestamp(),false) then cfg->>'premium' else cfg->>'espacos' end)::int+d.extra;
  if rp_pixel_private.quantas_cabem(i.slot is null,rp_pixel_private.deposito_ocupa(d.itens),espacos,
    (select coalesce(sum((e.value->>2)::int),0)::int from jsonb_array_elements(d.itens) e where e.value->>0=i.id))<1 then return false; end if;
  if i.slot is not null then x:=rp_pixel_private.guardar('{"bag":[]}',i.id); marca:=x->'starKeys'->'bag'->>'0'; end if;
  if marca is not null then d.itens:=d.itens||jsonb_build_array(jsonb_build_array(i.id,marca,1,jsonb_build_object('j',x->'joias'->marca)));
  else
    onde:=(select (e.o-1)::int from jsonb_array_elements(d.itens) with ordinality e(value,o) where e.value->>0=i.id and e.value->>1 is null limit 1);
    d.itens:=case when onde is null then d.itens||jsonb_build_array(jsonb_build_array(i.id,null,1,null)) else jsonb_set(d.itens,array[onde::text,'2'],to_jsonb((d.itens->onde->>2)::int+1)) end;
  end if;
  update rp_pixel_private.deposito set itens=d.itens,mudou=clock_timestamp() where user_id=me;
  return true;
end $$;
revoke all on function rp_pixel_private.sobra_no_depot(text) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
  -- 1. Exclusão de personagem
  src:=pg_get_functiondef('rp_pixel_private.excluir_personagem(uuid,text)'::regprocedure);
  if position('limite_exclusoes' in src)=0 then
    antes:=src;src:=replace(src,$a$greatest(last_hurt,last_hit)>t-interval '10 seconds') then raise exception 'team_locked_in_combat'; end if;$a$,$b$greatest(last_hurt,last_hit)>t-interval '10 seconds') then raise exception 'team_locked_in_combat'; end if;
  -- O kit inicial vale ouro, e o ouro é da conta (revisao-geral.sql): até 3 exclusões por dia.
  if not rp_pixel_private.conta_dev(me) and (select count(*) from rp_pixel_private.copia_antes_do_reset r where r.tabela='personagem' and r.linha->>'user_id'=me::text and r.copiado>t-interval '24 hours')>=3 then raise exception 'limite_exclusoes'; end if;$b$);
    if src=antes then raise exception 'revisao-geral: exclusão mudou'; end if;
    execute src;
  end if;

  -- 4 e 6. GvG
  src:=pg_get_functiondef('rp_pixel_private.gvg_command(text,jsonb)'::regprocedure);
  if position('papel_de(l.classe)' in src)=0 then
    antes:=src;src:=replace(src,$a$dano:=case l.classe when 'hammer' then 22 when 'sam' then 18 when 'lance' then 17 when 'arch' then 14 when 'cent' then 12 when 'pal' then 14 else 16 end;$a$,
      $b$dano:=case rp_pixel_private.papel_de(l.classe) when 'tanque' then 13 when 'magico' then 19 when 'suporte' then 13 else 18 end;$b$);
    if src=antes then raise exception 'revisao-geral: dano da GvG mudou'; end if;
    antes:=src;src:=replace(src,$a$dano:=greatest(1,dano-case v.classe when 'cent' then 4 when 'pal' then 3 else 1 end);$a$,
      $b$dano:=greatest(1,dano-case rp_pixel_private.papel_de(v.classe) when 'tanque' then 4 when 'suporte' then 2 when 'magico' then 0 else 1 end);$b$);
    if src=antes then raise exception 'revisao-geral: defesa da GvG mudou'; end if;
    antes:=src;src:=replace(src,$a$    ouro:=coalesce((c->>'gold')::bigint,0);
    update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',heroi,'gold'],to_jsonb(ouro+premio)) where user_id=me;$a$,$b$    ouro:=coalesce((c->>'gold')::bigint,0);premio:=least(premio,1000000000-ouro);
    update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',heroi,'gold'],to_jsonb(ouro+premio)) where user_id=me;$b$);
    if src=antes then raise exception 'revisao-geral: prêmio da GvG mudou'; end if;
    execute src;
  end if;

  -- 7. Party na sala de chefe
  src:=pg_get_functiondef('rp_pixel_private.party_command(text,jsonb)'::regprocedure);
  if position('boss_members' in src)=0 then
    antes:=src;src:=replace(src,$a$ if not exists(select 1 from rp_pixel_private.players where user_id=me and updated_at>t-interval '15 seconds') then raise exception 'enter_online_first'; end if;$a$,
      $b$ if not exists(select 1 from rp_pixel_private.players where user_id=me and updated_at>t-interval '15 seconds')
  and not exists(select from rp_pixel_private.boss_members b where b.player=me and b.seen>t-interval '15 seconds') then raise exception 'enter_online_first'; end if;$b$);
    if src=antes then raise exception 'revisao-geral: presença da party mudou'; end if;
    antes:=src;src:=replace(src,$a$'online',coalesce(p.updated_at>t-interval '10 seconds',false),$a$,$b$'online',coalesce(p.updated_at>t-interval '10 seconds',false) or bm.player is not null,'sala',bm.player is not null,$b$);
    if src=antes then raise exception 'revisao-geral: membro online mudou'; end if;
    antes:=src;src:=replace(src,$a$'vida',round(100*least(1,greatest(0,(cb.estado->>'vida')::numeric/nullif((cb.ficha->>'hp')::numeric,0)))),$a$,
      $b$'vida',coalesce(bm.life,round(100*least(1,greatest(0,(cb.estado->>'vida')::numeric/nullif((cb.ficha->>'hp')::numeric,0))))),$b$);
    if src=antes then raise exception 'revisao-geral: vida do membro mudou'; end if;
    antes:=src;src:=replace(src,$a$   left join rp_pixel_private.combate cb on cb.user_id=m.user_id and cb.heroi=p.class_id
$a$,$b$   left join rp_pixel_private.combate cb on cb.user_id=m.user_id and cb.heroi=p.class_id
   left join rp_pixel_private.boss_members bm on bm.player=m.user_id and bm.seen>t-interval '10 seconds'
$b$);
    if src=antes then raise exception 'revisao-geral: lista de membros mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.guilda_command(text,jsonb)'::regprocedure);
  if position('boss_members' in src)=0 then
    antes:=src;src:=replace(src,$a$'online',coalesce(pl.updated_at>t-interval '15 seconds',false))$a$,$b$'online',coalesce(pl.updated_at>t-interval '15 seconds',false) or exists(select from rp_pixel_private.boss_members bm where bm.player=m.user_id and bm.seen>t-interval '15 seconds'))$b$);
    if src=antes then raise exception 'revisao-geral: membro da guilda mudou'; end if;
    -- Inspecionar também diz qual pet está com o jogador
    antes:=src;src:=replace(src,$a$      'graus',coalesce(c->'graus','{}'),$a$,$b$      'graus',coalesce(c->'graus','{}'),
      'pet',case when jsonb_typeof(c->'pets'->'tem')='array' and (c->'pets'->'tem') ? (c->'pets'->>'ativo') then c->'pets'->>'ativo' end,$b$);
    if src=antes then raise exception 'revisao-geral: inspecionar mudou'; end if;
    execute src;
  end if;

  -- 8. Mochila cheia: o que se perderia vai para o depot
  src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
  if position('sobra_no_depot' in src)=0 then
    antes:=src;src:=replace(src,$a$perdidos jsonb:='[]'; i rp_pixel_private.cat_itens%rowtype;$a$,$b$perdidos jsonb:='[]'; no_depot jsonb:='[]'; i rp_pixel_private.cat_itens%rowtype;$b$);
    if src=antes then raise exception 'revisao-geral: declaração do prêmio mudou'; end if;
    antes:=src;src:=replace(src,$a$      if rp_pixel_private.cheia(c->'bag',i.id,espaco+(case when i.slot is not null then 3 else 0 end)) then
        ouro:=$a$,$b$      if rp_pixel_private.cheia(c->'bag',i.id,espaco+(case when i.slot is not null then 3 else 0 end)) then
        if rp_pixel_private.sobra_no_depot(i.id) then no_depot:=no_depot||to_jsonb(i.id);continue; end if;
        ouro:=$b$);
    if src=antes then raise exception 'revisao-geral: saque do Eco mudou'; end if;
    antes:=src;src:=replace(src,$a$    if random()<least(1,.1*taxa) and not rp_pixel_private.cheia(c->'bag','selo-lendario',espaco) then
      c:=rp_pixel_private.guardar(c,'selo-lendario');itens:=itens||to_jsonb('selo-lendario'::text); end if;
    if random()<least(1,.2*taxa) and not rp_pixel_private.cheia(c->'bag','nucleo-de-ruptura',espaco) then
      c:=rp_pixel_private.guardar(c,'nucleo-de-ruptura');itens:=itens||to_jsonb('nucleo-de-ruptura'::text); end if;$a$,$b$    foreach achado in array array_remove(array[case when random()<least(1,.1*taxa) then 'selo-lendario' end,case when random()<least(1,.2*taxa) then 'nucleo-de-ruptura' end],null) loop
      if not rp_pixel_private.cheia(c->'bag',achado,espaco) then c:=rp_pixel_private.guardar(c,achado);itens:=itens||to_jsonb(achado);
      elsif rp_pixel_private.sobra_no_depot(achado) then no_depot:=no_depot||to_jsonb(achado); else perdidos:=perdidos||to_jsonb(achado); end if;
    end loop;$b$);
    if src=antes then raise exception 'revisao-geral: materiais do Eco mudaram'; end if;
    antes:=src;src:=replace(src,$a$        if rp_pixel_private.cheia(c->'bag',i.id,espaco+3) then perdidos:=perdidos||to_jsonb(i.id);$a$,$b$        if rp_pixel_private.cheia(c->'bag',i.id,espaco+3) then
          if rp_pixel_private.sobra_no_depot(i.id) then no_depot:=no_depot||to_jsonb(i.id); else perdidos:=perdidos||to_jsonb(i.id); end if;$b$);
    if src=antes then raise exception 'revisao-geral: saque de chefe mudou'; end if;
    antes:=src;src:=replace(src,$a$      if rp_pixel_private.cheia(c->'bag',achado,espaco) then perdidos:=perdidos||to_jsonb(achado);$a$,$b$      if rp_pixel_private.cheia(c->'bag',achado,espaco) then
        if rp_pixel_private.sobra_no_depot(achado) then no_depot:=no_depot||to_jsonb(achado); else perdidos:=perdidos||to_jsonb(achado); end if;$b$);
    if src=antes then raise exception 'revisao-geral: materiais mudaram'; end if;
    antes:=src;src:=replace(src,$a$      if rp_pixel_private.cheia(c->'bag',joia,espaco) then perdidos:=perdidos||to_jsonb(joia);$a$,$b$      if rp_pixel_private.cheia(c->'bag',joia,espaco) then
        if rp_pixel_private.sobra_no_depot(joia) then no_depot:=no_depot||to_jsonb(joia); else perdidos:=perdidos||to_jsonb(joia); end if;$b$);
    if src=antes then raise exception 'revisao-geral: queda de jóia mudou'; end if;
    antes:=src;src:=replace(src,$a$'itens',itens,'perdidos',perdidos,'troca',troca,$a$,$b$'itens',itens,'perdidos',perdidos,'depot',no_depot,'troca',troca,$b$);
    if src=antes then raise exception 'revisao-geral: resposta do prêmio mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.dungeon_bau(jsonb,text,jsonb,integer,integer)'::regprocedure);
  if position('sobra_no_depot' in src)=0 then
    antes:=src;src:=replace(src,$a$perdidos jsonb:='[]'; ids text[]$a$,$b$perdidos jsonb:='[]'; no_depot jsonb:='[]'; ids text[]$b$);
    if src=antes then raise exception 'revisao-geral: declaração do baú mudou'; end if;
    antes:=src;src:=replace(src,$a$    if rp_pixel_private.cheia(c->'bag',q,espaco+3) then perdidos:=perdidos||to_jsonb(q);$a$,$b$    if rp_pixel_private.cheia(c->'bag',q,espaco+3) then
      if rp_pixel_private.sobra_no_depot(q) then no_depot:=no_depot||to_jsonb(q); else perdidos:=perdidos||to_jsonb(q); end if;$b$);
    if src=antes then raise exception 'revisao-geral: baú mudou'; end if;
    antes:=src;src:=replace(src,$a$'perdidos',perdidos,$a$,$b$'perdidos',perdidos,'depot',no_depot,$b$);
    if src=antes then raise exception 'revisao-geral: resposta do baú mudou'; end if;
    execute src;
  end if;

  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('vender_lote' in src)=0 then
    -- 2. Ajuda: trava os pedidos vencidos antes de somar
    antes:=src;src:=replace(src,$a$    select coalesce(sum(w.ouro),0) into dano from rp_pixel_private.boss_ajuda w where w.dono=me and w.heroi=ch and w.estado='aberta';$a$,
      $b$    select coalesce(sum(q.ouro),0) into dano from (select w.ouro from rp_pixel_private.boss_ajuda w where w.dono=me and w.heroi=ch and w.estado='aberta' for update) q;$b$);
    if src=antes then raise exception 'revisao-geral: pedido de ajuda mudou'; end if;
    -- 9. Vender em lote
    antes:=src;src:=replace(src,$a$  if erro is null and op in('vender','vender_espolio',$a$,$b$  if erro is null and op in('vender','vender_lote','vender_espolio',$b$);
    if src=antes then raise exception 'revisao-geral: lista da vila mudou'; end if;
    antes:=src;src:=replace(src,$a$  elsif op in('trancar','destrancar') then$a$,$b$  elsif op='vender_lote' then
    -- Várias peças da mochila de uma vez: `pecas` é a lista que o jogador viu, [[posição, item], …]. Se uma mudou de lugar, está trancada ou tem
    -- jóia encaixada, nada é vendido.
    g:=payload->'pecas';
    if jsonb_typeof(g) is distinct from 'array' or jsonb_array_length(g) not between 1 and 500
      or exists(select from jsonb_array_elements(g) e where jsonb_typeof(e.value) is distinct from 'array' or coalesce(e.value->>0,'') !~ '^[0-9]{1,5}$') then erro:='mudou';
    else
      select array_agg(distinct (e.value->>0)::int) into ids from jsonb_array_elements(g) e;
      select count(*),coalesce(sum(t.venda),0),coalesce(bool_or(rp_pixel_private.trancado(c,q.v)),false),coalesce(bool_or(jsonb_array_length(coalesce(c->'joias'->(q.v->>1)->'p','[]'))>0),false),
          jsonb_agg(q.v->>1) filter(where q.v->>1 is not null),jsonb_agg(t.id order by q.pos)
        into n,total,acertou,falhou,jo,x
        from (select (e.value->>0)::int pos,b->'bolsa'->(e.value->>0)::int v,e.value->>1 item from jsonb_array_elements(g) e) q
        join rp_pixel_private.cat_itens t on t.id=q.item and t.slot is not null and q.v->>0=q.item;
      if n<>jsonb_array_length(g) or cardinality(ids)<>n then erro:='mudou';
      elsif acertou then erro:='trancado';
      elsif falhou then erro:='tem_joias';
      else
        b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(e.value order by e.o) filter(where not (e.o-1)::int=any(ids)),'[]') from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)));
        c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+total::bigint));
        detalhe:=jsonb_build_object('itens',n,'ganho',total,'pecas',x);
        x:=null;
      end if;
    end if;
  elsif op in('trancar','destrancar') then$b$);
    if src=antes then raise exception 'revisao-geral: cadeado mudou'; end if;
    -- 11. Poção pequena em quantidade
    antes:=src;src:=replace(src,$a$    n:=case when payload->>'quantas'='5' then 5 else 1 end; golpe:=case n when 5 then 22 else 5 end;$a$,
      $b$    n:=rp_pixel_private.inteiro(payload->>'quantas',1,100,1); golpe:=n/5*22+n%5*5;$b$);
    if src=antes then raise exception 'revisao-geral: poção pequena mudou'; end if;
    -- 10. Mercado com quantidade
    antes:=src;src:=replace(src,$a$      total:=floor((payload->>'preco')::numeric); golpe:=greatest(1,ceil(coalesce(total,0)*.02));$a$,$b$      total:=floor((payload->>'preco')::numeric); golpe:=greatest(1,ceil(coalesce(total,0)*.02));
      -- `quantas` iguais no mesmo anúncio, só do que empilha; o preço é o do lote inteiro.
      grau:=case when i.slot is null then least(rp_pixel_private.inteiro(payload->>'quantas',1,1000,1),(select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0=i.id))::int else 1 end;$b$);
    if src=antes then raise exception 'revisao-geral: preço do anúncio mudou'; end if;
    antes:=src;src:=replace(src,$a$        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n);c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe);
$a$,$b$        b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o) filter(where not(v.igual and v.r<=grau)),'[]') from (select q.*,row_number() over(partition by q.igual order by q.o-1=n desc,q.o) r
          from (select e.value,e.o,case when i.slot is null then e.value->>0=i.id else e.o-1=n end igual from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) q) v));
        c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe);
$b$);
    if src=antes then raise exception 'revisao-geral: saída do anúncio mudou'; end if;
    antes:=src;src:=replace(src,$a$insert into rp_pixel_private.mercado(vendedor,nome,item,preco,marca,marca_dados,joias) values(me,left(coalesce(nullif(conta.data->>'nick',''),'Aventureiro'),24),i.id,total::bigint,$a$,
      $b$insert into rp_pixel_private.mercado(quantas,vendedor,nome,item,preco,marca,marca_dados,joias) values(grau,me,left(coalesce(nullif(conta.data->>'nick',''),'Aventureiro'),24),i.id,total::bigint,$b$);
    if src=antes then raise exception 'revisao-geral: gravação do anúncio mudou'; end if;
    antes:=src;src:=replace(src,$a$detalhe:=jsonb_build_object('anunciou',i.id,'preco',total,$a$,$b$detalhe:=jsonb_build_object('anunciou',i.id,'quantas',grau,'preco',total,$b$);
    if src=antes then raise exception 'revisao-geral: resposta do anúncio mudou'; end if;
    -- Comprar e cancelar: o lote inteiro entra na mochila, ou nada.
    antes:=src;src:=replace(src,$a$elsif rp_pixel_private.cheia(rp_pixel_private.ids(b->'bolsa'),oferta.item,(f->>'espacos')::int) then erro:='cheia';$a$,
      $b$elsif rp_pixel_private.ocupa(rp_pixel_private.ids(b->'bolsa')||(select jsonb_agg(to_jsonb(oferta.item)) from generate_series(1,oferta.quantas)))>(f->>'espacos')::int then erro:='cheia';$b$);
    if (length(src)-length(replace(src,'from generate_series(1,oferta.quantas)))>','')))/length('from generate_series(1,oferta.quantas)))>')<>2 then raise exception 'revisao-geral: espaço da oferta mudou'; end if;
    antes:=src;src:=replace(src,$a$        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(oferta.item,case when oferta.marca_dados is not null or oferta.joias is not null then oferta.marca end)));$a$,
      $b$        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||(select jsonb_agg(jsonb_build_array(oferta.item,case when oferta.marca_dados is not null or oferta.joias is not null then oferta.marca end)) from generate_series(1,oferta.quantas)));$b$);
    if (length(src)-length(replace(src,'end)) from generate_series(1,oferta.quantas)))','')))/length('end)) from generate_series(1,oferta.quantas)))')<>2 then raise exception 'revisao-geral: entrega da oferta mudou'; end if;
    antes:=src;src:=replace(src,$a$detalhe:=jsonb_build_object('comprou',oferta.item,$a$,$b$detalhe:=jsonb_build_object('comprou',oferta.item,'quantas',oferta.quantas,$b$);
    if src=antes then raise exception 'revisao-geral: resposta da compra mudou'; end if;
    antes:=src;src:=replace(src,$a$detalhe:=jsonb_build_object('cancelou',oferta.item,$a$,$b$detalhe:=jsonb_build_object('cancelou',oferta.item,'quantas',oferta.quantas,$b$);
    if src=antes then raise exception 'revisao-geral: resposta do cancelamento mudou'; end if;
    antes:=src;src:=replace(src,$a$o.marca_dados->>'choice',o.joias) order by o.item,o.preco,o.id),'[]')
          from (select * from rp_pixel_private.mercado q where q.vendido is null order by q.criado desc limit 300) o),$a$,$b$o.marca_dados->>'choice',o.joias,o.quantas) order by o.item,o.preco::numeric/o.quantas,o.id),'[]')
          from (select * from rp_pixel_private.mercado q where q.vendido is null order by q.vendedor=me desc,q.criado desc limit 300) o),$b$);
    if src=antes then raise exception 'revisao-geral: lista do Mercado mudou'; end if;
    -- 5. A peça que saiu leva o registro do imbuimento junto
    antes:=src;src:=replace(src,$a$  if erro is not null then return jsonb_build_object('erro',erro,'rev',conta.rev,'heroi',c0,'ficha',f,'mp',st->'mp'); end if;$a$,$b$  if erro is not null then return jsonb_build_object('erro',erro,'rev',conta.rev,'heroi',c0,'ficha',f,'mp',st->'mp'); end if;
  if op in('vender','descartar','vender_lote') then
    recusas:=case when op='vender_lote' then coalesce(jo,'[]') else jsonb_build_array(x->>1) end;
    update rp_pixel_private.star_wallets w set marks=w.marks-array(select e.value from jsonb_array_elements_text(recusas) e where e.value is not null),revision=w.revision+1,
      active_tag=case when recusas ? coalesce(w.active_tag,'') then null else w.active_tag end
      where w.owner_id=me and w.hero=ch and w.marks ?| array(select e.value from jsonb_array_elements_text(recusas) e where e.value is not null);
  end if;$b$);
    if src=antes then raise exception 'revisao-geral: fim da mochila mudou'; end if;
    execute src;
  end if;
end $migration$;
