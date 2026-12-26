-- MENU DEV: chamar qualquer dungeon, no mapa em que a pessoa estiver (pedido do dono, 26/12/2026): "preciso que no menu dev tenha como eu chamar
-- qualquer dg que a gente tem, no mapa que eu tiver".
--  1. operação 'dungeon', ação 'testar' (só as contas de conta_dev): abre a entrada da dungeon escolhida a três casas do herói, em qualquer hunt, na praça ou
--     no mercado. `mapa` escolhe a dungeon daquele mapa; `mundo`, um dos mundos de `visita`. As duas listas são as de dungeon.json;
--  2. só quem abriu e a party veem a entrada e entram por ela (ação 'entrar' com `teste` e `v`), em qualquer nível, quantas vezes quiserem. Fica aberta pelo
--     tempo de uma dungeon (duracaoMin) ou até o Premier cair. Abrir outra fecha a anterior, se não houver ninguém dentro;
--  3. não paga nada: nem item, ouro, XP, baú ou passo de quest. Como na ruptura de teste, os bichos caem sem dividir prêmio;
--  4. a party segue o líder para dentro dela (segue-lider.sql).
-- A entrada é a própria linha de `dungeons`, com o andar já povoado: janela negativa (nunca é a de uma entrada sorteada, e os dois últimos algarismos dizem o
-- mundo) e a saída no lugar da entrada. As entradas sorteadas, a hora, o lugar, o nível 30 e a ida única de cada uma continuam como estavam.
-- Rode por último, depois de segue-lider.sql, e de novo sempre que dungeon.sql, saque-e-dungeon.sql, rupturas-mundos.sql ou segue-lider.sql rodarem, porque
-- eles refazem estas funções. Rodar de novo não muda nada. Nenhuma conta, personagem ou item é alterado. Volta: desfazer-dev-dungeon.sql.

-- [dungeon_mundo] O mundo que veio nesta entrada da dungeon (posição em visita.mundos), igual para todos, ou nulo: a dungeon de sempre.
-- Janela negativa: a de teste, com o mundo escolhido (mais um) nos dois últimos algarismos.
create or replace function rp_pixel_private.dungeon_mundo(p_mapa int,p_janela bigint) returns int language sql stable set search_path='' as $$
  select case when p_janela<0 then nullif((-p_janela)%100,0)::int-1
    when h.r%100<(c.valor->'visita'->>'chance')::int then ((h.r/128)%jsonb_array_length(c.valor->'visita'->'mundos'))::int end
    from rp_pixel_private.cat_config c cross join (select (pg_catalog.hashtextextended(p_mapa::text||'/mundo/'||p_janela::text,51807)&2147483647)::bigint r) h
    where c.chave='dungeons' and c.valor ? 'visita' and p_janela is not null
$$;
-- [dungeon_visita] O mundo de um andar em uso, pelo Premier que nasceu nele: {"w":posição}, ou nada na dungeon de sempre. Na de teste, também `teste` e o
-- andar do mundo em que a entrada está (`sai`).
create or replace function rp_pixel_private.dungeon_visita(p_vaga int) returns jsonb language sql stable set search_path='' as $$
  select coalesce((select jsonb_build_object('w',x.o-1) from rp_pixel_private.olimpo_spawns s join rp_pixel_private.cat_config c on c.chave='dungeons'
    cross join lateral jsonb_array_elements(c.valor->'visita'->'mundos') with ordinality x(v,o) where s.i=20075+p_vaga*100 and x.v->>'premier'=s.kind),'{}')
    ||coalesce((select jsonb_build_object('teste',true,'sai',floor(d.saida_y/2048)::int) from rp_pixel_private.dungeons d where d.vaga=p_vaga and d.janela<0 and d.mapa<100),'{}')
$$;

-- O andar desta vaga de monstro é de uma dungeon de teste?
create or replace function rp_pixel_private.dungeon_de_teste(p_i int) returns boolean language sql stable set search_path='' as $$
  select p_i between 20000 and 21199 and exists(select from rp_pixel_private.dungeons d where d.vaga=(p_i-20000)/100 and d.janela<0 and d.mapa<100)
$$;

