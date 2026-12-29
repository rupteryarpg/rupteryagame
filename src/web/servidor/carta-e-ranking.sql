-- Ranking de nível e de Poder e carta do herói (pedido do dono, 27/12/2026: "a carta do heroi seria bom um 'ranking' level e poder também com as
-- cartinhas quando clicasse"). Porta de sempre: rp_guilda → guilda_command.
--  · 'ranking' {tipo: 'nivel' | 'poder', classe}: os 50 primeiros, a hora em que a lista foi feita e a posição de quem pediu. Antes, cada abertura media
--    até 400 fichas na hora; agora o Poder fica guardado por herói (ranking_herois) e a lista se refaz no máximo uma vez a cada `minutos`, medindo só
--    as contas que mudaram. Os rankings da GvG continuam como eram.
--  · 'carta' {codigo}: a carta de um herói do ranking. Sem `codigo`, a do herói em uso. `codigo` é sorteado aqui e não diz nada da conta.
--    A carta leva só o que é do personagem: nome, classe, visual, nível, Poder, peças vestidas, jóias delas, pet, guilda e posições. Nada de e-mail, id
--    da conta, ouro, mochila ou atributos.
--  · Ajuste sem publicar nada, em ranking_vez: `minutos` entre uma lista e outra e `com_dev`. Com com_dev=false, as contas do menu DEV (conta_dev)
--    saem do ranking: update rp_pixel_private.ranking_vez set com_dev=false;
--  · Mudou a conta do Poder ou o catálogo? `select rp_pixel_private.ranking_atualizar(true);` mede todo mundo de novo.
-- Não muda conta, herói, item, ouro nem nível: só cria duas tabelas e quatro funções e acrescenta um desvio no começo de guilda_command.
-- Se o trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-carta-e-ranking.sql.
create table if not exists rp_pixel_private.ranking_herois(
  codigo uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  classe text not null, nick text not null, nivel integer not null, xp bigint not null, poder integer not null, visual text,
  dev boolean not null default false, marca text not null, medido timestamptz not null,
  unique(user_id,classe));
create index if not exists ranking_por_nivel on rp_pixel_private.ranking_herois(nivel desc,xp desc);
create index if not exists ranking_por_poder on rp_pixel_private.ranking_herois(poder desc,xp desc);
create table if not exists rp_pixel_private.ranking_vez(unico boolean primary key default true check(unico), feito timestamptz not null default '-infinity',
  minutos integer not null default 5 check(minutos between 1 and 1440), com_dev boolean not null default true);
alter table rp_pixel_private.ranking_herois enable row level security;
alter table rp_pixel_private.ranking_vez enable row level security;
revoke all on rp_pixel_private.ranking_herois,rp_pixel_private.ranking_vez from public,anon,authenticated,service_role;
insert into rp_pixel_private.ranking_vez default values on conflict(unico) do nothing;

-- Mede os heróis de uma conta. O que está em uso é medido sempre; os outros, só se a ficha mudou desde a última vez.
create or replace function rp_pixel_private.ranking_medir(conta uuid,t timestamptz default clock_timestamp(),tudo boolean default false) returns void
language plpgsql security definer set search_path to '' as $$
declare w rp_pixel_private.world_accounts%rowtype; h record; m text; e_dev boolean:=rp_pixel_private.conta_dev(conta);
begin
  select * into w from rp_pixel_private.world_accounts where user_id=conta;
  delete from rp_pixel_private.ranking_herois r where r.user_id=conta and jsonb_typeof(w.data->'characters'->r.classe) is distinct from 'object';
  for h in select e.key classe,e.value c from jsonb_each(case when jsonb_typeof(w.data->'characters')='object' then w.data->'characters' else '{}' end) e
    where jsonb_typeof(e.value)='object' and e.key in(select id from rp_pixel_private.cat_herois) order by e.key loop
    m:=md5((h.c-array['bag','gold','kills','pots','hp','mp'])::text||coalesce(w.data->>'nick',''));
    if not tudo and h.classe is distinct from w.active and exists(select from rp_pixel_private.ranking_herois r where r.user_id=conta and r.classe=h.classe and r.marca=m) then continue; end if;
    insert into rp_pixel_private.ranking_herois as r(user_id,classe,nick,nivel,xp,poder,visual,dev,marca,medido)
    values(conta,h.classe,coalesce(h.c->>'nick',w.data->>'nick','?'),coalesce((h.c->>'level')::int,1),coalesce((h.c->>'xp')::bigint,0),
      rp_pixel_private.poder(rp_pixel_private.fazer_ficha(conta,h.classe,h.c)),h.c->>'outfit',e_dev,m,t)
    on conflict(user_id,classe) do update set nick=excluded.nick,nivel=excluded.nivel,xp=excluded.xp,poder=excluded.poder,visual=excluded.visual,dev=excluded.dev,marca=excluded.marca,medido=excluded.medido;
  end loop;
end $$;

-- Refaz a lista quando ela passou da hora, medindo só as contas gravadas depois da última medida delas. Um pedido por vez faz o trabalho e os outros
-- leem a que está guardada; se passar de 0,4 s, o resto fica para quem abrir 20 segundos depois.
create or replace function rp_pixel_private.ranking_atualizar(tudo boolean default false) returns timestamptz
language plpgsql security definer set search_path to '' as $$
declare t timestamptz:=clock_timestamp(); v rp_pixel_private.ranking_vez%rowtype; c uuid; ate timestamptz:=t;
begin
  select * into v from rp_pixel_private.ranking_vez;
  if not tudo and v.feito>t-make_interval(mins=>v.minutos) then return v.feito; end if;
  if not pg_try_advisory_xact_lock(89263471) then return greatest(v.feito,t-interval '1 day'); end if;
  delete from rp_pixel_private.ranking_herois r where not exists(select from rp_pixel_private.world_accounts w where w.user_id=r.user_id);
  for c in select w.user_id from rp_pixel_private.world_accounts w
      where tudo or coalesce(w.saved_at,'-infinity')>coalesce((select max(r.medido) from rp_pixel_private.ranking_herois r where r.user_id=w.user_id),'-infinity')
        or not exists(select from rp_pixel_private.ranking_herois r where r.user_id=w.user_id)
      order by w.saved_at nulls last loop
    perform rp_pixel_private.ranking_medir(c,t,tudo);
    if not tudo and clock_timestamp()>t+interval '400 milliseconds' then ate:=t-make_interval(mins=>v.minutos)+interval '20 seconds';exit; end if;
  end loop;
  update rp_pixel_private.ranking_vez set feito=ate where unico;-- com filtro: no Supabase, o pedido do jogo não pode gravar sem where (safeupdate)
  return t;
end $$;

create or replace function rp_pixel_private.ranking_lista(me uuid,payload jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare p_tipo text:=coalesce(payload->>'tipo','nivel'); filtro text:=nullif(payload->>'classe',''); feito timestamptz; com_dev boolean; lista jsonb; eu rp_pixel_private.ranking_herois%rowtype; pos int; usado text;
begin
  if p_tipo not in('nivel','poder') then raise exception 'invalid_payload'; end if;
  feito:=rp_pixel_private.ranking_atualizar();
  select v.com_dev into com_dev from rp_pixel_private.ranking_vez v;
  -- O meu herói em uso entra sempre com o número de agora.
  select active into usado from rp_pixel_private.world_accounts where user_id=me;
  if not exists(select from rp_pixel_private.ranking_herois r where r.user_id=me and r.classe=usado and r.medido>clock_timestamp()-interval '15 seconds') then perform rp_pixel_private.ranking_medir(me); end if;
  select * into eu from rp_pixel_private.ranking_herois r where r.user_id=me and r.classe=usado and (com_dev or not r.dev);
  select coalesce(jsonb_agg(jsonb_build_object('codigo',q.codigo,'nick',q.nick,'classe',q.classe,'nivel',q.nivel,'poder',q.poder,'eu',q.user_id=me,
      'visual',q.visual,
      'guilda',(select gg.nome from rp_pixel_private.guilda_membros gm join rp_pixel_private.guildas gg on gg.id=gm.guilda_id where gm.user_id=q.user_id)) order by q.n),'[]') into lista
  from (select r.*,row_number() over(order by case when p_tipo='poder' then r.poder else r.nivel end desc,r.xp desc,r.codigo) n from rp_pixel_private.ranking_herois r
    where (com_dev or not r.dev) and (filtro is null or r.classe=filtro) order by n limit 50) q;
  if eu.codigo is not null and (filtro is null or eu.classe=filtro) then
    pos:=rp_pixel_private.ranking_posicao(eu,p_tipo,filtro,com_dev);
  end if;
  return jsonb_build_object('ranking',lista,'tipo',p_tipo,'classe',filtro,'ha',greatest(0,floor(extract(epoch from clock_timestamp()-feito))),
    'minha',case when eu.codigo is not null then jsonb_build_object('codigo',eu.codigo,'nick',eu.nick,'classe',eu.classe,'nivel',eu.nivel,'poder',eu.poder,'pos',pos) end);
end $$;

create or replace function rp_pixel_private.ranking_posicao(h rp_pixel_private.ranking_herois,p_tipo text,filtro text,com_dev boolean) returns integer
language sql stable security definer set search_path to '' as $$
  select 1+count(*)::int from rp_pixel_private.ranking_herois r where (com_dev or not r.dev) and (filtro is null or r.classe=filtro)
    and (case when p_tipo='poder' then r.poder>h.poder or r.poder=h.poder and (r.xp,h.codigo)>(h.xp,r.codigo) else r.nivel>h.nivel or r.nivel=h.nivel and (r.xp,h.codigo)>(h.xp,r.codigo) end)
$$;

create or replace function rp_pixel_private.carta_do_heroi(me uuid,payload jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare h rp_pixel_private.ranking_herois%rowtype; w rp_pixel_private.world_accounts%rowtype; c jsonb; com_dev boolean; t timestamptz:=clock_timestamp();
begin
  select v.com_dev into com_dev from rp_pixel_private.ranking_vez v;
  if nullif(payload->>'codigo','') is null then
    select * into w from rp_pixel_private.world_accounts where user_id=me;
    if w.active is null or w.data->'characters'->w.active is null then raise exception 'enter_online_first'; end if;
    perform rp_pixel_private.ranking_medir(me,t);
    select * into h from rp_pixel_private.ranking_herois where user_id=me and classe=w.active;
  else
    if payload->>'codigo' !~ '^[0-9a-f-]{36}$' then raise exception 'carta_sumiu'; end if;
    select * into h from rp_pixel_private.ranking_herois where codigo=(payload->>'codigo')::uuid and (com_dev or not dev or user_id=me);
    if h.codigo is null then raise exception 'carta_sumiu'; end if;
    select * into w from rp_pixel_private.world_accounts where user_id=h.user_id;
    -- Mudou desde a medida: mede de novo, no máximo uma vez por minuto para os outros.
    if w.saved_at>h.medido and (h.user_id=me or h.medido<t-interval '1 minute') then
      perform rp_pixel_private.ranking_medir(h.user_id,t);
      select * into h from rp_pixel_private.ranking_herois where codigo=h.codigo;
      if h.codigo is null then raise exception 'carta_sumiu'; end if;
    end if;
  end if;
  c:=w.data->'characters'->h.classe;
  return jsonb_build_object('carta',jsonb_build_object('codigo',h.codigo,'eu',h.user_id=me,'nick',h.nick,'classe',h.classe,'visual',h.visual,'nivel',h.nivel,'poder',h.poder,
    'equipamento',(select coalesce(jsonb_object_agg(e.key,e.value),'{}') from jsonb_each_text(case when jsonb_typeof(c->'equipment')='object' then c->'equipment' else '{}' end) e
      where e.key in('helmet','chest','hands','legs','boots','weapon','offhand','neck','ring','ring2')),
    'joias',(select coalesce(jsonb_object_agg(k.key,c->'joias'->k.value),'{}') from jsonb_each_text(case when jsonb_typeof(c->'starKeys'->'equipment')='object' then c->'starKeys'->'equipment' else '{}' end) k
      where jsonb_typeof(c->'joias'->k.value->'s')='number' and k.key in('helmet','chest','hands','legs','boots','weapon','offhand','neck','ring','ring2')),
    'pet',case when jsonb_typeof(c->'pets'->'tem')='array' and c->'pets'->'tem' ? (c->'pets'->>'ativo') then c->'pets'->>'ativo' end,
    'guilda',(select gg.nome from rp_pixel_private.guilda_membros gm join rp_pixel_private.guildas gg on gg.id=gm.guilda_id where gm.user_id=h.user_id),
    'pos',case when com_dev or not h.dev then jsonb_build_object('nivel',rp_pixel_private.ranking_posicao(h,'nivel',null,com_dev),'poder',rp_pixel_private.ranking_posicao(h,'poder',null,com_dev)) end));
end $$;
revoke all on function rp_pixel_private.ranking_medir(uuid,timestamptz,boolean),rp_pixel_private.ranking_atualizar(boolean),rp_pixel_private.ranking_lista(uuid,jsonb),
  rp_pixel_private.ranking_posicao(rp_pixel_private.ranking_herois,text,text,boolean),rp_pixel_private.carta_do_heroi(uuid,jsonb) from public,anon,authenticated,service_role;

do $migration$
declare src text; par text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.guilda_command(text,jsonb)'::regprocedure);
  if position('carta_do_heroi' in src)>0 then return; end if;
  foreach par slice 1 in array array[
    [$a$'inspecionar','ranking') then raise exception 'invalid_operation'; end if;$a$,$b$'inspecionar','ranking','carta') then raise exception 'invalid_operation'; end if;
  if op='carta' then return rp_pixel_private.carta_do_heroi(me,payload); end if;
  if op='ranking' and coalesce(payload->>'tipo','nivel') in('nivel','poder') then return rp_pixel_private.ranking_lista(me,payload); end if;$b$]] loop
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'carta-e-ranking: guilda_command mudou'; end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
end $migration$;
-- A primeira lista já sai pronta.
select rp_pixel_private.ranking_atualizar(true);
