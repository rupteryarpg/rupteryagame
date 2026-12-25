-- Gerado por servidor/gerar-forca.cjs (modelo: forca-itens.modelo.sql). Não edite à mão.
-- Anéis, colares, peças de chefe e Ecos mais fortes (pedido do dono, 25/12/2026): "os itens míticos e de bosses devem realmente trazer uma
-- diferença"; Eco desperto por 3 horas, 5 mil de ouro, 12 horas de recarga depois, e melhor quando está desligado.
--  1. Atributos novos no catálogo. Quem já tem a peça recebe os valores novos; nenhuma conta, mochila ou ouro muda.
--  2. Eco desligado: 70% da peça original; desperto: 140%, agora também em dano %, roubo, resistência e efeitos, e com as jóias da peça.
--  3. Poder: dano físico só conta para quem bate com físico, e o crítico vale o que rende.
-- Números em cat_config 'eco'. Os prazos (3 h e 15 h) estão nas funções. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada.
insert into rp_pixel_private.cat_config(chave,valor) values('eco',$c$[[CONFIG]]$c$) on conflict(chave) do update set valor=excluded.valor;
[[ITENS]]
-- "Dano físico" em peça que só mago veste vale como dano mágico, também nas linhas próprias de cada peça.
create or replace function rp_pixel_private.so_mago(classes text[],a jsonb) returns jsonb language sql immutable set search_path to '' as $$
  select case when a ? 'fisico' and classes && array['mage','pyro','clerig'] and not classes && array['glad','viking','arch','dwarf','monk']
    then (a-'fisico')||jsonb_build_object('magico',coalesce((a->>'magico')::numeric,0)+(a->>'fisico')::numeric) else a end
$$;
revoke all on function rp_pixel_private.so_mago(text[],jsonb) from public,anon,authenticated;
-- Marca, só para a conta da ficha, a peça Eco que está desperta agora.
create or replace function rp_pixel_private.eco_acorda(conta uuid,heroi text,c jsonb) returns jsonb language plpgsql stable set search_path to '' as $$
declare w rp_pixel_private.star_wallets%rowtype;
begin
  select * into w from rp_pixel_private.star_wallets where owner_id=conta and hero=heroi;
  if w.active_tag is null or w.activated is null or w.activated+interval '3 hours'<=clock_timestamp()
    or not exists(select from jsonb_each_text(case when jsonb_typeof(c->'equipment')='object' then c->'equipment' else '{}' end) q join rp_pixel_private.cat_itens i on i.id=q.value
      where i.eco_de is not null and c->'starKeys'->'equipment'->>q.key=w.active_tag and w.marks->w.active_tag->>'piece'=i.base) then return c; end if;
  return c||jsonb_build_object('joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')
    ||jsonb_build_object(w.active_tag,coalesce(c->'joias'->w.active_tag,'{}')||'{"eco":true}'));