-- A entrada de teste que esta pessoa vê neste andar do mundo: a última que ela ou alguém da party abriu, enquanto o Premier vive.
create or replace function rp_pixel_private.dungeon_teste_porta(me uuid,p_area int,t timestamptz) returns jsonb language sql stable set search_path='' as $$
  select rp_pixel_private.dungeon_visita(d.vaga)||jsonb_build_object('v',d.vaga,'mapa',d.mapa,'j',d.janela,'x',floor(d.saida_x/32)::int,'y',floor(d.saida_y/32)::int%64,
      'fim',round(extract(epoch from d.fecha)*1000),'foi',false)
    from rp_pixel_private.dungeons d
    where d.janela<0 and d.mapa<100 and d.fecha>t and floor(d.saida_y/2048)=p_area
      and (d.dono=me or exists(select from rp_pixel_private.party_members x join rp_pixel_private.party_members y using(party_id) where x.user_id=me and y.user_id=d.dono))
      and exists(select from rp_pixel_private.olimpo_spawns s where s.i=20075+d.vaga*100 and (s.wakes is null or s.wakes<=t))
    order by d.aberta desc limit 1
$$;

create or replace function rp_pixel_private.dungeon_teste(me uuid,ch text,payload jsonb) returns jsonb language plpgsql set search_path='' as $$
declare t timestamptz:=clock_timestamp(); g jsonb; a rp_pixel_private.players%rowtype; d rp_pixel_private.dungeons%rowtype; area int; grupo uuid; n int; w int; m int; col int; lado int;
begin
  select * into a from rp_pixel_private.players where user_id=me for update;
  if a.user_id is null or not a.joined_world or a.hp<=0 or a.updated_at<t-interval '15 seconds' then return '{"erro":"offline"}'; end if;
  select valor into strict g from rp_pixel_private.cat_config where chave='dungeons';
  area:=floor(a.y/2048);
  if payload->>'acao'='testar' then
    if not rp_pixel_private.conta_dev(me) then return '{"erro":"sem_permissao"}'; end if;
    -- Dentro de outra dungeon, quest, ruptura ou sala de chefe não há onde abrir. Na casa também não: cada um está na sua.
    if area>=21 or rp_pixel_private.lugar_de(me,t)->>'t'='sala' then return '{"erro":"dentro"}'; end if;
    if area=0 and a.y<544 then return '{"erro":"casa"}'; end if;
    if payload ? 'mundo' then
      w:=(payload->>'mundo')::int;
      if g->'visita'->'mundos'->w is null or w<0 then raise exception 'invalid_operation'; end if;
      select min(k::int) into m from jsonb_object_keys(g->'mapas') k;
    else
      m:=(payload->>'mapa')::int;
      if g->'mapas'->m::text is null then raise exception 'invalid_operation'; end if;
    end if;
    -- Três casas à frente do herói; na ponta do mapa, atrás dele.
    lado:=case when payload->>'lado'='-1' then -1 else 1 end; col:=floor(a.x/32)::int+3*lado;
    if col not between 3 and 60 then col:=floor(a.x/32)::int-3*lado; end if;
    select x.party_id into grupo from rp_pixel_private.party_members x where x.user_id=me;
    update rp_pixel_private.dungeons z set fecha=t where z.dono=me and z.janela<0 and z.mapa<100 and z.fecha>t
      and not exists(select from rp_pixel_private.players p where floor(p.y/2048)=21+z.vaga and p.updated_at>t-interval '15 seconds');
    n:=rp_pixel_private.ruptura_andar(t);
    if n is null then return '{"erro":"cheias"}'; end if;
    insert into rp_pixel_private.dungeons(vaga,corrida,mapa,janela,dono,party,saida_x,saida_y,aberta,fecha)
      values(n,gen_random_uuid(),m,-(floor(extract(epoch from t)*1000)::bigint*100+coalesce(w+1,0)),me,grupo,col*32+16,floor(a.y/32)::int*32+16,t,t+make_interval(mins=>(g->>'duracaoMin')::int))
      on conflict(vaga) do update set corrida=excluded.corrida,mapa=excluded.mapa,janela=excluded.janela,dono=excluded.dono,party=excluded.party,
        saida_x=excluded.saida_x,saida_y=excluded.saida_y,aberta=excluded.aberta,fecha=excluded.fecha,solto=false;
    perform rp_pixel_private.dungeon_povoar(n,m,t);
    return jsonb_build_object('ok',true,'dg',rp_pixel_private.dungeon_teste_porta(me,area,t));
  elsif payload->>'acao'='entrar' then
    select z.* into d from rp_pixel_private.dungeons z where z.vaga=(payload->>'v')::int and z.janela<0 and z.mapa<100 and z.fecha>t
      and (z.dono=me or exists(select from rp_pixel_private.party_members x join rp_pixel_private.party_members y using(party_id) where x.user_id=me and y.user_id=z.dono))
      and exists(select from rp_pixel_private.olimpo_spawns s where s.i=20075+z.vaga*100 and (s.wakes is null or s.wakes<=t));
    if d.vaga is null then return '{"erro":"fechada"}'; end if;
    if floor(d.saida_y/2048)<>area or abs(a.x-d.saida_x)>144 or abs(a.y-d.saida_y)>192 then return '{"erro":"longe"}'; end if;
    -- Baú já dado como aberto: a de teste não paga. Abaixo do nível mínimo, os monstros vêm no mínimo.
    insert into rp_pixel_private.dungeon_visitas(user_id,heroi,mapa,janela,corrida,nivel,bau) values(me,ch,d.mapa,d.janela,d.corrida,greatest(a.level,(g->>'nivelMin')::int),true) on conflict do nothing;
    update rp_pixel_private.players set x=112,y=(21+d.vaga)*2048+112,moving=false,updated_at=t,imune_ate=null where user_id=me;
    return jsonb_build_object('ok',true,'dungeon',rp_pixel_private.dungeon_visita(d.vaga)||jsonb_build_object('nv',(select x.nivel from rp_pixel_private.dungeon_visitas x where x.user_id=me and x.heroi=ch and x.corrida=d.corrida),
      'v',d.vaga,'mapa',d.mapa,'x',112,'y',(21+d.vaga)*2048+112,'fim',round(extract(epoch from d.fecha)*1000)));
  end if;
  raise exception 'invalid_operation';
