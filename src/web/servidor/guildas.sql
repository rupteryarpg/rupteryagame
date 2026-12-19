-- Guildas, inspeção de jogadores, rankings e GvG 5x5.
-- Guilda: criar pede nível 50 e 50.000 de ouro (do personagem em uso); até 30 membros; cargos líder, oficial e membro.
-- O cargo aparece como título acima do nome, junto do nome da guilda (o nível saiu do nome).
-- GvG: abre todo dia das 19h às 20h (horário de Brasília). Líder ou oficial inscreve 5 membros online; duas guildas
-- na fila viram uma partida com modo sorteado: tomar o ponto, deathmatch (abates) ou empurrar o carrinho.
-- A arena é separada do mundo; o servidor guarda posição, vida de GvG (0 a 100), golpes, placar e o vencedor.
-- Pontos: vitória 3 e empate 1 para a guilda; o herói soma abates + 3 por vitória (1 por empate) + 1 por jogar.
-- Temporada: de sábado a sexta. No sábado e no domingo, quem jogou pega a recompensa da temporada que terminou.
-- Não altera contas, personagens nem itens já existentes. Rodar de novo não muda nada.

-- ───────────── Tabelas ─────────────
create table if not exists rp_pixel_private.guildas(
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  chave text not null unique,
  lider uuid not null references auth.users(id) on delete cascade,
  criada timestamptz not null default now(),
  pontos int not null default 0, vitorias int not null default 0, derrotas int not null default 0, empates int not null default 0);
create table if not exists rp_pixel_private.guilda_membros(
  user_id uuid primary key references auth.users(id) on delete cascade,
  guilda_id uuid not null references rp_pixel_private.guildas(id) on delete cascade,
  cargo text not null default 'membro' check(cargo in('lider','oficial','membro')),
  entrou timestamptz not null default now());
create index if not exists guilda_membros_guilda on rp_pixel_private.guilda_membros(guilda_id);
create table if not exists rp_pixel_private.guilda_convites(
  user_id uuid primary key references auth.users(id) on delete cascade,
  guilda_id uuid not null references rp_pixel_private.guildas(id) on delete cascade,
  por uuid not null, expira timestamptz not null);

create table if not exists rp_pixel_private.gvg_config(
  id int primary key default 1 check(id=1),
  abre time not null default '19:00', fecha time not null default '20:00',
  sempre boolean not null default false,
  duracao interval not null default '6 minutes', preparo interval not null default '15 seconds');
insert into rp_pixel_private.gvg_config(id) values(1) on conflict do nothing;
create table if not exists rp_pixel_private.gvg_fila(
  guilda_id uuid primary key references rp_pixel_private.guildas(id) on delete cascade,
  membros uuid[] not null, por uuid not null, criada timestamptz not null default now());
create table if not exists rp_pixel_private.gvg_partidas(
  id uuid primary key default gen_random_uuid(),
  modo text not null check(modo in('ponto','abates','carrinho')),
  guilda_a uuid references rp_pixel_private.guildas(id) on delete set null,
  guilda_b uuid references rp_pixel_private.guildas(id) on delete set null,
  nome_a text not null, nome_b text not null,
  inicio timestamptz not null, fim timestamptz not null, tick timestamptz not null,
  placar_a numeric not null default 0, placar_b numeric not null default 0, carrinho numeric not null default 1024,
  vencedor text check(vencedor in('a','b','empate','nenhum')), encerrada timestamptz, temporada date not null);
create table if not exists rp_pixel_private.gvg_lutadores(
  partida_id uuid not null references rp_pixel_private.gvg_partidas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  lado text not null check(lado in('a','b')),
  nick text not null, classe text not null, outfit text, gesture jsonb,
  x double precision not null, y double precision not null, dir int not null default 3, flip boolean not null default false, moving boolean not null default false,
  hp int not null default 100, morreu timestamptz, ultimo_golpe timestamptz not null default '-infinity', cd jsonb not null default '{}',
  abates int not null default 0, mortes int not null default 0, visto timestamptz, saiu boolean not null default false,
  primary key(partida_id,user_id));
create index if not exists gvg_lutadores_conta on rp_pixel_private.gvg_lutadores(user_id);
create table if not exists rp_pixel_private.gvg_temporada_guildas(
  temporada date not null, guilda_id uuid not null references rp_pixel_private.guildas(id) on delete cascade,
  pontos int not null default 0, vitorias int not null default 0, derrotas int not null default 0, empates int not null default 0,
  primary key(temporada,guilda_id));
create table if not exists rp_pixel_private.gvg_temporada_herois(
  temporada date not null, user_id uuid not null references auth.users(id) on delete cascade,
  nick text not null, classe text not null, guilda_id uuid references rp_pixel_private.guildas(id) on delete set null,
  pontos int not null default 0, abates int not null default 0, partidas int not null default 0, vitorias int not null default 0,
  primary key(temporada,user_id));
create table if not exists rp_pixel_private.gvg_premios(
  user_id uuid not null references auth.users(id) on delete cascade, temporada date not null, ouro bigint not null,
  quando timestamptz not null default now(), primary key(user_id,temporada));

alter table rp_pixel_private.guildas enable row level security;
alter table rp_pixel_private.guilda_membros enable row level security;
alter table rp_pixel_private.guilda_convites enable row level security;
alter table rp_pixel_private.gvg_config enable row level security;
alter table rp_pixel_private.gvg_fila enable row level security;
alter table rp_pixel_private.gvg_partidas enable row level security;
alter table rp_pixel_private.gvg_lutadores enable row level security;
alter table rp_pixel_private.gvg_temporada_guildas enable row level security;
alter table rp_pixel_private.gvg_temporada_herois enable row level security;
alter table rp_pixel_private.gvg_premios enable row level security;
revoke all on rp_pixel_private.guildas,rp_pixel_private.guilda_membros,rp_pixel_private.guilda_convites,rp_pixel_private.gvg_config,
  rp_pixel_private.gvg_fila,rp_pixel_private.gvg_partidas,rp_pixel_private.gvg_lutadores,rp_pixel_private.gvg_temporada_guildas,
  rp_pixel_private.gvg_temporada_herois,rp_pixel_private.gvg_premios from public,anon,authenticated;

