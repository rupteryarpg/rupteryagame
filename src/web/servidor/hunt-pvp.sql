-- O modo aberto é opt-in. Os campos ficam em tabelas privadas já usadas pelo mundo.
-- A tupla de recompensa ganha um booleano final. Os outros índices permanecem iguais.
alter table rp_pixel_private.players add column hunt_pvp boolean not null default false,
  add column last_aggressor uuid;
alter table rp_pixel_private.olimpo_shares add column risk boolean not null default false;

-- Preserva o corpo da versão instalada, inclusive permissões, filtros de sessão e teleporte.
-- Se a revisão do mundo mudar antes da migração, a transação inteira deve ser revertida.
do $migration$
declare
 f regprocedure:='rp_pixel_private.world_command(text,jsonb)'::regprocedure;
 src text:=pg_get_functiondef(f);
begin
 if (select md5(prosrc) from pg_proc where oid=f)<>'4331e4f9800f28cc3ddf93dd264cc664' then
    raise exception 'world_revision_changed';
 end if;
 src:=replace(src,$a$update rp_pixel_private.players set updated_at=t-interval '1 day',moving=false where user_id=me;
   return jsonb_build_object('state',stored);$a$,
 $b$update rp_pixel_private.players set updated_at=t-interval '1 day',moving=false,
     team=case when greatest(last_hit,last_hurt)>t-interval '10 seconds' then team else 'none' end,
     hunt_pvp=hunt_pvp and coalesce(greatest(last_hit,last_hurt)>t-interval '10 seconds',false),
     last_aggressor=null where user_id=me;
   return jsonb_build_object('state',stored);$b$);
 src:=replace(src,$a$update rp_pixel_private.players set team=tm,team_changed=t where user_id=me;$a$,
 $b$if tm<>'none' and (a.hp=0 or a.level<=150 or
       coalesce((account.data->'characters'->account.active->>'level')::int,1)<=150) then
     raise exception 'pvp_level';
   end if;
   update rp_pixel_private.players set team=tm,team_changed=t,
     hunt_pvp=(tm<>'none' and coalesce(payload->>'hunt','')='true'),last_aggressor=null where user_id=me;$b$);
 src:=replace(src,$a$team='none',team_changed=t where user_id=me;$a$,
   $b$team='none',team_changed=t,hunt_pvp=false,last_aggressor=null where user_id=me;$b$);
 src:=replace(src,$a$or a.team=b.team then raise exception 'pvp_not_allowed';end if;$a$,
 $b$or a.level<=150 or b.level<=150 or a.hunt_pvp<>b.hunt_pvp
       or (not a.hunt_pvp and a.team=b.team) then raise exception 'pvp_not_allowed';end if;
   if exists(select from rp_pixel_private.boss_members bm where bm.player in (me,enemy) and bm.seen>t-interval '15 seconds') then raise exception 'safe_zone';end if;
   if (payload->>'counter')='true' and (not a.hunt_pvp or a.last_aggressor is distinct from enemy
       or a.last_hurt is null or a.last_hurt<t-interval '5 seconds') then raise exception 'no_aggression';end if;$b$);
 -- Uma retaliação consome a agressão e não produz outro revide automático.
 src:=replace(src,$a$last_hurt=t,deaths=deaths+$a$,
   $b$last_hurt=t,last_aggressor=case when hp<=dmg or payload->>'counter'='true' then null else me end,deaths=deaths+$b$);
 src:=replace(src,$a$set last_hit=t,kills=kills+$a$,
   $b$set last_hit=t,last_aggressor=case when last_aggressor=enemy then null else last_aggressor end,kills=kills+$b$);
 src:=replace(src,$a$'team',q.team,'hp',q.hp$a$,
   $b$'team',q.team,'pvp',q.hunt_pvp and q.level>150,'hp',q.hp$b$);
 src:=replace(src,$a$'team',a.team,'hp',a.hp$a$,
   $b$'team',a.team,'pvp',a.hunt_pvp and a.level>150,
    'risk',a.hunt_pvp and a.level>150 and a.hp>0 and a.y>=2048 and not rp_pixel_private.olimpo_safe(a.x,a.y),
    'attacker',case when a.hunt_pvp and a.level>150 and a.last_hurt>t-interval '5 seconds' then a.last_aggressor end,
    'hp',a.hp$b$);
 -- Cada participante recebe os bônus segundo a própria exposição no instante do abate.
 src:=replace(src,$a$generation,fraction,ts)
       select user_id,class_id,mob.i,mob.generation+1,cardinality(recipients),t from$a$,
   $b$generation,fraction,ts,risk)
       select user_id,class_id,mob.i,mob.generation+1,cardinality(recipients),t,
         hunt_pvp and level>150 and y>=2048 and not rp_pixel_private.olimpo_safe(x,y) from$b$);
 src:=replace(src,'jsonb_build_array(spawn,generation,fraction)','jsonb_build_array(spawn,generation,fraction,risk)');
 if position('hunt_pvp=hunt_pvp' in src)=0 or position('pvp_level' in src)=0
    or position('no_aggression' in src)=0 or position('generation,fraction,ts,risk' in src)=0
    or position('last_aggressor=case when hp' in src)=0 or position('last_aggressor=case when last_aggressor' in src)=0
    or position('hunt_pvp=false' in src)=0 then raise exception 'incomplete_world_update';end if;
 execute src;
end;
$migration$;
notify pgrst,'reload schema';
