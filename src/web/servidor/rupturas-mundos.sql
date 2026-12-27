-- RUPTURA ATIVA COM OITO MUNDOS, e os mundos também nas dungeons do mapa (pedido do dono, 26/12/2026): "esses chefes eu quero que sejam dps das
-- missões os chefes das rupturas, mas pode sim colocar eles para virem nas dungeons no mapa"; "coloca um lugar fácil para eu ativar a ruptura que
-- eu quiser para testar os bosses".
--  1. cada abertura da Ruptura Ativa é de um mundo, na ordem de `rodizio`: os sete das quests do 10 ao 45 e o vale do T-Rex. Horários, grupo, hordas,
--     vida por pessoa e prêmio de chefe são os mesmos para todos. O Ovo de T-Rex continua só do T-Rex;
--  2. ruptura de teste: só as contas do menu DEV (conta_dev) abrem o mundo que quiserem, na hora, com as hordas ou direto no chefe. A party de quem
--     abriu pode entrar junto. Não paga nada: nem prêmio, nem XP, nem ouro, nem conta para quest;
--  3. dungeon do mapa: de cada cem entradas, `visita.chance` trazem um dos sete mundos, com o chefe dele de Premier. O resto continua como estava;
--  4. o passo "ruptura" de uma quest só conta no mundo da quest: o mesmo chefe na Ruptura Ativa ou numa dungeon não adianta a história. Já o passo
--     "vencer a dungeon" vale para qualquer Premier da dungeon daquele mapa.
-- As regras vêm de rupturas.json e dungeon.json por `node servidor/gerar-rupturas.cjs`. Aplique depois de rupturas.sql e pets-sem-nivel.sql, e de novo
-- sempre que quests.sql rodar (ele troca quest_contar). Rodar de novo não muda nada. Nenhuma conta, personagem ou item é alterado. Volta: desfazer-rupturas-mundos.sql.
-- Só um mundo, ou outra ordem: update rp_pixel_private.cat_config set valor=valor||'{"rodizio":["dino"]}' where chave='rupturas';
-- Sem mundos nas dungeons:     update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{visita,chance}','0') where chave='dungeons';
-- Mudar os horários, desligar e abrir a cada 30 minutos (banco de teste): ver o começo de rupturas.sql.
insert into rp_pixel_private.cat_config(chave,valor) values('rupturas',$cfg${"versao":2,"fuso":"America/Sao_Paulo","horarios":[10,15,20],"cada":0,"acampamentoMin":10,"entradaMin":5,"duracaoMin":25,"maximo":10,"vagas":6,"nivelMin":30,"voltaSeg":20,"ajudaPct":1,"ritmoMs":[700,150,200],"porta":[32,24],"chegada":[[3,3],[3,16],[3,29],[3,42]],"quantos":[4,5,12],"vidaPorHeroi":0.6,"chefePorHeroi":0.9,"mapas":[900,999],"rodizio":["gosma","ambar","pedra","opera","sol","mar","luas","dino","lago","tear","serra"],"hordas":[{"andar":1,"bichos":[[25,"a",18,16],[26,"a",23,18],[27,"a",20,14],[28,"a",26,16],[29,"a",29,18],[30,"a",16,18],[31,"a",22,15],[32,"a",27,14],[33,"a",31,16],[34,"a",24,17],[35,"a",17,15],[36,"a",29,15]]},{"andar":1,"bichos":[[37,"b",41,16],[38,"a",46,18],[39,"a",44,14],[40,"b",50,16],[41,"a",38,18],[42,"a",53,15],[43,"b",48,17],[44,"a",42,18],[45,"a",51,18],[46,"b",55,16],[47,"a",39,14],[48,"b",45,16]]},{"andar":2,"bichos":[[50,"c",17,29],[51,"a",22,31],[52,"a",20,27],[53,"c",26,29],[54,"a",29,31],[55,"a",14,31],[56,"c",24,28],[57,"a",30,27],[58,"a",19,30],[59,"c",27,31],[60,"a",32,29],[61,"a",16,27]]},{"andar":2,"bichos":[[62,"c",42,29],[63,"b",47,31],[64,"b",50,28],[65,"a",45,27],[66,"c",53,30],[67,"a",40,31],[68,"b",55,28],[69,"a",44,30],[70,"c",49,29],[71,"a",38,28],[72,"b",52,31],[73,"a",56,30]]},{"andar":3,"bichos":[[76,"a",20,42],[77,"c",26,44],[78,"b",23,40],[79,"a",29,42],[80,"c",17,44],[81,"b",32,40],[82,"a",35,42],[83,"b",27,41],[84,"c",38,44],[85,"a",15,41],[86,"b",41,42],[87,"a",30,44]]}],"chefe":[75,"chefe",36,42],"mundos":{"gosma":{"mapa":901,"chefe":"q_gosma","bichos":{"a":"w_slime_fenda","b":"w_ratazana_fenda","c":"w_ratazana_fenda"}},"ambar":{"mapa":902,"chefe":"q_tirano","bichos":{"a":"w_raptor_fenda","b":"w_dilo_fenda","c":"w_dilo_fenda"}},"pedra":{"mapa":903,"chefe":"q_colosso","bichos":{"a":"w_satyr_fenda","b":"w_cyclops_fenda","c":"w_cyclops_fenda"}},"opera":{"mapa":904,"chefe":"q_maestro","bichos":{"a":"w_satyr3_fenda","b":"w_mimic_fenda","c":"w_mimic_fenda"}},"sol":{"mapa":905,"chefe":"q_campeao","bichos":{"a":"w_centaur_fenda","b":"w_orc_fenda","c":"w_orc_fenda"}},"mar":{"mapa":906,"chefe":"q_leviata","bichos":{"a":"w_skeleton_fenda","b":"w_gorgon1_fenda","c":"w_gorgon1_fenda"}},"luas":{"mapa":907,"chefe":"q_fera","bichos":{"a":"w_wolf_fenda","b":"w_harpy_fenda","c":"w_harpy_fenda"}},"dino":{"mapa":900,"chefe":"d_rex","bichos":{"a":"d_raptor","b":"d_dilo","c":"d_trik"}},"lago":{"mapa":908,"chefe":"q_carrasco","bichos":{"a":"w_wolf_fenda","b":"w_skeleton_fenda","c":"w_gorgon1_fenda"}},"tear":{"mapa":909,"chefe":"q_tecelao","bichos":{"a":"w_mimic_fenda","b":"w_satyr3_fenda","c":"w_harpy_fenda"}},"serra":{"mapa":910,"chefe":"q_acougueiro","bichos":{"a":"w_satyr_fenda","b":"w_orc_fenda","c":"w_cyclops_fenda"}}},"bichos":{"d_raptor":{"vida":0.8},"d_dilo":{"vida":0.75},"d_trik":{"vida":1.7},"d_rex":{"vida":39.2,"xp":5,"ouro":5},"w_slime_fenda":{"vida":0.8},"w_ratazana_fenda":{"vida":1},"q_gosma":{"vida":39.2,"xp":5,"ouro":5},"w_raptor_fenda":{"vida":0.8},"w_dilo_fenda":{"vida":1},"q_tirano":{"vida":39.2,"xp":5,"ouro":5},"w_satyr_fenda":{"vida":0.8},"w_cyclops_fenda":{"vida":1},"q_colosso":{"vida":39.2,"xp":5,"ouro":5},"w_satyr3_fenda":{"vida":0.8},"w_mimic_fenda":{"vida":1},"q_maestro":{"vida":39.2,"xp":5,"ouro":5},"w_centaur_fenda":{"vida":0.8},"w_orc_fenda":{"vida":1},"q_campeao":{"vida":39.2,"xp":5,"ouro":5},"w_skeleton_fenda":{"vida":0.8},"w_gorgon1_fenda":{"vida":1},"q_leviata":{"vida":39.2,"xp":5,"ouro":5},"w_wolf_fenda":{"vida":0.8},"w_harpy_fenda":{"vida":1},"q_fera":{"vida":39.2,"xp":5,"ouro":5},"q_carrasco":{"vida":39.2,"xp":5,"ouro":5},"q_tecelao":{"vida":39.2,"xp":5,"ouro":5},"q_acougueiro":{"vida":39.2,"xp":5,"ouro":5}}}$cfg$::jsonb)
  on conflict(chave) do update set valor=excluded.valor||jsonb_build_object('cada',coalesce(cat_config.valor->'cada','0'));