-- ───────────── Regras fixas ─────────────
-- Temporada: começa no sábado (horário de Brasília) e termina na sexta.
create or replace function rp_pixel_private.gvg_temporada(t timestamptz) returns date language sql stable set search_path to '' as $$
  select (date_trunc('week',(t at time zone 'America/Sao_Paulo')+interval '2 days')-interval '2 days')::date
$$;
create or replace function rp_pixel_private.gvg_aberta(t timestamptz) returns boolean language sql stable set search_path to '' as $$
  select c.sempre or ((t at time zone 'America/Sao_Paulo')::time>=c.abre and (t at time zone 'America/Sao_Paulo')::time<c.fecha) from rp_pixel_private.gvg_config c where c.id=1
$$;
-- Arena 64x48 casas: chão de x 8 a 55 e y 14 a 33, com quatro pilares 2x2 de cobertura.
create or replace function rp_pixel_private.gvg_piso(x double precision,y double precision) returns boolean language sql immutable set search_path to '' as $$
  select floor(x/32) between 8 and 55 and floor(y/32) between 14 and 33
    and not (floor(x/32) between 19 and 20 and (floor(y/32) between 17 and 18 or floor(y/32) between 29 and 30))
    and not (floor(x/32) between 43 and 44 and (floor(y/32) between 17 and 18 or floor(y/32) between 29 and 30))
$$;
-- Poder: um número só para comparar personagens no ranking.
create or replace function rp_pixel_private.poder(f jsonb) returns int language sql immutable set search_path to '' as $$
  select round(((f->>'atk')::numeric*8+(f->>'def')::numeric*4+(f->>'mdef')::numeric*3+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
    +coalesce((f->>'crit')::numeric,0)*6)*coalesce((f->>'poder')::numeric,1))::int
$$;

