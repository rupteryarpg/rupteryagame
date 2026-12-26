-- Menos peso por pedido (26/12/2026): o banco travava por falta de processador quando uma party lutava junta. Nenhuma regra do jogo muda.
-- O que se viu na produção: nas travadas TUDO ficava lento ao mesmo tempo (golpe, login, guilda, até o painel), e não só a fila do mapa. O plano
-- grátis tem pouco processador; dois jogadores em party faziam uns 26 pedidos por segundo, e a conta de cada um era mais cara do que precisava.
--  1. No mapa aberto, o grau de elite de cada monstro sai da própria lista (a mesma conta de elite_grade), em vez de uma chamada de função por
--     monstro. Na dungeon continua valendo elite_grade, seja qual for a regra dela.
--  2. dungeon_mundo, dungeon_visita, dungeon_teste_porta, ruptura_resumo e quest_solto: a mesma consulta, dentro de plpgsql. Assim o banco guarda o
--     plano em vez de refazer a conta de como consultar a cada pedido. chegada_hunt só roda na chegada (com `modo` no pedido).
--  3. A ficha do herói só é regravada quando muda (ela é grande, e ia inteira para o disco a cada pedido).
--  4. O status da party vai de carona no pedido do jogo (`pt`), em vez de um pedido à parte a cada meio segundo por jogador. É a mesma função
--     (party_command + party_lugar), com o mesmo resultado e o mesmo ritmo. O jogo antigo, sem `pt`, continua usando rp_pixel_party.
-- Entra por último. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Nenhuma conta, item ou tabela é alterada.
-- Volta: desfazer-menos-peso.sql.
begin;
do $migracao$
declare src text; k int; pares text[][]; f text; p record;
begin
  -- A mesma consulta, palavra por palavra, dentro de plpgsql. Quem recriar uma delas depois em SQL só perde o ganho; o resultado é o mesmo.
  for p in select q.oid,q.prosrc,pg_get_functiondef(q.oid) def from pg_proc q join pg_language l on l.oid=q.prolang
    where q.pronamespace='rp_pixel_private'::regnamespace and l.lanname='sql' and q.proname in('dungeon_mundo','dungeon_visita','dungeon_teste_porta','ruptura_resumo','quest_solto') loop
    execute replace(replace(p.def,E'\n LANGUAGE sql\n',E'\n LANGUAGE plpgsql\n'),p.prosrc,E'\n#variable_conflict use_column\nbegin return ('||p.prosrc||E'); end -- menos-peso.sql\n');
  end loop;
  -- A conta do grau no mapa aberto é copiada de elite_grade (a de dungeon continua sendo pedida a ela). Se mudou, esta cópia ficou velha: para tudo.
  if (select md5(regexp_replace(substring(prosrc from 'if exists\(select from rp_pixel_private\.olimpo_spawns v.*$'),'\s+','','g')) from pg_proc where oid='rp_pixel_private.elite_grade(int,int)'::regprocedure) is distinct from '9ce600f0e370295be5970edb1622c7e2' then raise exception 'menos-peso: elite_grade mudou, copie a conta nova para a lista de monstros'; end if;
  f:='rp_pixel_private.world_command(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if position('menos-peso.sql' in src)=0 then
    pares:=array[[$a$y, owner_id=me,act,face)),'[]') into mobs$a$,$b$y, owner_id=me,act,face,
     -- Grau de elite: no mapa aberto, a mesma conta de elite_grade, aqui para não chamar uma função por monstro (menos-peso.sql).
     case when i%100000 between 20000 and 21199 then rp_pixel_private.elite_grade(i%100000,generation)
      when (select cr.nivel from rp_pixel_private.cat_criaturas cr where cr.id=kind)<10 then 0
      else (select case when h.n<20 then 4 when h.n<100 then 3 when h.n<300 then 2 when h.n<800 then 1 else 0 end
        from (select (pg_catalog.hashtextextended((i%100000)::text||'/'||generation::text,74297)&2147483647)%10000 n) h) end)),'[]') into mobs$b$],
[$a$     elsif modo in('pve','pvp') and (modo='pvp')<>a.hunt_pvp and rp_pixel_private.chegada_hunt(xx,yy) then$a$,$b$     elsif modo is not null and modo in('pve','pvp') and (modo='pvp')<>a.hunt_pvp and rp_pixel_private.chegada_hunt(xx,yy) then$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'menos-peso: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
  f:='rp_pixel_private.jogo_command(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if position('menos-peso.sql' in src)=0 then
    pares:=array[[$a$    res:=jsonb_set(res,'{mobs}',(select coalesce(jsonb_agg(v||jsonb_build_array(rp_pixel_private.elite_grade((v->>0)::int,(v->>1)::int))),'[]') from jsonb_array_elements(coalesce(res->'mobs','[]')) v));
$a$,$b$    if jsonb_typeof(res->'mobs') is distinct from 'array' then res:=jsonb_set(res,'{mobs}','[]'); end if; -- o grau de elite já vem de world_command (menos-peso.sql)
$b$],
[$a$    update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st,quando=t where user_id=me;
    res:=(res-'shares')$a$,$b$    if f is distinct from comb.ficha then update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st,quando=t where user_id=me;
    else update rp_pixel_private.combate set ficha_ate=(f->>'ate')::timestamptz,estado=st,quando=t where user_id=me; end if;
    res:=(res-'shares')$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'menos-peso: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
  f:='public.rp_jogo(text,jsonb)'; src:=pg_get_functiondef(f::regprocedure);
  if position('menos-peso.sql' in src)=0 then
    pares:=array[[$a$,'mk']::text[]));
$a$,$b$,'mk','pt']::text[]));
      -- Status da party de carona, com o mesmo resultado de rp_pixel_party('status'). Um erro aqui não derruba o pedido (menos-peso.sql).
      if jsonb_typeof(payload->'pt')='object' then
        begin r:=r||jsonb_build_object('pt',rp_pixel_private.party_command('status',payload->'pt')||rp_pixel_private.party_lugar());
        exception when others then null; end;
      end if;
$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'menos-peso: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
end $migracao$;
commit;
