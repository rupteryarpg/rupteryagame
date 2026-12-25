-- Volta de rupturas.sql: o evento some e as funções ficam iguais às de antes. Rode só depois de voltar o jogo para a versão anterior.
-- Quem já ganhou o Ovo de T-Rex (item pet-trex) fica com ele: a linha do pet e a do item não saem do catálogo, para nada quebrar na mochila,
-- na coleção e no Mercado. Sem o evento ele não cai mais, e o sangramento dele para de valer. Quem estiver numa ruptura volta para a praça.
update rp_pixel_private.dungeons set fecha=least(fecha,now()) where mapa=900;
drop trigger if exists ruptura_vaga on rp_pixel_private.dungeons;
drop function if exists rp_pixel_private.ruptura_vaga();
do $migration$
declare src text; nome text; troca text[][]; k int; f regprocedure;
begin
  foreach nome in array array['jogo_command','world_command','premiar','dungeon_estado','dungeon_nivel','bicho_no_nivel'] loop
    select p.oid::regprocedure into strict f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    src:=pg_get_functiondef(f);
    if position('rupturas.sql' in src)=0 then continue; end if;
    troca:=case nome
-- [trocas]
     when 'jogo_command' then array[
      [$t$(select coalesce(jsonb_agg(case when payload->'js' ? (v->>'id') then jsonb_strip_nulls(v-'{nick,outfit,class_id,level,team,cargo,guilda,pvp}'::text[]) else v end /* rupturas.sql: quem a tela já conhece vem sem nome e roupa */||jsonb_build_object('t',$t$,$t$(select coalesce(jsonb_agg(v||jsonb_build_object('t',$t$],
      [$t$sangrou jsonb:='[]'; rup boolean; ajudou int:=0; verd numeric; -- rupturas.sql
begin$t$,$t$sangrou jsonb:='[]';
begin$t$],
      [$t$  elsif op in('join','leave','team','hit','respawn','dungeon') or op='ruptura' and payload->>'acao' is distinct from 'estado' or $t$,$t$  elsif op in('join','leave','team','hit','respawn','dungeon') or $t$],
      [$t$        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);
        rup:=mob.i between 20000 and 21199 and mob.cooldown<86400;if rup then total:=round(total*mob.cooldown/100); end if; -- ruptura: a vida acompanha quantos estão nela
$t$,$t$        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);
$t$],
      [$t$        verd:=rp_pixel_private.pet_sangra(f,m,aceito);
        if verd>0 then st:=rp_pixel_private.sangrar_poe(st,mob.i::text,mob.generation::text,verd,agora);sangrou:=sangrou||jsonb_build_array(jsonb_build_array(mob.i,0,mob.generation)); end if;
        if aceito>0 and random()*100<coalesce((f->>'sangra')::numeric,0) then
$t$,$t$        if aceito>0 and random()*100<coalesce((f->>'sangra')::numeric,0) then
$t$],
      [$t$        if golpe<=0 then continue; end if;
        if rup and mob.i%100=75 then ajudou:=ajudou+least(golpe,coalesce(mob.hp,mob.maxhp)); end if;
        if coalesce(mob.hp,mob.maxhp)>golpe then
$t$,$t$        if golpe<=0 then continue; end if;
        if coalesce(mob.hp,mob.maxhp)>golpe then
$t$],
      [$t$            where not(rup and mob.i%100=75) and (pl.user_id=me or rup or pl.user_id in (select$t$,$t$            where (pl.user_id=me or pl.user_id in (select$t$],
      [$t$select pl.user_id,pl.class_id,mob.i,mob.generation+1,case when rup then 1 else cardinality(quem) end,t,$t$,$t$select pl.user_id,pl.class_id,mob.i,mob.generation+1,cardinality(quem),t,$t$],
      [$t$    if ajudou>0 then update rp_pixel_private.dungeon_visitas w set ajuda=w.ajuda+ajudou from rp_pixel_private.dungeons z where z.vaga=floor(a.y/2048)::int-21 and w.corrida=z.corrida and w.user_id=me and w.heroi=ch; end if;
    if a.y>=43008 then perform rp_pixel_private.ruptura_tica(floor(a.y/2048)::int-21,t); end if;
    -- 2. Presença, posição e criaturas continuam na função original$t$,$t$    -- 2. Presença, posição e criaturas continuam na função original$t$],
      [$t$        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*(1+coalesce((f->>'elite')::numeric,0)/100);
        if verd>0 then st:=rp_pixel_private.sangrar_poe(st,'eco',vivo->>'id',verd,agora);sangrou:=sangrou||'[["eco",0]]'::jsonb; end if;
        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'eco',$t$,$t$        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'eco',$t$],
      [$t$        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*(1+coalesce((f->>'elite')::numeric,0)/100);
        if verd>0 then st:=rp_pixel_private.sangrar_poe(st,'sala',payload->>'run',verd,agora);sangrou:=sangrou||'[["sala",0]]'::jsonb; end if;
        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'sala',$t$,$t$        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'sala',$t$],
      [$t$  if op='ruptura' then
    res:=rp_pixel_private.ruptura_command(me,ch,(c->>'level')::int,payload);
    if res ? 'pagar' then
      select p.c,p.st,p.premio into c,st,premio from rp_pixel_private.premiar(c,st,ch,f,'d_rex',-1,0,1,false,'sala',(res->>'pagar')::int) p;
      premios:=jsonb_build_array(premio||jsonb_build_object('i','ruptura'));missoes:=rp_pixel_private.quest_contar(me,ch,premios);st:=rp_pixel_private.somar_ganho(st,c0,c);
      perform rp_pixel_private.anotar(me,ch,'ruptura',(c0->>'gold')::bigint,(c->>'gold')::bigint,premio);
      f:=rp_pixel_private.fazer_ficha(me,ch,c);
      update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',ch],c),rev=rev+1,saved_at=t where user_id=me returning * into conta;
      update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st where user_id=me;
      res:=(res-'pagar')||jsonb_build_object('premios',premios,'mp',st->'mp','rev',conta.rev,'heroi',conta.data->'characters'->ch,'ficha',f)||case when missoes is null then '{}' else jsonb_build_object('quests',missoes) end;
    end if;
    return res;
  end if;
  if op='dungeon' then
$t$,$t$  if op='dungeon' then
$t$]]
     when 'world_command' then array[
      [$t$     abs(hx*32+16-a.x)<case when kind like 'd\_%' then 2048 else 1024 end /* rupturas.sql: no vale, o andar inteiro */ and abs(hy*32+16-a.y)<860$t$,$t$     abs(hx*32+16-a.x)<1024 and abs(hy*32+16-a.y)<860$t$],
      [$t$           and (q.andar is null or rp_pixel_private.ruptura_passa(floor(a.y/2048)::int-21,q.andar) /* rupturas.sql */ and not exists(select from rp_pixel_private.olimpo_spawns s where$t$,$t$           and (q.andar is null or not exists(select from rp_pixel_private.olimpo_spawns s where$t$],
      [$t$   if floor(a.y/2048)<>floor(b.y/2048) or a.y>=43008 /* andares reservados: sem PvP */ or rp_pixel_private.olimpo_safe(a.x,a.y)$t$,$t$   if floor(a.y/2048)<>floor(b.y/2048) or rp_pixel_private.olimpo_safe(a.x,a.y)$t$]]
     when 'premiar' then array[
      [$t$  if (modo='caca' or criatura='d_rex') /* rupturas.sql */ and nivel_eco is not null then m:=$t$,$t$  if modo='caca' and nivel_eco is not null then m:=$t$]]
     when 'dungeon_estado' then array[
      [$t$return jsonb_build_object('dg',rp_pixel_private.ruptura_resumo(d,v) /* rupturas.sql */||jsonb_build_object('nv',$t$,$t$return jsonb_build_object('dg',jsonb_build_object('nv',$t$]]
     when 'dungeon_nivel' then array[
      [$t$  select w.nivel+case when d.evento is null then (c.valor->'degraus'->>case when p_i%100=75 then 4 else (p_i%100)/25 end)::int else 0 end -- rupturas.sql: no nível do herói
$t$,$t$  select w.nivel+(c.valor->'degraus'->>case when p_i%100=75 then 4 else (p_i%100)/25 end)::int
$t$],
      [$t$ and (d.mapa<100 or d.evento is not null)$t$,$t$ and d.mapa<100$t$]]
     when 'bicho_no_nivel' then array[
      [$t$  if m.id like 'd\_%' then -- rupturas.sql: cada bicho do vale em múltiplos do monstro comum do nível
    select round(m.vida*q.v),round(m.xp*q.x),round(m.ouro*q.o) into m.vida,m.xp,m.ouro from (values('d_dilo',0.75,1,1),('d_raptor',0.8,1,1),('d_rex',39.2,5,5),('d_trik',1.7,1,1)) q(id,v,x,o) where q.id=m.id;
  end if;
  return m;
$t$,$t$  return m;
$t$]]
-- [/trocas]
    end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'desfazer-rupturas: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
drop function if exists rp_pixel_private.ruptura_command(uuid,text,int,jsonb),rp_pixel_private.ruptura_lotacao(int,uuid,uuid,timestamptz),rp_pixel_private.ruptura_passa(int,int),
  rp_pixel_private.ruptura_resumo(rp_pixel_private.dungeons,rp_pixel_private.dungeon_visitas),rp_pixel_private.ruptura_tica(int,timestamptz),rp_pixel_private.ruptura_fator(jsonb,int,boolean),
  rp_pixel_private.ruptura_janela(timestamptz),rp_pixel_private.pet_sangra(jsonb,rp_pixel_private.cat_criaturas,numeric);
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{pets,trex,quedas}','[]') where chave='pets' and valor->'pets' ? 'trex';
delete from rp_pixel_private.olimpo_spawns where kind like 'd\_%';
delete from rp_pixel_private.cat_espolio where criatura in ('d_raptor','d_dilo','d_trik','d_rex');
delete from rp_pixel_private.cat_criaturas where id in ('d_raptor','d_dilo','d_trik','d_rex');
delete from rp_pixel_private.cat_config where chave='rupturas';
alter table rp_pixel_private.dungeons drop column if exists evento;
alter table rp_pixel_private.dungeon_visitas drop column if exists ajuda, drop column if exists venceu;