-- ───────────── Guilda, inspeção e rankings ─────────────
create or replace function rp_pixel_private.guilda_command(op text,payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path to '' as $$
declare me uuid:=auth.uid(); t timestamptz:=clock_timestamp(); eu rp_pixel_private.guilda_membros%rowtype; g rp_pixel_private.guildas%rowtype;
  alvo uuid; outro rp_pixel_private.guilda_membros%rowtype; conta rp_pixel_private.world_accounts%rowtype; c jsonb; heroi text; p_nome text; ouro bigint;
  conv rp_pixel_private.guilda_convites%rowtype; a rp_pixel_private.players%rowtype; b rp_pixel_private.players%rowtype; resultado jsonb; p_tipo text; filtro text;
  temp date:=rp_pixel_private.gvg_temporada(clock_timestamp());
begin
  if me is null then raise exception 'authentication_required'; end if;
  if payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>2048 then raise exception 'invalid_payload'; end if;
  if op is null or op not in('status','criar','convidar','aceitar','recusar','sair','expulsar','promover','rebaixar','lideranca','inspecionar','ranking') then raise exception 'invalid_operation'; end if;
  if op not in('status','ranking') and not exists(select from rp_pixel_private.players where user_id=me and updated_at>t-interval '15 seconds') then raise exception 'enter_online_first'; end if;
  if op not in('status','ranking','inspecionar') then perform pg_advisory_xact_lock(89263452); end if;
  select * into eu from rp_pixel_private.guilda_membros where user_id=me;
  if eu.user_id is not null then select * into g from rp_pixel_private.guildas where id=eu.guilda_id; end if;
  if op in('convidar','expulsar','promover','rebaixar','lideranca','inspecionar') then
    alvo:=(payload->>'target')::uuid;
    if alvo is null or alvo=me then raise exception 'invalid_target'; end if;
    select * into outro from rp_pixel_private.guilda_membros where user_id=alvo;
  end if;

  if op='criar' then
    if eu.user_id is not null then raise exception 'ja_tem_guilda'; end if;
    p_nome:=btrim(regexp_replace(coalesce(payload->>'nome',''),'\s+',' ','g'));
    if p_nome !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 _-]{3,16}$' or length(rp_pixel_private.chave_nome(p_nome))<3 then raise exception 'nome_guilda_invalido'; end if;
    if exists(select from rp_pixel_private.guildas where chave=rp_pixel_private.chave_nome(p_nome)) then raise exception 'nome_em_uso'; end if;
    select * into conta from rp_pixel_private.world_accounts where user_id=me for update;
    heroi:=conta.active; c:=conta.data->'characters'->heroi;
    if heroi is null or c is null then raise exception 'enter_online_first'; end if;
    if coalesce((c->>'level')::int,1)<50 then raise exception 'nivel_baixo'; end if;
    ouro:=coalesce((c->>'gold')::bigint,0);
    if ouro<50000 then raise exception 'sem_ouro'; end if;
    update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',heroi,'gold'],to_jsonb(ouro-50000)) where user_id=me;
    perform rp_pixel_private.anotar(me,heroi,'guilda',ouro,ouro-50000,jsonb_build_object('nome',p_nome));
    insert into rp_pixel_private.guildas(nome,chave,lider) values(p_nome,rp_pixel_private.chave_nome(p_nome),me) returning * into g;
    insert into rp_pixel_private.guilda_membros(user_id,guilda_id,cargo) values(me,g.id,'lider');
    delete from rp_pixel_private.guilda_convites where user_id=me;
    select * into eu from rp_pixel_private.guilda_membros where user_id=me;
  elsif op='convidar' then
    if eu.cargo is null or eu.cargo='membro' then raise exception 'so_lider_ou_oficial'; end if;
    if outro.user_id is not null then raise exception 'ja_tem_guilda'; end if;
    if not exists(select from rp_pixel_private.players where user_id=alvo and updated_at>t-interval '15 seconds') then raise exception 'target_offline'; end if;
    if (select count(*) from rp_pixel_private.guilda_membros where guilda_id=g.id)>=30 then raise exception 'guilda_cheia'; end if;
    if exists(select from rp_pixel_private.guilda_convites where user_id=alvo and expira>t and guilda_id<>g.id) then raise exception 'invite_pending'; end if;
    insert into rp_pixel_private.guilda_convites(user_id,guilda_id,por,expira) values(alvo,g.id,me,t+interval '60 seconds')
      on conflict(user_id) do update set guilda_id=excluded.guilda_id,por=excluded.por,expira=excluded.expira;
  elsif op='aceitar' then
    if eu.user_id is not null then raise exception 'ja_tem_guilda'; end if;
    select * into conv from rp_pixel_private.guilda_convites where user_id=me and expira>t for update;
    if conv.user_id is null then raise exception 'invite_expired'; end if;
    if (select count(*) from rp_pixel_private.guilda_membros where guilda_id=conv.guilda_id)>=30 then raise exception 'guilda_cheia'; end if;
    insert into rp_pixel_private.guilda_membros(user_id,guilda_id,cargo) values(me,conv.guilda_id,'membro');
    delete from rp_pixel_private.guilda_convites where user_id=me;
    select * into eu from rp_pixel_private.guilda_membros where user_id=me;
    select * into g from rp_pixel_private.guildas where id=eu.guilda_id;
  elsif op='recusar' then
    delete from rp_pixel_private.guilda_convites where user_id=me;
  elsif op='sair' then
    if eu.user_id is null then raise exception 'sem_guilda'; end if;
    if exists(select from rp_pixel_private.gvg_lutadores l join rp_pixel_private.gvg_partidas pt on pt.id=l.partida_id where l.user_id=me and pt.vencedor is null) then raise exception 'em_gvg'; end if;
    if eu.cargo='lider' then
      if exists(select from rp_pixel_private.guilda_membros where guilda_id=g.id and user_id<>me) then raise exception 'passe_a_lideranca'; end if;
      delete from rp_pixel_private.guildas where id=g.id;
    else
      delete from rp_pixel_private.guilda_membros where user_id=me;
      update rp_pixel_private.gvg_fila set membros=array_remove(membros,me) where guilda_id=g.id;
      delete from rp_pixel_private.gvg_fila where guilda_id=g.id and cardinality(membros)<5;
    end if;
    eu:=null;g:=null;
  elsif op='expulsar' then
    if outro.guilda_id is distinct from eu.guilda_id then raise exception 'fora_da_guilda'; end if;
    if not (eu.cargo='lider' and outro.cargo<>'lider' or eu.cargo='oficial' and outro.cargo='membro') then raise exception 'sem_permissao'; end if;
    if exists(select from rp_pixel_private.gvg_lutadores l join rp_pixel_private.gvg_partidas pt on pt.id=l.partida_id where l.user_id=alvo and pt.vencedor is null) then raise exception 'em_gvg'; end if;
    delete from rp_pixel_private.guilda_membros where user_id=alvo;
    update rp_pixel_private.gvg_fila set membros=array_remove(membros,alvo) where guilda_id=g.id;
    delete from rp_pixel_private.gvg_fila where guilda_id=g.id and cardinality(membros)<5;
  elsif op in('promover','rebaixar') then
    if eu.cargo is distinct from 'lider' then raise exception 'so_lider'; end if;
    if outro.guilda_id is distinct from eu.guilda_id then raise exception 'fora_da_guilda'; end if;
    update rp_pixel_private.guilda_membros set cargo=case when op='promover' then 'oficial' else 'membro' end where user_id=alvo;
  elsif op='lideranca' then
    if eu.cargo is distinct from 'lider' then raise exception 'so_lider'; end if;
    if outro.guilda_id is distinct from eu.guilda_id then raise exception 'fora_da_guilda'; end if;
    update rp_pixel_private.guilda_membros set cargo='oficial' where user_id=me;
    update rp_pixel_private.guilda_membros set cargo='lider' where user_id=alvo;
    update rp_pixel_private.guildas set lider=alvo where id=g.id;
    select * into eu from rp_pixel_private.guilda_membros where user_id=me;
  elsif op='inspecionar' then
    -- Só quem está perto (mesmo andar, até 50 casas) ou na mesma partida de GvG. Mostra o que o outro jogador já vê: classe, roupa e equipamento.
    select * into a from rp_pixel_private.players where user_id=me;
    select * into b from rp_pixel_private.players where user_id=alvo;
    if b.user_id is null or b.updated_at<t-interval '15 seconds' then raise exception 'target_offline'; end if;
    if not (floor(a.y/2048)=floor(b.y/2048) and abs(a.x-b.x)<1600 and abs(a.y-b.y)<1600)
       and not exists(select from rp_pixel_private.gvg_lutadores x join rp_pixel_private.gvg_lutadores y on y.partida_id=x.partida_id where x.user_id=me and y.user_id=alvo) then raise exception 'longe_demais'; end if;
    select * into conta from rp_pixel_private.world_accounts where user_id=alvo;
    c:=conta.data->'characters'->conta.active;
    return jsonb_build_object('jogador',jsonb_build_object('id',alvo,'nick',conta.data->>'nick','classe',conta.active,'nivel',coalesce((c->>'level')::int,1),
      'equipamento',case when jsonb_typeof(c->'equipment')='object' then c->'equipment' else '{}' end,
      'marcas',coalesce(c->'starKeys'->'equipment','{}'),
      'graus',coalesce(c->'graus','{}'),
      'guilda',(select gg.nome from rp_pixel_private.guildas gg where gg.id=outro.guilda_id),'cargo',outro.cargo,
      'poder',rp_pixel_private.poder(rp_pixel_private.fazer_ficha(alvo,conta.active,c))));
  elsif op='ranking' then
    p_tipo:=coalesce(payload->>'tipo','nivel');filtro:=nullif(payload->>'classe','');
    if p_tipo not in('nivel','poder','gvg_guildas','gvg_herois') then raise exception 'invalid_payload'; end if;
    if p_tipo in('nivel','poder') then
      with personagens as (
        select w.user_id,e.key classe,coalesce(e.value->>'nick',w.data->>'nick') nick,coalesce((e.value->>'level')::int,1) nivel,coalesce((e.value->>'xp')::bigint,0) xp,e.value c
        from rp_pixel_private.world_accounts w cross join lateral jsonb_each(case when jsonb_typeof(w.data->'characters')='object' then w.data->'characters' else '{}' end) e
        where jsonb_typeof(e.value)='object' and (filtro is null or e.key=filtro) and e.key in(select id from rp_pixel_private.cat_herois)),
      topo as (select * from personagens order by nivel desc,xp desc limit case when p_tipo='poder' then 400 else 50 end),
      medidos as (select tp.*,case when p_tipo='poder' then rp_pixel_private.poder(rp_pixel_private.fazer_ficha(tp.user_id,tp.classe,tp.c)) else 0 end poder from topo tp)
      select coalesce(jsonb_agg(jsonb_build_object('nick',m.nick,'classe',m.classe,'nivel',m.nivel,'poder',m.poder,'eu',m.user_id=me,
          'guilda',(select gg.nome from rp_pixel_private.guilda_membros gm join rp_pixel_private.guildas gg on gg.id=gm.guilda_id where gm.user_id=m.user_id))
        order by case when p_tipo='poder' then m.poder else m.nivel end desc,m.xp desc),'[]') into resultado
      from (select * from medidos order by case when p_tipo='poder' then poder else nivel end desc,xp desc limit 50) m;
    elsif p_tipo='gvg_guildas' then
      select coalesce(jsonb_agg(jsonb_build_object('nome',gg.nome,'semana',coalesce(s.pontos,0),'total',gg.pontos,'vitorias',gg.vitorias,'derrotas',gg.derrotas,'empates',gg.empates,
          'membros',(select count(*) from rp_pixel_private.guilda_membros gm where gm.guilda_id=gg.id),'eu',gg.id=eu.guilda_id)
        order by coalesce(s.pontos,0) desc,gg.pontos desc,gg.criada),'[]') into resultado
      from (select * from rp_pixel_private.guildas order by pontos desc limit 200) gg left join rp_pixel_private.gvg_temporada_guildas s on s.guilda_id=gg.id and s.temporada=temp;
      select coalesce(jsonb_agg(x order by (x->>'semana')::int desc,(x->>'total')::int desc),'[]') into resultado from (select jsonb_array_elements(resultado) x limit 50) q;
    else
      select coalesce(jsonb_agg(jsonb_build_object('nick',h.nick,'classe',h.classe,'semana',h.pontos,'abates',h.abates,'partidas',h.partidas,'vitorias',h.vitorias,
          'total',(select sum(z.pontos) from rp_pixel_private.gvg_temporada_herois z where z.user_id=h.user_id),
          'guilda',(select gg.nome from rp_pixel_private.guildas gg where gg.id=h.guilda_id),'eu',h.user_id=me) order by h.pontos desc,h.abates desc),'[]') into resultado
      from (select * from rp_pixel_private.gvg_temporada_herois where temporada=temp and (filtro is null or gvg_temporada_herois.classe=filtro) order by pontos desc,abates desc limit 50) h;
    end if;
    return jsonb_build_object('ranking',resultado,'tipo',p_tipo,'classe',filtro,'temporada',temp);
  end if;

  -- Resposta comum: a minha guilda, os membros e o convite pendente.
  select * into eu from rp_pixel_private.guilda_membros where user_id=me;
  if eu.user_id is not null then select * into g from rp_pixel_private.guildas where id=eu.guilda_id; else g:=null; end if;
  select * into conv from rp_pixel_private.guilda_convites where user_id=me and expira>t;
  return jsonb_build_object(
    'guilda',case when g.id is not null then jsonb_build_object('id',g.id,'nome',g.nome,'cargo',eu.cargo,'pontos',g.pontos,'vitorias',g.vitorias,'derrotas',g.derrotas,'empates',g.empates,
      'semana',coalesce((select s.pontos from rp_pixel_private.gvg_temporada_guildas s where s.guilda_id=g.id and s.temporada=temp),0),
      'membros',(select coalesce(jsonb_agg(jsonb_build_object('id',m.user_id,'nick',coalesce(w.data->>'nick','?'),'cargo',m.cargo,'classe',w.active,
          'nivel',coalesce((w.data->'characters'->w.active->>'level')::int,1),'online',coalesce(pl.updated_at>t-interval '15 seconds',false))
        order by case m.cargo when 'lider' then 0 when 'oficial' then 1 else 2 end,coalesce(pl.updated_at>t-interval '15 seconds',false) desc,m.entrou),'[]')
        from rp_pixel_private.guilda_membros m left join rp_pixel_private.world_accounts w on w.user_id=m.user_id left join rp_pixel_private.players pl on pl.user_id=m.user_id
        where m.guilda_id=g.id)) end,
    'convite',case when conv.user_id is not null then jsonb_build_object('guilda',(select gg.nome from rp_pixel_private.guildas gg where gg.id=conv.guilda_id),
      'por',(select w.data->>'nick' from rp_pixel_private.world_accounts w where w.user_id=conv.por),'expira',conv.expira) end,
    'ouro',case when op='criar' then (select (w.data->'characters'->w.active->>'gold')::bigint from rp_pixel_private.world_accounts w where w.user_id=me) end,
    'agora',t);
