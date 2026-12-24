-- Mapas em cópia e mapa PvP (24/12/2026), pedido do dono: no mapa normal cada um caça na sua cópia (a party divide a mesma);
-- no mapa PvP, que é o mesmo mapa, estão todos juntos, e quem não é da party é inimigo.
--  1. Cada cópia é uma vaga de 1 a 2000 em `copias`, da party ou do jogador. Os monstros dela são linhas de olimpo_spawns com o número
--     vaga × 100000 + número no mapa, criadas quando alguém chega. As linhas de sempre (abaixo de 100000) são o mapa PvP e as dungeons.
--     O jogo continua recebendo e mandando só o número no mapa.
--  2. Dez minutos sem ninguém, e a vaga serve para outro. Voltar antes disso acha os monstros como ficaram: sair e entrar não faz renascer.
--     Quem entra ou sai de uma party no meio da caçada leva os monstros de onde estava, se não houver ninguém na cópia nova.
--  3. O `sync` leva `modo` ('pve' ou 'pvp') na chegada a uma caçada. O PvP continua do nível 50 em diante, com os bônus de antes, e não dá
--     para ligar nem desligar lá dentro (erro pvp_no_mapa). Voltar para a cidade desliga. Em batalha (18 s) ninguém troca.
--  4. A trava do `sync` passa a ser a da cópia: quem caça sozinho não espera ninguém.
-- Mudou vaga de monstro de um mapa (olimpo_spawns)? Rode também: delete from rp_pixel_private.olimpo_spawns where i>=100000; as cópias
-- voltam a nascer do mapa novo.
-- Entra depois de fila-por-andar.sql e chefes-mecanicas.sql. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada.
-- Nenhuma conta, personagem ou item é alterado. Volta: desfazer-mapas-copias.sql.
begin;
create table if not exists rp_pixel_private.copias(vaga int primary key check(vaga between 1 and 2000), dono uuid unique, vista timestamptz not null default 'epoch');
insert into rp_pixel_private.copias(vaga) select generate_series(1,2000) on conflict do nothing;
alter table rp_pixel_private.copias enable row level security;
revoke all on rp_pixel_private.copias from public,anon,authenticated,service_role;
alter table rp_pixel_private.players add column if not exists copia int not null default 0;

-- A cópia da party ou, sem party, a do jogador. Cria se não existir. 0 (o mapa de todos) só se as 2000 estiverem em uso.
create or replace function rp_pixel_private.copia_de(me uuid) returns int language plpgsql volatile set search_path to '' as $$
declare quem uuid; v int; t timestamptz:=clock_timestamp();
begin
  select party_id into quem from rp_pixel_private.party_members where user_id=me;
  quem:=coalesce(quem,me);
  for k in 1..2 loop
    update rp_pixel_private.copias set vista=t where dono=quem and vista<t-interval '60 seconds' returning vaga into v;
    if v is null then select vaga into v from rp_pixel_private.copias where dono=quem; end if;
    if v is not null then return v; end if;
    if k=1 then perform pg_advisory_xact_lock(892635); end if; -- criar é um de cada vez; confere de novo antes
  end loop;
  select vaga into v from rp_pixel_private.copias where dono is null or vista<t-interval '10 minutes' order by vaga limit 1 for update skip locked;
  if v is null then return 0; end if;
  delete from rp_pixel_private.olimpo_spawns where i>=v*100000 and i<v*100000+100000;
  update rp_pixel_private.players set copia=0 where copia=v;
  update rp_pixel_private.copias set dono=quem,vista=t where vaga=v;
  return v;
end $$;

-- Põe os monstros do andar na cópia. `de`: a cópia de onde o jogador vem, quando ele não saiu do andar (mudou de party).
create or replace function rp_pixel_private.copia_abre(v int,p_andar int,de int,me uuid) returns void language plpgsql volatile set search_path to '' as $$
declare t timestamptz:=clock_timestamp(); tem boolean;
begin
  tem:=exists(select from rp_pixel_private.olimpo_spawns where i>=v*100000 and i<v*100000+100000 and hy/64=p_andar);
  if tem and de>0 and de<>v and not exists(select from rp_pixel_private.players pl where pl.copia=v and pl.user_id<>me and floor(pl.y/2048)=p_andar and pl.updated_at>t-interval '10 seconds') then
    delete from rp_pixel_private.olimpo_spawns where i>=v*100000 and i<v*100000+100000 and hy/64=p_andar;
    tem:=false;
  end if;
  if tem then return; end if;
  if de>0 and de<>v then
    insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown,x,y,hp,generation,wakes)
      select v*100000+i%100000,kind,hx,hy,maxhp,cooldown,x,y,hp,generation,wakes from rp_pixel_private.olimpo_spawns
      where i>=de*100000 and i<de*100000+100000 and hy/64=p_andar;
    if found then return; end if;
  end if;
  -- A geração sai do relógio: os elites mudam de uma cópia para outra, e um golpe atrasado da cópia velha não acerta ninguém.
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown,generation)
    select v*100000+i,kind,hx,hy,maxhp,cooldown,floor(extract(epoch from t)/10)::int from rp_pixel_private.olimpo_spawns where i<20000 and hy/64=p_andar;