end $$;
revoke all on function rp_pixel_private.eco_acorda(uuid,text,jsonb) from public,anon,authenticated;
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$      rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) a$n$ in src)=0 then antes:=src; src:=replace(src,$a$      case when i.eco_de is not null and c->'starKeys'->'equipment'->>q.key=desperto and w.marks->desperto->>'piece'=i.base
        then (select atributos from rp_pixel_private.cat_itens where id=i.eco_de) else rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) end a$a$,$b$      rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) a$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$if w.activated+interval '3 hours'>clock_timestamp()$n$ in src)=0 then antes:=src; src:=replace(src,$a$if w.activated+interval '1 hour'>clock_timestamp()$a$,$b$if w.activated+interval '3 hours'>clock_timestamp()$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$'ate',case when s.acordado then w.activated+interval '3 hours' end$n$ in src)=0 then antes:=src; src:=replace(src,$a$'ate',case when s.acordado then w.activated+interval '1 hour' end$a$,$b$'ate',case when s.acordado then w.activated+interval '3 hours' end$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_v2(uuid,text,jsonb)'::regprocedure);
  if position($n$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,x.c),heroi,x.c) from (select rp_pixel_private.eco_acorda(conta,heroi,c) c) x$n$ in src)=0 then antes:=src; src:=replace(src,$a$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,c),heroi,c)$a$,$b$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,x.c),heroi,x.c) from (select rp_pixel_private.eco_acorda(conta,heroi,c) c) x$b$);
    if src=antes then raise exception 'forca-itens: ficha_v2 mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
  if position($n$then return rp_pixel_private.so_mago(i.classes,a); end if;
  -- Eco desperto (forca-itens.sql): a marca `eco` só existe na conta da ficha, nunca na mochila.
  if jo ? 'eco' then a:=coalesce((select s.valor->'pecas'->i.id from rp_pixel_private.cat_config s where s.chave='eco'),a); end if;
$n$ in src)=0 then antes:=src; src:=replace(src,$a$then return a; end if;
$a$,$b$then return rp_pixel_private.so_mago(i.classes,a); end if;
  -- Eco desperto (forca-itens.sql): a marca `eco` só existe na conta da ficha, nunca na mochila.
  if jo ? 'eco' then a:=coalesce((select s.valor->'pecas'->i.id from rp_pixel_private.cat_config s where s.chave='eco'),a); end if;
$b$);
    if src=antes then raise exception 'forca-itens: atributos_peca mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$a.activated+interval '15 hours'>t$n$ in src)=0 then antes:=src; src:=replace(src,$a$a.activated+interval '24 hours'>t$a$,$b$a.activated+interval '15 hours'>t$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position($n$    -- Despertar custa ouro (forca-itens.sql). A recarga é conferida antes de cobrar; stellar_command confere de novo.
    -- `ouro` é o preço que o jogador viu na tela: página antiga, que ainda diz "sem custo", não cobra ninguém.
    total:=(select (s.valor->>'ouro')::bigint from rp_pixel_private.cat_config s where s.chave='eco');
    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou';
    elsif i.eco_de is null or total is null or payload->>'ouro' is distinct from total::text then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.marks ? (x->>1)
      and (w.marks->(x->>1)->>'piece' is distinct from i.base or replace(w.marks->(x->>1)->>'slot','ring2','ring') is distinct from replace(k,'ring2','ring'))) then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.activated+interval '15 hours'>clock_timestamp()) then erro:='recarga';
    elsif (c->>'gold')::bigint<total then erro:='sem_ouro'; else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-total); detalhe:=jsonb_build_object('item',i.id,'marca',marca,'custo',total);
    end if;
  else raise$n$ in src)=0 then antes:=src; src:=replace(src,$a$    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou'; else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
    end if;
  else raise$a$,$b$    -- Despertar custa ouro (forca-itens.sql). A recarga é conferida antes de cobrar; stellar_command confere de novo.
    -- `ouro` é o preço que o jogador viu na tela: página antiga, que ainda diz "sem custo", não cobra ninguém.
    total:=(select (s.valor->>'ouro')::bigint from rp_pixel_private.cat_config s where s.chave='eco');
    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou';
    elsif i.eco_de is null or total is null or payload->>'ouro' is distinct from total::text then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.marks ? (x->>1)
      and (w.marks->(x->>1)->>'piece' is distinct from i.base or replace(w.marks->(x->>1)->>'slot','ring2','ring') is distinct from replace(k,'ring2','ring'))) then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.activated+interval '15 hours'>clock_timestamp()) then erro:='recarga';
    elsif (c->>'gold')::bigint<total then erro:='sem_ouro'; else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-total); detalhe:=jsonb_build_object('item',i.id,'marca',marca,'custo',total);
    end if;
  else raise$b$);
    if src=antes then raise exception 'forca-itens: jogo_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$          +case when f->>'kind' in('slash','pierce','blunt','physical') then coalesce((f->>'fisico')::numeric,0) else$n$ in src)=0 then antes:=src; src:=replace(src,$a$          +coalesce((f->>'fisico')::numeric,0)
          +case when f->>'kind' in('slash','pierce','blunt','physical') then 0 else$a$,$b$          +case when f->>'kind' in('slash','pierce','blunt','physical') then coalesce((f->>'fisico')::numeric,0) else$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$*(1+coalesce((f->>'roubo')::numeric,0)/100)
      *(1+coalesce((f->>'crit')::numeric,0)/100*(.5+coalesce((f->>'critdano')::numeric,0)/100))