end $$;

-- ───────────── GvG ─────────────
-- Encerra a partida: guarda o vencedor e soma os pontos da temporada.
create or replace function rp_pixel_private.gvg_encerrar(pid uuid,quem text,t timestamptz) returns void
language plpgsql security definer set search_path to '' as $$
declare pt rp_pixel_private.gvg_partidas%rowtype; l record; ganho int;
begin
  update rp_pixel_private.gvg_partidas set vencedor=quem,encerrada=t where id=pid and vencedor is null returning * into pt;
  if pt.id is null or quem='nenhum' then return; end if;
  for l in select 'a' lado,pt.guilda_a guilda union all select 'b',pt.guilda_b loop
    if l.guilda is null then continue; end if;
    ganho:=case when quem='empate' then 1 when quem=l.lado then 3 else 0 end;
    insert into rp_pixel_private.gvg_temporada_guildas as s(temporada,guilda_id,pontos,vitorias,derrotas,empates)
      values(pt.temporada,l.guilda,ganho,(quem=l.lado)::int,(quem not in(l.lado,'empate'))::int,(quem='empate')::int)
      on conflict(temporada,guilda_id) do update set pontos=s.pontos+excluded.pontos,vitorias=s.vitorias+excluded.vitorias,derrotas=s.derrotas+excluded.derrotas,empates=s.empates+excluded.empates;
    update rp_pixel_private.guildas set pontos=pontos+ganho,vitorias=vitorias+(quem=l.lado)::int,derrotas=derrotas+(quem not in(l.lado,'empate'))::int,empates=empates+(quem='empate')::int where id=l.guilda;
  end loop;
  insert into rp_pixel_private.gvg_temporada_herois as h(temporada,user_id,nick,classe,guilda_id,pontos,abates,partidas,vitorias)
    select pt.temporada,f.user_id,f.nick,f.classe,case f.lado when 'a' then pt.guilda_a else pt.guilda_b end,
      f.abates+case when quem='empate' then 1 when quem=f.lado then 3 else 0 end+1,f.abates,1,(quem=f.lado)::int
    from rp_pixel_private.gvg_lutadores f where f.partida_id=pid and f.visto is not null
    on conflict(temporada,user_id) do update set nick=excluded.nick,classe=excluded.classe,guilda_id=excluded.guilda_id,pontos=h.pontos+excluded.pontos,
      abates=h.abates+excluded.abates,partidas=h.partidas+1,vitorias=h.vitorias+excluded.vitorias;
