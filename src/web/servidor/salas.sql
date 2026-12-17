-- Salas isoladas do mundo. Chaves do personagem e da party vêm da sessão.
create table rp_pixel_private.boss_rooms (
  room_key text primary key, run uuid not null unique default gen_random_uuid(),
  boss text not null, party_id uuid, health int not null check(health>=0),
  seen timestamptz not null default now(), driver uuid, pose jsonb
);
create table rp_pixel_private.boss_members (
  player uuid primary key, hero text not null, lease uuid not null,
  run uuid not null references rp_pixel_private.boss_rooms(run) on delete cascade,
  seen timestamptz not null default now(), seq int not null default 0,
  x integer not null default 1040,y integer not null default 912,face boolean not null default false,
  walking boolean not null default false, life integer not null default 100
);
create index boss_members_run on rp_pixel_private.boss_members(run);
create table rp_pixel_private.boss_wins (
  player uuid not null, hero text not null, boss text not null,
  won_at timestamptz not null, run uuid not null, primary key (player,hero,boss)
);
alter table rp_pixel_private.boss_rooms enable row level security;
alter table rp_pixel_private.boss_members enable row level security;
alter table rp_pixel_private.boss_wins enable row level security;
revoke all on rp_pixel_private.boss_rooms,rp_pixel_private.boss_members,rp_pixel_private.boss_wins from public,anon,authenticated;

