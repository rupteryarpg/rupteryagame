-- Chat do jogo (29/12/2026, pedido do dono: "preciso urgentemente de um chat dentro do game"). Duas abas: Todos e Party.
--  · Quem diz o nome é o servidor: nome, classe e nível saem do herói em uso (players), nunca do pedido. O navegador manda só o texto e a aba.
--  · Party: só quem está nela agora lê e escreve, conferido a cada pedido. Quem entra depois não vê o que foi dito antes; quem sai para de ver na hora.
--  · Limites: 160 letras, 5 falas a cada 10 s, uma por segundo, sem repetir a mesma frase em 20 s; 40 pedidos a cada 10 s nesta entrada.
--  · O texto é guardado como texto. Saem controles, espaços que não se veem, marcas que invertem a escrita e pilhas de acentos.
--  · Silenciar vale para a conta inteira do outro (todos os heróis) e fica guardado: vale também no celular. O id da conta nunca sai daqui; vai um número (autor).
--  · As falas novas vão de carona no pedido que o jogo já faz (`ch`, dentro de rp_jogo, como o status da party): nenhum pedido a mais.
--  · Guardado por 7 dias e apagado sozinho; quem entra vê as últimas 30 das últimas 24 horas. Apagou a conta, apagam-se as falas.
-- Desligar sem publicar: update rp_pixel_private.cat_config set valor=valor||'{"ligado":false}' where chave='chat';
-- Calar uma conta por um dia: update rp_pixel_private.chat_contas set calado_ate=now()+interval '1 day' where autor=<número>;
-- Só acrescenta. Não toca em conta, personagem, item nem ouro. Rodar de novo não muda nada. Entra depois de menos-peso.sql, e de novo se um script
-- recriar rp_jogo. Volta: desfazer-chat.sql.
begin;
create table if not exists rp_pixel_private.chat_contas(
  user_id uuid primary key references auth.users(id) on delete cascade,
  autor bigint generated always as identity unique, -- o número que representa a conta no chat
  calado_ate timestamptz, inicio timestamptz not null default now(), pedidos int not null default 0);
create table if not exists rp_pixel_private.chat_falas(
  id bigint generated always as identity(start with 2) primary key, -- começa em 2: com o chat vazio, a tela pergunta "depois de 1"
  user_id uuid not null references auth.users(id) on delete cascade, autor bigint not null,
  party uuid, -- vazio: Todos
  nick text not null, classe text, nivel int, texto text not null check(char_length(texto) between 1 and 160),
  em timestamptz not null default clock_timestamp());
create index if not exists chat_falas_todos on rp_pixel_private.chat_falas(id) where party is null;
create index if not exists chat_falas_party on rp_pixel_private.chat_falas(party,id) where party is not null;
create index if not exists chat_falas_conta on rp_pixel_private.chat_falas(user_id,id);
create index if not exists chat_falas_em on rp_pixel_private.chat_falas(em);
create table if not exists rp_pixel_private.chat_silencios(
  user_id uuid not null references auth.users(id) on delete cascade, alvo uuid not null references auth.users(id) on delete cascade,
  nick text not null, em timestamptz not null default now(), primary key(user_id,alvo));
create index if not exists chat_silencios_alvo on rp_pixel_private.chat_silencios(alvo);
alter table rp_pixel_private.chat_contas enable row level security;
alter table rp_pixel_private.chat_falas enable row level security;
alter table rp_pixel_private.chat_silencios enable row level security;
revoke all on rp_pixel_private.chat_contas,rp_pixel_private.chat_falas,rp_pixel_private.chat_silencios from public,anon,authenticated;
insert into rp_pixel_private.cat_config(chave,valor) values('chat','{"ligado":true,"dias":7}') on conflict(chave) do nothing;

-- Texto limpo, em uma linha, com até 160 letras. Vazio quando não sobra nada que se veja.
create or replace function rp_pixel_private.chat_limpo(t text) returns text
language sql immutable set search_path to '' as $$
  select case when regexp_replace(s,'[\u200D\uFE0F\s]','','g')='' then '' else s end from (select btrim(left(btrim(regexp_replace(regexp_replace(regexp_replace(
    normalize(left(coalesce(t,''),1000),NFC),
    '[\u0001-\u001F\u007F-\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\u2800\s]+',' ','g'),
    '[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0E\uFEFF\uFFA0\uFFF0-\uFFFD\uE000-\uF8FF\U000E0000-\U000E0FFF]','','g'),
    '([\u0300-\u036F\u0483-\u0489\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE20-\uFE2F]{2})[\u0300-\u036F\u0483-\u0489\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE20-\uFE2F]+','\1','g')),160)) s) x
$$;