$n$ in src)=0 then antes:=src; src:=replace(src,$a$*(1+coalesce((f->>'roubo')::numeric,0)/100)
$a$,$b$*(1+coalesce((f->>'roubo')::numeric,0)/100)
      *(1+coalesce((f->>'crit')::numeric,0)/100*(.5+coalesce((f->>'critdano')::numeric,0)/100))
$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$    +coalesce((f->>'crit')::numeric,0)*6+coalesce((f->>'critdano')::numeric,0)*2
$n$ in src)>0 then antes:=src; src:=replace(src,$a$+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
    +coalesce((f->>'crit')::numeric,0)*6+coalesce((f->>'critdano')::numeric,0)*2
$a$,$b$+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position($n$despertar_recusado$n$ in src)=0 then antes:=src; src:=replace(src,$a$      jsonb_build_object('lease',tab,'class_id',ch,'slot',payload->>'slot','tag',marca,'piece',i.base,'choice',payload->>'escolha'));
$a$,$b$      jsonb_build_object('lease',tab,'class_id',ch,'slot',payload->>'slot','tag',marca,'piece',i.base,'choice',payload->>'escolha'));
    -- Recusou depois de cobrar: desfaz o pedido inteiro, com o ouro.
    if res->'stellar'->>'error' is not null then raise exception 'despertar_recusado'; end if;
$b$);
    if src=antes then raise exception 'forca-itens: despertar mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
  if position($n$  end loop;
  return rp_pixel_private.so_mago$n$ in src)=0 then antes:=src; src:=replace(src,$a$  end loop;
  return a;
$a$,$b$  end loop;
  return rp_pixel_private.so_mago(i.classes,a);
$b$);
    if src=antes then raise exception 'forca-itens: atributos_peca mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$coalesce(prior,'{}')||$n$ in src)=0 then antes:=src; src:=replace(src,$a$a.marks:=jsonb_set(a.marks,array[tag],jsonb_build_object('piece',piece,'slot',slot_id,$a$,$b$a.marks:=jsonb_set(a.marks,array[tag],coalesce(prior,'{}')||jsonb_build_object('piece',piece,'slot',replace(slot_id,'ring2','ring'),$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$replace(prior->>'slot'$n$ in src)=0 then antes:=src; src:=replace(src,$a$prior->>'slot' is distinct from slot_id$a$,$b$replace(prior->>'slot','ring2','ring') is distinct from replace(slot_id,'ring2','ring')$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