create function rp_pixel_private.boss_room_command(op text, payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $room$
declare
  me uuid:=auth.uid(); sid_in text:=auth.jwt()->>'session_id'; tab uuid:=(payload->>'lease')::uuid;
  ch text; g uuid; k text; b text:=payload->>'boss'; mx int;
  r rp_pixel_private.boss_rooms%rowtype; a rp_pixel_private.boss_members%rowtype;
  rid uuid:=(payload->>'run')::uuid; t timestamptz:=clock_timestamp();
  cds jsonb; peers jsonb; n int; power int; q jsonb; mine boolean; won boolean;
begin
  if me is null or sid_in is null or coalesce(auth.jwt()->>'is_anonymous','false')='true'
     or not exists(select from auth.sessions s where s.id::text=sid_in and s.user_id=me)
     then raise exception 'authentication_required'; end if;
  select w.active into ch from rp_pixel_private.world_accounts w
    where w.user_id=me and w.lease=tab and w.sid=sid_in for share;
  if ch is null then raise exception 'session_replaced';end if;
  if op='status' then
    select coalesce(jsonb_object_agg(boss,ceil(extract(epoch from won_at+interval '24 hours'-t))),'{}') into cds
      from rp_pixel_private.boss_wins where player=me and hero=ch and won_at>t-interval '24 hours';
    return jsonb_build_object('remaining',cds);
  end if;
  if op='enter' then
    mx:=case b when 'w_gryphon' then 903 when 'w_rider' then 1616 when 'w_minotaur' then 3294
       when 'w_medusa' then 4472 when 'w_dragon' then 5817 when 'w_demon' then 7330 end;
    if mx is null then raise exception 'invalid_boss';end if;
    if not exists(select from rp_pixel_private.players where user_id=me and joined_world and class_id=ch and hp>0)
      then return '{"error":"offline"}'; end if;
    if payload->>'party'='true' then
      select party_id into g from rp_pixel_private.party_members where user_id=me;
      if g is null then return '{"error":"party"}'; end if;
    end if;
    k:=coalesce('party/'||g,'solo/'||me);
    perform pg_advisory_xact_lock(hashtextextended(k,3));
    -- Uma sala vazia não conserva dano. A vitória de uma party fica alguns segundos
    -- disponível para o restante dos participantes buscar o resultado.
    delete from rp_pixel_private.boss_rooms h where h.seen<t-interval '2 minutes'
      or (h.room_key=k and not exists(select from rp_pixel_private.boss_members m
           where m.run=h.run and m.seen>t-interval '15 seconds'));
    select * into r from rp_pixel_private.boss_rooms where room_key=k for update;
    if exists(select from rp_pixel_private.boss_wins where player=me and hero=ch and boss=b and won_at>t-interval '24 hours')
      then return '{"error":"cooldown"}';end if;
    if r.run is null then
      insert into rp_pixel_private.boss_rooms(room_key,boss,party_id,health) values(k,b,g,mx) returning * into r;
    elsif r.boss<>b or r.health<=0 then return jsonb_build_object('error','occupied','boss',r.boss);end if;
    if exists(select from rp_pixel_private.boss_members where player=me and lease=tab and hero=ch and run<>r.run and seen>t-interval '15 seconds')
      then return '{"error":"busy"}';end if;
    insert into rp_pixel_private.boss_members(player,hero,run,lease) values(me,ch,r.run,tab)
      on conflict(player) do update set hero=ch,lease=tab,run=r.run,seen=t,seq=case when boss_members.run=r.run and boss_members.lease=tab then boss_members.seq else 0 end,life=100
      returning * into a;
    return jsonb_build_object('run',r.run,'hp',r.health,'seq',a.seq);
  end if;
  select * into r from rp_pixel_private.boss_rooms where run=rid for update;
  select * into a from rp_pixel_private.boss_members where player=me and run=rid and lease=tab and hero=ch for update;
  if r.run is null or a.player is null then return '{"error":"ended"}'; end if;
  if op='leave' or (r.party_id is not null and not exists(select from rp_pixel_private.party_members where user_id=me and party_id=r.party_id))
    or a.seen<t-interval '15 seconds' or coalesce((payload->>'life')::int,0)<1 then
    delete from rp_pixel_private.boss_members where player=me;
    return '{"error":"ended"}';
  end if;
  if op is distinct from 'fight' then raise exception 'invalid_op';end if;
  if r.health>0 then
    n:=(payload->>'seq')::int;
    if n>a.seq then
      power:=greatest(0,least(coalesce((payload->>'damage')::int,0),5000));
      update rp_pixel_private.boss_members set seen=t,seq=n,
        x=greatest(752,least(1328,(payload->>'x')::int)),y=greatest(560,least(1008,(payload->>'y')::int)),
        face=coalesce((payload->>'flip')::boolean,false),walking=coalesce((payload->>'moving')::boolean,false),
        life=least(100,(payload->>'life')::int) where player=me returning * into a;
      if not exists(select from rp_pixel_private.boss_members where run=rid and player=r.driver and seen>t-interval '2 seconds') then r.driver:=me; end if;
      q:=payload->'pose';
      if me=r.driver and jsonb_typeof(q)='array' and (q->>0)::int between 752 and 1328 and (q->>1)::int between 560 and 1008 then
        r.pose:=jsonb_build_array((q->>0)::int,(q->>1)::int,coalesce((q->>2)::boolean,false),case when q->>3 in ('attack','attack2','hurt') then q->>3 end);
      end if;
      r.health:=greatest(0,r.health-power);
      update rp_pixel_private.boss_rooms set health=r.health,driver=r.driver,pose=r.pose,seen=t where run=rid;
      if r.health=0 then
        insert into rp_pixel_private.boss_wins(player,hero,boss,won_at,run)
        select m.player,m.hero,r.boss,t,rid from rp_pixel_private.boss_members m
        join rp_pixel_private.world_accounts w on w.user_id=m.player and w.active=m.hero and w.lease=m.lease
        where m.run=rid and m.seen>t-interval '4 seconds' and m.life>0
          and (r.party_id is null or exists(select from rp_pixel_private.party_members pm where pm.user_id=m.player and pm.party_id=r.party_id))
        on conflict(player,hero,boss) do update set won_at=t,run=rid
        where boss_wins.won_at<=t-interval '24 hours';
      end if;
    end if;
  end if;
  won:=r.health=0 and exists(select from rp_pixel_private.boss_wins where player=me and hero=ch and run=rid);
  select coalesce(jsonb_agg(jsonb_build_object('id',m.player,'nick',v.nick,'class_id',m.hero,'level',v.level,
          'x',m.x,'y',m.y,'moving',m.walking,'dir',0,'flip',m.face,'outfit',v.outfit,'hp',m.life,'team','none')),'[]') into peers
    from rp_pixel_private.boss_members m join rp_pixel_private.players v on v.user_id=m.player
    where m.run=rid and m.player<>me and m.seen>t-interval '4 seconds';
  return jsonb_build_object('run',rid,'hp',r.health,'mine',r.driver=me,'pose',r.pose,'won',won,'players',peers);
end
$room$;
revoke all on function rp_pixel_private.boss_room_command(text,jsonb) from public,anon;
grant execute on function rp_pixel_private.boss_room_command(text,jsonb) to authenticated;
create function public.rp_boss_room(op text,payload jsonb) returns jsonb language sql security invoker set search_path=''
as $$select rp_pixel_private.boss_room_command(op,payload)$$;
revoke all on function public.rp_boss_room(text,jsonb) from public,anon;
grant execute on function public.rp_boss_room(text,jsonb) to authenticated;
notify pgrst,'reload schema';