update rp_pixel_private.cat_config set valor=valor||$cfg${"visita":{"golpes":{"magiaX":2,"espera":[6,4.5]},"chance":33,"mundos":[{"mapaQuest":102,"especies":[["w_slime_fenda","w_ratazana_fenda"],["w_ratazana_fenda","w_slime_fenda"],["w_slime_fenda","w_ratazana_fenda"],["w_ratazana_fenda"]],"premier":"q_gosma"},{"mapaQuest":103,"especies":[["w_raptor_fenda","w_dilo_fenda"],["w_dilo_fenda","w_raptor_fenda"],["w_raptor_fenda","w_dilo_fenda"],["w_dilo_fenda"]],"premier":"q_tirano"},{"mapaQuest":104,"especies":[["w_satyr_fenda","w_cyclops_fenda"],["w_cyclops_fenda","w_satyr_fenda"],["w_satyr_fenda","w_cyclops_fenda"],["w_cyclops_fenda"]],"premier":"q_colosso"},{"mapaQuest":105,"especies":[["w_satyr3_fenda","w_mimic_fenda"],["w_mimic_fenda","w_satyr3_fenda"],["w_satyr3_fenda","w_mimic_fenda"],["w_mimic_fenda"]],"premier":"q_maestro"},{"mapaQuest":106,"especies":[["w_centaur_fenda","w_orc_fenda"],["w_orc_fenda","w_centaur_fenda"],["w_centaur_fenda","w_orc_fenda"],["w_orc_fenda"]],"premier":"q_campeao"},{"mapaQuest":107,"especies":[["w_skeleton_fenda","w_gorgon1_fenda"],["w_gorgon1_fenda","w_skeleton_fenda"],["w_skeleton_fenda","w_gorgon1_fenda"],["w_gorgon1_fenda"]],"premier":"q_leviata"},{"mapaQuest":108,"especies":[["w_wolf_fenda","w_harpy_fenda"],["w_harpy_fenda","w_wolf_fenda"],["w_wolf_fenda","w_harpy_fenda"],["w_harpy_fenda"]],"premier":"q_fera"}]}}$cfg$::jsonb where chave='dungeons';