end $$;

-- Trava os mapas de um pedido, sempre na mesma ordem. Cópia: 1000 + vaga. Mapa de todos e dungeon: o andar. Cidade (0): nenhuma.
create or replace function rp_pixel_private.trava_mapas(copias int[],andares int[]) returns void language plpgsql volatile set search_path to '' as $$
declare k int;
begin
  for k in select distinct case when a between 1 and 20 and c>0 then 1000+c else a end from unnest(copias,andares) q(c,a) where a>0 and c is not null order by 1 loop
    perform pg_advisory_xact_lock(892634,k);
  end loop;
end $$;

-- Onde se chega em cada caçada (lateral.js → zonas.chegada; test-source.cjs confere). É só aqui que o modo escolhido vale.
create or replace function rp_pixel_private.chegada_hunt(px double precision,py double precision) returns boolean language sql immutable set search_path to '' as $$
  select exists(select from (values (112,4432),(112,6480),(112,8528),(112,10576),(112,12624),(112,22864),(112,24912),(112,29008),(112,31056),(112,33104),(112,35152),(112,39120)) h(x,y) where abs(px-h.x)<=48 and abs(py-h.y)<=48) $$;
revoke all on function rp_pixel_private.copia_de(uuid),rp_pixel_private.copia_abre(int,int,int,uuid),rp_pixel_private.trava_mapas(int[],int[]),rp_pixel_private.chegada_hunt(double precision,double precision) from public,anon,authenticated;

do $migracao$
declare src text; k int; pares text[][]; f text;
begin
  f:='rp_pixel_private.jogo_command(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if not (position('copia' in src)>0) then
    pares:=array[[$a$    select greatest(0,least(99,floor(coalesce(pl.y,0)/2048)))::int into n from (select me id) eu left join rp_pixel_private.players pl on pl.user_id=eu.id;
$a$,$b$    select greatest(0,least(99,floor(coalesce(pl.y,0)/2048)))::int,coalesce(pl.copia,0),coalesce(pl.hunt_pvp,false) into n,onde,risco from (select me id) eu left join rp_pixel_private.players pl on pl.user_id=eu.id;
$b$],
[$a$    -- O andar 0 (a casa) não tem monstro nem saque: cada um só mexe na própria linha, então ninguém espera ninguém.
    if least(n,golpe)>0 then perform pg_advisory_xact_lock(892634,least(n,golpe)); end if;
    if n<>golpe then perform pg_advisory_xact_lock(892634,greatest(n,golpe)); end if;
$a$,$b$    -- Mapa normal: a trava é a da cópia da party ou do jogador (mapas-copias.sql). Mapa PvP e dungeon: a do andar. Na cidade ninguém espera.
    area:=case when (n between 1 and 20 or golpe between 1 and 20) and not (risco and payload->>'modo' is distinct from 'pve') then rp_pixel_private.copia_de(me) else 0 end;
    perform rp_pixel_private.trava_mapas(array[onde,area,area]||case when risco or payload->>'modo'='pvp' then array[0] else '{}' end,array[n,golpe,n,golpe]);
$b$],
[$a$union all select value from jsonb_array_elements(sangrias)) e;
      perform 1$a$,$b$union all select value from jsonb_array_elements(sangrias)) e where (e.value->>0)::int between 0 and 99999;
      perform 1$b$],
[$a$select array_agg((e.value->>0)::int) into ids$a$,$b$select array_agg(a.copia*100000+(e.value->>0)::int) into ids$b$],
[$a$        select * into mob from rp_pixel_private.olimpo_spawns where olimpo_spawns.i=(g->>0)::int;
        if not found or mob.generation$a$,$b$        select * into mob from rp_pixel_private.olimpo_spawns where olimpo_spawns.i=a.copia*100000+(g->>0)::int and (g->>0)::int between 0 and 99999;
        mob.i:=(g->>0)::int; -- daqui em diante, o número da vaga no mapa; a linha é a da cópia
        if not found or mob.generation$b$],
