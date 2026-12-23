-- Luta junta (pedido do dono, 23/12/2026): o golpe do monstro, a habilidade do chefe e a do aliado chegam na tela de todos, quase na hora.
-- Antes, cada monstro só atacava na tela de quem o controla: na dos outros ele era uma cópia que andava, sem golpe e sem dano. A habilidade
-- do aliado ia uma por pedido, numa fila de três, sem o lugar mirado, e na sala de chefe nem ia.
-- Agora cada pedido (sync da caçada e da dungeon, luta da sala de chefe e sync da GvG) leva os lances novos de quem pede e traz os de quem
-- está por perto. Lance: [número, idade em ms, tipo, ...] (luta-junta.js). Tipos:
--   h  golpe ou habilidade de herói, com o lugar mirado
--   m  golpe ou habilidade de monstro. Só vale de quem controla o monstro agora (olimpo_spawns.owner_id ou boss_rooms.driver)
--   s  estado posto num monstro (atordoar, prender, provocar)
--   d  passo de monstro de teste do menu Dev, só entre quem está em party
-- Aqui não passam vida de monstro, prêmio, conta nem item. O dano no herói continua sendo calculado no jogo de cada um, como sempre foi.
-- Entre um sync e outro, lutando junto, vai um pedido leve (op 'luta') só com os lances: chega mais rápido e quase não pesa no servidor.
-- Os lances vivem 2,5 s numa tabela sem histórico (unlogged). Um erro aqui nunca derruba o pedido: ele volta sem os lances.
-- Também: a posição do herói é aceita a cada 40 ms quando o passo é curto (antes, só a cada 110 ms, e o aliado andava aos trancos), com o
-- mesmo limite de velocidade; e a porta do jogo aceita 200 pedidos em 10 s (antes 120), para o golpe não esperar a próxima consulta.
-- E quem abre o mapa no meio da sala de chefe passa o chefe para outro jogador, em vez de congelar a luta de todos.
-- Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-luta-junta.sql.
create unlogged table if not exists rp_pixel_private.luta(
  user_id uuid primary key references auth.users(id) on delete cascade,lease uuid,n bigint not null default 0,vida int not null default 100,
  lances jsonb not null default '[]',perto uuid[],em timestamptz not null default now());
alter table rp_pixel_private.luta enable row level security;
revoke all on rp_pixel_private.luta from public,anon,authenticated,service_role;

-- Guarda os lances novos de quem pede (perto: quem está à vista dele) e devolve os dos outros desde a última resposta dele.
create or replace function rp_pixel_private.luta_passa(payload jsonb,vista uuid[],na_sala boolean,dono boolean) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare
  me uuid:=auth.uid(); t timestamptz:=clock_timestamp(); ms bigint:=floor(extract(epoch from clock_timestamp())*1000);
  dele uuid:=(payload->>'lease')::uuid; e jsonb; tipo text; bicho int; num bigint; ult bigint; novos jsonb:='[]'; minha rp_pixel_private.luta%rowtype;
  pc int:=100; desde bigint; outros jsonb;
