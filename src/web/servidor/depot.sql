-- Depot (pedido do dono, 23/12/2026): o baú do salão guarda itens da conta, e qualquer personagem dela guarda e tira.
-- 30 espaços; contas Premium terão 60 (premium_ate) e será possível comprar mais (extra). Ainda não existe Premium nem compra no jogo: as duas
-- colunas ficam prontas, em zero, e nenhum pedido do jogo mexe nelas. Os números ficam em cat_config 'deposito'.
-- O que empilha usa um espaço a cada 100 unidades, como na mochila; peça vestível usa um espaço cada.
-- A peça vai e volta inteira: grau da forja, linhas, encantamento, jóias e Energia (c.joias), Inscrição (star_wallets.marks) e cadeado (c.locks)
-- acompanham a marca dela. Cada movimento entra no livro-razão. Só na vila.
--   itens: [[item, marca ou null, quantas, {j: jóias e linhas, m: Inscrição, t: trancada} ou null], …], na ordem em que foram guardados
-- Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-depot.sql.
create table if not exists rp_pixel_private.deposito(
  user_id uuid primary key references auth.users(id) on delete cascade,itens jsonb not null default '[]',
  extra int not null default 0 check(extra between 0 and 1000),premium_ate timestamptz,mudou timestamptz not null default now());
alter table rp_pixel_private.deposito enable row level security;
revoke all on rp_pixel_private.deposito from public,anon,authenticated,service_role;
insert into rp_pixel_private.cat_config(chave,valor) values('deposito','{"espacos":30,"premium":60}') on conflict(chave) do nothing;

-- Espaços ocupados por uma lista [item, marca, quantas, …].
create or replace function rp_pixel_private.deposito_ocupa(itens jsonb) returns int language sql stable set search_path to '' as $$
  select coalesce(sum(case when i.id is not null and i.slot is null then ceil(g.n/100.0) else g.n end),0)::int
  from (select e.value->>0 id,sum((e.value->>2)::int) n from jsonb_array_elements(itens) e group by 1) g left join rp_pixel_private.cat_itens i on i.id=g.id
$$;
-- Quantas unidades de um item ainda cabem: `ocupa` espaços em uso de `espacos`, com `tem` unidades dele já guardadas.
create or replace function rp_pixel_private.quantas_cabem(empilha boolean,ocupa int,espacos int,tem int) returns int language sql immutable set search_path to '' as $$
  select greatest(0,case when empilha then (espacos-ocupa+ceil(tem/100.0)::int)*100-tem else espacos-ocupa end)
$$;

-- Abre, guarda ou tira. Recebe a ficha (c) e a mochila aberta (b) de quem está em jogo e devolve as duas como ficaram, ou o erro.
create or replace function rp_pixel_private.deposito_mexe(me uuid,ch text,op text,payload jsonb,c jsonb,b jsonb,espaco int) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare
  d rp_pixel_private.deposito%rowtype; i rp_pixel_private.cat_itens%rowtype; cfg jsonb; espacos int; premium boolean; n int; x jsonb; marca text; dados jsonb; feitas int; tem int; onde int; empilha boolean;