end $migration$;
-- Fichas em uso são refeitas no próximo pedido de cada jogador.
update rp_pixel_private.combate set ficha_ate=clock_timestamp()-interval '1 second';
-- [[VOLTA]]
-- Gerado por servidor/gerar-forca.cjs. Volta de forca-itens.sql: atributos, prazos e Poder de antes. Rode só depois de voltar o jogo.
-- O ouro já gasto para despertar não volta sozinho (está no livro-razão, operação 'despertar').
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$replace(prior->>'slot'$n$ in src)>0 then antes:=src; src:=replace(src,$a$replace(prior->>'slot','ring2','ring') is distinct from replace(slot_id,'ring2','ring')$a$,$b$prior->>'slot' is distinct from slot_id$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$coalesce(prior,'{}')||$n$ in src)>0 then antes:=src; src:=replace(src,$a$a.marks:=jsonb_set(a.marks,array[tag],coalesce(prior,'{}')||jsonb_build_object('piece',piece,'slot',replace(slot_id,'ring2','ring'),$a$,$b$a.marks:=jsonb_set(a.marks,array[tag],jsonb_build_object('piece',piece,'slot',slot_id,$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
  if position($n$  end loop;
  return rp_pixel_private.so_mago$n$ in src)>0 then antes:=src; src:=replace(src,$a$  end loop;
  return rp_pixel_private.so_mago(i.classes,a);
$a$,$b$  end loop;
  return a;
$b$);
    if src=antes then raise exception 'forca-itens: atributos_peca mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position($n$      jsonb_build_object('lease',tab,'class_id',ch,'slot',payload->>'slot','tag',marca,'piece',i.base,'choice',payload->>'escolha'));
    -- Recusou depois de cobrar: desfaz o pedido inteiro, com o ouro.
    if res->'stellar'->>'error' is not null then raise exception 'despertar_recusado'; end if;
$n$ in src)>0 then antes:=src; src:=replace(src,$a$      jsonb_build_object('lease',tab,'class_id',ch,'slot',payload->>'slot','tag',marca,'piece',i.base,'choice',payload->>'escolha'));
    -- Recusou depois de cobrar: desfaz o pedido inteiro, com o ouro.
    if res->'stellar'->>'error' is not null then raise exception 'despertar_recusado'; end if;
$a$,$b$      jsonb_build_object('lease',tab,'class_id',ch,'slot',payload->>'slot','tag',marca,'piece',i.base,'choice',payload->>'escolha'));
$b$);
    if src=antes then raise exception 'forca-itens: despertar mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$          +case when f->>'kind' in('slash','pierce','blunt','physical') then coalesce((f->>'fisico')::numeric,0) else$n$ in src)>0 then antes:=src; src:=replace(src,$a$          +case when f->>'kind' in('slash','pierce','blunt','physical') then coalesce((f->>'fisico')::numeric,0) else$a$,$b$          +coalesce((f->>'fisico')::numeric,0)
          +case when f->>'kind' in('slash','pierce','blunt','physical') then 0 else$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$*(1+coalesce((f->>'roubo')::numeric,0)/100)
      *(1+coalesce((f->>'crit')::numeric,0)/100*(.5+coalesce((f->>'critdano')::numeric,0)/100))
$n$ in src)>0 then antes:=src; src:=replace(src,$a$*(1+coalesce((f->>'roubo')::numeric,0)/100)
      *(1+coalesce((f->>'crit')::numeric,0)/100*(.5+coalesce((f->>'critdano')::numeric,0)/100))
$a$,$b$*(1+coalesce((f->>'roubo')::numeric,0)/100)
$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
$n$ in src)>0 then antes:=src; src:=replace(src,$a$+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
$a$,$b$+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
    +coalesce((f->>'crit')::numeric,0)*6+coalesce((f->>'critdano')::numeric,0)*2
$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position($n$    -- Despertar custa ouro (forca-itens.sql). A recarga é conferida antes de cobrar; stellar_command confere de novo.
    -- `ouro` é o preço que o jogador viu na tela: página antiga, que ainda diz "sem custo", não cobra ninguém.
    total:=(select (s.valor->>'ouro')::bigint from rp_pixel_private.cat_config s where s.chave='eco');
    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou';
    elsif i.eco_de is null or total is null or payload->>'ouro' is distinct from total::text then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.marks ? (x->>1)
      and (w.marks->(x->>1)->>'piece' is distinct from i.base or replace(w.marks->(x->>1)->>'slot','ring2','ring') is distinct from replace(k,'ring2','ring'))) then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.activated+interval '15 hours'>clock_timestamp()) then erro:='recarga';
    elsif (c->>'gold')::bigint<total then erro:='sem_ouro'; else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-total); detalhe:=jsonb_build_object('item',i.id,'marca',marca,'custo',total);
    end if;
  else raise$n$ in src)>0 then antes:=src; src:=replace(src,$a$    -- Despertar custa ouro (forca-itens.sql). A recarga é conferida antes de cobrar; stellar_command confere de novo.
    -- `ouro` é o preço que o jogador viu na tela: página antiga, que ainda diz "sem custo", não cobra ninguém.
    total:=(select (s.valor->>'ouro')::bigint from rp_pixel_private.cat_config s where s.chave='eco');
    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou';
    elsif i.eco_de is null or total is null or payload->>'ouro' is distinct from total::text then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.marks ? (x->>1)
      and (w.marks->(x->>1)->>'piece' is distinct from i.base or replace(w.marks->(x->>1)->>'slot','ring2','ring') is distinct from replace(k,'ring2','ring'))) then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.activated+interval '15 hours'>clock_timestamp()) then erro:='recarga';
    elsif (c->>'gold')::bigint<total then erro:='sem_ouro'; else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-total); detalhe:=jsonb_build_object('item',i.id,'marca',marca,'custo',total);
    end if;
  else raise$a$,$b$    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou'; else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
    end if;
  else raise$b$);
    if src=antes then raise exception 'forca-itens: jogo_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$a.activated+interval '15 hours'>t$n$ in src)>0 then antes:=src; src:=replace(src,$a$a.activated+interval '15 hours'>t$a$,$b$a.activated+interval '24 hours'>t$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
  if position($n$then return rp_pixel_private.so_mago(i.classes,a); end if;
  -- Eco desperto (forca-itens.sql): a marca `eco` só existe na conta da ficha, nunca na mochila.
  if jo ? 'eco' then a:=coalesce((select s.valor->'pecas'->i.id from rp_pixel_private.cat_config s where s.chave='eco'),a); end if;
$n$ in src)>0 then antes:=src; src:=replace(src,$a$then return rp_pixel_private.so_mago(i.classes,a); end if;
  -- Eco desperto (forca-itens.sql): a marca `eco` só existe na conta da ficha, nunca na mochila.
  if jo ? 'eco' then a:=coalesce((select s.valor->'pecas'->i.id from rp_pixel_private.cat_config s where s.chave='eco'),a); end if;
$a$,$b$then return a; end if;
$b$);
    if src=antes then raise exception 'forca-itens: atributos_peca mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_v2(uuid,text,jsonb)'::regprocedure);
  if position($n$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,x.c),heroi,x.c) from (select rp_pixel_private.eco_acorda(conta,heroi,c) c) x$n$ in src)>0 then antes:=src; src:=replace(src,$a$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,x.c),heroi,x.c) from (select rp_pixel_private.eco_acorda(conta,heroi,c) c) x$a$,$b$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,c),heroi,c)$b$);
    if src=antes then raise exception 'forca-itens: ficha_v2 mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$      rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) a$n$ in src)>0 then antes:=src; src:=replace(src,$a$      rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) a$a$,$b$      case when i.eco_de is not null and c->'starKeys'->'equipment'->>q.key=desperto and w.marks->desperto->>'piece'=i.base
        then (select atributos from rp_pixel_private.cat_itens where id=i.eco_de) else rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) end a$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$if w.activated+interval '3 hours'>clock_timestamp()$n$ in src)>0 then antes:=src; src:=replace(src,$a$if w.activated+interval '3 hours'>clock_timestamp()$a$,$b$if w.activated+interval '1 hour'>clock_timestamp()$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$'ate',case when s.acordado then w.activated+interval '3 hours' end$n$ in src)>0 then antes:=src; src:=replace(src,$a$'ate',case when s.acordado then w.activated+interval '3 hours' end$a$,$b$'ate',case when s.acordado then w.activated+interval '1 hour' end$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
end $migration$;
drop function if exists rp_pixel_private.so_mago(text[],jsonb);
drop function if exists rp_pixel_private.eco_acorda(uuid,text,jsonb);
delete from rp_pixel_private.cat_config where chave='eco';
[[ANTES]]
update rp_pixel_private.combate set ficha_ate=clock_timestamp()-interval '1 second';
