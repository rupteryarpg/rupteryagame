-- A PARTY SEGUE O LÍDER (pedido do dono, 26/12/2026): "quando eu entrar na party para onde o party leader for eu vou junto com ele, se ele entrar na dg eu
-- entro se ele for para uma hunt eu vou se ele entrar em um boss eu vou com ele e nas rupturas as mesma coisa [...] até no modo teste".
--  1. o status da party (rp_pixel_party) diz a cada membro onde o líder está (`lugar`) e onde ele mesmo está (`eu`). A tela compara os dois (segue-lider.js);
--  2. op 'seguir' em jogo_command: põe o membro na dungeon, na quest ou na ruptura em que o líder está. Hunt, cidade e sala de chefe não precisam: a tela
--     viaja ou entra como se a pessoa tivesse clicado, e o servidor confere como sempre.
-- Nenhuma regra de entrada mudou: 'seguir' só leva o membro até a porta e chama a mesma função de quem entra andando (dungeon_command, quest_command,
-- ruptura_command). Nível, horário, uma vez por herói, lotação e espera depois de morrer continuam sendo decididos lá. Se a porta levar a outro andar que
-- não o do líder, ou recusar, tudo o que foi feito aqui é desfeito. A mais: quem segue não entra depois que o chefe do lugar já caiu.
-- Rode depois de inferno-e-praga.sql e classes-itens.sql. Rodar de novo não muda nada. Nenhuma conta, personagem ou item é alterado. Volta: desfazer-segue-lider.sql.

-- Onde a pessoa está agora: `k` é o lugar (igual para quem está junto) e `t` o tipo. Nulo: fora do ar.
create or replace function rp_pixel_private.lugar_de(quem uuid,t timestamptz) returns jsonb language plpgsql stable set search_path='' as $$
declare s record; a rp_pixel_private.players%rowtype; d rp_pixel_private.dungeons%rowtype; area int;
begin
  select r.run,r.boss,r.party_id,r.teste into s from rp_pixel_private.boss_members m join rp_pixel_private.boss_rooms r on r.run=m.run where m.player=quem and m.seen>t-interval '10 seconds';
  if found then return jsonb_build_object('t','sala','k','sala/'||left(s.run::text,8),'boss',s.boss,'grupo',s.party_id is not null,'teste',coalesce(s.teste,false)); end if;
  select * into a from rp_pixel_private.players p where p.user_id=quem and p.joined_world and p.updated_at>t-interval '10 seconds';
  if not found then return null; end if;
  area:=floor(a.y/2048);
  if area<1 then
    -- caiu: voltou para a cidade porque morreu. A party não larga a luta por isso.
    return jsonb_build_object('t','cidade','k','cidade','caiu',exists(select from rp_pixel_private.combate c where c.user_id=quem and (c.estado->'morte'->>'em')::numeric>extract(epoch from t)-60));
  elsif area<21 then
    return jsonb_build_object('t','hunt','k','hunt/'||area||case when a.hunt_pvp then '/pvp' else '' end,'z',area,'pvp',a.hunt_pvp);
  end if;
  select z.* into d from rp_pixel_private.dungeons z where z.vaga=area-21 and z.fecha>t and exists(select from rp_pixel_private.dungeon_visitas w where w.corrida=z.corrida and w.user_id=quem);
  if not found then return null; end if;
  return jsonb_build_object('t',case when d.evento is not null then 'ruptura' when d.mapa>=100 then 'quest' else 'dungeon' end,'k','dg/'||left(d.corrida::text,8),'mapa',d.mapa,'teste',coalesce(d.evento ? 'teste',false));
end $$;

-- O que o status da party leva a mais, só para quem não é o líder.
create or replace function rp_pixel_private.party_lugar() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare me uuid:=auth.uid(); lider uuid; t timestamptz:=clock_timestamp();
begin
  select g.leader_id into lider from rp_pixel_private.party_members m join rp_pixel_private.parties g on g.id=m.party_id where m.user_id=me;
  if lider is null or lider=me then return '{}'; end if;
  return jsonb_build_object('lugar',rp_pixel_private.lugar_de(lider,t),'eu',rp_pixel_private.lugar_de(me,t));