begin
  select * into minha from rp_pixel_private.luta where user_id=me for update;
  ult:=case when minha.lease is not distinct from dele then coalesce(minha.n,0) else 0 end;
  if jsonb_typeof(payload->'vp')='number' then pc:=greatest(0,least(100,ceil((payload->>'vp')::numeric)))::int; end if;
  -- 1. O que eu fiz desde o último pedido. Reenvio não conta duas vezes (número).
  if jsonb_typeof(payload->'lances')='array' then
    for e in select value from jsonb_array_elements(payload->'lances') limit 40 loop
      if jsonb_typeof(e)<>'array' or jsonb_array_length(e) not between 5 and 18 or octet_length(e::text)>300 or exists(select from jsonb_array_elements(e) q
        where jsonb_typeof(q.value) in ('array','object') or (jsonb_typeof(q.value)='string' and length(q.value#>>'{}')>40)) then continue; end if;
      num:=(e->>0)::bigint; tipo:=e->>2;
      if num is null or num<=ult or tipo is null then continue; end if;
      if tipo in ('m','s','d') then
        bicho:=(e->>3)::int;
        -- Monstro de teste do menu Dev: não está no banco e só existe na tela da party (party-dev-e-alvo.sql).
        if tipo='d' or bicho>=500000 then
          if not exists(select from rp_pixel_private.party_members pm where pm.user_id=me) then continue; end if;
        elsif na_sala then
          if tipo='m' and not dono then continue; end if;
        elsif not exists(select from rp_pixel_private.olimpo_spawns s where s.i=bicho and s.generation=(e->>4)::int and (tipo='s' or s.owner_id=me)) then continue; end if;
      elsif tipo<>'h' then continue; end if;
      ult:=num;
      novos:=novos||jsonb_build_array(jsonb_build_array(ms,num,ms-greatest(0,least(1500,coalesce((e->>1)::numeric,0)))::bigint)||((e-0)-0));
    end loop;
  end if;
  if novos<>'[]' or minha.user_id is null or minha.em<t-interval '800 milliseconds' or minha.vida<>pc or minha.lease is distinct from dele or minha.perto is distinct from vista then
    insert into rp_pixel_private.luta as l(user_id,lease,n,vida,lances,perto,em) values(me,dele,ult,pc,novos,vista,t)
    on conflict(user_id) do update set lease=dele,n=ult,vida=pc,perto=vista,em=t,lances=(select coalesce(jsonb_agg(z.v order by z.o),'[]') from
      (select q.v,q.o from jsonb_array_elements(l.lances||novos) with ordinality q(v,o) where (q.v->>0)::bigint>ms-2500 order by q.o desc limit 60) z);
  end if;
  -- 2. O que os outros fizeram desde a minha última resposta (ouvi), e a vida de cada um em %. A folga cobre pedidos que terminam fora de
  -- ordem; o jogo não repete o que já ouviu (número).
  desde:=greatest(coalesce((payload->>'ouvi')::numeric,0)-120,ms-2500);
  select coalesce(jsonb_agg(jsonb_build_array(l.user_id,l.vida,(select coalesce(jsonb_agg(q.v),'[]') from jsonb_array_elements(l.lances) q(v) where (q.v->>0)::bigint>desde))),'[]') into outros
    from rp_pixel_private.luta l where l.user_id=any(vista) and l.em>t-interval '6 seconds';
  return jsonb_build_object('agora',ms,'luta',outros);
end $$;
revoke all on function rp_pixel_private.luta_passa(jsonb,uuid[],boolean,boolean) from public,anon,authenticated;

-- Junto com o sync da caçada e da dungeon, a luta na sala de chefe e o sync da GvG. res: a resposta pronta desse pedido.
create or replace function rp_pixel_private.luta_troca(payload jsonb,res jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare vista uuid[]; na_sala boolean:=res ? 'mine';
begin
  if auth.uid() is null or jsonb_typeof(res->'players') is distinct from 'array' then return res; end if;
  -- Horário de cada posição: na caçada já vem; na sala de chefe entra aqui. É o que deixa o movimento contínuo na tela.
  if na_sala then
    res:=res||jsonb_build_object('players',(select coalesce(jsonb_agg(v||jsonb_build_object('t',
      (select round(extract(epoch from b.seen)*1000) from rp_pixel_private.boss_members b where b.player=(v->>'id')::uuid))),'[]') from jsonb_array_elements(res->'players') v));
  end if;
  res:=res||jsonb_build_object('agora',floor(extract(epoch from clock_timestamp())*1000));
  select array_agg((v->>'id')::uuid order by v->>'id') into vista from jsonb_array_elements(res->'players') v;
  if vista is null then return res; end if;
  return res||rp_pixel_private.luta_passa(payload,vista,na_sala,coalesce((res->>'mine')::boolean,false));
exception when others then return res;
end $$;

-- Pedido leve, entre um sync e outro: só os lances, sem posição nem lista de monstros. Vale para quem o último sync mostrou.
create or replace function rp_pixel_private.luta_so(payload jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare me uuid:=auth.uid(); sid_in text:=auth.jwt()->>'session_id'; vista uuid[];
begin
  if me is null or sid_in is null or not exists(select from auth.sessions s where s.id::text=sid_in and s.user_id=me) then raise exception 'authentication_required'; end if;
  if octet_length(payload::text)>16384 then raise exception 'invalid_payload'; end if;
  if not exists(select from rp_pixel_private.world_accounts w where w.user_id=me and w.lease=(payload->>'lease')::uuid and w.sid=sid_in) then raise exception 'session_replaced'; end if;
  select l.perto into vista from rp_pixel_private.luta l where l.user_id=me and l.em>clock_timestamp()-interval '3 seconds';
  if vista is null then return jsonb_build_object('agora',floor(extract(epoch from clock_timestamp())*1000)); end if;
  return rp_pixel_private.luta_passa(payload,vista,false,false);
end $$;
revoke all on function rp_pixel_private.luta_troca(jsonb,jsonb),rp_pixel_private.luta_so(jsonb) from public,anon;
grant execute on function rp_pixel_private.luta_troca(jsonb,jsonb),rp_pixel_private.luta_so(jsonb) to authenticated;

do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('public.rp_jogo(text,jsonb)'::regprocedure);
  if position('luta_troca' in src)=0 then
    antes:=src;src:=replace(src,$a$    return rp_pixel_private.jogo_command(op,payload);$a$,$b$    if op='luta' then return rp_pixel_private.luta_so(payload); end if;
    if op='sync' or (op='sala' and payload->>'op'='fight') then
      return rp_pixel_private.luta_troca(payload,rp_pixel_private.jogo_command(op,payload-array['lances','ouvi','vp']::text[]));
    end if;
    return rp_pixel_private.jogo_command(op,payload);$b$);
    if src=antes then raise exception 'luta-junta: rp_jogo mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('public.rp_gvg(text,jsonb)'::regprocedure);
  if position('luta_troca' in src)=0 then
    antes:=src;src:=replace(src,$a$    return rp_pixel_private.gvg_command(op,payload);$a$,$b$    if op='sync' then return rp_pixel_private.luta_troca(payload,rp_pixel_private.gvg_command(op,payload-array['lances','ouvi','vp']::text[])); end if;
    return rp_pixel_private.gvg_command(op,payload);$b$);
    if src=antes then raise exception 'luta-junta: rp_gvg mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.contar_pedido(text)'::regprocedure);
  if position($q$when 'jogo' then 200$q$ in src)=0 then
    antes:=src;src:=replace(src,$q$when 'jogo' then 120$q$,$q$when 'jogo' then 200$q$);
    if src=antes then raise exception 'luta-junta: contar_pedido mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.boss_room_command(text,jsonb)'::regprocedure);
  if position('Quem parou numa janela' in src)=0 then
    antes:=src;src:=replace(src,$a$      if not exists(select from rp_pixel_private.boss_members where run=rid and player=r.driver and seen>t-interval '2 seconds') then r.driver:=me; end if;$a$,$b$      -- Quem parou numa janela (mapa) passa o chefe para outro: ele não congela na tela de quem está lutando.
      if me=r.driver and payload->>'pausa'='true' then
        r.driver:=coalesce((select o.player from rp_pixel_private.boss_members o where o.run=rid and o.player<>me and o.seen>t-interval '2 seconds' order by o.seen desc limit 1),me);
      elsif not exists(select from rp_pixel_private.boss_members where run=rid and player=r.driver and seen>t-interval '2 seconds') then r.driver:=me; end if;$b$);
    if src=antes then raise exception 'luta-junta: boss_room_command mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('Passo curto entra a cada 40 ms' in src)=0 then
    antes:=src;src:=replace(src,$a$   elsif a.updated_at<=t-interval '110 milliseconds' or abs(yy-a.y)>480 then$a$,$b$   -- Passo curto entra a cada 40 ms: o aliado anda liso na tela dos outros. O limite de velocidade é o mesmo (200 px por segundo).
   elsif a.updated_at<=t-interval '110 milliseconds' or abs(yy-a.y)>480 or (a.updated_at<=t-interval '40 milliseconds'
     and sqrt(power(xx-a.x,2)+power(yy-a.y,2))<=200*extract(epoch from t-a.updated_at)+16) then$b$);
    if src=antes then raise exception 'luta-junta: world_command mudou'; end if;
    execute src;
  end if;
end $migration$;