end $$;

-- Um passo do placar: no máximo a cada 0,25 s, quem chamar primeiro faz por todos (um abate conta na hora).
create or replace function rp_pixel_private.gvg_passo(pid uuid,t timestamptz,forcar boolean default false) returns void
language plpgsql security definer set search_path to '' as $$
declare pt rp_pixel_private.gvg_partidas%rowtype; dt numeric; na int; nb int; va int; vb int; quem text;
begin
  select * into pt from rp_pixel_private.gvg_partidas where id=pid for update;
  if pt.id is null or pt.vencedor is not null or t<pt.inicio or (t-pt.tick<interval '250 milliseconds' and not forcar) then return; end if;
  dt:=least(1,extract(epoch from t-greatest(pt.tick,pt.inicio)));
  -- Ninguém de um lado apareceu 60 s depois do início: o outro vence por W.O.
  select count(*) filter(where lado='a' and visto>t-interval '20 seconds' and not saiu),count(*) filter(where lado='b' and visto>t-interval '20 seconds' and not saiu)
    into va,vb from rp_pixel_private.gvg_lutadores where partida_id=pid;
  if t>pt.inicio+interval '60 seconds' and (va=0 or vb=0) then
    quem:=case when va>0 then 'a' when vb>0 then 'b' else 'nenhum' end;
  elsif pt.modo='ponto' then
    select count(*) filter(where lado='a'),count(*) filter(where lado='b') into na,nb from rp_pixel_private.gvg_lutadores
      where partida_id=pid and hp>0 and not saiu and visto>t-interval '5 seconds' and power(x-1040,2)+power(y-784,2)<=112*112;
    if na>0 and nb=0 then pt.placar_a:=least(100,pt.placar_a+dt); elsif nb>0 and na=0 then pt.placar_b:=least(100,pt.placar_b+dt); end if;
    if pt.placar_a>=100 then quem:='a'; elsif pt.placar_b>=100 then quem:='b'; end if;
  elsif pt.modo='carrinho' then
    select count(*) filter(where lado='a'),count(*) filter(where lado='b') into na,nb from rp_pixel_private.gvg_lutadores
      where partida_id=pid and hp>0 and not saiu and visto>t-interval '5 seconds' and abs(x-pt.carrinho)<=80 and abs(y-784)<=80;
    pt.carrinho:=greatest(400,least(1648,pt.carrinho+sign(na-nb)*least(2,abs(na-nb))*24*dt));
    pt.placar_a:=greatest(0,round((pt.carrinho-1024)/624*100));pt.placar_b:=greatest(0,round((1024-pt.carrinho)/624*100));
    if pt.carrinho>=1648 then quem:='a'; elsif pt.carrinho<=400 then quem:='b'; end if;
  else
    select coalesce(sum(abates) filter(where lado='a'),0),coalesce(sum(abates) filter(where lado='b'),0) into na,nb from rp_pixel_private.gvg_lutadores where partida_id=pid;
    pt.placar_a:=na;pt.placar_b:=nb;
    if na>=15 then quem:='a'; elsif nb>=15 then quem:='b'; end if;
  end if;
  if quem is null and t>=pt.fim then
    quem:=case when pt.modo='carrinho' then case when pt.carrinho>1024 then 'a' when pt.carrinho<1024 then 'b' else 'empate' end
      when pt.placar_a>pt.placar_b then 'a' when pt.placar_b>pt.placar_a then 'b' else 'empate' end;
  end if;
  update rp_pixel_private.gvg_partidas set tick=t,placar_a=pt.placar_a,placar_b=pt.placar_b,carrinho=pt.carrinho where id=pid;
  if quem is not null then perform rp_pixel_private.gvg_encerrar(pid,quem,t); end if;
end $$;

