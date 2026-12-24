-- Desfaz mapas-copias.sql: todos voltam a dividir os mesmos monstros em cada mapa, e o PvP volta a ser um botão.
-- Nenhuma conta, personagem ou item é alterado. O site da versão de antes precisa voltar junto. Rodar de novo não muda nada.
begin;
do $migracao$
declare src text; k int; pares text[][]; f text;
begin
  f:='rp_pixel_private.jogo_command(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if not (position('copia' in src)=0) then
    pares:=array[[$a$              and pl.joined_world and pl.copia=a.copia and floor(pl.y/2048)=floor(a.y/2048) and pl.hp>0 and (pl.user_id=me$a$,$b$              and pl.joined_world and floor(pl.y/2048)=floor(a.y/2048) and pl.hp>0 and (pl.user_id=me$b$],
[$a$case when s.i between 20000 and 21199 then 86400 else 30 end),generation=generation+1,x=null,y=null,owner_id=null,seen=null,act=null where s.i=a.copia*100000+mob.i;$a$,$b$case when s.i between 20000 and 21199 then 86400 else 30 end),generation=generation+1,x=null,y=null,owner_id=null,seen=null,act=null where s.i=mob.i;$b$],
[$a$set hp=coalesce(s.hp,s.maxhp)-golpe where s.i=a.copia*100000+mob.i;$a$,$b$set hp=coalesce(s.hp,s.maxhp)-golpe where s.i=mob.i;$b$],
[$a$        select * into mob from rp_pixel_private.olimpo_spawns where olimpo_spawns.i=a.copia*100000+(g->>0)::int and (g->>0)::int between 0 and 99999;
        mob.i:=(g->>0)::int; -- daqui em diante, o número da vaga no mapa; a linha é a da cópia
        if not found or mob.generation$a$,$b$        select * into mob from rp_pixel_private.olimpo_spawns where olimpo_spawns.i=(g->>0)::int;
        if not found or mob.generation$b$],
[$a$select array_agg(a.copia*100000+(e.value->>0)::int) into ids$a$,$b$select array_agg((e.value->>0)::int) into ids$b$],
[$a$union all select value from jsonb_array_elements(sangrias)) e where (e.value->>0)::int between 0 and 99999;
      perform 1$a$,$b$union all select value from jsonb_array_elements(sangrias)) e;
      perform 1$b$],
