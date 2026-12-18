-- Retrato da estrutura usada pelo jogo em produção (sem dados). Serve só para o banco local de testes.
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role service_role; exception when duplicate_object then null; end $$;
-- Permissões padrão do Supabase, iguais às de produção antes de seguranca.sql
alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
alter default privileges in schema public grant all on sequences to anon,authenticated,service_role;
alter default privileges in schema public grant all on functions to anon,authenticated,service_role;
create schema if not exists auth;
create table auth.users(id uuid primary key,created_at timestamptz default now());
create table auth.sessions(id uuid primary key,user_id uuid not null references auth.users on delete cascade);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
grant usage on schema auth to authenticated,anon;

create schema pixel_v8;
grant usage on schema pixel_v8 to authenticated;
create schema rp_alpha_private;
grant usage on schema rp_alpha_private to authenticated;
create schema rp_pixel_private;
grant usage on schema rp_pixel_private to authenticated;
create schema rp_town;
grant usage on schema rp_town to authenticated;
create table pixel_v8.players(
  "id" uuid default gen_random_uuid() not null,
  "token_hash" bytea not null,
  "nick" text not null,
  "class" text not null,
  "x" int4 not null,
  "y" int4 not null,
  "hp" float8 not null,
  "mp" float8 not null,
  "maxhp" int4 not null,
  "maxmp" int4 not null,
  "level" int4 default 1 not null,
  "xp" int4 default 0 not null,
  "totalxp" int8 default 0 not null,
  "gold" int4 default 0 not null,
  "kills" int4 default 0 not null,
  "pots" int4 default 5 not null,
  "party" uuid,
  "last_seen" timestamptz default now() not null,
  "credit" float8 default 2 not null,
  "next_a" timestamptz default '1970-01-01 00:00:00+00'::timestamp with time zone not null,
  "next_q" timestamptz default '1970-01-01 00:00:00+00'::timestamp with time zone not null,
  "next_e" timestamptz default '1970-01-01 00:00:00+00'::timestamp with time zone not null,
  "next_r" timestamptz default '1970-01-01 00:00:00+00'::timestamp with time zone not null,
  "guard_until" timestamptz default '1970-01-01 00:00:00+00'::timestamp with time zone not null,
  "boost_until" timestamptz default '1970-01-01 00:00:00+00'::timestamp with time zone not null,
  "dx" int4 default 1 not null,
  "dy" int4 default 0 not null,
  "action" text default ''::text not null,
  "action_seq" int8 default 0 not null,
  "ax" int4,
  "ay" int4,
  "action_at" timestamptz default '1970-01-01 00:00:00+00'::timestamp with time zone not null,
  "team" text default 'none'::text not null,
  "team_at" timestamptz default '-infinity'::timestamp with time zone not null
);
create table rp_alpha_private.armory_items(
  "item" text not null,
  "slot" text not null,
  "minlevel" int4 not null,
  "allowed" text[] not null,
  "hands" int4 not null,
  "price" int4 not null,
  "sale" int4 not null,
  "life" int4 not null,
  "mana" int4 not null,
  "atk" int4 not null,
  "def" int4 not null,
  "mdef" int4 not null,
  "crit" int4 not null,
  "capacity" int4 not null,
  "improved" text not null,
  "cost" int4 not null
);
create table rp_alpha_private.characters(
  "user_id" uuid not null,
  "class_id" text not null,
  "nick" text not null,
  "token" text not null,
  "token_hash" bytea not null,
  "created_at" timestamptz default now() not null
);
create table rp_alpha_private.gear(
  "player_id" uuid not null,
  "bag" jsonb default '[]'::jsonb not null,
  "equipment" jsonb default '{}'::jsonb not null,
  "version" int4 default 1 not null,
  "life" int4 default 0 not null,
  "mana" int4 default 0 not null,
  "atk" int4 default 0 not null,
  "def" int4 default 0 not null,
  "mdef" int4 default 0 not null,
  "crit" int4 default 0 not null
);
create table rp_alpha_private.sessions(
  "user_id" uuid not null,
  "class_id" text not null,
  "lease" uuid not null,
  "auth_session" text not null,
  "touched_at" timestamptz default now() not null
);
create table rp_pixel_private.boss_members(
  "player" uuid not null,
  "hero" text not null,
  "lease" uuid not null,
  "run" uuid not null,
  "seen" timestamptz default now() not null,
  "seq" int4 default 0 not null,
  "x" int4 default 1040 not null,
  "y" int4 default 912 not null,
  "face" bool default false not null,
  "walking" bool default false not null,
  "life" int4 default 100 not null
);
create table rp_pixel_private.boss_rooms(
  "room_key" text not null,
  "run" uuid default gen_random_uuid() not null,
  "boss" text not null,
  "party_id" uuid,
  "health" int4 not null,
  "seen" timestamptz default now() not null,
  "driver" uuid,
  "pose" jsonb
);
create table rp_pixel_private.boss_wins(
  "player" uuid not null,
  "hero" text not null,
  "boss" text not null,
  "won_at" timestamptz not null,
  "run" uuid not null
);
create table rp_pixel_private.olimpo_shares(
  "owner_id" uuid not null,
  "hero" text not null,
  "spawn" int4 not null,
  "generation" int4 not null,
  "fraction" int4,
  "ts" timestamptz,
  "risk" bool default false not null
);
create table rp_pixel_private.olimpo_spawns(
  "i" int4 not null,
  "kind" text not null,
  "hx" int4 not null,
  "hy" int4 not null,
  "maxhp" int4 not null,
  "cooldown" int4 not null,
  "x" int4,
  "y" int4,
  "hp" int4,
  "generation" int4 default 0 not null,
  "wakes" timestamptz,
  "owner_id" uuid,
  "seen" timestamptz,
  "act" text,
  "face" bool
);
create table rp_pixel_private.parties(
  "id" uuid default gen_random_uuid() not null,
  "leader_id" uuid not null,
  "created_at" timestamptz default now() not null
);
create table rp_pixel_private.party_invites(
  "invitee_id" uuid not null,
  "inviter_id" uuid not null,
  "party_id" uuid not null,
  "expires_at" timestamptz not null
);
create table rp_pixel_private.party_members(
  "user_id" uuid not null,
  "party_id" uuid not null,
  "joined_at" timestamptz default now() not null
);
create table rp_pixel_private.players(
  "user_id" uuid not null,
  "nick" text not null,
  "class_id" text not null,
  "level" int4 default 1 not null,
  "x" float8 default 464 not null,
  "y" float8 default 528 not null,
  "dir" int4 default 3 not null,
  "moving" bool default false not null,
  "flip" bool default false not null,
  "team" text default 'none'::text not null,
  "hp" int4 default 100 not null,
  "kills" int4 default 0 not null,
  "deaths" int4 default 0 not null,
  "last_hit" timestamptz default '-infinity'::timestamp with time zone not null,
  "last_hurt" timestamptz default '-infinity'::timestamp with time zone not null,
  "team_changed" timestamptz default '-infinity'::timestamp with time zone not null,
  "updated_at" timestamptz default now() not null,
  "outfit" text,
  "gesture" jsonb,
  "joined_world" bool default false not null,
  "hunt_pvp" bool default false not null,
  "last_aggressor" uuid
);
create table rp_pixel_private.saves(
  "user_id" uuid not null,
  "state" jsonb not null,
  "updated_at" timestamptz default now() not null
);
create table rp_pixel_private.star_wallets(
  "owner_id" uuid not null,
  "hero" text not null,
  "dust" int8 default 0 not null,
  "marks" jsonb default '{}'::jsonb not null,
  "active_tag" text,
  "activated" timestamptz,
  "revision" int8 default 0 not null
);
create table rp_pixel_private.world_accounts(
  "user_id" uuid not null,
  "lease" uuid,
  "sid" text,
  "active" text,
  "data" jsonb default '{}'::jsonb not null,
  "saved_at" timestamptz,
  "seq" int4 default 0 not null,
  "last_batch" int4 default 0 not null
);
create table rp_pixel_private.world_shares(
  "owner_id" uuid not null,
  "hero" text not null,
  "spawn" int4 not null,
  "generation" int4 not null,
  "fraction" int4,
  "ts" timestamptz
);
create table rp_pixel_private.world_spawns(
  "i" int4 not null,
  "kind" text not null,
  "hx" int4 not null,
  "hy" int4 not null,
  "maxhp" int4 not null,
  "cooldown" int4 not null,
  "x" int4,
  "y" int4,
  "hp" int4,
  "generation" int4 default 0 not null,
  "wakes" timestamptz,
  "owner_id" uuid,
  "seen" timestamptz,
  "act" text,
  "face" bool
);
create table rp_town.houses(
  "lot" int2 not null,
  "occupant" uuid default auth.uid() not null,
  "nick" text not null,
  "claimed_at" timestamptz default now() not null
);
alter table rp_pixel_private.saves add constraint saves_pkey PRIMARY KEY (user_id);
alter table rp_pixel_private.players add constraint players_pkey PRIMARY KEY (user_id);
alter table rp_pixel_private.parties add constraint parties_pkey PRIMARY KEY (id);
alter table rp_pixel_private.party_members add constraint party_members_pkey PRIMARY KEY (user_id);
alter table rp_pixel_private.party_invites add constraint party_invites_pkey PRIMARY KEY (invitee_id);
alter table rp_alpha_private.characters add constraint characters_pkey PRIMARY KEY (user_id, class_id);
alter table rp_alpha_private.sessions add constraint sessions_pkey PRIMARY KEY (user_id);
alter table rp_town.houses add constraint houses_pkey PRIMARY KEY (lot);
alter table rp_alpha_private.armory_items add constraint armory_items_pkey PRIMARY KEY (item);
alter table rp_alpha_private.gear add constraint gear_pkey PRIMARY KEY (player_id);
alter table rp_pixel_private.world_accounts add constraint world_accounts_pkey PRIMARY KEY (user_id);
alter table rp_pixel_private.world_spawns add constraint world_spawns_pkey PRIMARY KEY (i);
alter table rp_pixel_private.world_shares add constraint world_shares_pkey PRIMARY KEY (owner_id, hero, spawn, generation);
alter table rp_pixel_private.olimpo_spawns add constraint olimpo_spawns_pkey PRIMARY KEY (i);
alter table rp_pixel_private.olimpo_shares add constraint olimpo_shares_pkey PRIMARY KEY (owner_id, hero, spawn, generation);
alter table rp_pixel_private.boss_rooms add constraint boss_rooms_pkey PRIMARY KEY (room_key);
alter table rp_pixel_private.boss_members add constraint boss_members_pkey PRIMARY KEY (player);
alter table rp_pixel_private.boss_wins add constraint boss_wins_pkey PRIMARY KEY (player, hero, boss);
alter table rp_pixel_private.star_wallets add constraint star_wallets_pkey PRIMARY KEY (owner_id, hero);
alter table rp_alpha_private.characters add constraint characters_token_key UNIQUE (token);
alter table rp_alpha_private.characters add constraint characters_token_hash_key UNIQUE (token_hash);
alter table rp_town.houses add constraint houses_occupant_key UNIQUE (occupant);
alter table rp_pixel_private.boss_rooms add constraint boss_rooms_run_key UNIQUE (run);
alter table rp_pixel_private.saves add constraint saves_state_check CHECK (((jsonb_typeof(state) = 'object'::text) AND (octet_length((state)::text) <= 65536)));
alter table rp_pixel_private.players add constraint players_nick_check CHECK (((char_length(nick) >= 3) AND (char_length(nick) <= 18)));
alter table rp_pixel_private.players add constraint players_level_check CHECK (((level >= 1) AND (level <= 1000)));
alter table rp_pixel_private.players add constraint players_x_check CHECK (((x >= (0)::double precision) AND (x < (3968)::double precision)));
alter table rp_pixel_private.players add constraint players_dir_check CHECK (((dir >= 0) AND (dir <= 3)));
alter table rp_pixel_private.players add constraint players_team_check CHECK ((team = ANY (ARRAY['none'::text, 'red'::text, 'blue'::text])));
alter table rp_pixel_private.players add constraint players_hp_check CHECK (((hp >= 0) AND (hp <= 100)));
alter table rp_alpha_private.characters add constraint characters_nick_check CHECK (((char_length(nick) >= 3) AND (char_length(nick) <= 18)));
alter table rp_alpha_private.characters add constraint characters_token_check CHECK ((token ~ '^[0-9a-f]{64}$'::text));
alter table rp_alpha_private.characters add constraint characters_check CHECK ((token_hash = sha256(convert_to(token, 'UTF8'::name))));
alter table rp_town.houses add constraint houses_lot_check CHECK (((lot >= 1) AND (lot <= 8)));
alter table rp_town.houses add constraint houses_nick_check CHECK (((nick = btrim(nick)) AND ((char_length(nick) >= 1) AND (char_length(nick) <= 18)) AND (nick !~ '[[:cntrl:]<>]'::text)));
alter table rp_pixel_private.world_accounts add constraint world_accounts_data_check CHECK ((octet_length((data)::text) <= 1048576));
alter table rp_pixel_private.players add constraint players_y_check CHECK ((((y >= (0)::double precision) AND ((y < (3360)::double precision) OR ((y >= (4480)::double precision) AND (y < (6016)::double precision)) OR ((y >= (7040)::double precision) AND (y < (8576)::double precision)) OR ((y >= (9600)::double precision) AND (y < (11136)::double precision)))) OR ((y >= (0)::double precision) AND (y < (26112)::double precision) AND (mod((floor(y))::integer, 2048) < 1536))));
alter table rp_pixel_private.boss_rooms add constraint boss_rooms_health_check CHECK ((health >= 0));
alter table rp_pixel_private.star_wallets add constraint star_wallets_dust_check CHECK ((dust >= 0));
alter table rp_pixel_private.players add constraint players_class_id_check CHECK ((class_id = ANY (ARRAY['glad'::text, 'cent'::text, 'arch'::text, 'hammer'::text, 'lance'::text, 'pal'::text, 'sam'::text, 'mage'::text, 'pyro'::text, 'viking'::text, 'dwarf'::text, 'clerig'::text, 'monk'::text])));
alter table rp_pixel_private.saves add constraint saves_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_alpha_private.sessions add constraint sessions_user_id_class_id_fkey FOREIGN KEY (user_id, class_id) REFERENCES rp_alpha_private.characters(user_id, class_id) ON DELETE CASCADE;
alter table rp_pixel_private.players add constraint players_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_pixel_private.parties add constraint parties_leader_id_fkey FOREIGN KEY (leader_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_pixel_private.party_members add constraint party_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_pixel_private.party_members add constraint party_members_party_id_fkey FOREIGN KEY (party_id) REFERENCES rp_pixel_private.parties(id) ON DELETE CASCADE;
alter table rp_pixel_private.party_invites add constraint party_invites_invitee_id_fkey FOREIGN KEY (invitee_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_pixel_private.party_invites add constraint party_invites_inviter_id_fkey FOREIGN KEY (inviter_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_pixel_private.party_invites add constraint party_invites_party_id_fkey FOREIGN KEY (party_id) REFERENCES rp_pixel_private.parties(id) ON DELETE CASCADE;
alter table rp_alpha_private.characters add constraint characters_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_alpha_private.sessions add constraint sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_town.houses add constraint houses_occupant_fkey FOREIGN KEY (occupant) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_pixel_private.world_accounts add constraint world_accounts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_pixel_private.world_shares add constraint world_shares_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_pixel_private.olimpo_shares add constraint olimpo_shares_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table rp_pixel_private.boss_members add constraint boss_members_run_fkey FOREIGN KEY (run) REFERENCES rp_pixel_private.boss_rooms(run) ON DELETE CASCADE;
CREATE INDEX rp_pixel_party_members_party_idx ON rp_pixel_private.party_members USING btree (party_id);
CREATE UNIQUE INDEX rp_alpha_unique_nick ON rp_alpha_private.characters USING btree (lower(nick));
CREATE INDEX boss_members_run ON rp_pixel_private.boss_members USING btree (run);
CREATE OR REPLACE FUNCTION rp_pixel_private.elite_grade(spawn_id integer, gen integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE STRICT
 SET search_path TO ''
AS $function$
  select case when n<20 then 4 when n<100 then 3 when n<300 then 2 when n<800 then 1 else 0 end
  from (select (pg_catalog.hashtextextended(spawn_id::text||'/'||gen::text,74297)&2147483647)%10000 n) s
$function$
;
CREATE OR REPLACE FUNCTION rp_pixel_private.olimpo_safe(px double precision, py double precision)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE STRICT
 SET search_path TO ''
AS $function$
select py<1536 or exists(select from (values (12,212),(12,357),(12,359),(29,150),(32,65),(32,68),(32,88),(32,152),(32,199),(32,229),(32,231),(32,294),(32,296),(32,390),(32,392),(32,424),(32,453),(32,469),(32,472),(32,519),(32,533),(32,536),(32,613),(32,649),(32,664),(32,711),(32,726),(32,728),(32,792),(35,150),(35,613),(38,613),(48,264),(52,329),(52,549),(54,588),(55,410)) as a(gx,gy)
where abs(floor(px/32)-gx)<3 and abs(floor(py/32)-gy)<3)
$function$
;
CREATE OR REPLACE FUNCTION rp_pixel_private.world_import(account uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 previous jsonb; chars jsonb; old record; cur jsonb; slot jsonb;
begin
 select state into previous from rp_pixel_private.saves where user_id=account;
 chars:=case when jsonb_typeof(previous->'characters')='object' then previous->'characters' else '{}'::jsonb end;
 for old in select c.class_id as id,c.nick,p.level,p.xp,p.gold,p.kills,p.pots,g.bag,g.equipment
  from rp_alpha_private.characters c join pixel_v8.players p on p.token_hash=c.token_hash
  left join rp_alpha_private.gear g on g.player_id=p.id where c.user_id=account loop
   cur:=chars->old.id;
   if cur is null or (old.level,old.xp)>(case when cur->>'level' ~ '^[0-9]{1,5}$' then (cur->>'level')::int else 0 end,case when cur->>'xp' ~ '^[0-9]{1,8}$' then (cur->>'xp')::int else 0 end) then
     slot:=jsonb_strip_nulls(jsonb_build_object('nick',old.nick,'level',old.level,'xp',old.xp,'gold',old.gold,'kills',old.kills,'pots',old.pots,'bag',old.bag,'equipment',old.equipment));
   else slot:=cur||jsonb_build_object('nick',old.nick);end if;
   chars:=jsonb_set(chars,array[old.id],slot);
 end loop;
 return jsonb_build_object('characters',chars,'nick',coalesce(previous->>'nick',''),'last',coalesce(previous->>'last','glad'));
end$function$
;
CREATE OR REPLACE FUNCTION rp_pixel_private.party_command(op text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 me uuid:=auth.uid(); t timestamptz:=clock_timestamp(); party uuid; leader uuid; other uuid;
 invitation rp_pixel_private.party_invites%rowtype; members jsonb:='[]'; incoming jsonb; outgoing jsonb:='[]';
begin
 if me is null then raise exception 'authentication_required'; end if;
 if payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>1024 then raise exception 'invalid_payload'; end if;
 if op not in ('status','invite','accept','decline','leave','kick') or op is null then raise exception 'invalid_operation'; end if;
 if not exists(select 1 from rp_pixel_private.players where user_id=me and updated_at>t-interval '15 seconds') then raise exception 'enter_online_first'; end if;
 if op<>'status' then perform pg_advisory_xact_lock(89263452); end if;
 select m.party_id,g.leader_id into party,leader from rp_pixel_private.party_members m join rp_pixel_private.parties g on g.id=m.party_id where m.user_id=me;
 if op='invite' then
  other:=(payload->>'target')::uuid;
  if other is null or other=me then raise exception 'invalid_target';end if;
  if not exists(select 1 from rp_pixel_private.players where user_id=other and updated_at>t-interval '10 seconds') then raise exception 'target_offline';end if;
  if exists(select 1 from rp_pixel_private.party_members where user_id=other) then raise exception 'already_in_party';end if;
  if party is null then
   insert into rp_pixel_private.parties(leader_id) values(me) returning id into party;
   insert into rp_pixel_private.party_members(user_id,party_id) values(me,party);leader:=me;
  end if;
  if leader<>me then raise exception 'leader_only';end if;
  if (select count(*) from rp_pixel_private.party_members m where m.party_id=party)>=4 then raise exception 'party_full';end if;
  if exists(select 1 from rp_pixel_private.party_invites i where i.invitee_id=other and i.expires_at>t) then raise exception 'invite_pending';end if;
  insert into rp_pixel_private.party_invites(invitee_id,inviter_id,party_id,expires_at)
   values(other,me,party,t+interval '30 seconds') on conflict(invitee_id) do update set inviter_id=excluded.inviter_id,party_id=excluded.party_id,expires_at=excluded.expires_at;
 elsif op='accept' then
  if party is not null then raise exception 'already_in_party';end if;
  select * into invitation from rp_pixel_private.party_invites where invitee_id=me and expires_at>t for update;
  if invitation.invitee_id is null then raise exception 'invite_expired';end if;
  if not exists(select 1 from rp_pixel_private.parties g join rp_pixel_private.players p on p.user_id=g.leader_id where g.id=invitation.party_id and g.leader_id=invitation.inviter_id and p.updated_at>t-interval '15 seconds') then raise exception 'leader_offline';end if;
  if (select count(*) from rp_pixel_private.party_members m where m.party_id=invitation.party_id)>=4 then raise exception 'party_full';end if;
  insert into rp_pixel_private.party_members(user_id,party_id) values(me,invitation.party_id);
  delete from rp_pixel_private.party_invites where invitee_id=me;
 elsif op='decline' then
  delete from rp_pixel_private.party_invites where invitee_id=me;
 elsif op='leave' then
  if party is not null then
   if leader=me then delete from rp_pixel_private.parties where id=party;
   else delete from rp_pixel_private.party_members where user_id=me;end if;
  end if;
  delete from rp_pixel_private.party_invites where invitee_id=me;
 elsif op='kick' then
  other:=(payload->>'target')::uuid;
  if party is null or leader<>me then raise exception 'leader_only';end if;
  if other is null or other=me then raise exception 'invalid_target';end if;
  delete from rp_pixel_private.party_members m where m.party_id=party and m.user_id=other;
 end if;
 party:=null;leader:=null;
 select m.party_id,g.leader_id into party,leader from rp_pixel_private.party_members m join rp_pixel_private.parties g on g.id=m.party_id where m.user_id=me;
 if party is not null then
  select coalesce(jsonb_agg(jsonb_build_object('id',m.user_id,'nick',coalesce(p.nick,'Aventureiro'),'class_id',p.class_id,'level',coalesce(p.level,1),'hp',coalesce(p.hp,0),'online',coalesce(p.updated_at>t-interval '10 seconds',false),'leader',m.user_id=leader) order by (m.user_id=leader) desc,m.joined_at),'[]'::jsonb)
  into members from rp_pixel_private.party_members m left join rp_pixel_private.players p on p.user_id=m.user_id where m.party_id=party;
  if leader=me then select coalesce(jsonb_agg(jsonb_build_object('id',i.invitee_id,'nick',coalesce(p.nick,'Aventureiro'),'expires_at',i.expires_at)),'[]'::jsonb) into outgoing from rp_pixel_private.party_invites i left join rp_pixel_private.players p on p.user_id=i.invitee_id where i.party_id=party and i.expires_at>t;end if;
 end if;
 select jsonb_build_object('from',i.inviter_id,'nick',coalesce(p.nick,'Aventureiro'),'expires_at',i.expires_at) into incoming from rp_pixel_private.party_invites i left join rp_pixel_private.players p on p.user_id=i.inviter_id where i.invitee_id=me and i.expires_at>t and party is null;
 return jsonb_build_object('party_id',party,'leader',leader,'members',members,'invitation',incoming,'outgoing',outgoing);
end;$function$
;
CREATE OR REPLACE FUNCTION rp_pixel_private.boss_room_command(op text, payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;
CREATE OR REPLACE FUNCTION rp_pixel_private.world_command(op text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 me uuid:=auth.uid(); t timestamptz:=clock_timestamp();
 a rp_pixel_private.players%rowtype; b rp_pixel_private.players%rowtype;
 n text; c text; tm text; xx double precision; yy double precision; dd int; lv int;
 enemy uuid; dist double precision; allowed_dist double precision; reach int; dmg int; result jsonb; hit_result jsonb:=null;
 sid text:=auth.jwt()->>'session_id';tab uuid;account rp_pixel_private.world_accounts%rowtype;stored jsonb;
 mob rp_pixel_private.olimpo_spawns%rowtype; f jsonb; recipients uuid[];mobs jsonb; shares jsonb; look text; gesture_input jsonb;
begin
 if me is null or sid is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' or not exists(select from auth.sessions s where s.id::text=sid and s.user_id=me) then raise exception 'authentication_required';end if;
 if op is null or payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>65536 then raise exception 'invalid_payload';end if;
 if op='load' then
   select data into result from rp_pixel_private.world_accounts where user_id=me;
   return jsonb_build_object('state',coalesce(result,rp_pixel_private.world_import(me)));
 end if;
 tab:=(payload->>'lease')::uuid;
 if tab is null then raise exception 'invalid_lease';end if;
 perform pg_advisory_xact_lock(89263452);
 select * into account from rp_pixel_private.world_accounts where user_id=me for update;
 if op='join' then
   c:=payload->>'class_id';
   if c is null or c not in ('glad','cent','arch','dwarf','viking','pyro','mage','sam','clerig','monk') then raise exception 'invalid_class';end if;
   stored:=coalesce(account.data,rp_pixel_private.world_import(me));
   n:=trim(coalesce(nullif(stored->'characters'->c->>'nick',''),payload->>'nick',''));
   if length(n) not between 3 and 18 or n~'[[:cntrl:]]' then raise exception 'invalid_nickname';end if;
   if c='cent' and not (stored->'characters' ? 'cent') then raise exception 'legacy_class';end if;
   stored:=jsonb_set(stored,array['characters',c],coalesce(stored->'characters'->c,'{}'::jsonb)||jsonb_build_object('nick',n))
     ||jsonb_build_object('nick',n,'last',c);
   if exists(select from rp_pixel_private.players where user_id=me and class_id<>c and greatest(last_hurt,last_hit)>t-interval '10 seconds') then raise exception 'team_locked_in_combat';end if;
   insert into rp_pixel_private.world_accounts(user_id,lease,sid,active,data) values(me,tab,sid,c,stored)
   on conflict(user_id) do update set lease=tab,sid=excluded.sid,active=c,data=stored,seq=0,last_batch=0;
   update rp_pixel_private.players set updated_at=t-interval '1 day',moving=false,
     team=case when greatest(last_hit,last_hurt)>t-interval '10 seconds' then team else 'none' end,
     hunt_pvp=hunt_pvp and coalesce(greatest(last_hit,last_hurt)>t-interval '10 seconds',false),
     last_aggressor=null where user_id=me;
   return jsonb_build_object('state',stored);
 end if;
 if account.lease is distinct from tab or account.sid is distinct from sid then raise exception 'session_replaced';end if;
 if op='save' then
   stored:=payload->'character';
   if jsonb_typeof(stored) is distinct from 'object' or octet_length(stored::text)>16000 or account.active is distinct from payload->>'class_id' then raise exception 'invalid_save';end if;
   if (payload->>'seq')::int<=account.seq then return jsonb_build_object('skipped',true);end if;
   if jsonb_typeof(stored->'bag') is distinct from 'array' or jsonb_typeof(stored->'equipment') is distinct from 'object' or coalesce((stored->>'level')::int,0) not between 1 and 1000 then raise exception 'invalid_save';end if;
   stored:=stored||jsonb_build_object('nick',account.data->>'nick');
   update rp_pixel_private.world_accounts set data=jsonb_set(account.data,array['characters',account.active],stored),saved_at=t,seq=(payload->>'seq')::int where user_id=me;
   return jsonb_build_object('saved',true);
 elsif op='leave' then
   update rp_pixel_private.players set updated_at=t-interval '1 day',moving=false where user_id=me;
   update rp_pixel_private.world_accounts set lease=null,sid=null where user_id=me;
   return jsonb_build_object('left',true);
 elsif op not in ('sync','team','hit','respawn') then raise exception 'invalid_operation';end if;
 select * into a from rp_pixel_private.players where user_id=me for update;
 if op='sync' then
   n:=account.data->>'nick'; c:=account.active;
   if payload->>'class_id' is distinct from c then raise exception 'invalid_class';end if;
   look:=payload->>'outfit';
   if look is null or not ((c in ('cent','glad') and look in ('cent','glad','knight')) or (c='mage' and look='skel') or look=c) then look:=c;end if;
   if payload->'gesture'->>'k' in ('a','q','e','r','f') then
     gesture_input:=jsonb_build_object('k',payload->'gesture'->>'k','id',left(payload->'gesture'->>'id',50));
   end if;
   xx:=(payload->>'x')::double precision; yy:=(payload->>'y')::double precision;
   if xx is null or yy is null or not(xx>=0 and xx<2048 and yy>=0 and yy<26112 and mod(floor(yy)::int,2048)<1536) then raise exception 'invalid_position';end if;
   dd:=greatest(0,least(3,coalesce((payload->>'dir')::int,3)));
   lv:=greatest(1,least(1000,coalesce((payload->>'level')::int,1)));
   if a.user_id is null then
     insert into rp_pixel_private.players(user_id,nick,class_id,level,x,y,dir,moving,flip,updated_at,joined_world,outfit,gesture)
     values(me,n,c,lv,xx,yy,dd,false,coalesce((payload->>'flip')::boolean,false),t,true,look,gesture_input);
   elsif a.updated_at<=t-interval '110 milliseconds' or abs(yy-a.y)>480 then
     allowed_dist:=200*greatest(.17,least(5,extract(epoch from t-a.updated_at)))+64;
     dist:=sqrt(power(xx-a.x,2)+power(yy-a.y,2));
     if (dist>allowed_dist or floor(yy/2048)<>floor(a.y/2048)) and a.updated_at>t-interval '15 seconds' and not (
       (abs(xx-1040)<=48 and abs(yy-784)<=48) or
       exists(select 1 from (values (272,368),(272,720),(304,1136),(400,11504),(752,336),(1040,368),(1040,4880),(1040,7408),(1040,9488),(1040,12560),(1040,15120),(1040,17168),(1040,21264),(1040,23312),(1040,25360),(1136,19632),(1328,336),(1808,368),(1808,720)) as h(px,py) where abs(xx-h.px)<=40 and abs(yy-h.py)<=40 and (yy>=2048 or a.y<1536)) or
       exists(select 1 from (values (400,6800,1040,6384),(400,11440,1552,8464),(944,4816,1040,7344),(1008,1520,1008,2192),(1008,2064,1008,1360),(1040,1520,1040,2192),(1040,2064,1040,1360),(1040,7344,944,4816),(1040,9424,1136,4816),(1040,12496,1680,10544),(1040,14512,1040,15024),(1040,15024,1040,14512),(1040,16624,1136,19632),(1040,17072,1136,19632),(1040,19632,1680,17584),(1040,20784,1744,18832),(1040,22768,1136,19632),(1040,23248,1136,19632),(1072,1520,1072,2192),(1072,2064,1072,1360),(1136,4816,1040,9424),(1232,19632,1040,17072),(1552,8464,400,11440),(1680,10544,1040,12496),(1680,17584,1040,19632),(1744,18832,1040,20784),(1776,13136,1040,13584)) as d(fx,fy,tx,ty)
         where abs(a.x-d.fx)<=160 and abs(a.y-d.fy)<=160 and abs(xx-d.tx)<=48 and abs(yy-d.ty)<=48)
     ) then xx:=a.x; yy:=a.y; end if;
     if a.class_id<>c and t-a.last_hurt<interval '10 seconds' then c:=a.class_id; end if;
     update rp_pixel_private.players set joined_world=true,outfit=look,gesture=gesture_input,nick=n,class_id=c,level=lv,x=xx,y=yy,dir=dd,
      moving=coalesce((payload->>'moving')::boolean,false),flip=coalesce((payload->>'flip')::boolean,false),updated_at=t
     where user_id=me;
   end if;
 elsif a.user_id is null or a.updated_at<t-interval '15 seconds' then
   raise exception 'enter_online_first';
 elsif op='team' then
   tm:=payload->>'team';
   if tm is null or tm not in ('none','red','blue') then raise exception 'invalid_team';end if;
   if t-a.last_hit<interval '10 seconds' or t-a.last_hurt<interval '10 seconds' or t-a.team_changed<interval '3 seconds' then raise exception 'team_locked_in_combat';end if;
   if tm<>'none' and (a.hp=0 or a.level<=150 or
       coalesce((account.data->'characters'->account.active->>'level')::int,1)<=150) then
     raise exception 'pvp_level';
   end if;
   update rp_pixel_private.players set team=tm,team_changed=t,
     hunt_pvp=(tm<>'none' and coalesce(payload->>'hunt','')='true'),last_aggressor=null where user_id=me;
 elsif op='respawn' then
   if a.hp=0 and t-a.last_hurt>=interval '8 seconds' then
     update rp_pixel_private.players set hp=100,x=1040,y=784,team='none',team_changed=t,hunt_pvp=false,last_aggressor=null where user_id=me;
   end if;
 elsif op='hit' then
   enemy:=(payload->>'target')::uuid;
   if enemy=me then raise exception 'invalid_target';end if;
   select * into b from rp_pixel_private.players where user_id=enemy for update;
   if b.user_id is null or not b.joined_world or b.updated_at<t-interval '10 seconds' then raise exception 'target_offline';end if;
   if a.hp=0 or b.hp=0 or a.team='none' or b.team='none' or a.level<=150 or b.level<=150 or a.hunt_pvp<>b.hunt_pvp
       or (not a.hunt_pvp and a.team=b.team) then raise exception 'pvp_not_allowed';end if;
   if exists(select from rp_pixel_private.boss_members bm where bm.player in (me,enemy) and bm.seen>t-interval '15 seconds') then raise exception 'safe_zone';end if;
   if (payload->>'counter')='true' and (not a.hunt_pvp or a.last_aggressor is distinct from enemy
       or a.last_hurt is null or a.last_hurt<t-interval '5 seconds') then raise exception 'no_aggression';end if;
   if exists(select 1 from rp_pixel_private.party_members m join rp_pixel_private.party_members n on n.party_id=m.party_id where m.user_id=me and n.user_id=enemy) then raise exception 'party_friendly_fire';end if;
   if floor(a.y/2048)<>floor(b.y/2048) or rp_pixel_private.olimpo_safe(a.x,a.y) or rp_pixel_private.olimpo_safe(b.x,b.y) then raise exception 'safe_zone';end if;
   reach:=case a.class_id when 'arch' then 7 when 'mage' then 3 when 'pyro' then 3 when 'clerig' then 3 when 'lance' then 2 else 1 end;
   if greatest(abs(floor(a.x/32)-floor(b.x/32)),abs(floor(a.y/32)-floor(b.y/32)))>reach then raise exception 'out_of_range';end if;
   if t-a.last_hit<interval '850 milliseconds' then raise exception 'cooldown';end if;
   dmg:=case a.class_id when 'hammer' then 22 when 'sam' then 18 when 'lance' then 17 when 'arch' then 14 when 'cent' then 12 when 'pal' then 14 else 16 end;
   dmg:=greatest(1,dmg-case b.class_id when 'cent' then 4 when 'pal' then 3 else 1 end);
   update rp_pixel_private.players set hp=greatest(0,hp-dmg),last_hurt=t,last_aggressor=case when hp<=dmg or payload->>'counter'='true' then null else me end,deaths=deaths+case when hp<=dmg then 1 else 0 end where user_id=enemy;
   update rp_pixel_private.players set last_hit=t,last_aggressor=case when last_aggressor=enemy then null else last_aggressor end,kills=kills+case when b.hp<=dmg then 1 else 0 end where user_id=me;
   hit_result:=jsonb_build_object('damage',dmg,'target',enemy,'knocked_out',b.hp<=dmg);
 end if;
 select * into a from rp_pixel_private.players where user_id=me;
 select coalesce(jsonb_agg(jsonb_build_object('id',q.user_id,'nick',q.nick,'outfit',q.outfit,'gesture',q.gesture,'class_id',q.class_id,'level',q.level,'x',q.x,'y',q.y,'dir',q.dir,'flip',q.flip,'moving',q.moving,'team',q.team,'pvp',q.hunt_pvp and q.level>150,'hp',q.hp,'attacking',q.last_hit>t-interval '700 milliseconds')),'[]'::jsonb)
 into result from (select * from rp_pixel_private.players where user_id<>me and joined_world and updated_at>t-interval '6 seconds' and floor(y/2048)=floor(a.y/2048) and abs(x-a.x)<1200 and abs(y-a.y)<800 order by (x-a.x)^2+(y-a.y)^2 limit 40) q;
 if op='sync' then
   -- The server assigns a short movement lease per nearby creature. HP, generation and reward attribution are serialized.
   for f in select value from jsonb_array_elements(coalesce(payload->'poses','[]'::jsonb)) limit 70 loop
     update rp_pixel_private.olimpo_spawns u set x=(f->>1)::int,y=(f->>2)::int,owner_id=me,seen=t,act=case when f->>3 in ('attack','attack2','hurt') then f->>3 end,face=(f->>4)::boolean
     where u.i=(f->>0)::int and (u.wakes is null or u.wakes<=t)
      and (u.owner_id=me or u.seen is null or u.seen<t-interval '1.6 seconds'
       or exists(select from rp_pixel_private.players prev where prev.user_id=u.owner_id and
         (prev.updated_at<t-interval '2 seconds' or prev.hp=0 or
           greatest(abs(prev.x-u.x),abs(prev.y-u.y))>greatest(abs(a.x-u.x),abs(a.y-u.y))+64)))
      and u.hy/64=floor(a.y/2048) and floor((f->>2)::double precision/2048)=floor(a.y/2048) and abs(u.hx*32+16-a.x)<880 and abs(u.hy*32+16-a.y)<700
      and abs((f->>1)::int-(u.hx*32+16))<=320 and abs((f->>2)::int-(u.hy*32+16))<=320;
   end loop;
   if (payload->>'batch')::int>account.last_batch then
    update rp_pixel_private.world_accounts set last_batch=(payload->>'batch')::int where user_id=me;
    for f in select value from jsonb_array_elements(coalesce(payload->'hits','[]'::jsonb)) limit 32 loop
     select * into mob from rp_pixel_private.olimpo_spawns where i=(f->>0)::int;
     if not found or mob.generation is distinct from (f->>1)::int or mob.wakes>t or a.hp<=0 or a.y<1536 or floor(a.y/2048)<>mob.hy/64 or greatest(abs(a.x-coalesce(mob.x,mob.hx*32+16)),abs(a.y-coalesce(mob.y,mob.hy*32+16)))>480 then continue;end if;
     dmg:=least(5000,greatest(0,(f->>2)::int));
     if dmg<=0 then continue;end if;
     if coalesce(mob.hp,mob.maxhp)>dmg then
      update rp_pixel_private.olimpo_spawns set hp=coalesce(hp,maxhp)-dmg where i=mob.i;
     else
      update rp_pixel_private.olimpo_spawns set hp=null,wakes=t+make_interval(secs=>mob.cooldown),generation=generation+1,x=null,y=null,owner_id=null,seen=null,act=null where i=mob.i;
      select array_agg(pl.user_id) into recipients from rp_pixel_private.players pl
       where (pl.user_id=me or pl.user_id in (select m2.user_id from rp_pixel_private.party_members m1 join rp_pixel_private.party_members m2 using(party_id) where m1.user_id=me))
         and pl.joined_world and floor(pl.y/2048)=floor(a.y/2048) and pl.hp>0 and pl.updated_at>t-interval '5 seconds' and abs(pl.x-a.x)<640 and abs(pl.y-a.y)<480;
      insert into rp_pixel_private.olimpo_shares(owner_id,hero,spawn,generation,fraction,ts,risk)
       select user_id,class_id,mob.i,mob.generation+1,cardinality(recipients),t,
         hunt_pvp and level>150 and y>=2048 and not rp_pixel_private.olimpo_safe(x,y) from rp_pixel_private.players where user_id=any(recipients)
       on conflict do nothing;
     end if;
    end loop;
   end if;
   with awarded as (delete from rp_pixel_private.olimpo_shares where owner_id=me returning *)
   select coalesce(jsonb_agg(jsonb_build_array(spawn,generation,fraction,risk)) filter(where hero=account.active and ts>t-interval '30 seconds'),'[]') into shares from awarded;
   select coalesce(jsonb_agg(jsonb_build_array(i,generation,coalesce(hp,maxhp),greatest(0,extract(epoch from wakes-t)*1000)::int,
     case when seen>t-interval '1.6 seconds' then x end, y, owner_id=me,act,face)),'[]') into mobs
    from rp_pixel_private.olimpo_spawns where hy/64=floor(a.y/2048) and abs(hx*32+16-a.x)<1024 and abs(hy*32+16-a.y)<860;
 end if;
 return jsonb_build_object('mobs',mobs,'shares',shares,'self',jsonb_build_object('id',me,'team',a.team,'pvp',a.hunt_pvp and a.level>150,
    'risk',a.hunt_pvp and a.level>150 and a.hp>0 and a.y>=2048 and not rp_pixel_private.olimpo_safe(a.x,a.y),
    'attacker',case when a.hunt_pvp and a.level>150 and a.last_hurt>t-interval '5 seconds' then a.last_aggressor end,
    'hp',a.hp,'kills',a.kills,'deaths',a.deaths,'x',a.x,'y',a.y),'players',result,'hit',hit_result);
end;
$function$
;
CREATE OR REPLACE FUNCTION rp_pixel_private.stellar_command(op text, payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 me uuid:=auth.uid(); sess text:=auth.jwt()->>'session_id'; tab uuid:=(payload->>'lease')::uuid;
 ch text; hero_data jsonb; a rp_pixel_private.star_wallets%rowtype;
 res jsonb:='{}'; pack jsonb; earn int:=0; send_details boolean:=false;
 t timestamptz; tag text; slot_id text; piece text; choice text; prior jsonb; err text;
begin
 if op='sync' then
   -- A função original autentica, verifica a sessão e consome cada recompensa uma vez.
   res:=rp_pixel_private.world_command('sync',payload);
   select w.active into ch from rp_pixel_private.world_accounts w where w.user_id=me and w.lease=tab and w.sid=sess;
   if ch is null then raise exception 'session_replaced';end if;
   select coalesce(jsonb_agg(v||jsonb_build_array(rp_pixel_private.elite_grade((v->>0)::int,(v->>1)::int))),'[]') into pack
     from jsonb_array_elements(coalesce(res->'mobs','[]')) v;
   res:=jsonb_set(res,'{mobs}',pack);
   -- A geração de uma recompensa é a da PRÓXIMA criatura.
   if jsonb_array_length(res->'shares')>0 then
     select coalesce(sum((array[1,3,6,12])[rp_pixel_private.elite_grade(s.i,(v->>1)::int-1)]),0)
     into earn from jsonb_array_elements(res->'shares') v
       join rp_pixel_private.olimpo_spawns s on s.i=(v->>0)::int
     where s.kind not in ('w_gryphon','w_minotaur','w_rider','w_medusa','w_dragon','w_demon') and s.hy>=64;
   end if;
   send_details:=coalesce(payload->>'stellar','')='true';
   if earn=0 and not send_details then return res;end if;
   if earn>0 then
     insert into rp_pixel_private.star_wallets(owner_id,hero,dust,revision) values(me,ch,earn,1)
       on conflict(owner_id,hero) do update set dust=star_wallets.dust+earn,revision=star_wallets.revision+1
       returning * into a;
   else
     select * into a from rp_pixel_private.star_wallets where owner_id=me and hero=ch;
   end if;
   t:=clock_timestamp();
 elsif op in ('inscribe','awaken','status') then
   if me is null or sess is null or coalesce(auth.jwt()->>'is_anonymous','false')='true'
      or not exists(select from auth.sessions s where s.id::text=sess and s.user_id=me)
      then raise exception 'authentication_required';end if;
   select w.active,w.data->'characters'->w.active into ch,hero_data from rp_pixel_private.world_accounts w
     where w.user_id=me and w.lease=tab and w.sid=sess for update;
   if ch is null or ch is distinct from payload->>'class_id' then raise exception 'session_replaced'; end if;
   insert into rp_pixel_private.star_wallets(owner_id,hero) values(me,ch) on conflict do nothing;
   select * into a from rp_pixel_private.star_wallets where owner_id=me and hero=ch for update;
   t:=clock_timestamp();
   if op<>'status' then
     slot_id:=payload->>'slot'; tag:=payload->>'tag'; choice:=payload->>'choice';
     piece:=split_part(hero_data->'equipment'->>slot_id,'~',1);
     prior:=a.marks->tag;
     if tag is null or tag !~ '^[0-9a-f]{24}$' or slot_id is null or piece is null
       or piece is distinct from payload->>'piece'
       or hero_data->'starKeys'->'equipment'->>slot_id is distinct from tag
       or (prior is not null and (prior->>'piece' is distinct from piece or prior->>'slot' is distinct from slot_id)) then
       err:='changed';
     elsif op='awaken' then
       if piece !~ '^eco-(gryphon|rider|minotaur|medusa|dragon|demon)-' then err:='not_echo';
       elsif a.activated+interval '24 hours'>t then err:='cooldown';
       else
         a.active_tag:=tag;a.activated:=t;
       end if;
     elsif choice is null or not (choice=any(case
       when slot_id='weapon' then array['power','critical','leech']
       when slot_id in ('chest','offhand','helmet','back') then array['physical','element','death']
       when slot_id in ('ring','neck','ear') then array['mana','vitality']
       when slot_id in ('legs','boots') then array['stride','freedom']
       when slot_id in ('hands','wrist') then array['critical','power','leech']
       when slot_id in ('bag','loot','waist','extra') then array['vitality','mana','physical']
       else array[]::text[] end)) then err:='invalid';
     elsif prior->>'choice'=choice then err:='same';
     elsif a.dust<10 then err:='dust';
     else
       a.dust:=a.dust-10;
     end if;
     if err is null then
       a.marks:=jsonb_set(a.marks,array[tag],jsonb_build_object('piece',piece,'slot',slot_id,
          'choice',case when op='inscribe' then choice else prior->>'choice' end));
       update rp_pixel_private.star_wallets set dust=a.dust,marks=a.marks,active_tag=a.active_tag,activated=a.activated,revision=a.revision+1
         where owner_id=me and hero=ch returning * into a;
     end if;
   end if;
 else raise exception 'invalid_op';end if;
 return res||jsonb_build_object('stellar',jsonb_build_object('dust',coalesce(a.dust,0),'marks',coalesce(a.marks,'{}'),
   'tag',a.active_tag,'start',coalesce(floor(extract(epoch from a.activated)*1000),0),'now',floor(extract(epoch from t)*1000),
   'revision',coalesce(a.revision,0),'earned',earn,'error',err));
end;
$function$
;
CREATE OR REPLACE FUNCTION rp_pixel_private.command(op text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 me uuid:=auth.uid(); t timestamptz:=clock_timestamp();
 a rp_pixel_private.players%rowtype; b rp_pixel_private.players%rowtype;
 n text; c text; tm text; xx double precision; yy double precision; dd int; lv int;
 enemy uuid; dist double precision; allowed_dist double precision; reach int; dmg int; result jsonb; hit_result jsonb:=null;
begin
 if me is null then raise exception 'authentication_required'; end if;
 if payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>65536 then raise exception 'invalid_payload'; end if;
 if op='load' then
   select state into result from rp_pixel_private.saves where user_id=me;
   return jsonb_build_object('state',result);
 elsif op='save' then
   if jsonb_typeof(payload->'state') is distinct from 'object' then raise exception 'invalid_save'; end if;
   insert into rp_pixel_private.saves(user_id,state,updated_at) values(me,payload->'state',t)
    on conflict(user_id) do update set state=excluded.state,updated_at=excluded.updated_at
    where rp_pixel_private.saves.updated_at<t-interval '3 seconds';
   return jsonb_build_object('saved',true);
 elsif op='leave' then
   update rp_pixel_private.players set updated_at=t-interval '1 day', moving=false where user_id=me;
   return jsonb_build_object('left',true);
 elsif op not in ('sync','team','hit','respawn') then raise exception 'invalid_operation';
 end if;
 -- Serialize all operations touching two players to prevent race/deadlock.
 perform pg_advisory_xact_lock(89263452);
 select * into a from rp_pixel_private.players where user_id=me for update;
 if op='sync' then
   n:=left(trim(coalesce(payload->>'nick','Aventureiro')),18);
   if length(n)<3 or n~'[[:cntrl:]]' then n:='Aventureiro';end if;
   c:=payload->>'class_id';
   if c is null or c not in ('glad','cent','arch','hammer','lance','pal','sam') then raise exception 'invalid_class';end if;
   xx:=(payload->>'x')::double precision; yy:=(payload->>'y')::double precision;
   if xx is null or yy is null or not(xx>=0 and xx<3968 and yy>=0 and yy<1088) then raise exception 'invalid_position'; end if;
   dd:=greatest(0,least(3,coalesce((payload->>'dir')::int,3)));
   lv:=greatest(1,least(1000,coalesce((payload->>'level')::int,1)));
   if a.user_id is null then
     insert into rp_pixel_private.players(user_id,nick,class_id,level,x,y,dir,moving,flip,updated_at)
     values(me,n,c,lv,xx,yy,dd,false,coalesce((payload->>'flip')::boolean,false),t);
   elsif a.updated_at<=t-interval '350 milliseconds' then
     allowed_dist:=200*greatest(.35,least(5,extract(epoch from t-a.updated_at)))+64;
     dist:=sqrt(power(xx-a.x,2)+power(yy-a.y,2));
     if dist>allowed_dist and a.updated_at>t-interval '15 seconds' and not (
       (abs(a.x-528)<110 and abs(a.y-368)<110 and abs(xx-2960)<110 and abs(yy-560)<110) or
       (abs(a.x-2928)<110 and abs(a.y-560)<110 and abs(xx-528)<110 and abs(yy-400)<110)
     ) then xx:=a.x; yy:=a.y; end if;
     if a.class_id<>c and t-a.last_hurt<interval '10 seconds' then c:=a.class_id; end if;
     update rp_pixel_private.players set nick=n,class_id=c,level=lv,x=xx,y=yy,dir=dd,
      moving=coalesce((payload->>'moving')::boolean,false),flip=coalesce((payload->>'flip')::boolean,false),updated_at=t
     where user_id=me;
   end if;
 elsif a.user_id is null or a.updated_at<t-interval '15 seconds' then
   raise exception 'enter_online_first';
 elsif op='team' then
   tm:=payload->>'team';
   if tm is null or tm not in ('none','red','blue') then raise exception 'invalid_team';end if;
   if t-a.last_hit<interval '10 seconds' or t-a.last_hurt<interval '10 seconds' or t-a.team_changed<interval '3 seconds' then raise exception 'team_locked_in_combat';end if;
   update rp_pixel_private.players set team=tm,team_changed=t where user_id=me;
 elsif op='respawn' then
   if a.hp=0 and t-a.last_hurt>=interval '8 seconds' then
     update rp_pixel_private.players set hp=100,x=464,y=528,team='none',team_changed=t where user_id=me;
   end if;
 elsif op='hit' then
   enemy:=(payload->>'target')::uuid;
   if enemy=me then raise exception 'invalid_target';end if;
   select * into b from rp_pixel_private.players where user_id=enemy for update;
   if b.user_id is null or b.updated_at<t-interval '10 seconds' then raise exception 'target_offline';end if;
   if a.hp=0 or b.hp=0 or a.team='none' or b.team='none' or a.team=b.team then raise exception 'pvp_not_allowed';end if;
   if exists(select 1 from rp_pixel_private.party_members m join rp_pixel_private.party_members n on n.party_id=m.party_id where m.user_id=me and n.user_id=enemy) then raise exception 'party_friendly_fire';end if;
   if a.x<736 or b.x<736 or (a.x>=2816)<>(b.x>=2816) then raise exception 'safe_zone';end if;
   reach:=case a.class_id when 'arch' then 6 when 'lance' then 2 else 1 end;
   if greatest(abs(floor(a.x/32)-floor(b.x/32)),abs(floor(a.y/32)-floor(b.y/32)))>reach then raise exception 'out_of_range';end if;
   if t-a.last_hit<interval '850 milliseconds' then raise exception 'cooldown';end if;
   dmg:=case a.class_id when 'hammer' then 22 when 'sam' then 18 when 'lance' then 17 when 'arch' then 14 when 'cent' then 12 when 'pal' then 14 else 16 end;
   dmg:=greatest(1,dmg-case b.class_id when 'cent' then 4 when 'pal' then 3 else 1 end);
   update rp_pixel_private.players set hp=greatest(0,hp-dmg),last_hurt=t,deaths=deaths+case when hp<=dmg then 1 else 0 end where user_id=enemy;
   update rp_pixel_private.players set last_hit=t,kills=kills+case when b.hp<=dmg then 1 else 0 end where user_id=me;
   hit_result:=jsonb_build_object('damage',dmg,'target',enemy,'knocked_out',b.hp<=dmg);
 end if;
 select * into a from rp_pixel_private.players where user_id=me;
 select coalesce(jsonb_agg(jsonb_build_object('id',q.user_id,'nick',q.nick,'class_id',q.class_id,'level',q.level,'x',q.x,'y',q.y,'dir',q.dir,'flip',q.flip,'moving',q.moving,'team',q.team,'hp',q.hp,'attacking',q.last_hit>t-interval '700 milliseconds')),'[]'::jsonb)
 into result from (select * from rp_pixel_private.players where user_id<>me and updated_at>t-interval '10 seconds' and (x>=2816)=(a.x>=2816) and abs(x-a.x)<1200 and abs(y-a.y)<800 order by (x-a.x)^2+(y-a.y)^2 limit 40) q;
 return jsonb_build_object('self',jsonb_build_object('id',me,'team',a.team,'hp',a.hp,'kills',a.kills,'deaths',a.deaths,'x',a.x,'y',a.y),'players',result,'hit',hit_result);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.rp_boss_room(op text, payload jsonb)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$select rp_pixel_private.boss_room_command(op,payload)$function$
;
CREATE OR REPLACE FUNCTION public.rp_pixel_party(op text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select rp_pixel_private.party_command(op,payload); $function$
;
CREATE OR REPLACE FUNCTION public.rp_pixel_preview(op text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select rp_pixel_private.command(op,payload); $function$
;
CREATE OR REPLACE FUNCTION public.rp_stellar(op text, payload jsonb)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select rp_pixel_private.stellar_command(op,payload) $function$
;
CREATE OR REPLACE FUNCTION public.rp_town_houses(op text DEFAULT 'list'::text, house integer DEFAULT NULL::integer, nickname text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  account uuid := auth.uid();
  outcome text := 'list';
  homes jsonb;
begin
  if account is null then raise exception 'authentication_required'; end if;
  if op is null or op not in ('list','claim','release') then raise exception 'invalid_operation'; end if;
  if op <> 'list' and (house is null or house not between 1 and 8) then raise exception 'invalid_house'; end if;
  if op='claim' then
    insert into rp_town.houses(lot,nick) values(house,btrim(nickname)) on conflict do nothing;
    if found then outcome:='claimed';
    elsif exists (select 1 from rp_town.houses where occupant=account) then outcome:='already_owned';
    else outcome:='occupied'; end if;
  elsif op='release' then
    delete from rp_town.houses where occupant=account and lot=house;
    outcome:=case when found then 'released' else 'not_owner' end;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',lot,'nick',nick,'mine',occupant=account) order by lot),'[]'::jsonb)
  into homes from rp_town.houses;
  return jsonb_build_object('result',outcome,'homes',homes);
end $function$
;
CREATE OR REPLACE FUNCTION public.rp_world(op text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$
 select rp_pixel_private.world_command(op,payload)
$function$
;
revoke all on all functions in schema public,rp_pixel_private from public;
grant execute on function public.rp_world,public.rp_stellar,public.rp_boss_room,public.rp_pixel_party,public.rp_town_houses,public.rp_pixel_preview,rp_pixel_private.command,rp_pixel_private.world_command,rp_pixel_private.stellar_command,rp_pixel_private.boss_room_command,rp_pixel_private.party_command to authenticated;
grant select,insert,delete on rp_town.houses to authenticated;
alter table rp_town.houses enable row level security;
create policy ver on rp_town.houses for select to authenticated using (auth.uid() is not null);
create policy pegar on rp_town.houses for insert to authenticated with check (auth.uid()=occupant);
create policy sair on rp_town.houses for delete to authenticated using (auth.uid()=occupant);