-- O mundo da abertura que começa em `ini`: os do rodízio, um depois do outro.
create or replace function rp_pixel_private.ruptura_mundo(ini timestamptz) returns text language sql stable set search_path='' as $$
  select c.valor->'rodizio'->>(((q.n%q.k)+q.k)%q.k)::int from rp_pixel_private.cat_config c cross join lateral (
    select case when coalesce((c.valor->>'cada')::int,0)>0 then floor(extract(epoch from ini)/((c.valor->>'cada')::int*60))::bigint
      else ((ini at time zone (c.valor->>'fuso'))::date-date '2026-12-26')::bigint*jsonb_array_length(c.valor->'horarios')
        +(select count(*) from jsonb_array_elements_text(c.valor->'horarios') h where h.value::int<extract(hour from ini at time zone (c.valor->>'fuso'))) end n,
      greatest(1,jsonb_array_length(c.valor->'rodizio')) k) q
    where c.chave='rupturas' and ini is not null
$$;

-- O bicho do mundo, em múltiplos do monstro comum do nível: vida, XP e ouro. `m` já vem no nível de quem luta.
create or replace function rp_pixel_private.ruptura_bicho(m rp_pixel_private.cat_criaturas) returns rp_pixel_private.cat_criaturas language plpgsql stable set search_path='' as $$
declare b jsonb;
begin
  select c.valor->'bichos'->m.id into b from rp_pixel_private.cat_config c where c.chave='rupturas';
  if b is not null then
    m.vida:=round(m.vida*(b->>'vida')::numeric);m.xp:=round(m.xp*coalesce((b->>'xp')::numeric,1));m.ouro:=round(m.ouro*coalesce((b->>'ouro')::numeric,1));m.chefe:=m.chefe or b ? 'xp';
  end if;
  return m;
end $$;

-- Conta o tempo de uma ruptura: começa, chama a horda seguinte, o chefe e o fim. Vem em cada sincronização de quem está lá dentro, que já
-- espera a vez daquele andar (trava_mapas); por isso duas pessoas nunca chamam a mesma horda.
create or replace function rp_pixel_private.ruptura_tica(p_vaga int,t timestamptz) returns void language plpgsql set search_path='' as $$
declare d rp_pixel_private.dungeons%rowtype; g jsonb; w jsonb; e jsonb; h int; n int; q int; base int:=20000+p_vaga*100; agora numeric:=round(extract(epoch from t),1);
begin
  select * into d from rp_pixel_private.dungeons z where z.vaga=p_vaga and z.fecha>t and z.evento is not null;
  if d.vaga is null or d.evento ? 'fim' then return; end if;
  e:=d.evento; h:=(e->>'h')::int;
  select valor into strict g from rp_pixel_private.cat_config where chave='rupturas';
  select x.value into strict w from jsonb_each(g->'mundos') x where (x.value->>'mapa')::int=d.mapa;
  -- Quantos estão aqui: a vida dos bichos acompanha quem chega e quem sai.
  if agora>=(e->>'nt')::numeric+5 then
    select greatest(1,count(*)) into n from rp_pixel_private.players pl where floor(pl.y/2048)=21+p_vaga and pl.updated_at>t-interval '30 seconds';
    if n<>(e->>'n')::int then
      update rp_pixel_private.olimpo_spawns s set cooldown=rp_pixel_private.ruptura_fator(g,n,s.i=base+75) where s.i between base and base+99 and (s.wakes is null or s.wakes<=t+interval '1 minute');
    end if;
    e:=e||jsonb_build_object('nt',agora,'n',n);
  end if;
  n:=(e->>'n')::int;
  if h=0 and agora<(e->>'em')::numeric or h>0 and exists(select from rp_pixel_private.olimpo_spawns s where s.i between base and base+99 and (s.wakes is null or s.wakes<=t+interval '1 minute')) then null;
  elsif h>jsonb_array_length(g->'hordas') then
    -- O chefe caiu. Recebe quem tirou dele pelo menos ajudaPct por cento da vida. A ruptura de teste não paga.
    e:=e||jsonb_build_object('fim',agora);
    if not e ? 'teste' then
      update rp_pixel_private.dungeon_visitas v set venceu=true where v.corrida=d.corrida
        and v.ajuda>=(g->>'ajudaPct')::numeric/100*(select c.unidades from rp_pixel_private.cat_criaturas c where c.id=w->>'chefe');
    end if;
    update rp_pixel_private.dungeons z set fecha=least(z.fecha,t+interval '3 minutes') where z.vaga=p_vaga;
  else
    h:=h+1; e:=e||jsonb_build_object('h',h);
    -- As mortas da horda passada ficam mais um pouco: a recompensa delas ainda pode estar a caminho.
    if h<=jsonb_array_length(g->'hordas') then
      q:=greatest((g->'quantos'->>1)::int,least((g->'quantos'->>2)::int,(g->'quantos'->>0)::int+n));
      delete from rp_pixel_private.olimpo_spawns s where s.i between base and base+99 and not exists(select from jsonb_array_elements(g->'hordas'->(h-2)->'bichos') b where base+(b->>0)::int=s.i);
      insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown,generation,wakes)
        select base+(b.v->>0)::int,c.id,(b.v->>2)::int,(21+p_vaga)*64+(b.v->>3)::int,c.unidades,rp_pixel_private.ruptura_fator(g,n,false),floor(extract(epoch from t)/10)::int,t+make_interval(secs=>2+b.o*.25)
          from jsonb_array_elements(g->'hordas'->(h-1)->'bichos') with ordinality b(v,o) join rp_pixel_private.cat_criaturas c on c.id=w->'bichos'->>(b.v->>1) where b.o<=q;
    else
      insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown,generation,wakes)
        select base+75,c.id,(g->'chefe'->>2)::int,(21+p_vaga)*64+(g->'chefe'->>3)::int,c.unidades,rp_pixel_private.ruptura_fator(g,n,true),floor(extract(epoch from t)/10)::int,t+interval '4 seconds'
          from rp_pixel_private.cat_criaturas c where c.id=w->>'chefe'
        on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown,generation=excluded.generation,wakes=excluded.wakes,hp=null,x=null,y=null,owner_id=null,seen=null,act=null;
    end if;
  end if;
  if e is distinct from d.evento then update rp_pixel_private.dungeons z set evento=e where z.vaga=p_vaga; end if;
