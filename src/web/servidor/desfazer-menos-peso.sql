-- Volta de menos-peso.sql: as funções ficam palavra por palavra como estavam antes dele. O jogo novo continua funcionando com o banco assim
-- (sem o `pt` na resposta, ele volta a perguntar da party por rp_pixel_party). Nenhuma conta, item ou tabela é alterada.
-- Sai antes da volta de qualquer script que veio antes dele (dev-dungeon, segue-lider, quests, rupturas...).
begin;
do $migracao$
declare src text; k int; pares text[][]; f text; p record;
begin
  for p in select q.oid,q.prosrc,pg_get_functiondef(q.oid) def from pg_proc q join pg_language l on l.oid=q.prolang
    where q.pronamespace='rp_pixel_private'::regnamespace and l.lanname='plpgsql' and q.proname in('dungeon_mundo','dungeon_visita','dungeon_teste_porta','ruptura_resumo','quest_solto') and q.prosrc like '%); end -- menos-peso.sql%' loop
    execute replace(replace(p.def,E'\n LANGUAGE plpgsql\n',E'\n LANGUAGE sql\n'),p.prosrc,replace(replace(p.prosrc,E'\n#variable_conflict use_column\nbegin return (',''),E'); end -- menos-peso.sql\n',''));
  end loop;
  f:='rp_pixel_private.world_command(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if position('menos-peso.sql' in src)>0 then
    pares:=array[[$a$y, owner_id=me,act,face)),'[]') into mobs$a$,$b$y, owner_id=me,act,face,
     -- Grau de elite: no mapa aberto, a mesma conta de elite_grade, aqui para não chamar uma função por monstro (menos-peso.sql).
     case when i%100000 between 20000 and 21199 then rp_pixel_private.elite_grade(i%100000,generation)
      when (select cr.nivel from rp_pixel_private.cat_criaturas cr where cr.id=kind)<10 then 0
      else (select case when h.n<20 then 4 when h.n<100 then 3 when h.n<300 then 2 when h.n<800 then 1 else 0 end
        from (select (pg_catalog.hashtextextended((i%100000)::text||'/'||generation::text,74297)&2147483647)%10000 n) h) end)),'[]') into mobs$b$],
[$a$     elsif modo in('pve','pvp') and (modo='pvp')<>a.hunt_pvp and rp_pixel_private.chegada_hunt(xx,yy) then$a$,$b$     elsif modo is not null and modo in('pve','pvp') and (modo='pvp')<>a.hunt_pvp and rp_pixel_private.chegada_hunt(xx,yy) then$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][2],'')))<>length(pares[k][2]) then raise exception 'desfazer-menos-peso: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][2],pares[k][1]);
    end loop;
    execute src;
  end if;
  f:='rp_pixel_private.jogo_command(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if position('menos-peso.sql' in src)>0 then
    pares:=array[[$a$    res:=jsonb_set(res,'{mobs}',(select coalesce(jsonb_agg(v||jsonb_build_array(rp_pixel_private.elite_grade((v->>0)::int,(v->>1)::int))),'[]') from jsonb_array_elements(coalesce(res->'mobs','[]')) v));
$a$,$b$    if jsonb_typeof(res->'mobs') is distinct from 'array' then res:=jsonb_set(res,'{mobs}','[]'); end if; -- o grau de elite já vem de world_command (menos-peso.sql)
$b$],
[$a$    update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st,quando=t where user_id=me;
    res:=(res-'shares')$a$,$b$    if f is distinct from comb.ficha then update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st,quando=t where user_id=me;
    else update rp_pixel_private.combate set ficha_ate=(f->>'ate')::timestamptz,estado=st,quando=t where user_id=me; end if;
    res:=(res-'shares')$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][2],'')))<>length(pares[k][2]) then raise exception 'desfazer-menos-peso: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][2],pares[k][1]);
    end loop;
    execute src;
  end if;
  f:='public.rp_jogo(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if position('menos-peso.sql' in src)>0 then
    pares:=array[[$a$,'mk']::text[]));
$a$,$b$,'mk','pt']::text[]));
      -- Status da party de carona, com o mesmo resultado de rp_pixel_party('status'). Um erro aqui não derruba o pedido (menos-peso.sql).
      if jsonb_typeof(payload->'pt')='object' then
        begin r:=r||jsonb_build_object('pt',rp_pixel_private.party_command('status',payload->'pt')||rp_pixel_private.party_lugar());
        exception when others then null; end;
      end if;
$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][2],'')))<>length(pares[k][2]) then raise exception 'desfazer-menos-peso: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][2],pares[k][1]);
    end loop;
    execute src;
  end if;
end $migracao$;
commit;