-- As falas depois de `desde`. 0: quem acabou de entrar. Nada novo: 1. Cada fala: [id, 1 se é da party, autor, nome, classe, nível, segundos, texto].
create or replace function rp_pixel_private.chat_ler(desde bigint) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare me uuid:=auth.uid(); minha uuid; entrei timestamptz; ate bigint; falas jsonb; cfg jsonb;
begin
  if me is null then raise exception 'authentication_required'; end if;
  if desde>0 then
    select max(f.id) into ate from rp_pixel_private.chat_falas f where f.id>desde;
    if ate is null then return '1'; end if;
  end if;
  select c.valor into cfg from rp_pixel_private.cat_config c where c.chave='chat';
  if coalesce((cfg->>'ligado')::boolean,true) is false then return '{"desligado":true}'; end if;
  select m.party_id,m.joined_at into minha,entrei from rp_pixel_private.party_members m where m.user_id=me;
  if desde>0 then
    select jsonb_agg(l.x order by l.id) into falas from (select f.id,jsonb_build_array(f.id,(f.party is not null)::int,f.autor,f.nick,f.classe,f.nivel,extract(epoch from f.em)::bigint,f.texto) x
      from rp_pixel_private.chat_falas f where f.id>desde and f.id<=ate and (f.party is null or f.party=minha and f.em>=entrei)
        and not exists(select from rp_pixel_private.chat_silencios s where s.user_id=me and s.alvo=f.user_id) order by f.id desc limit 60) l;
    return jsonb_build_object('u',ate,'m',coalesce(falas,'[]'));
  end if;
  select coalesce(max(f.id),0) into ate from rp_pixel_private.chat_falas f;
  select jsonb_agg(l.x order by l.id) into falas from (select z.id,jsonb_build_array(z.id,(z.party is not null)::int,z.autor,z.nick,z.classe,z.nivel,extract(epoch from z.em)::bigint,z.texto) x from (
    (select f.* from rp_pixel_private.chat_falas f where f.party is null and f.id<=ate and f.em>now()-interval '24 hours'
      and not exists(select from rp_pixel_private.chat_silencios s where s.user_id=me and s.alvo=f.user_id) order by f.id desc limit 30)
    union all
    (select f.* from rp_pixel_private.chat_falas f where f.party=minha and f.id<=ate and f.em>=entrei and f.em>now()-interval '24 hours'
      and not exists(select from rp_pixel_private.chat_silencios s where s.user_id=me and s.alvo=f.user_id) order by f.id desc limit 30)) z) l;
  -- `u` nunca volta 0: com o chat vazio, o pedido seguinte já pergunta "depois de 1" e recebe só "nada novo".
  return jsonb_build_object('u',greatest(ate,1),'m',coalesce(falas,'[]'),'eu',(select c.autor from rp_pixel_private.chat_contas c where c.user_id=me),
    'mudos',(select coalesce(jsonb_agg(jsonb_build_array(c.autor,s.nick) order by s.em),'[]') from rp_pixel_private.chat_silencios s join rp_pixel_private.chat_contas c on c.user_id=s.alvo where s.user_id=me));
end $$;