end $$;

-- O que o jogo mostra dentro da ruptura: horda, quantos estão nela, a vida dos bichos em %, a hora de começar e, no fim, se este herói venceu e já
-- recebeu (4: era de teste, não paga).
create or replace function rp_pixel_private.ruptura_resumo(d rp_pixel_private.dungeons,v rp_pixel_private.dungeon_visitas) returns jsonb language sql stable set search_path='' as $$
  select case when d.evento is null then '{}'::jsonb else jsonb_build_object('ev',jsonb_build_array((d.evento->>'h')::int,(d.evento->>'n')::int,
    rp_pixel_private.ruptura_fator(c.valor,(d.evento->>'n')::int,(d.evento->>'h')::int>jsonb_array_length(c.valor->'hordas')),round((d.evento->>'em')::numeric*1000),
    case when not d.evento ? 'fim' then 0 when d.evento ? 'teste' then 4 when not v.venceu then 1 when v.bau then 3 else 2 end)) end
  from rp_pixel_private.cat_config c where c.chave='rupturas'
$$;

-- Um andar reservado livre: nunca usado ou vencido primeiro; depois, um que ficou vazio por mais de dois minutos. Nulo: todos ocupados.
create or replace function rp_pixel_private.ruptura_andar(t timestamptz) returns int language sql stable set search_path='' as $$
  select z from generate_series(0,least(12,(select (c.valor->>'vagas')::int from rp_pixel_private.cat_config c where c.chave='dungeons'))-1) z left join rp_pixel_private.dungeons o on o.vaga=z
    where o.vaga is null or o.fecha<=t or (o.aberta<t-interval '2 minutes' and not exists(select from rp_pixel_private.players pl where floor(pl.y/2048)=21+z and pl.updated_at>t-interval '2 minutes'))
    order by (o.vaga is null or o.fecha<=t) desc,o.fecha nulls first,z limit 1
$$;

create or replace function rp_pixel_private.ruptura_command(me uuid,ch text,p_nivel int,payload jsonb) returns jsonb language plpgsql set search_path='' as $$
declare t timestamptz:=clock_timestamp(); g jsonb; acao text:=payload->>'acao'; ini timestamptz; prox timestamptz; j bigint; a rp_pixel_private.players%rowtype; d rp_pixel_private.dungeons%rowtype;
  v rp_pixel_private.dungeon_visitas%rowtype; n int; h int; andar int; espera numeric; xx int; yy int; m0 int; m1 int; mapa_ int;