[$a$    -- Mapa normal: a trava é a da cópia da party ou do jogador (mapas-copias.sql). Mapa PvP e dungeon: a do andar. Na cidade ninguém espera.
    area:=case when (n between 1 and 20 or golpe between 1 and 20) and not (risco and payload->>'modo' is distinct from 'pve') then rp_pixel_private.copia_de(me) else 0 end;
    perform rp_pixel_private.trava_mapas(array[onde,area,area]||case when risco or payload->>'modo'='pvp' then array[0] else '{}' end,array[n,golpe,n,golpe]);
$a$,$b$    -- O andar 0 (a casa) não tem monstro nem saque: cada um só mexe na própria linha, então ninguém espera ninguém.
    if least(n,golpe)>0 then perform pg_advisory_xact_lock(892634,least(n,golpe)); end if;
    if n<>golpe then perform pg_advisory_xact_lock(892634,greatest(n,golpe)); end if;
$b$],
[$a$    select greatest(0,least(99,floor(coalesce(pl.y,0)/2048)))::int,coalesce(pl.copia,0),coalesce(pl.hunt_pvp,false) into n,onde,risco from (select me id) eu left join rp_pixel_private.players pl on pl.user_id=eu.id;
$a$,$b$    select greatest(0,least(99,floor(coalesce(pl.y,0)/2048)))::int into n from (select me id) eu left join rp_pixel_private.players pl on pl.user_id=eu.id;
$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'mapas-copias: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
  f:='rp_pixel_private.world_command(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if not (position('copia' in src)=0) then
    pares:=array[[$a$     or i%100000 in (select (q.value->>0)::int from$a$,$b$     or i in (select (q.value->>0)::int from$b$],
[$a$from rp_pixel_private.olimpo_spawns where i>=a.copia*100000 and i<a.copia*100000+100000 and hy/64=floor(a.y/2048) and ($a$,$b$from rp_pixel_private.olimpo_spawns where hy/64=floor(a.y/2048) and ($b$],
[$a$select coalesce(jsonb_agg(jsonb_build_array(i%100000,generation,$a$,$b$select coalesce(jsonb_agg(jsonb_build_array(i,generation,$b$],
[$a$select user_id,class_id,mob.i%100000,mob.generation+1$a$,$b$select user_id,class_id,mob.i,mob.generation+1$b$],
[$a$         and pl.joined_world and pl.copia=a.copia and floor(pl.y/2048)=floor(a.y/2048) and pl.hp>0 and pl.updated_at$a$,$b$         and pl.joined_world and floor(pl.y/2048)=floor(a.y/2048) and pl.hp>0 and pl.updated_at$b$],
[$a$select * into mob from rp_pixel_private.olimpo_spawns where i=a.copia*100000+(f->>0)::int and (f->>0)::int between 0 and 99999;$a$,$b$select * into mob from rp_pixel_private.olimpo_spawns where i=(f->>0)::int;$b$],
[$a$      and u.hy/64=floor(a.y/2048) and floor(q.y/2048.0)=floor(a.y/2048)
      -- Sem coleira: a posição vale em qualquer ponto do andar, perto de quem a envia.
      and abs(q.x-a.x)<880 and abs(q.y-a.y)<700;
$a$,$b$      and u.hy/64=floor(a.y/2048) and floor((f->>2)::double precision/2048)=floor(a.y/2048)
      -- Sem coleira: a posição vale em qualquer ponto do andar, perto de quem a envia.
      and abs((f->>1)::int-a.x)<880 and abs((f->>2)::int-a.y)<700;
   end loop;
$b$],
[$a$   -- Todas as posições de uma vez, e só o que mudou ou está há mais de meio segundo sem aviso: monstro parado não custa nada.
     update rp_pixel_private.olimpo_spawns u set x=q.x,y=q.y,owner_id=me,seen=t,act=q.act,face=q.face
     from (select (v->>0)::int i,(v->>1)::int x,(v->>2)::int y,case when v->>3 in ('attack','attack2','hurt') then v->>3 end act,(v->>4)::boolean face
       from jsonb_array_elements(coalesce(payload->'poses','[]'::jsonb)) e(v) limit 70) q
     where u.i=a.copia*100000+q.i and q.i between 0 and 99999
      and (u.owner_id is distinct from me or u.seen is null or u.seen<t-interval '500 milliseconds' or (u.x,u.y,u.act,u.face) is distinct from (q.x,q.y,q.act,q.face)) and (u.wakes is null$a$,$b$   for f in select value from jsonb_array_elements(coalesce(payload->'poses','[]'::jsonb)) limit 70 loop
     update rp_pixel_private.olimpo_spawns u set x=(f->>1)::int,y=(f->>2)::int,owner_id=me,seen=t,act=case when f->>3 in ('attack','attack2','hurt') then f->>3 end,face=(f->>4)::boolean
     where u.i=(f->>0)::int and (u.wakes is null$b$],
[$a$where user_id<>me and joined_world and copia=a.copia and updated_at>t-interval '6 seconds' and floor(y/2048)=floor(a.y/2048)$a$,$b$where user_id<>me and joined_world and updated_at>t-interval '6 seconds' and floor(y/2048)=floor(a.y/2048)$b$],
[$a$ select * into a from rp_pixel_private.players where user_id=me;
 -- Em que cópia do mapa este jogador está: a da party, a dele ou, no PvP, na cidade e na dungeon, a de todos (0).
 if op='sync' then
   andar:=floor(a.y/2048);
   nova:=case when andar between 1 and 20 and not a.hunt_pvp then rp_pixel_private.copia_de(me) else 0 end;
   if nova<>a.copia or nova>0 and not exists(select from rp_pixel_private.olimpo_spawns where i>=nova*100000 and i<nova*100000+100000 and hy/64=andar) then
     if nova>0 then perform rp_pixel_private.copia_abre(nova,andar,case when andar=floor(b.y/2048) then a.copia end,me); end if;
     update rp_pixel_private.players set copia=nova where user_id=me; a.copia:=nova;
   end if;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',q.user_id$a$,$b$ select * into a from rp_pixel_private.players where user_id=me;
 select coalesce(jsonb_agg(jsonb_build_object('id',q.user_id$b$],
[$a$   if a.y>=2048 and a.y<43008 and payload->>'hunt'='true' then raise exception 'pvp_no_mapa';end if; -- dentro da caçada vale o mapa escolhido
   if t-a.last_hit<interval '10 seconds' or t-a.last_hurt<interval '10 seconds' or t-a.team_changed<interval '3 seconds' then raise exception 'team_locked_in_combat';end if;
$a$,$b$   if t-a.last_hit<interval '10 seconds' or t-a.last_hurt<interval '10 seconds' or t-a.team_changed<interval '3 seconds' then raise exception 'team_locked_in_combat';end if;
$b$],
[$a$from (select (ligou or floor(yy/2048)<>floor(a.y/2048)) and yy>=2048$a$,$b$from (select floor(yy/2048)<>floor(a.y/2048) and yy>=2048$b$],
[$a$     -- Mapa normal ou PvP: escolhido na Casa de Caça, vale na chegada e fica até sair (mapas-copias.sql). Quem está em batalha não sai do PvP.
     modo:=payload->>'modo';
     if yy<2048 and a.y>=2048 then a.hunt_pvp:=false; a.team:='none';
     elsif modo in('pve','pvp') and (modo='pvp')<>a.hunt_pvp and rp_pixel_private.chegada_hunt(xx,yy) then
       if modo='pvp' and lv>=50 and a.hp>0 then a.hunt_pvp:=true; a.team:='red'; ligou:=true;
       elsif modo='pve' and greatest(a.last_hit,a.last_hurt)<=t-interval '18 seconds' then a.hunt_pvp:=false; a.team:='none'; end if;
     end if;
     if a.class_id<>c and t-a.last_hurt<interval '10 seconds' then c:=a.class_id; end if;
     update rp_pixel_private.players set hunt_pvp=a.hunt_pvp,team=a.team,last_aggressor=case when a.hunt_pvp=b.hunt_pvp then last_aggressor end,joined_world=true,$a$,$b$     if a.class_id<>c and t-a.last_hurt<interval '10 seconds' then c:=a.class_id; end if;
     update rp_pixel_private.players set joined_world=true,$b$],
[$a$ if op='sync' then
   b:=a; -- como estava antes deste pedido
   n:=account.data->>'nick'; c:=account.active;$a$,$b$ if op='sync' then
   n:=account.data->>'nick'; c:=account.active;$b$],
[$a$look text; gesture_input jsonb; modo text; ligou boolean:=false; nova int; andar int;
begin$a$,$b$look text; gesture_input jsonb;
begin$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'mapas-copias: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
  f:='rp_pixel_private.luta_passa(jsonb,uuid[],boolean,boolean)'; src:=pg_get_functiondef(f::regprocedure);
  if not (position('copia' in src)=0) then
    pares:=array[[$a$exists(select from rp_pixel_private.olimpo_spawns s where s.i=(select pl.copia*100000 from rp_pixel_private.players pl where pl.user_id=me)+bicho and bicho between 0 and 99999 and$a$,$b$exists(select from rp_pixel_private.olimpo_spawns s where s.i=bicho and$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'mapas-copias: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
  f:='rp_pixel_private.party_command(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if not (position('''pvp'',coalesce(p.hunt_pvp' in src)=0) then
    pares:=array[[$a$'x',round(p.x),'y',round(p.y),'pvp',coalesce(p.hunt_pvp,false),$a$,$b$'x',round(p.x),'y',round(p.y),$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'mapas-copias: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
end $migracao$;
delete from rp_pixel_private.olimpo_spawns where i>=100000;
alter table rp_pixel_private.players drop column if exists copia;
drop function if exists rp_pixel_private.copia_de(uuid),rp_pixel_private.copia_abre(int,int,int,uuid),rp_pixel_private.trava_mapas(int[],int[]),rp_pixel_private.chegada_hunt(double precision,double precision);
drop table if exists rp_pixel_private.copias;
commit;