begin
  insert into rp_pixel_private.deposito(user_id) values(me) on conflict(user_id) do nothing;
  select * into d from rp_pixel_private.deposito where user_id=me for update;
  select s.valor into cfg from rp_pixel_private.cat_config s where s.chave='deposito';
  premium:=coalesce(d.premium_ate>clock_timestamp(),false);
  espacos:=(case when premium then cfg->>'premium' else cfg->>'espacos' end)::int+d.extra;
  if op='depot_guardar' then
    -- Da mochila (`posicao`, conferida com `item`): até `quantas` unidades iguais; peça com marca é única.
    n:=(payload->>'posicao')::int; x:=b->'bolsa'->n; marca:=x->>1;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    if n is null or n<0 or i.id is null or i.id is distinct from payload->>'item' then return '{"erro":"mudou"}'; end if;
    empilha:=i.slot is null;
    tem:=case when marca is null then (select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0=i.id and e.value->>1 is null) else 1 end;
    feitas:=least(tem,rp_pixel_private.inteiro(payload->>'quantas',1,100000,1),rp_pixel_private.quantas_cabem(empilha,rp_pixel_private.deposito_ocupa(d.itens),espacos,
      (select coalesce(sum((e.value->>2)::int),0)::int from jsonb_array_elements(d.itens) e where e.value->>0=i.id)));
    if feitas<1 then return '{"erro":"depot_cheio"}'; end if;
    b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o) filter(where not(v.igual and v.r<=feitas)),'[]') from
      (select q.*,row_number() over(partition by q.igual order by q.o-1=n desc,q.o) r from
        (select e.value,e.o,case when marca is null then e.value->>0=i.id and e.value->>1 is null else e.o-1=n end igual from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) q) v));
    if marca is null then
      onde:=(select (e.o-1)::int from jsonb_array_elements(d.itens) with ordinality e(value,o) where e.value->>0=i.id and e.value->>1 is null limit 1);
      d.itens:=case when onde is null then d.itens||jsonb_build_array(jsonb_build_array(i.id,null,feitas,null))
        else jsonb_set(d.itens,array[onde::text,'2'],to_jsonb((d.itens->onde->>2)::int+feitas)) end;
    else
      dados:=jsonb_strip_nulls(jsonb_build_object('m',(select w.marks->marca from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch),
        't',case when c->'locks' ? marca then true end));
      if c->'joias' ? marca then dados:=dados||jsonb_build_object('j',c->'joias'->marca); end if;
      update rp_pixel_private.star_wallets w set marks=w.marks-marca,active_tag=nullif(w.active_tag,marca),revision=w.revision+1 where w.owner_id=me and w.hero=ch and w.marks ? marca;
      if c->'locks' ? marca then c:=c||jsonb_build_object('locks',(c->'locks')-marca); end if;
      d.itens:=d.itens||jsonb_build_array(jsonb_build_array(i.id,marca,1,nullif(dados,'{}'::jsonb)));
    end if;
  elsif op='depot_tirar' then
    -- Do depot (`item`, com a `marca` se tiver) para a mochila de quem está em jogo.
    marca:=nullif(payload->>'marca','');
    onde:=(select (e.o-1)::int from jsonb_array_elements(d.itens) with ordinality e(value,o) where e.value->>0=payload->>'item' and e.value->>1 is not distinct from marca limit 1);
    x:=d.itens->onde;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    if onde is null or i.id is null then return '{"erro":"mudou"}'; end if;
    empilha:=i.slot is null; tem:=(x->>2)::int;
    feitas:=least(tem,rp_pixel_private.inteiro(payload->>'quantas',1,100000,1),rp_pixel_private.quantas_cabem(empilha,rp_pixel_private.ocupa(rp_pixel_private.ids(b->'bolsa')),espaco,
      (select count(*)::int from jsonb_array_elements(b->'bolsa') e where e.value->>0=i.id)));
    if feitas<1 then return '{"erro":"cheia"}'; end if;
    d.itens:=case when feitas=tem then d.itens-onde else jsonb_set(d.itens,array[onde::text,'2'],to_jsonb(tem-feitas)) end;
    b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||(select jsonb_agg(jsonb_build_array(i.id,marca)) from generate_series(1,feitas)));
    dados:=x->3;
    if dados ? 'j' then c:=c||jsonb_build_object('joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')||jsonb_build_object(marca,dados->'j')); end if;
    if dados ? 't' then c:=c||jsonb_build_object('locks',coalesce(case when jsonb_typeof(c->'locks')='object' then c->'locks' end,'{}')||jsonb_build_object(marca,true)); end if;
    if dados ? 'm' then
      insert into rp_pixel_private.star_wallets(owner_id,hero,marks,revision) values(me,ch,jsonb_build_object(marca,dados->'m'),1)
        on conflict(owner_id,hero) do update set marks=rp_pixel_private.star_wallets.marks||excluded.marks,revision=rp_pixel_private.star_wallets.revision+1;
    end if;
  end if;
  if feitas is not null then update rp_pixel_private.deposito set itens=d.itens,mudou=clock_timestamp() where user_id=me; end if;
  return jsonb_build_object('c',c,'b',b,'detalhe',jsonb_strip_nulls(jsonb_build_object('item',i.id,'marca',marca,'quantas',feitas))
    ||jsonb_build_object('itens',d.itens,'espacos',espacos,'ocupa',rp_pixel_private.deposito_ocupa(d.itens),'premium',premium));
end $$;
revoke all on function rp_pixel_private.deposito_ocupa(jsonb),rp_pixel_private.quantas_cabem(boolean,int,int,int),rp_pixel_private.deposito_mexe(uuid,text,text,jsonb,jsonb,jsonb,int) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('depot_guardar' in src)=0 then
    antes:=src;src:=replace(src,$a$'encantar_rolar','encantar_escolher') and not na_vila then erro:='longe_da_vila'; end if;$a$,$b$'encantar_rolar','encantar_escolher','depot_abrir','depot_guardar','depot_tirar') and not na_vila then erro:='longe_da_vila'; end if;$b$);
    if src=antes then raise exception 'depot: lista da vila mudou'; end if;
    antes:=src;src:=replace(src,$a$  elsif op='pet_adotar' then$a$,$b$  elsif op in('depot_abrir','depot_guardar','depot_tirar') then
    -- Depot da conta (depot.sql): o baú do salão.
    x:=rp_pixel_private.deposito_mexe(me,ch,op,payload,c,b,(f->>'espacos')::int); erro:=x->>'erro';
    if erro is null then
      c:=x->'c'; b:=x->'b'; detalhe:=x->'detalhe';
      if op<>'depot_abrir' then perform rp_pixel_private.anotar(me,ch,op,(c->>'gold')::bigint,(c->>'gold')::bigint,detalhe-array['itens','espacos','ocupa','premium']); end if;
    end if;
  elsif op='pet_adotar' then$b$);
    if src=antes then raise exception 'depot: operações da mochila mudaram'; end if;
    execute src;
  end if;
end $migration$;