begin
  select valor into strict g from rp_pixel_private.cat_config where chave='rupturas';
  m0:=(g->'mapas'->>0)::int; m1:=(g->'mapas'->>1)::int;
  ini:=rp_pixel_private.ruptura_janela(t);
  if acao='estado' then
    prox:=rp_pixel_private.ruptura_janela(ini+make_interval(mins=>(g->>'duracaoMin')::int,secs=>1));
    return jsonb_build_object('ok',true,'agora',round(extract(epoch from t)*1000),'abre',round(extract(epoch from ini)*1000),'mundo',rp_pixel_private.ruptura_mundo(ini),
      'depois',round(extract(epoch from prox)*1000),'mundo_depois',rp_pixel_private.ruptura_mundo(prox),
      -- Já entrou nesta abertura e o grupo ainda luta: a tela deixa voltar, mesmo depois de recarregar a página.
      'dentro',exists(select from rp_pixel_private.dungeon_visitas w join rp_pixel_private.dungeons z on z.corrida=w.corrida where w.user_id=me and w.heroi=ch and w.mapa between m0 and m1 and w.janela=floor(extract(epoch from ini)) and z.fecha>t and not z.evento ? 'fim'),
      'premio',exists(select from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.mapa between m0 and m1 and w.venceu and not w.bau),
      -- A ruptura de teste que está aberta: a minha ou a de alguém da minha party.
      'teste',(select z.mapa from rp_pixel_private.dungeons z where z.evento ? 'teste' and z.fecha>t and not z.evento ? 'fim'
        and (z.dono=me or exists(select from rp_pixel_private.party_members x join rp_pixel_private.party_members y using(party_id) where x.user_id=me and y.user_id=z.dono)) order by (z.dono=me) desc,z.aberta desc limit 1));
  elsif acao='premio' then
    -- Uma vez por herói e por ruptura vencida. Quem caiu ou fechou o jogo depois de ajudar recebe quando voltar.
    select * into v from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.mapa between m0 and m1 and w.venceu and not w.bau order by w.janela limit 1 for update;
    if v.user_id is null then return '{"erro":"vazio"}'; end if;
    update rp_pixel_private.dungeon_visitas w set bau=true where w.user_id=me and w.heroi=ch and w.mapa=v.mapa and w.janela=v.janela;
    return jsonb_build_object('ok',true,'pagar',coalesce(v.nivel,p_nivel),'chefe',(select x.value->>'chefe' from jsonb_each(g->'mundos') x where (x.value->>'mapa')::int=v.mapa));
  elsif acao is distinct from 'entrar' and acao is distinct from 'testar' then raise exception 'invalid_operation'; end if;

  select * into a from rp_pixel_private.players where user_id=me for update;
  if a.user_id is null or not a.joined_world or a.hp<=0 or a.updated_at<t-interval '15 seconds' then return '{"erro":"offline"}'; end if;
  if acao='testar' then
    if payload ? 'mundo' then
      -- Só as contas do menu DEV abrem. De qualquer lugar, a qualquer hora e em qualquer nível.
      if not rp_pixel_private.conta_dev(me) then return '{"erro":"sem_permissao"}'; end if;
      mapa_:=(g->'mundos'->(payload->>'mundo')->>'mapa')::int;
      if mapa_ is null then raise exception 'invalid_operation'; end if;
      update rp_pixel_private.dungeons z set fecha=t where z.evento ? 'teste' and z.dono=me and z.fecha>t;
      n:=rp_pixel_private.ruptura_andar(t);
      if n is null then return '{"erro":"cheias"}'; end if;
      -- A janela negativa nunca é a de uma abertura de verdade: ninguém cai aqui por engano. `direto` começa na última horda, sem ninguém vivo: o chefe vem.
      j:=-floor(extract(epoch from t)*1000);
      insert into rp_pixel_private.dungeons(vaga,corrida,mapa,janela,dono,party,saida_x,saida_y,aberta,fecha,evento)
        values(n,gen_random_uuid(),mapa_,j,me,null,(g->'porta'->>0)::int*32+16,(g->'porta'->>1)::int*32+16,t,t+make_interval(mins=>(g->>'duracaoMin')::int),
          jsonb_build_object('h',case when payload->>'direto'='true' then jsonb_array_length(g->'hordas') else 0 end,'n',1,'nt',0,'em',floor(extract(epoch from t))+4,'teste',true))
        on conflict(vaga) do update set corrida=excluded.corrida,mapa=excluded.mapa,janela=excluded.janela,dono=excluded.dono,party=null,saida_x=excluded.saida_x,saida_y=excluded.saida_y,
          aberta=excluded.aberta,fecha=excluded.fecha,solto=false,evento=excluded.evento returning * into d;
      delete from rp_pixel_private.olimpo_spawns s where s.i between 20000+n*100 and 20099+n*100;
    else
      if a.y>=2048 then return '{"erro":"longe"}'; end if;
      select z.* into d from rp_pixel_private.dungeons z where z.evento ? 'teste' and z.fecha>t and not z.evento ? 'fim'
        and (z.dono=me or exists(select from rp_pixel_private.party_members x join rp_pixel_private.party_members y using(party_id) where x.user_id=me and y.user_id=z.dono)) order by (z.dono=me) desc,z.aberta desc limit 1;
      if d.vaga is null then return '{"erro":"acabou"}'; end if;
      if rp_pixel_private.ruptura_lotacao(d.vaga,d.corrida,me,t)>=(g->>'maximo')::int then return '{"erro":"cheia"}'; end if;
    end if;
    insert into rp_pixel_private.dungeon_visitas(user_id,heroi,mapa,janela,corrida,nivel) values(me,ch,d.mapa,d.janela,d.corrida,p_nivel) on conflict do nothing;
  else
    if a.y>=2048 then return '{"erro":"longe"}'; end if;
    if p_nivel<(g->>'nivelMin')::int then return '{"erro":"nivel"}'; end if;
    if ini is null or t<ini-make_interval(mins=>(g->>'acampamentoMin')::int) then return '{"erro":"fechada"}'; end if;
    select greatest(0,(cb.estado->'morte'->>'em')::numeric+(g->>'voltaSeg')::int-extract(epoch from t)) into espera from rp_pixel_private.combate cb where cb.user_id=me and cb.heroi=ch;
    if espera>0 then return jsonb_build_object('erro','espere','seg',ceil(espera)); end if;
    j:=floor(extract(epoch from ini)); mapa_:=(g->'mundos'->rp_pixel_private.ruptura_mundo(ini)->>'mapa')::int;
    -- Uma ruptura por conta e por abertura: com o herói que entrou, dá para voltar até ela acabar.
    select * into v from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.mapa between m0 and m1 and w.janela=j order by w.em limit 1;
    if v.user_id is not null then
      if v.heroi<>ch then return '{"erro":"outro_heroi"}'; end if;
      select z.* into d from rp_pixel_private.dungeons z where z.corrida=v.corrida and z.fecha>t and z.evento is not null;
      if d.vaga is null or d.evento ? 'fim' then return '{"erro":"acabou"}'; end if;
      if rp_pixel_private.ruptura_lotacao(d.vaga,d.corrida,me,t)>=(g->>'maximo')::int then return '{"erro":"cheia"}'; end if;
    else
      if t>=ini+make_interval(mins=>(g->>'entradaMin')::int) then return '{"erro":"comecou"}'; end if;
      -- O grupo da party primeiro; depois, o mais cheio que ainda tem lugar, para ninguém ficar sozinho.
      select z.* into d from rp_pixel_private.dungeons z cross join lateral (select rp_pixel_private.ruptura_lotacao(z.vaga,z.corrida,me,t) q) l
        where z.mapa between m0 and m1 and z.janela=j and z.fecha>t and not z.evento ? 'fim' and l.q<(g->>'maximo')::int
        order by exists(select from rp_pixel_private.party_members x join rp_pixel_private.party_members y using(party_id) join rp_pixel_private.dungeon_visitas w on w.user_id=y.user_id and w.corrida=z.corrida where x.user_id=me and y.user_id<>me) desc,
          l.q desc,z.aberta limit 1;
      if d.vaga is null then
        if (select count(*) from rp_pixel_private.dungeons z where z.evento is not null and not z.evento ? 'teste' and z.fecha>t)>=(g->>'vagas')::int then return '{"erro":"cheias"}'; end if;
        n:=rp_pixel_private.ruptura_andar(t);
        if n is null or mapa_ is null then return '{"erro":"cheias"}'; end if;
        insert into rp_pixel_private.dungeons(vaga,corrida,mapa,janela,dono,party,saida_x,saida_y,aberta,fecha,evento)
          values(n,gen_random_uuid(),mapa_,j,'00000000-0000-0000-0000-000000000000',null,(g->'porta'->>0)::int*32+16,(g->'porta'->>1)::int*32+16,t,ini+make_interval(mins=>(g->>'duracaoMin')::int),
            jsonb_build_object('h',0,'n',1,'nt',0,'em',j))
          on conflict(vaga) do update set corrida=excluded.corrida,mapa=excluded.mapa,janela=excluded.janela,dono=excluded.dono,party=null,saida_x=excluded.saida_x,saida_y=excluded.saida_y,
            aberta=excluded.aberta,fecha=excluded.fecha,solto=false,evento=excluded.evento returning * into d;
        delete from rp_pixel_private.olimpo_spawns s where s.i between 20000+n*100 and 20099+n*100;
      end if;
      insert into rp_pixel_private.dungeon_visitas(user_id,heroi,mapa,janela,corrida,nivel) values(me,ch,d.mapa,j,d.corrida,p_nivel);
    end if;
  end if;
  -- Quem chega depois do começo, ou volta, aparece na entrada do andar em que o grupo está.
  h:=(d.evento->>'h')::int; andar:=case when h=0 then 0 else least(3,(h+1)/2) end;
  xx:=case when acao='testar' and payload->>'direto'='true' and payload ? 'mundo' then (g->'chefe'->>2)::int+11*sign((g->'chegada'->3->>0)::int-(g->'chefe'->>2)::int)::int /* o chefe já à vista */ else (g->'chegada'->andar->>0)::int end*32+16; yy:=(21+d.vaga)*2048+(g->'chegada'->andar->>1)::int*32+16;
  update rp_pixel_private.players set x=xx,y=yy,moving=false,team='none',hunt_pvp=false,imune_ate=null,copia=0,updated_at=t where user_id=me;
  return jsonb_build_object('ok',true,'dungeon',jsonb_build_object('nv',coalesce(v.nivel,p_nivel),'v',d.vaga,'mapa',d.mapa,'x',xx,'y',yy,'fim',round(extract(epoch from d.fecha)*1000))
    ||rp_pixel_private.ruptura_resumo(d,v));