-- falar {aba,texto,ch} · ler {ch} · silenciar {autor} · ouvir {autor}. A recusa volta como resposta, para o pedido recusado também contar no limite.
create or replace function rp_pixel_private.chat_command(op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare me uuid:=auth.uid(); t timestamptz:=clock_timestamp(); c rp_pixel_private.chat_contas%rowtype; h record; minha uuid; dito text; outro uuid; ult timestamptz; n int; primeira timestamptz; desde bigint; novo bigint;
begin
  if me is null then raise exception 'authentication_required'; end if;
  if payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>4000 then return '{"erro":"invalido"}'; end if;
  desde:=case when payload->>'ch' ~ '^\d{1,15}$' then (payload->>'ch')::bigint else 0 end;
  -- Uma linha por conta: a trava põe em fila os pedidos simultâneos dela.
  insert into rp_pixel_private.chat_contas as q(user_id,inicio,pedidos) values(me,t,1) on conflict(user_id) do update
    set inicio=case when q.inicio<t-interval '10 seconds' then t else q.inicio end,pedidos=case when q.inicio<t-interval '10 seconds' then 1 else q.pedidos+1 end returning * into c;
  if c.pedidos>40 then return '{"erro":"devagar","espera":10}'; end if;
  if op='ler' then return jsonb_build_object('ch',rp_pixel_private.chat_ler(desde)); end if;
  if op in('silenciar','ouvir') then
    select q.user_id into outro from rp_pixel_private.chat_contas q where payload->>'autor' ~ '^\d{1,15}$' and q.autor=(payload->>'autor')::bigint;
    if outro is null or outro=me then return '{"erro":"invalido"}'; end if;
    if op='ouvir' then delete from rp_pixel_private.chat_silencios s where s.user_id=me and s.alvo=outro;
    else
      if (select count(*) from rp_pixel_private.chat_silencios s where s.user_id=me)>=200 then return '{"erro":"cheio"}'; end if;
      -- Só quem este jogador pode ter lido: o número sozinho não serve para descobrir nomes.
      insert into rp_pixel_private.chat_silencios(user_id,alvo,nick)
        select me,outro,f.nick from rp_pixel_private.chat_falas f where f.user_id=outro and (f.party is null or f.party=(select m.party_id from rp_pixel_private.party_members m where m.user_id=me)) order by f.id desc limit 1
        on conflict(user_id,alvo) do nothing;
    end if;
    return jsonb_build_object('ch',rp_pixel_private.chat_ler(0));
  end if;
  if op is distinct from 'falar' then return '{"erro":"invalido"}'; end if;
  if (select (v.valor->>'ligado')::boolean from rp_pixel_private.cat_config v where v.chave='chat') is false then return '{"erro":"desligado"}'; end if;
  if c.calado_ate>t then return jsonb_build_object('erro','calado','espera',ceil(extract(epoch from c.calado_ate-t))); end if;
  dito:=rp_pixel_private.chat_limpo(payload->>'texto');
  if dito='' then return '{"erro":"vazio"}'; end if;
  -- Quem fala é o herói que está no mundo agora.
  select v.nick,v.class_id,v.level into h from rp_pixel_private.players v where v.user_id=me;
  if h.nick is null then return '{"erro":"fora_do_mundo"}'; end if;
  if payload->>'aba'='party' then
    select m.party_id into minha from rp_pixel_private.party_members m where m.user_id=me;
    if minha is null then return '{"erro":"sem_party"}'; end if;
  elsif payload->>'aba' is distinct from 'todos' then return '{"erro":"invalido"}'; end if;
  select max(l.em),count(*),min(l.em) into ult,n,primeira from (select f.em from rp_pixel_private.chat_falas f where f.user_id=me order by f.id desc limit 5) l where l.em>t-interval '10 seconds';
  if n>=5 then return jsonb_build_object('erro','devagar','espera',greatest(1,ceil(10-extract(epoch from t-primeira)))); end if;
  if ult>t-interval '1 second' then return '{"erro":"devagar","espera":1}'; end if;
  if exists(select from (select f.texto,f.em,f.party from rp_pixel_private.chat_falas f where f.user_id=me order by f.id desc limit 3) l where l.em>t-interval '20 seconds' and l.party is not distinct from minha and lower(l.texto)=lower(dito)) then return '{"erro":"repetida"}'; end if;
  -- Uma fala por vez: assim o número de quem grava primeiro é sempre o menor, e quem lê "depois do último número" nunca pula uma.
  perform pg_advisory_xact_lock(892637);
  insert into rp_pixel_private.chat_falas(user_id,autor,party,nick,classe,nivel,texto) values(me,c.autor,minha,h.nick,h.class_id,h.level,dito) returning id into novo;
  if novo%200=0 then perform rp_pixel_private.chat_apagar_velhas(); end if;
  return jsonb_build_object('ok',true,'eu',c.autor,'ch',rp_pixel_private.chat_ler(desde));
end $$;

create or replace function rp_pixel_private.chat_apagar_velhas() returns int
language plpgsql security definer set search_path to '' as $$
declare n int;
begin
  delete from rp_pixel_private.chat_falas f where f.em<now()-make_interval(days=>coalesce((select (c.valor->>'dias')::int from rp_pixel_private.cat_config c where c.chave='chat'),7));
  get diagnostics n=row_count; return n;
end $$;

create or replace function public.rp_chat(op text,payload jsonb default '{}') returns jsonb
language sql set search_path to '' as $$ select rp_pixel_private.chat_command(op,payload) $$;

revoke all on function rp_pixel_private.chat_limpo(text),rp_pixel_private.chat_ler(bigint),rp_pixel_private.chat_command(text,jsonb),rp_pixel_private.chat_apagar_velhas(),public.rp_chat(text,jsonb) from public,anon,authenticated;
grant execute on function rp_pixel_private.chat_ler(bigint),rp_pixel_private.chat_command(text,jsonb),public.rp_chat(text,jsonb) to authenticated;

-- A carona: `ch` no pedido é o número da última fala que esta tela já tem.
do $carona$
declare src text:=pg_get_functiondef('public.rp_jogo(text,jsonb)'::regprocedure); k int; pares text[][]:=array[
  [$a$,'pt']::text[]));
$a$,$b$,'pt','ch']::text[]));
      -- Chat de carona: as falas novas ou 1, quando não há nada. Um erro aqui não derruba o pedido (chat.sql).
      if jsonb_typeof(payload->'ch')='number' then
        begin r:=r||jsonb_build_object('ch',rp_pixel_private.chat_ler((payload->>'ch')::bigint));
        exception when others then null; end;
      end if;
$b$]];
begin
  if position('chat.sql' in src)=0 then
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'chat: o trecho % de rp_jogo mudou',k; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
end $carona$;
commit;

-- Todo dia, 8h10 UTC (5h10 em Brasília), as falas com mais de 7 dias são apagadas. Sem o pg_cron, a limpeza acontece a cada 200 falas.
do $cron$
begin
  perform cron.unschedule(jobid) from cron.job where jobname='rupterya-chat-limpa';
  perform cron.schedule('rupterya-chat-limpa','10 8 * * *','select rp_pixel_private.chat_apagar_velhas()');
exception when others then raise notice 'pg_cron indisponível: %',sqlerrm;
end $cron$;