create or replace function rp_pixel_private.gvg_command(op text,payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path to '' as $$
declare me uuid:=auth.uid(); t timestamptz:=clock_timestamp(); cfg rp_pixel_private.gvg_config%rowtype; eu rp_pixel_private.guilda_membros%rowtype;
  pt rp_pixel_private.gvg_partidas%rowtype; l rp_pixel_private.gvg_lutadores%rowtype; v rp_pixel_private.gvg_lutadores%rowtype; outra rp_pixel_private.gvg_fila%rowtype;
  ids uuid[]; xx double precision; yy double precision; permitido double precision; hora_local timestamp; hab_espera numeric; hab_forca numeric; habil text;
  alcance int; dano int; resultado jsonb; golpe jsonb; c jsonb; heroi text; ouro bigint; antes_temp date; rank_g int; rank_h int; premio bigint:=0;
begin
  if me is null then raise exception 'authentication_required'; end if;
  if payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>4096 then raise exception 'invalid_payload'; end if;
  if op is null or op not in('status','inscrever','cancelar','sync','golpe','sair','recompensa') then raise exception 'invalid_operation'; end if;
  select * into cfg from rp_pixel_private.gvg_config where id=1;
  select * into eu from rp_pixel_private.guilda_membros where user_id=me;
  -- A partida em que estou (em andamento ou que acabou há pouco).
  select l2.* into l from rp_pixel_private.gvg_lutadores l2 join rp_pixel_private.gvg_partidas p2 on p2.id=l2.partida_id
    where l2.user_id=me and not l2.saiu and (p2.vencedor is null or p2.encerrada>t-interval '30 seconds') order by p2.inicio desc limit 1;
  if l.partida_id is not null then select * into pt from rp_pixel_private.gvg_partidas where id=l.partida_id; end if;

  if op='inscrever' then
    perform pg_advisory_xact_lock(89263452);
    if not rp_pixel_private.gvg_aberta(t) then raise exception 'gvg_fechada'; end if;
    if eu.cargo is null or eu.cargo='membro' then raise exception 'so_lider_ou_oficial'; end if;
    if exists(select from rp_pixel_private.gvg_fila where guilda_id=eu.guilda_id) then raise exception 'ja_na_fila'; end if;
    select array_agg(distinct x::uuid) into ids from jsonb_array_elements_text(coalesce(payload->'membros','[]')) x;
    if ids is null or cardinality(ids)<>5 then raise exception 'cinco_membros'; end if;
    if (select count(*) from rp_pixel_private.guilda_membros m join rp_pixel_private.players pl on pl.user_id=m.user_id
        where m.user_id=any(ids) and m.guilda_id=eu.guilda_id and pl.updated_at>t-interval '15 seconds')<>5 then raise exception 'membro_offline'; end if;
    if exists(select from rp_pixel_private.gvg_lutadores x join rp_pixel_private.gvg_partidas y on y.id=x.partida_id where x.user_id=any(ids) and y.vencedor is null and not x.saiu) then raise exception 'em_gvg'; end if;
    insert into rp_pixel_private.gvg_fila(guilda_id,membros,por) values(eu.guilda_id,ids,me);
    -- Casa com a guilda que espera há mais tempo.
    select * into outra from rp_pixel_private.gvg_fila where guilda_id<>eu.guilda_id order by criada limit 1 for update;
    if outra.guilda_id is not null then
      insert into rp_pixel_private.gvg_partidas(modo,guilda_a,guilda_b,nome_a,nome_b,inicio,fim,tick,temporada)
        values((array['ponto','abates','carrinho'])[1+floor(random()*3)::int],outra.guilda_id,eu.guilda_id,
          (select nome from rp_pixel_private.guildas where id=outra.guilda_id),(select nome from rp_pixel_private.guildas where id=eu.guilda_id),
          t+cfg.preparo,t+cfg.preparo+cfg.duracao,t+cfg.preparo,rp_pixel_private.gvg_temporada(t)) returning * into pt;
      insert into rp_pixel_private.gvg_lutadores(partida_id,user_id,lado,nick,classe,outfit,x,y)
        select pt.id,w.user_id,s.lado,coalesce(w.data->>'nick','?'),coalesce(w.active,'glad'),coalesce(pl.outfit,w.active),
          case s.lado when 'a' then 336 else 1712 end,
          784+((row_number() over(partition by s.lado order by w.user_id))-3)*40
        from (select unnest(outra.membros) uid,'a' lado union all select unnest(ids),'b') s
        join rp_pixel_private.world_accounts w on w.user_id=s.uid left join rp_pixel_private.players pl on pl.user_id=s.uid;
      delete from rp_pixel_private.gvg_fila where guilda_id in(outra.guilda_id,eu.guilda_id);
    end if;
  elsif op='cancelar' then
    if eu.cargo is null or eu.cargo='membro' then raise exception 'so_lider_ou_oficial'; end if;
    delete from rp_pixel_private.gvg_fila where guilda_id=eu.guilda_id;
  elsif op='sair' then
    if l.partida_id is not null then update rp_pixel_private.gvg_lutadores set saiu=true,hp=0 where partida_id=l.partida_id and user_id=me; end if;
    l:=null;pt:=null;
  elsif op='sync' then
    if l.partida_id is null then return jsonb_build_object('fora',true,'agora',t); end if;
    -- Movimento: mesma regra de velocidade do mundo, só no chão da arena. Morto não anda.
    xx:=(payload->>'x')::double precision;yy:=(payload->>'y')::double precision;
    if xx is not null and yy is not null and l.hp>0 and l.visto is not null then
      permitido:=200*greatest(.17,least(5,extract(epoch from t-l.visto)))+64;
      if sqrt(power(xx-l.x,2)+power(yy-l.y,2))>permitido or not rp_pixel_private.gvg_piso(xx,yy) then xx:=l.x;yy:=l.y; end if;
    else xx:=l.x;yy:=l.y; end if;
    -- Renasce na base 6 s depois de cair.
    if l.hp=0 and l.morreu is not null and t-l.morreu>=interval '6 seconds' and pt.vencedor is null then
      l.hp:=100;xx:=case l.lado when 'a' then 336 else 1712 end;yy:=784;
    end if;
    update rp_pixel_private.gvg_lutadores set x=xx,y=yy,hp=l.hp,visto=t,dir=greatest(0,least(3,coalesce((payload->>'dir')::int,dir))),
      flip=coalesce((payload->>'flip')::boolean,flip),moving=coalesce((payload->>'moving')::boolean,false) and l.hp>0,
      gesture=case when payload->'gesture'->>'k' in('a','q','e','r','f') then jsonb_build_object('k',payload->'gesture'->>'k','id',left(payload->'gesture'->>'id',50)) end
      where partida_id=l.partida_id and user_id=me returning * into l;
    update rp_pixel_private.players set updated_at=t,joined_world=false,moving=false where user_id=me;
    perform rp_pixel_private.gvg_passo(l.partida_id,t);
    select * into pt from rp_pixel_private.gvg_partidas where id=l.partida_id;
  elsif op='golpe' then
    -- Mesmas regras do PvP do mundo (alcance, recarga, dano por classe, habilidade até 2,5×), só entre lados diferentes da mesma partida.
    if l.partida_id is null then raise exception 'fora_da_gvg'; end if;
    perform 1 from rp_pixel_private.gvg_partidas where id=l.partida_id for update;
    select * into pt from rp_pixel_private.gvg_partidas where id=l.partida_id;
    if pt.vencedor is not null or t<pt.inicio then raise exception 'gvg_parada'; end if;
    select * into v from rp_pixel_private.gvg_lutadores where partida_id=l.partida_id and user_id=(payload->>'target')::uuid for update;
    if v.user_id is null or v.saiu or v.visto<t-interval '10 seconds' then raise exception 'target_offline'; end if;
    if v.lado=l.lado then raise exception 'mesmo_lado'; end if;
    if l.hp=0 or v.hp=0 then raise exception 'pvp_not_allowed'; end if;
    alcance:=case l.classe when 'arch' then 7 when 'mage' then 3 when 'pyro' then 3 when 'clerig' then 3 when 'lance' then 2 else 1 end;
    habil:=nullif(payload->>'tecla','');
    if habil is not null then
      if habil not in('q','e','r','f') then raise exception 'invalid_skill'; end if;
      select h.recarga,h.por_alvo into hab_espera,hab_forca from rp_pixel_private.cat_habilidades h where h.heroi=l.classe and h.tecla=habil;
      if hab_espera is null then raise exception 'invalid_skill'; end if;
      alcance:=greatest(alcance,3);
      if coalesce((l.cd->>habil)::timestamptz,'-infinity'::timestamptz)>t then raise exception 'cooldown'; end if;
    elsif t-l.ultimo_golpe<interval '850 milliseconds' then raise exception 'cooldown'; end if;
    if greatest(abs(floor(l.x/32)-floor(v.x/32)),abs(floor(l.y/32)-floor(v.y/32)))>alcance then raise exception 'out_of_range'; end if;
    dano:=case l.classe when 'hammer' then 22 when 'sam' then 18 when 'lance' then 17 when 'arch' then 14 when 'cent' then 12 when 'pal' then 14 else 16 end;
    if habil is not null then dano:=round(dano*least(2.5,greatest(1,coalesce(hab_forca,1)))); end if;
    dano:=greatest(1,dano-case v.classe when 'cent' then 4 when 'pal' then 3 else 1 end);
    update rp_pixel_private.gvg_lutadores set hp=greatest(0,hp-dano),morreu=case when hp<=dano then t else morreu end,mortes=mortes+(hp<=dano)::int
      where partida_id=v.partida_id and user_id=v.user_id;
    update rp_pixel_private.gvg_lutadores set ultimo_golpe=t,abates=abates+(v.hp<=dano)::int,
      cd=case when habil is not null then cd||jsonb_build_object(habil,t+make_interval(secs=>hab_espera*.9)) else cd end
      where partida_id=l.partida_id and user_id=me returning * into l;
    golpe:=jsonb_build_object('damage',dano,'target',v.user_id,'knocked_out',v.hp<=dano,'tecla',habil);
    perform rp_pixel_private.gvg_passo(l.partida_id,t,v.hp<=dano);
    select * into pt from rp_pixel_private.gvg_partidas where id=l.partida_id;
  elsif op='recompensa' then
    -- Sábado e domingo: prêmio da temporada que terminou na sexta, para quem jogou pelo menos uma partida nela.
    perform pg_advisory_xact_lock(89263452);
    hora_local:=t at time zone 'America/Sao_Paulo';
    if extract(isodow from hora_local) not in(6,7) then raise exception 'fora_do_fim_de_semana'; end if;
    antes_temp:=rp_pixel_private.gvg_temporada(t)-7;
    if exists(select from rp_pixel_private.gvg_premios where user_id=me and temporada=antes_temp) then raise exception 'premio_recebido'; end if;
    if not exists(select from rp_pixel_private.gvg_temporada_herois where user_id=me and temporada=antes_temp and partidas>0) then raise exception 'sem_premio'; end if;
    select r into rank_g from (select guilda_id,row_number() over(order by pontos desc,vitorias desc,guilda_id) r from rp_pixel_private.gvg_temporada_guildas where temporada=antes_temp) q
      where q.guilda_id=(select guilda_id from rp_pixel_private.gvg_temporada_herois where user_id=me and temporada=antes_temp);
    select r into rank_h from (select user_id,row_number() over(order by pontos desc,abates desc,user_id) r from rp_pixel_private.gvg_temporada_herois where temporada=antes_temp) q where q.user_id=me;
    premio:=case rank_g when 1 then 100000 when 2 then 50000 when 3 then 25000 else 5000 end+case rank_h when 1 then 50000 when 2 then 30000 when 3 then 15000 else 0 end;
    select w.active,w.data->'characters'->w.active into heroi,c from rp_pixel_private.world_accounts w where w.user_id=me for update;
    if c is null then raise exception 'enter_online_first'; end if;
    ouro:=coalesce((c->>'gold')::bigint,0);
    update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',heroi,'gold'],to_jsonb(ouro+premio)) where user_id=me;
    perform rp_pixel_private.anotar(me,heroi,'gvg',ouro,ouro+premio,jsonb_build_object('temporada',antes_temp,'guilda',rank_g,'heroi',rank_h));
    insert into rp_pixel_private.gvg_premios(user_id,temporada,ouro) values(me,antes_temp,premio);
    return jsonb_build_object('premio',premio,'ouro',ouro+premio,'rank_guilda',rank_g,'rank_heroi',rank_h,'temporada',antes_temp);
  end if;

  -- Resposta comum.
  if op='inscrever' then
    select l2.* into l from rp_pixel_private.gvg_lutadores l2 join rp_pixel_private.gvg_partidas p2 on p2.id=l2.partida_id
      where l2.user_id=me and not l2.saiu and p2.vencedor is null order by p2.inicio desc limit 1;
    if l.partida_id is not null then select * into pt from rp_pixel_private.gvg_partidas where id=l.partida_id; end if;
  end if;
  if l.partida_id is not null then
    select coalesce(jsonb_agg(jsonb_build_object('id',f.user_id,'nick',f.nick,'outfit',coalesce(f.outfit,f.classe),'gesture',f.gesture,'class_id',f.classe,'level',1,
        'x',f.x,'y',f.y,'dir',f.dir,'flip',f.flip,'moving',f.moving,'team','none','pvp',false,'hp',f.hp,'attacking',f.ultimo_golpe>t-interval '700 milliseconds',
        'lado',f.lado,'guilda',case f.lado when 'a' then pt.nome_a else pt.nome_b end)),'[]') into resultado
      from rp_pixel_private.gvg_lutadores f where f.partida_id=l.partida_id and f.user_id<>me and not f.saiu and f.visto>t-interval '6 seconds';
  end if;
  return jsonb_build_object('agora',t,'aberta',rp_pixel_private.gvg_aberta(t),'abre',cfg.abre,'fecha',cfg.fecha,'sempre',cfg.sempre,
    'guilda',eu.guilda_id,'cargo',eu.cargo,
    'fila',(select jsonb_build_object('membros',(select jsonb_agg(coalesce(w.data->>'nick','?')) from unnest(f.membros) u join rp_pixel_private.world_accounts w on w.user_id=u),'desde',f.criada)
      from rp_pixel_private.gvg_fila f where f.guilda_id=eu.guilda_id),
    'filas',(select count(*) from rp_pixel_private.gvg_fila),
    'partida',case when pt.id is not null then jsonb_build_object('id',pt.id,'modo',pt.modo,'nome_a',pt.nome_a,'nome_b',pt.nome_b,'inicio',pt.inicio,'fim',pt.fim,
      'placar_a',round(pt.placar_a),'placar_b',round(pt.placar_b),'carrinho',round(pt.carrinho),'vencedor',pt.vencedor,'encerrada',pt.encerrada) end,
    'eu',case when l.partida_id is not null then jsonb_build_object('lado',l.lado,'hp',l.hp,'x',l.x,'y',l.y,'abates',l.abates,'mortes',l.mortes,'morreu',l.morreu) end,
    'players',coalesce(resultado,'[]'),'hit',golpe,
    'premio',case when extract(isodow from t at time zone 'America/Sao_Paulo') in(6,7)
      and exists(select from rp_pixel_private.gvg_temporada_herois where user_id=me and temporada=rp_pixel_private.gvg_temporada(t)-7 and partidas>0)
      and not exists(select from rp_pixel_private.gvg_premios where user_id=me and temporada=rp_pixel_private.gvg_temporada(t)-7) then true else false end);
end $$;

-- ───────────── Entradas públicas (com limite de pedidos) ─────────────
create or replace function rp_pixel_private.contar_pedido(p_porta text) returns void
language plpgsql security definer set search_path to '' as $$
declare me uuid:=auth.uid(); t timestamptz:=clock_timestamp(); n int;
  teto int:=case p_porta when 'jogo' then 120 when 'party' then 40 when 'casas' then 20 when 'guilda' then 40 when 'gvg' then 160 end;
begin
  if me is null then raise exception 'authentication_required'; end if;
  if teto is null then raise exception 'invalid_operation'; end if;
  insert into rp_pixel_private.ritmo as q(user_id,porta,inicio,pedidos) values(me,p_porta,t,1) on conflict(user_id,porta) do update
    set inicio=case when q.inicio<t-interval '10 seconds' then t else q.inicio end,pedidos=case when q.inicio<t-interval '10 seconds' then 1 else q.pedidos+1 end
    returning pedidos into n;
  if n>teto then raise exception 'rapido_demais'; end if;
end $$;

create or replace function public.rp_guilda(op text,payload jsonb default '{}') returns jsonb
language plpgsql set search_path to '' as $$
declare texto text; codigo text;
begin
  perform rp_pixel_private.contar_pedido('guilda');
  begin
    return rp_pixel_private.guilda_command(op,payload);
  exception when others then get stacked diagnostics texto=message_text,codigo=returned_sqlstate;
  end;
  perform set_config('response.status','400',true);
  return jsonb_build_object('code',codigo,'message',texto);
end $$;
create or replace function public.rp_gvg(op text,payload jsonb default '{}') returns jsonb
language plpgsql set search_path to '' as $$
declare texto text; codigo text;
begin
  perform rp_pixel_private.contar_pedido('gvg');
  begin
    return rp_pixel_private.gvg_command(op,payload);
  exception when others then get stacked diagnostics texto=message_text,codigo=returned_sqlstate;
  end;
  perform set_config('response.status','400',true);
  return jsonb_build_object('code',codigo,'message',texto);
end $$;

revoke all on function rp_pixel_private.gvg_temporada(timestamptz),rp_pixel_private.gvg_aberta(timestamptz),rp_pixel_private.gvg_piso(double precision,double precision),
  rp_pixel_private.poder(jsonb),rp_pixel_private.guilda_command(text,jsonb),rp_pixel_private.gvg_command(text,jsonb),
  rp_pixel_private.gvg_encerrar(uuid,text,timestamptz),rp_pixel_private.gvg_passo(uuid,timestamptz,boolean),public.rp_guilda(text,jsonb),public.rp_gvg(text,jsonb) from public,anon;
grant execute on function rp_pixel_private.guilda_command(text,jsonb),rp_pixel_private.gvg_command(text,jsonb),public.rp_guilda(text,jsonb),public.rp_gvg(text,jsonb) to authenticated;

-- ───────────── Nome sobre o personagem ─────────────
-- A lista de jogadores por perto passa a trazer o nome da guilda e o cargo de cada um.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
 if position('guilda_membros' in src)=0 then
  antes:=src;
  src:=replace(src,$a$'attacking',q.last_hit>t-interval '700 milliseconds')),'[]'::jsonb)$a$,
    $b$'attacking',q.last_hit>t-interval '700 milliseconds',
      'guilda',(select gg.nome from rp_pixel_private.guilda_membros gm join rp_pixel_private.guildas gg on gg.id=gm.guilda_id where gm.user_id=q.user_id),
      'cargo',(select gm.cargo from rp_pixel_private.guilda_membros gm where gm.user_id=q.user_id))),'[]'::jsonb)$b$);
  if src=antes then raise exception 'guildas: lista de jogadores de world_command mudou'; end if;
  execute src;
 end if;
end $migration$;