end $$;

-- Os 12 andares reservados servem à ruptura, às dungeons e às quests: quando outra corrida ocupa um andar que foi de uma ruptura, o `evento` antigo sai.
create or replace function rp_pixel_private.ruptura_vaga() returns trigger language plpgsql set search_path='' as $$
begin
  if not exists(select from rp_pixel_private.cat_config c where c.chave='rupturas' and new.mapa between (c.valor->'mapas'->>0)::int and (c.valor->'mapas'->>1)::int) then new.evento:=null; end if;
  return new;
end $$;

-- O mundo que veio nesta entrada da dungeon (posição em visita.mundos), igual para todos, ou nulo: a dungeon de sempre.
create or replace function rp_pixel_private.dungeon_mundo(p_mapa int,p_janela bigint) returns int language sql stable set search_path='' as $$
  select case when h.r%100<(c.valor->'visita'->>'chance')::int then ((h.r/128)%jsonb_array_length(c.valor->'visita'->'mundos'))::int end
    from rp_pixel_private.cat_config c cross join (select (pg_catalog.hashtextextended(p_mapa::text||'/mundo/'||p_janela::text,51807)&2147483647)::bigint r) h
    where c.chave='dungeons' and c.valor ? 'visita' and p_janela is not null
$$;
-- O mundo de um andar em uso, pelo Premier que nasceu nele: {"w":posição}, ou nada na dungeon de sempre.
create or replace function rp_pixel_private.dungeon_visita(p_vaga int) returns jsonb language sql stable set search_path='' as $$
  select coalesce((select jsonb_build_object('w',x.o-1) from rp_pixel_private.olimpo_spawns s join rp_pixel_private.cat_config c on c.chave='dungeons'
    cross join lateral jsonb_array_elements(c.valor->'visita'->'mundos') with ordinality x(v,o) where s.i=20075+p_vaga*100 and x.v->>'premier'=s.kind),'{}')