end $$;
revoke all on function rp_pixel_private.dungeon_mundo(int,bigint),rp_pixel_private.dungeon_visita(int),rp_pixel_private.dungeon_de_teste(int),rp_pixel_private.dungeon_teste_porta(uuid,int,timestamptz),
  rp_pixel_private.dungeon_teste(uuid,text,jsonb) from public,anon,authenticated;

-- Ligações com o que já existe. Cada troca confere que o trecho aparece uma vez só. `dev-dungeon` no texto da função diz que ela já foi trocada.
do $migration$
declare src text; nome text; troca text[][]; k int; f regprocedure;
begin
  foreach nome in array array['jogo_command','dungeon_command','dungeon_estado','lugar_de','seguir_lider'] loop
    select p.oid::regprocedure into strict f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    src:=pg_get_functiondef(f);
    if position('dev-dungeon' in src)>0 then continue; end if;
    troca:=case nome
-- [trocas]
     when 'jogo_command' then array[
      [$t$ where pl.user_id=any(quem) on conflict do nothing;$t$,$t$ where pl.user_id=any(quem) and not rp_pixel_private.dungeon_de_teste(mob.i) /* dev-dungeon */ on conflict do nothing;$t$]]
     when 'dungeon_command' then array[
      [E'\n  if payload->>''acao''=''entrar'' then',E'\n  if payload->>''acao''=''testar'' or payload ? ''teste'' then return rp_pixel_private.dungeon_teste(me,ch,payload); end if; -- dev-dungeon.sql\n  if payload->>''acao''=''entrar'' then']]
     when 'dungeon_estado' then array[
      [E'\n  select * into e from rp_pixel_private.dungeon_entrada(area,t);',E'\n  if rp_pixel_private.dungeon_teste_porta(me,area,t) is not null then return jsonb_build_object(''dg'',rp_pixel_private.dungeon_teste_porta(me,area,t)); end if; -- dev-dungeon.sql\n  select * into e from rp_pixel_private.dungeon_entrada(area,t);']]
     when 'lugar_de' then array[
      [$t$'teste',coalesce(d.evento ? 'teste',false));$t$,$t$'teste',coalesce(d.evento ? 'teste',false))||case when d.janela<0 and d.mapa<100 then rp_pixel_private.dungeon_visita(d.vaga) else '{}' end; -- dev-dungeon.sql$t$]]
     when 'seguir_lider' then array[
      [E'\n    if tipo=''dungeon'' then\n      select * into e from rp_pixel_private.dungeon_entrada(d.mapa,t);',E'\n    if tipo=''dungeon'' and d.janela<0 then -- dev-dungeon.sql: a de teste, pela entrada que o menu DEV abriu
      update rp_pixel_private.players p set x=d.saida_x,y=d.saida_y,hunt_pvp=p.hunt_pvp and floor(p.y/2048)=floor(d.saida_y/2048),
        team=case when floor(p.y/2048)=floor(d.saida_y/2048) then p.team else ''none'' end where p.user_id=me;
      r:=rp_pixel_private.dungeon_command(me,ch,jsonb_build_object(''acao'',''entrar'',''teste'',true,''v'',d.vaga));
    elsif tipo=''dungeon'' then\n      select * into e from rp_pixel_private.dungeon_entrada(d.mapa,t);']]
-- [/trocas]
    end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'dev-dungeon: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