[$a$set hp=coalesce(s.hp,s.maxhp)-golpe where s.i=mob.i;$a$,$b$set hp=coalesce(s.hp,s.maxhp)-golpe where s.i=a.copia*100000+mob.i;$b$],
[$a$case when s.i between 20000 and 21199 then 86400 else 30 end),generation=generation+1,x=null,y=null,owner_id=null,seen=null,act=null where s.i=mob.i;$a$,$b$case when s.i between 20000 and 21199 then 86400 else 30 end),generation=generation+1,x=null,y=null,owner_id=null,seen=null,act=null where s.i=a.copia*100000+mob.i;$b$],
[$a$              and pl.joined_world and floor(pl.y/2048)=floor(a.y/2048) and pl.hp>0 and (pl.user_id=me$a$,$b$              and pl.joined_world and pl.copia=a.copia and floor(pl.y/2048)=floor(a.y/2048) and pl.hp>0 and (pl.user_id=me$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'mapas-copias: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
  f:='rp_pixel_private.world_command(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if not (position('copia' in src)>0) then
    pares:=array[[$a$look text; gesture_input jsonb;
begin$a$,$b$look text; gesture_input jsonb; modo text; ligou boolean:=false; nova int; andar int;
begin$b$],
[$a$ if op='sync' then
   n:=account.data->>'nick'; c:=account.active;$a$,$b$ if op='sync' then
   b:=a; -- como estava antes deste pedido
   n:=account.data->>'nick'; c:=account.active;$b$],
[$a$     if a.class_id<>c and t-a.last_hurt<interval '10 seconds' then c:=a.class_id; end if;
     update rp_pixel_private.players set joined_world=true,$a$,$b$     -- Mapa normal ou PvP: escolhido na Casa de Caça, vale na chegada e fica até sair (mapas-copias.sql). Quem está em batalha não sai do PvP.
     modo:=payload->>'modo';
     if yy<2048 and a.y>=2048 then a.hunt_pvp:=false; a.team:='none';
     elsif modo in('pve','pvp') and (modo='pvp')<>a.hunt_pvp and rp_pixel_private.chegada_hunt(xx,yy) then
       if modo='pvp' and lv>=50 and a.hp>0 then a.hunt_pvp:=true; a.team:='red'; ligou:=true;
       elsif modo='pve' and greatest(a.last_hit,a.last_hurt)<=t-interval '18 seconds' then a.hunt_pvp:=false; a.team:='none'; end if;
     end if;
     if a.class_id<>c and t-a.last_hurt<interval '10 seconds' then c:=a.class_id; end if;
     update rp_pixel_private.players set hunt_pvp=a.hunt_pvp,team=a.team,last_aggressor=case when a.hunt_pvp=b.hunt_pvp then last_aggressor end,joined_world=true,$b$],
[$a$from (select floor(yy/2048)<>floor(a.y/2048) and yy>=2048$a$,$b$from (select (ligou or floor(yy/2048)<>floor(a.y/2048)) and yy>=2048$b$],
[$a$   if t-a.last_hit<interval '10 seconds' or t-a.last_hurt<interval '10 seconds' or t-a.team_changed<interval '3 seconds' then raise exception 'team_locked_in_combat';end if;
$a$,$b$   if a.y>=2048 and a.y<43008 and payload->>'hunt'='true' then raise exception 'pvp_no_mapa';end if; -- dentro da caçada vale o mapa escolhido
   if t-a.last_hit<interval '10 seconds' or t-a.last_hurt<interval '10 seconds' or t-a.team_changed<interval '3 seconds' then raise exception 'team_locked_in_combat';end if;
$b$],
[$a$ select * into a from rp_pixel_private.players where user_id=me;
 select coalesce(jsonb_agg(jsonb_build_object('id',q.user_id$a$,$b$ select * into a from rp_pixel_private.players where user_id=me;
 -- Em que cópia do mapa este jogador está: a da party, a dele ou, no PvP, na cidade e na dungeon, a de todos (0).
 if op='sync' then
   andar:=floor(a.y/2048);
   nova:=case when andar between 1 and 20 and not a.hunt_pvp then rp_pixel_private.copia_de(me) else 0 end;
   if nova<>a.copia or nova>0 and not exists(select from rp_pixel_private.olimpo_spawns where i>=nova*100000 and i<nova*100000+100000 and hy/64=andar) then
     if nova>0 then perform rp_pixel_private.copia_abre(nova,andar,case when andar=floor(b.y/2048) then a.copia end,me); end if;
     update rp_pixel_private.players set copia=nova where user_id=me; a.copia:=nova;
   end if;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',q.user_id$b$],
[$a$where user_id<>me and joined_world and updated_at>t-interval '6 seconds' and floor(y/2048)=floor(a.y/2048)$a$,$b$where user_id<>me and joined_world and copia=a.copia and updated_at>t-interval '6 seconds' and floor(y/2048)=floor(a.y/2048)$b$],
[$a$   for f in select value from jsonb_array_elements(coalesce(payload->'poses','[]'::jsonb)) limit 70 loop
     update rp_pixel_private.olimpo_spawns u set x=(f->>1)::int,y=(f->>2)::int,owner_id=me,seen=t,act=case when f->>3 in ('attack','attack2','hurt') then f->>3 end,face=(f->>4)::boolean
     where u.i=(f->>0)::int and (u.wakes is null$a$,$b$   -- Todas as posições de uma vez, e só o que mudou ou está há mais de meio segundo sem aviso: monstro parado não custa nada.
     update rp_pixel_private.olimpo_spawns u set x=q.x,y=q.y,owner_id=me,seen=t,act=q.act,face=q.face
     from (select (v->>0)::int i,(v->>1)::int x,(v->>2)::int y,case when v->>3 in ('attack','attack2','hurt') then v->>3 end act,(v->>4)::boolean face
       from jsonb_array_elements(coalesce(payload->'poses','[]'::jsonb)) e(v) limit 70) q
     where u.i=a.copia*100000+q.i and q.i between 0 and 99999
      and (u.owner_id is distinct from me or u.seen is null or u.seen<t-interval '500 milliseconds' or (u.x,u.y,u.act,u.face) is distinct from (q.x,q.y,q.act,q.face)) and (u.wakes is null$b$],
[$a$      and u.hy/64=floor(a.y/2048) and floor((f->>2)::double precision/2048)=floor(a.y/2048)
      -- Sem coleira: a posição vale em qualquer ponto do andar, perto de quem a envia.
      and abs((f->>1)::int-a.x)<880 and abs((f->>2)::int-a.y)<700;
   end loop;
$a$,$b$      and u.hy/64=floor(a.y/2048) and floor(q.y/2048.0)=floor(a.y/2048)
      -- Sem coleira: a posição vale em qualquer ponto do andar, perto de quem a envia.
      and abs(q.x-a.x)<880 and abs(q.y-a.y)<700;
$b$],
[$a$select * into mob from rp_pixel_private.olimpo_spawns where i=(f->>0)::int;$a$,$b$select * into mob from rp_pixel_private.olimpo_spawns where i=a.copia*100000+(f->>0)::int and (f->>0)::int between 0 and 99999;$b$],
[$a$         and pl.joined_world and floor(pl.y/2048)=floor(a.y/2048) and pl.hp>0 and pl.updated_at$a$,$b$         and pl.joined_world and pl.copia=a.copia and floor(pl.y/2048)=floor(a.y/2048) and pl.hp>0 and pl.updated_at$b$],
[$a$select user_id,class_id,mob.i,mob.generation+1$a$,$b$select user_id,class_id,mob.i%100000,mob.generation+1$b$],
[$a$select coalesce(jsonb_agg(jsonb_build_array(i,generation,$a$,$b$select coalesce(jsonb_agg(jsonb_build_array(i%100000,generation,$b$],
[$a$from rp_pixel_private.olimpo_spawns where hy/64=floor(a.y/2048) and ($a$,$b$from rp_pixel_private.olimpo_spawns where i>=a.copia*100000 and i<a.copia*100000+100000 and hy/64=floor(a.y/2048) and ($b$],
[$a$     or i in (select (q.value->>0)::int from$a$,$b$     or i%100000 in (select (q.value->>0)::int from$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'mapas-copias: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
  f:='rp_pixel_private.luta_passa(jsonb,uuid[],boolean,boolean)'; src:=pg_get_functiondef(f::regprocedure);
  if not (position('copia' in src)>0) then
    pares:=array[[$a$exists(select from rp_pixel_private.olimpo_spawns s where s.i=bicho and$a$,$b$exists(select from rp_pixel_private.olimpo_spawns s where s.i=(select pl.copia*100000 from rp_pixel_private.players pl where pl.user_id=me)+bicho and bicho between 0 and 99999 and$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'mapas-copias: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
  f:='rp_pixel_private.party_command(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if not (position('''pvp'',coalesce(p.hunt_pvp' in src)>0) then
    pares:=array[[$a$'x',round(p.x),'y',round(p.y),$a$,$b$'x',round(p.x),'y',round(p.y),'pvp',coalesce(p.hunt_pvp,false),$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'mapas-copias: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
end $migracao$;
commit;