end $$;

create or replace function rp_pixel_private.seguir_lider(me uuid,ch text,p_nivel int) returns jsonb language plpgsql set search_path='' as $$
declare t timestamptz:=clock_timestamp(); grupo uuid; lider uuid; a rp_pixel_private.players%rowtype; d rp_pixel_private.dungeons%rowtype; l jsonb; r jsonb; e record; outras int[]; tipo text;
begin
  select m.party_id,g.leader_id into grupo,lider from rp_pixel_private.party_members m join rp_pixel_private.parties g on g.id=m.party_id where m.user_id=me;
  if grupo is null then return '{"erro":"party"}'; end if;
  if lider=me then return '{"erro":"lider"}'; end if;
  select * into a from rp_pixel_private.players where user_id=me for update;
  if a.user_id is null or not a.joined_world or a.hp<=0 or a.updated_at<t-interval '15 seconds' then return '{"erro":"offline"}'; end if;
  -- Quem luta com outro jogador não some do mapa PvP por aqui: a mesma espera de quem volta para a cidade (pvp-batalha.sql).
  if a.y>=2048 and a.y<43008 and greatest(a.last_hit,a.last_hurt)>t-interval '18 seconds' then return '{"erro":"batalha"}'; end if;
  l:=rp_pixel_private.lugar_de(lider,t); tipo:=l->>'t';
  if l is null or tipo not in('dungeon','quest','ruptura') then return '{"erro":"mudou"}'; end if;
  select z.* into d from rp_pixel_private.dungeons z join rp_pixel_private.players p on p.user_id=lider and z.vaga=floor(p.y/2048)::int-21 where z.fecha>t for update of z;
  if d.vaga is null then return '{"erro":"mudou"}'; end if;
  if tipo<>'ruptura' then
    if not exists(select from rp_pixel_private.olimpo_spawns s where s.i=20075+d.vaga*100 and (s.wakes is null or s.wakes<=t)) then return '{"erro":"acabou"}'; end if;
    if d.party is distinct from grupo and d.dono<>lider then return '{"erro":"outra_sala"}'; end if;
    -- Este herói já foi a outra corrida desta mesma entrada (a porta o deixaria entrar, e o andar o poria para fora em seguida).
    if tipo='dungeon' and exists(select from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.mapa=d.mapa and w.janela=d.janela and w.corrida<>d.corrida) then return '{"erro":"ja_foi"}'; end if;
  elsif d.evento ? 'fim' then return '{"erro":"acabou"}';
  elsif not d.evento ? 'teste' and exists(select from rp_pixel_private.dungeon_visitas w join rp_pixel_private.cat_config c on c.chave='rupturas'
      where w.user_id=me and w.janela=d.janela and w.mapa between (c.valor->'mapas'->>0)::int and (c.valor->'mapas'->>1)::int and w.corrida<>d.corrida) then return '{"erro":"outra_sala"}';
  elsif rp_pixel_private.ruptura_lotacao(d.vaga,d.corrida,me,t)>=(select (c.valor->>'maximo')::int from rp_pixel_private.cat_config c where c.chave='rupturas') then return '{"erro":"cheia"}';
  end if;
  begin
    -- O líder entrou sozinho e depois chamou a party: o andar passa a ser dela.
    if tipo<>'ruptura' and d.party is distinct from grupo then update rp_pixel_private.dungeons z set party=grupo where z.vaga=d.vaga; end if;
    if tipo='dungeon' then
      select * into e from rp_pixel_private.dungeon_entrada(d.mapa,t);
      if e.janela is distinct from d.janela then r:='{"erro":"fechada"}'; raise exception using errcode='RPSEG'; end if;
      update rp_pixel_private.players p set x=e.coluna*32+16,y=(d.mapa*64+case e.faixa when 1 then 8 else 32 end)*32+16,
        -- Vindo de outro lugar, sai da dungeon no mapa normal. O PvP só vale para quem escolheu entrar nele.
        hunt_pvp=p.hunt_pvp and floor(p.y/2048)=d.mapa,team=case when floor(p.y/2048)=d.mapa then p.team else 'none' end where p.user_id=me;
      r:=rp_pixel_private.dungeon_command(me,ch,'{"acao":"entrar"}');
    else
      update rp_pixel_private.players p set x=1040,y=784,hunt_pvp=false,team='none' where p.user_id=me;
      if tipo='quest' then
        -- A que eu mesmo abri para esta quest fecha, se não há mais ninguém nela: a porta daria preferência a ela.
        update rp_pixel_private.dungeons z set fecha=t where z.dono=me and z.mapa=d.mapa and z.vaga<>d.vaga and z.fecha>t
          and not exists(select from rp_pixel_private.players p where p.user_id<>me and floor(p.y/2048)=21+z.vaga and p.updated_at>t-interval '15 seconds');
        r:=rp_pixel_private.quest_command(me,ch,p_nivel,jsonb_build_object('acao','entrar','quest',(select c.valor->'mapas'->d.mapa::text->>'quest' from rp_pixel_private.cat_config c where c.chave='quests')));
      else
        -- A ruptura de teste que eu abri fecha (não vale prêmio). As outras ficam de lado só durante a escolha da porta, para ela achar a do líder.
        if d.evento ? 'teste' then update rp_pixel_private.dungeons z set fecha=t where z.evento ? 'teste' and z.dono=me and z.vaga<>d.vaga and z.fecha>t; end if;
        select array_agg(z.vaga) into outras from rp_pixel_private.dungeons z where z.evento is not null and z.vaga<>d.vaga and z.fecha>t;
        update rp_pixel_private.dungeons z set fecha=z.fecha-interval '1 day' where z.vaga=any(outras);
        r:=rp_pixel_private.ruptura_command(me,ch,p_nivel,jsonb_build_object('acao',case when d.evento ? 'teste' then 'testar' else 'entrar' end));
        update rp_pixel_private.dungeons z set fecha=z.fecha+interval '1 day' where z.vaga=any(outras);
      end if;
    end if;
    if not r ? 'erro' and (r->'dungeon'->>'v')::int is distinct from d.vaga then r:='{"erro":"outra_sala"}'; end if;
    if r ? 'erro' then raise exception using errcode='RPSEG'; end if;
  exception when sqlstate 'RPSEG' then return r; -- desfaz tudo o que este bloco mudou
  end;
  return r||jsonb_build_object('tipo',tipo);