$$;
revoke all on function rp_pixel_private.ruptura_mundo(timestamptz),rp_pixel_private.ruptura_bicho(rp_pixel_private.cat_criaturas),rp_pixel_private.ruptura_andar(timestamptz),rp_pixel_private.ruptura_tica(int,timestamptz),
  rp_pixel_private.ruptura_resumo(rp_pixel_private.dungeons,rp_pixel_private.dungeon_visitas),rp_pixel_private.ruptura_command(uuid,text,int,jsonb),rp_pixel_private.ruptura_vaga(),
  rp_pixel_private.dungeon_mundo(int,bigint),rp_pixel_private.dungeon_visita(int) from public,anon,authenticated;

-- Ligações com o que já existe. Cada troca confere que o trecho aparece uma vez só. `rupturas-mundos` no texto da função diz que ela já foi trocada.
do $migration$
declare src text; nome text; troca text[][]; k int; f regprocedure;
begin
  foreach nome in array array['jogo_command','world_command','premiar','dungeon_estado','dungeon_command','dungeon_povoar','quest_contar','bicho_no_nivel'] loop
    select p.oid::regprocedure into strict f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    src:=pg_get_functiondef(f);
    if position('rupturas-mundos' in src)>0 then continue; end if;
    troca:=case nome
-- [trocas]
     when 'jogo_command' then array[
      [$t$        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);
        rup:=mob.i between 20000 and 21199 and mob.cooldown<86400;if rup then total:=round(total*mob.cooldown/100); end if;$t$,$t$        rup:=mob.i between 20000 and 21199 and mob.cooldown<86400;if rup then m:=rp_pixel_private.ruptura_bicho(m); end if; /* rupturas-mundos */
        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);if rup then total:=round(total*mob.cooldown/100); end if;$t$],
      [$t$            where not(rup and mob.i%100=75) and (pl.user_id=me$t$,$t$            where not(rup and (mob.i%100=75 or exists(select from rp_pixel_private.dungeons z where z.vaga=(mob.i-20000)/100 and z.evento ? 'teste'))) and (pl.user_id=me$t$],
      [$t$rp_pixel_private.premiar(c,st,ch,f,'d_rex',-1,0,1,false,'sala',(res->>'pagar')::int) p;$t$,$t$rp_pixel_private.premiar(c,st,ch,f,res->>'chefe',-1,0,1,false,'sala',(res->>'pagar')::int) p;$t$],
      [$t$      res:=(res-'pagar')||jsonb_build_object('premios',premios,'mp',st->'mp','rev',conta.rev,'heroi',conta.data->'characters'->ch,'ficha',f)||case when missoes is null then '{}' else jsonb_build_object('quests',missoes) end;
    end if;
    return res;$t$,$t$      res:=(res-'pagar'-'chefe')||jsonb_build_object('premios',premios,'mp',st->'mp','rev',conta.rev,'heroi',conta.data->'characters'->ch,'ficha',f)||case when missoes is null then '{}' else jsonb_build_object('quests',missoes) end;
    end if;
    return res;$t$]]
     when 'world_command' then array[
      [$t$<case when kind like 'd\_%' then 2048 else 1024 end /* rupturas.sql: no vale, o andar inteiro */$t$,$t$<case when i between 20000 and 21199 and cooldown<86400 then 2048 else 1024 end /* rupturas.sql e rupturas-mundos: na ruptura, o andar inteiro */$t$]]
     when 'premiar' then array[
      [$t$  if (modo='caca' or criatura='d_rex') /* rupturas.sql */ and nivel_eco is not null then m:=rp_pixel_private.bicho_no_nivel(m,nivel_eco); end if;$t$,$t$  if modo in('caca','sala') /* rupturas.sql */ and nivel_eco is not null then m:=rp_pixel_private.bicho_no_nivel(m,nivel_eco);
    if modo='sala' or area>=21 and exists(select from rp_pixel_private.dungeons q where q.vaga=area-21 and q.evento is not null) then m:=rp_pixel_private.ruptura_bicho(m); /* rupturas-mundos */ end if; end if;$t$]]
     when 'dungeon_estado' then array[
      [$t$return jsonb_build_object('dg',rp_pixel_private.ruptura_resumo(d,v) /* rupturas.sql */||$t$,$t$return jsonb_build_object('dg',rp_pixel_private.ruptura_resumo(d,v) /* rupturas.sql */||case when d.mapa<100 then rp_pixel_private.dungeon_visita(d.vaga) /* rupturas-mundos */ else '{}' end||$t$],
      [$t$  return jsonb_build_object('dg',jsonb_build_object('j',e.janela,$t$,$t$  return jsonb_build_object('dg',jsonb_build_object('w',rp_pixel_private.dungeon_mundo(area,e.janela),'j',e.janela,$t$]]
     when 'dungeon_command' then array[
      [$t$    return jsonb_build_object('ok',true,'dungeon',jsonb_build_object('nv',$t$,$t$    return jsonb_build_object('ok',true,'dungeon',rp_pixel_private.dungeon_visita(d.vaga) /* rupturas-mundos */||jsonb_build_object('nv',$t$]]
     when 'dungeon_povoar' then array[
      [$t$  z:=g->'mapas'->p_mapa::text;$t$,$t$  z:=coalesce(g->'visita'->'mundos'->rp_pixel_private.dungeon_mundo(p_mapa,(select q.janela from rp_pixel_private.dungeons q where q.vaga=p_vaga and q.mapa=p_mapa)),g->'mapas'->p_mapa::text); -- rupturas-mundos$t$]]
     when 'quest_contar' then array[
      [$t$where p->>'criatura'=s->>'premier' and p->>'modo'='caca')$t$,$t$where (p->>'criatura'=s->>'premier' or p->>'i' ~ '^2[01][0-9]75$') /* rupturas-mundos */ and p->>'modo'='caca')$t$],
      [$t$    elsif s ? 'chefe' and exists(select from jsonb_array_elements(p_premios) p where p->>'criatura'=s->>'chefe')$t$,$t$    elsif s ? 'chefe' and exists(select from jsonb_array_elements(p_premios) p where p->>'criatura'=s->>'chefe'
      -- O chefe do mundo da quest também aparece na Ruptura Ativa e nas dungeons do mapa: lá ele não conta para a história.
      and (s->>'t'<>'ruptura' or p->>'modo'='caca' and not exists(select from rp_pixel_private.dungeons d where p->>'i' ~ '^2[01][0-9]{3}$' and d.vaga=((p->>'i')::int-20000)/100 and d.mapa<100)))$t$]]
     when 'bicho_no_nivel' then array[
      [$t$  if m.id like 'd\_%' then -- rupturas.sql: cada bicho do vale em múltiplos do monstro comum do nível
    select round(m.vida*q.v),round(m.xp*q.x),round(m.ouro*q.o) into m.vida,m.xp,m.ouro from (values('d_dilo',0.75,1,1),('d_raptor',0.8,1,1),('d_rex',39.2,5,5),('d_trik',1.7,1,1)) q(id,v,x,o) where q.id=m.id;
  end if;
  return m;
$t$,$t$  return m; -- rupturas.sql e rupturas-mundos: o peso de cada bicho da ruptura está em ruptura_bicho
$t$]]
-- [/trocas]
    end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'rupturas-mundos: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
