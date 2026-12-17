-- Extensão da sincronização. Não substitui o contrato usado pelos outros clientes.
create table rp_pixel_private.star_wallets (
  owner_id uuid not null, hero text not null, dust bigint not null default 0 check(dust>=0),
  marks jsonb not null default '{}', active_tag text, activated timestamptz,
  revision bigint not null default 0, primary key(owner_id,hero)
);
alter table rp_pixel_private.star_wallets enable row level security;
revoke all on rp_pixel_private.star_wallets from public,anon,authenticated;

-- O índice e a geração pertencem ao servidor. Todos enxergam o mesmo sorteio até o abate.
create function rp_pixel_private.elite_grade(spawn_id int, gen int)
returns integer language sql immutable strict set search_path='' as $$
  select case when n<20 then 4 when n<100 then 3 when n<300 then 2 when n<800 then 1 else 0 end
  from (select (pg_catalog.hashtextextended(spawn_id::text||'/'||gen::text,74297)&2147483647)%10000 n) s
$$;
revoke all on function rp_pixel_private.elite_grade(int,int) from public,anon,authenticated;

create function rp_pixel_private.stellar_command(op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $stellar$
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
$stellar$;
revoke all on function rp_pixel_private.stellar_command(text,jsonb) from public,anon;
grant execute on function rp_pixel_private.stellar_command(text,jsonb) to authenticated;
create function public.rp_stellar(op text,payload jsonb) returns jsonb language sql security invoker set search_path=''
as $$ select rp_pixel_private.stellar_command(op,payload) $$;
revoke all on function public.rp_stellar(text,jsonb) from public,anon;
grant execute on function public.rp_stellar(text,jsonb) to authenticated;
notify pgrst,'reload schema';