end $$;
revoke all on function rp_pixel_private.lugar_de(uuid,timestamptz),rp_pixel_private.party_lugar(),rp_pixel_private.seguir_lider(uuid,text,int) from public,anon,authenticated;
grant execute on function rp_pixel_private.party_lugar() to authenticated;

-- Ligações com o que já existe. Cada troca confere que o trecho aparece uma vez só.
do $migration$
declare src text; k int; nome text; troca text[][];
begin
  foreach nome in array array['rp_pixel_private.jogo_command(text,jsonb)','public.rp_pixel_party(text,jsonb)'] loop
    src:=pg_get_functiondef(nome::regprocedure);
    if position('segue-lider' in src)>0 then continue; end if;
    troca:=case when nome like '%jogo_command%' then array[
      -- A mesma trava geral de quem entra numa dungeon, antes de qualquer linha da conta.
      [E'\n  if op=''join'' then\n    res:=',E'\n  if op=''seguir'' then perform pg_advisory_xact_lock(89263452); end if; -- segue-lider.sql\n  if op=''join'' then\n    res:='],
      [E'\n  if op=''quest'' then',E'\n  if op=''seguir'' then return rp_pixel_private.seguir_lider(me,ch,(c->>''level'')::int); end if; -- segue-lider.sql\n  if op=''quest'' then']]
     else array[['return rp_pixel_private.party_command(op,payload);','return rp_pixel_private.party_command(op,payload)||rp_pixel_private.party_lugar(); -- segue-lider.sql']] end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'segue-lider: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
