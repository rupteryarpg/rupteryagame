-- Volta de rupturas-mundos.sql: a Ruptura Ativa volta a ser só a do T-Rex, as dungeons só as de sempre, e as funções ficam iguais às de antes.
-- Rode só depois de voltar o jogo para a versão anterior. Quem estiver num dos outros mundos volta para a praça. Nenhuma conta ou item muda; quem
-- venceu e ainda não recebeu o prêmio de um dos sete mundos perde esse prêmio.
update rp_pixel_private.dungeons set fecha=least(fecha,now()) where mapa between 901 and 999 or evento ? 'teste' or mapa<100 and rp_pixel_private.dungeon_visita(vaga)<>'{}';
do $migration$
declare src text; nome text; troca text[][]; k int; f regprocedure;
begin
  foreach nome in array array['jogo_command','world_command','premiar','dungeon_estado','dungeon_command','dungeon_povoar','quest_contar','bicho_no_nivel'] loop
    select p.oid::regprocedure into strict f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    src:=pg_get_functiondef(f);
    if position('rupturas-mundos' in src)=0 then continue; end if;
    troca:=case nome
-- [trocas]
     when 'jogo_command' then array[
      [$t$        rup:=mob.i between 20000 and 21199 and mob.cooldown<86400;if rup then m:=rp_pixel_private.ruptura_bicho(m); end if; /* rupturas-mundos */
        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);if rup then total:=round(total*mob.cooldown/100); end if;$t$,$t$        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);
        rup:=mob.i between 20000 and 21199 and mob.cooldown<86400;if rup then total:=round(total*mob.cooldown/100); end if;$t$],
      [$t$            where not(rup and (mob.i%100=75 or exists(select from rp_pixel_private.dungeons z where z.vaga=(mob.i-20000)/100 and z.evento ? 'teste'))) and (pl.user_id=me$t$,$t$            where not(rup and mob.i%100=75) and (pl.user_id=me$t$],
      [$t$rp_pixel_private.premiar(c,st,ch,f,res->>'chefe',-1,0,1,false,'sala',(res->>'pagar')::int) p;$t$,$t$rp_pixel_private.premiar(c,st,ch,f,'d_rex',-1,0,1,false,'sala',(res->>'pagar')::int) p;$t$],
      [$t$      res:=(res-'pagar'-'chefe')||jsonb_build_object('premios',premios,'mp',st->'mp','rev',conta.rev,'heroi',conta.data->'characters'->ch,'ficha',f)||case when missoes is null then '{}' else jsonb_build_object('quests',missoes) end;
    end if;
    return res;$t$,$t$      res:=(res-'pagar')||jsonb_build_object('premios',premios,'mp',st->'mp','rev',conta.rev,'heroi',conta.data->'characters'->ch,'ficha',f)||case when missoes is null then '{}' else jsonb_build_object('quests',missoes) end;
    end if;
    return res;$t$]]
     when 'world_command' then array[
      [$t$<case when i between 20000 and 21199 and cooldown<86400 then 2048 else 1024 end /* rupturas.sql e rupturas-mundos: na ruptura, o andar inteiro */$t$,$t$<case when kind like 'd\_%' then 2048 else 1024 end /* rupturas.sql: no vale, o andar inteiro */$t$]]
     when 'premiar' then array[
      [$t$  if modo in('caca','sala') /* rupturas.sql */ and nivel_eco is not null then m:=rp_pixel_private.bicho_no_nivel(m,nivel_eco);
    if modo='sala' or area>=21 and exists(select from rp_pixel_private.dungeons q where q.vaga=area-21 and q.evento is not null) then m:=rp_pixel_private.ruptura_bicho(m); /* rupturas-mundos */ end if; end if;$t$,$t$  if (modo='caca' or criatura='d_rex') /* rupturas.sql */ and nivel_eco is not null then m:=rp_pixel_private.bicho_no_nivel(m,nivel_eco); end if;$t$]]
     when 'dungeon_estado' then array[
      [$t$return jsonb_build_object('dg',rp_pixel_private.ruptura_resumo(d,v) /* rupturas.sql */||case when d.mapa<100 then rp_pixel_private.dungeon_visita(d.vaga) /* rupturas-mundos */ else '{}' end||$t$,$t$return jsonb_build_object('dg',rp_pixel_private.ruptura_resumo(d,v) /* rupturas.sql */||$t$],
      [$t$  return jsonb_build_object('dg',jsonb_build_object('w',rp_pixel_private.dungeon_mundo(area,e.janela),'j',e.janela,$t$,$t$  return jsonb_build_object('dg',jsonb_build_object('j',e.janela,$t$]]
     when 'dungeon_command' then array[
      [$t$    return jsonb_build_object('ok',true,'dungeon',rp_pixel_private.dungeon_visita(d.vaga) /* rupturas-mundos */||jsonb_build_object('nv',$t$,$t$    return jsonb_build_object('ok',true,'dungeon',jsonb_build_object('nv',$t$]]
     when 'dungeon_povoar' then array[
      [$t$  z:=coalesce(g->'visita'->'mundos'->rp_pixel_private.dungeon_mundo(p_mapa,(select q.janela from rp_pixel_private.dungeons q where q.vaga=p_vaga and q.mapa=p_mapa)),g->'mapas'->p_mapa::text); -- rupturas-mundos$t$,$t$  z:=g->'mapas'->p_mapa::text;$t$]]
     when 'quest_contar' then array[
      [$t$where (p->>'criatura'=s->>'premier' or p->>'i' ~ '^2[01][0-9]75$') /* rupturas-mundos */ and p->>'modo'='caca')$t$,$t$where p->>'criatura'=s->>'premier' and p->>'modo'='caca')$t$],
      [$t$    elsif s ? 'chefe' and exists(select from jsonb_array_elements(p_premios) p where p->>'criatura'=s->>'chefe'
      -- O chefe do mundo da quest também aparece na Ruptura Ativa e nas dungeons do mapa: lá ele não conta para a história.
      and (s->>'t'<>'ruptura' or p->>'modo'='caca' and not exists(select from rp_pixel_private.dungeons d where p->>'i' ~ '^2[01][0-9]{3}$' and d.vaga=((p->>'i')::int-20000)/100 and d.mapa<100)))$t$,$t$    elsif s ? 'chefe' and exists(select from jsonb_array_elements(p_premios) p where p->>'criatura'=s->>'chefe')$t$]]
     when 'bicho_no_nivel' then array[
      [$t$  return m; -- rupturas.sql e rupturas-mundos: o peso de cada bicho da ruptura está em ruptura_bicho
$t$,$t$  if m.id like 'd\_%' then -- rupturas.sql: cada bicho do vale em múltiplos do monstro comum do nível
    select round(m.vida*q.v),round(m.xp*q.x),round(m.ouro*q.o) into m.vida,m.xp,m.ouro from (values('d_dilo',0.75,1,1),('d_raptor',0.8,1,1),('d_rex',39.2,5,5),('d_trik',1.7,1,1)) q(id,v,x,o) where q.id=m.id;
  end if;
  return m;
$t$]]
-- [/trocas]
    end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'desfazer-rupturas-mundos: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
drop function if exists rp_pixel_private.dungeon_visita(int);
drop function if exists rp_pixel_private.dungeon_mundo(int,bigint);
drop function if exists rp_pixel_private.ruptura_andar(timestamptz);
drop function if exists rp_pixel_private.ruptura_bicho(rp_pixel_private.cat_criaturas);
drop function if exists rp_pixel_private.ruptura_mundo(timestamptz);
update rp_pixel_private.cat_config set valor=valor-'visita' where chave='dungeons';
-- As regras e as funções da ruptura, como em rupturas.sql.
-- [antes]
insert into rp_pixel_private.cat_config(chave,valor) values('rupturas',$cfg${"versao":1,"mapa":900,"fuso":"America/Sao_Paulo","horarios":[10,15,20],"cada":0,"acampamentoMin":10,"entradaMin":5,"duracaoMin":25,"maximo":10,"vagas":6,"nivelMin":30,"voltaSeg":20,"ajudaPct":1,"ritmoMs":[700,150,200],"porta":[32,24],"chegada":[[3,3],[60,16],[3,29],[60,42]],"bichos":{"d_raptor":{"vida":0.8,"dano":0.95},"d_dilo":{"vida":0.75,"dano":1},"d_trik":{"vida":1.7,"dano":1.25},"d_rex":{"vida":35,"dano":3.9,"xp":5,"ouro":5}},"quantos":[4,5,12],"vidaPorHeroi":0.6,"chefePorHeroi":0.9,"hordas":[{"andar":1,"bichos":[[25,"d_raptor",45,16],[26,"d_raptor",40,18],[27,"d_raptor",43,14],[28,"d_raptor",37,16],[29,"d_raptor",34,18],[30,"d_raptor",47,18],[31,"d_raptor",41,15],[32,"d_raptor",36,14],[33,"d_raptor",32,16],[34,"d_raptor",39,17],[35,"d_raptor",46,15],[36,"d_raptor",34,15]]},{"andar":1,"bichos":[[37,"d_dilo",22,16],[38,"d_raptor",17,18],[39,"d_raptor",19,14],[40,"d_dilo",13,16],[41,"d_raptor",25,18],[42,"d_raptor",10,15],[43,"d_dilo",15,17],[44,"d_raptor",21,18],[45,"d_raptor",12,18],[46,"d_dilo",8,16],[47,"d_raptor",24,14],[48,"d_dilo",18,16]]},{"andar":2,"bichos":[[50,"d_trik",17,29],[51,"d_raptor",22,31],[52,"d_raptor",20,27],[53,"d_trik",26,29],[54,"d_raptor",29,31],[55,"d_raptor",14,31],[56,"d_trik",24,28],[57,"d_raptor",30,27],[58,"d_raptor",19,30],[59,"d_trik",27,31],[60,"d_raptor",32,29],[61,"d_raptor",16,27]]},{"andar":2,"bichos":[[62,"d_trik",42,29],[63,"d_dilo",47,31],[64,"d_dilo",50,28],[65,"d_raptor",45,27],[66,"d_trik",53,30],[67,"d_raptor",40,31],[68,"d_dilo",55,28],[69,"d_raptor",44,30],[70,"d_trik",49,29],[71,"d_raptor",38,28],[72,"d_dilo",52,31],[73,"d_raptor",56,30]]},{"andar":3,"bichos":[[76,"d_raptor",43,42],[77,"d_trik",37,44],[78,"d_dilo",40,40],[79,"d_raptor",34,42],[80,"d_trik",46,44],[81,"d_dilo",31,40],[82,"d_raptor",28,42],[83,"d_dilo",36,41],[84,"d_trik",25,44],[85,"d_raptor",48,41],[86,"d_dilo",22,42],[87,"d_raptor",33,44]]}],"chefe":[75,"d_rex",27,42]}$cfg$::jsonb)
  on conflict(chave) do update set valor=excluded.valor||jsonb_build_object('cada',coalesce(cat_config.valor->'cada','0'));
create or replace function rp_pixel_private.ruptura_tica(p_vaga int,t timestamptz) returns void language plpgsql set search_path='' as $$
declare d rp_pixel_private.dungeons%rowtype; g jsonb; e jsonb; h int; n int; q int; base int:=20000+p_vaga*100; agora numeric:=round(extract(epoch from t),1);
begin
  select * into d from rp_pixel_private.dungeons z where z.vaga=p_vaga and z.fecha>t and z.evento is not null;
  if d.vaga is null or d.evento ? 'fim' then return; end if;
  e:=d.evento; h:=(e->>'h')::int;
  select valor into strict g from rp_pixel_private.cat_config where chave='rupturas';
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
    -- O T-Rex caiu. Recebe quem tirou dele pelo menos ajudaPct por cento da vida.
    e:=e||jsonb_build_object('fim',agora);
    update rp_pixel_private.dungeon_visitas w set venceu=true where w.corrida=d.corrida
      and w.ajuda>=(g->>'ajudaPct')::numeric/100*(select c.unidades from rp_pixel_private.cat_criaturas c where c.id=g->'chefe'->>1);
    update rp_pixel_private.dungeons z set fecha=least(z.fecha,t+interval '3 minutes') where z.vaga=p_vaga;
  else
    h:=h+1; e:=e||jsonb_build_object('h',h);
    -- As mortas da horda passada ficam mais um pouco: a recompensa delas ainda pode estar a caminho.
    if h<=jsonb_array_length(g->'hordas') then
      q:=greatest((g->'quantos'->>1)::int,least((g->'quantos'->>2)::int,(g->'quantos'->>0)::int+n));
      delete from rp_pixel_private.olimpo_spawns s where s.i between base and base+99 and not exists(select from jsonb_array_elements(g->'hordas'->(h-2)->'bichos') b where base+(b->>0)::int=s.i);
      insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown,generation,wakes)
        select base+(b.v->>0)::int,c.id,(b.v->>2)::int,(21+p_vaga)*64+(b.v->>3)::int,c.unidades,rp_pixel_private.ruptura_fator(g,n,false),floor(extract(epoch from t)/10)::int,t+make_interval(secs=>2+b.o*.25)
          from jsonb_array_elements(g->'hordas'->(h-1)->'bichos') with ordinality b(v,o) join rp_pixel_private.cat_criaturas c on c.id=b.v->>1 where b.o<=q;
    else
      insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown,generation,wakes)
        select base+75,c.id,(g->'chefe'->>2)::int,(21+p_vaga)*64+(g->'chefe'->>3)::int,c.unidades,rp_pixel_private.ruptura_fator(g,n,true),floor(extract(epoch from t)/10)::int,t+interval '4 seconds'
          from rp_pixel_private.cat_criaturas c where c.id=g->'chefe'->>1
        on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown,generation=excluded.generation,wakes=excluded.wakes,hp=null,x=null,y=null,owner_id=null,seen=null,act=null;
    end if;
  end if;
  if e is distinct from d.evento then update rp_pixel_private.dungeons z set evento=e where z.vaga=p_vaga; end if;
end $$;
create or replace function rp_pixel_private.ruptura_resumo(d rp_pixel_private.dungeons,v rp_pixel_private.dungeon_visitas) returns jsonb language sql stable set search_path='' as $$
  select case when d.evento is null then '{}'::jsonb else jsonb_build_object('ev',jsonb_build_array((d.evento->>'h')::int,(d.evento->>'n')::int,
    rp_pixel_private.ruptura_fator(c.valor,(d.evento->>'n')::int,(d.evento->>'h')::int>jsonb_array_length(c.valor->'hordas')),round((d.evento->>'em')::numeric*1000),
    case when d.evento ? 'fim' then case when not v.venceu then 1 when v.bau then 3 else 2 end else 0 end)) end
  from rp_pixel_private.cat_config c where c.chave='rupturas'
$$;
create or replace function rp_pixel_private.ruptura_command(me uuid,ch text,p_nivel int,payload jsonb) returns jsonb language plpgsql set search_path='' as $$
declare t timestamptz:=clock_timestamp(); g jsonb; acao text:=payload->>'acao'; ini timestamptz; j bigint; a rp_pixel_private.players%rowtype; d rp_pixel_private.dungeons%rowtype;
  v rp_pixel_private.dungeon_visitas%rowtype; n int; h int; andar int; espera numeric; xx int; yy int;
begin
  select valor into strict g from rp_pixel_private.cat_config where chave='rupturas';
  ini:=rp_pixel_private.ruptura_janela(t);
  if acao='estado' then
    return jsonb_build_object('ok',true,'agora',round(extract(epoch from t)*1000),'abre',round(extract(epoch from ini)*1000),
      'depois',round(extract(epoch from rp_pixel_private.ruptura_janela(ini+make_interval(mins=>(g->>'duracaoMin')::int,secs=>1)))*1000),
      -- Já entrou nesta abertura e o grupo ainda luta: a tela deixa voltar, mesmo depois de recarregar a página.
      'dentro',exists(select from rp_pixel_private.dungeon_visitas w join rp_pixel_private.dungeons z on z.corrida=w.corrida where w.user_id=me and w.heroi=ch and w.mapa=(g->>'mapa')::int and w.janela=floor(extract(epoch from ini)) and z.fecha>t and not z.evento ? 'fim'),
      'premio',exists(select from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.mapa=(g->>'mapa')::int and w.venceu and not w.bau));
  elsif acao='premio' then
    -- Uma vez por herói e por ruptura vencida. Quem caiu ou fechou o jogo depois de ajudar recebe quando voltar.
    select * into v from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.mapa=(g->>'mapa')::int and w.venceu and not w.bau order by w.janela limit 1 for update;
    if v.user_id is null then return '{"erro":"vazio"}'; end if;
    update rp_pixel_private.dungeon_visitas w set bau=true where w.user_id=me and w.heroi=ch and w.mapa=v.mapa and w.janela=v.janela;
    return jsonb_build_object('ok',true,'pagar',coalesce(v.nivel,p_nivel));
  elsif acao is distinct from 'entrar' then raise exception 'invalid_operation'; end if;

  select * into a from rp_pixel_private.players where user_id=me for update;
  if a.user_id is null or not a.joined_world or a.hp<=0 or a.updated_at<t-interval '15 seconds' then return '{"erro":"offline"}'; end if;
  if a.y>=2048 then return '{"erro":"longe"}'; end if;
  if p_nivel<(g->>'nivelMin')::int then return '{"erro":"nivel"}'; end if;
  if ini is null or t<ini-make_interval(mins=>(g->>'acampamentoMin')::int) then return '{"erro":"fechada"}'; end if;
  select greatest(0,(cb.estado->'morte'->>'em')::numeric+(g->>'voltaSeg')::int-extract(epoch from t)) into espera from rp_pixel_private.combate cb where cb.user_id=me and cb.heroi=ch;
  if espera>0 then return jsonb_build_object('erro','espere','seg',ceil(espera)); end if;
  j:=floor(extract(epoch from ini));
  -- Uma ruptura por conta e por abertura: com o herói que entrou, dá para voltar até ela acabar.
  select * into v from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.mapa=(g->>'mapa')::int and w.janela=j order by w.em limit 1;
  if v.user_id is not null then
    if v.heroi<>ch then return '{"erro":"outro_heroi"}'; end if;
    select z.* into d from rp_pixel_private.dungeons z where z.corrida=v.corrida and z.fecha>t and z.evento is not null;
    if d.vaga is null or d.evento ? 'fim' then return '{"erro":"acabou"}'; end if;
    if rp_pixel_private.ruptura_lotacao(d.vaga,d.corrida,me,t)>=(g->>'maximo')::int then return '{"erro":"cheia"}'; end if;
  else
    if t>=ini+make_interval(mins=>(g->>'entradaMin')::int) then return '{"erro":"comecou"}'; end if;
    -- O grupo da party primeiro; depois, o mais cheio que ainda tem lugar, para ninguém ficar sozinho.
    select z.* into d from rp_pixel_private.dungeons z cross join lateral (select rp_pixel_private.ruptura_lotacao(z.vaga,z.corrida,me,t) q) l
      where z.mapa=(g->>'mapa')::int and z.janela=j and z.fecha>t and not z.evento ? 'fim' and l.q<(g->>'maximo')::int
      order by exists(select from rp_pixel_private.party_members x join rp_pixel_private.party_members y using(party_id) join rp_pixel_private.dungeon_visitas w on w.user_id=y.user_id and w.corrida=z.corrida where x.user_id=me and y.user_id<>me) desc,
        l.q desc,z.aberta limit 1;
    if d.vaga is null then
      if (select count(*) from rp_pixel_private.dungeons z where z.evento is not null and z.fecha>t)>=(g->>'vagas')::int then return '{"erro":"cheias"}'; end if;
      select z into n from generate_series(0,least(12,(select (c.valor->>'vagas')::int from rp_pixel_private.cat_config c where c.chave='dungeons'))-1) z left join rp_pixel_private.dungeons o on o.vaga=z
        where o.vaga is null or o.fecha<=t or (o.aberta<t-interval '2 minutes' and not exists(select from rp_pixel_private.players pl where floor(pl.y/2048)=21+z and pl.updated_at>t-interval '2 minutes'))
        order by (o.vaga is null or o.fecha<=t) desc,o.fecha nulls first,z limit 1;
      if n is null then return '{"erro":"cheias"}'; end if;
      insert into rp_pixel_private.dungeons(vaga,corrida,mapa,janela,dono,party,saida_x,saida_y,aberta,fecha,evento)
        values(n,gen_random_uuid(),(g->>'mapa')::int,j,'00000000-0000-0000-0000-000000000000',null,(g->'porta'->>0)::int*32+16,(g->'porta'->>1)::int*32+16,t,ini+make_interval(mins=>(g->>'duracaoMin')::int),
          jsonb_build_object('h',0,'n',1,'nt',0,'em',j))
        on conflict(vaga) do update set corrida=excluded.corrida,mapa=excluded.mapa,janela=excluded.janela,dono=excluded.dono,party=null,saida_x=excluded.saida_x,saida_y=excluded.saida_y,
          aberta=excluded.aberta,fecha=excluded.fecha,solto=false,evento=excluded.evento returning * into d;
      delete from rp_pixel_private.olimpo_spawns s where s.i between 20000+n*100 and 20099+n*100;
    end if;
    insert into rp_pixel_private.dungeon_visitas(user_id,heroi,mapa,janela,corrida,nivel) values(me,ch,d.mapa,j,d.corrida,p_nivel);
  end if;
  -- Quem chega depois do começo, ou volta, aparece na entrada do andar em que o grupo está.
  h:=(d.evento->>'h')::int; andar:=case when h=0 then 0 else least(3,(h+1)/2) end;
  xx:=(g->'chegada'->andar->>0)::int*32+16; yy:=(21+d.vaga)*2048+(g->'chegada'->andar->>1)::int*32+16;
  update rp_pixel_private.players set x=xx,y=yy,moving=false,team='none',hunt_pvp=false,imune_ate=null,copia=0,updated_at=t where user_id=me;
  return jsonb_build_object('ok',true,'dungeon',jsonb_build_object('nv',coalesce(v.nivel,p_nivel),'v',d.vaga,'mapa',d.mapa,'x',xx,'y',yy,'fim',round(extract(epoch from d.fecha)*1000))
    ||rp_pixel_private.ruptura_resumo(d,v));
end $$;
create or replace function rp_pixel_private.ruptura_vaga() returns trigger language plpgsql set search_path='' as $$
begin
  if new.mapa is distinct from (select (c.valor->>'mapa')::int from rp_pixel_private.cat_config c where c.chave='rupturas') then new.evento:=null; end if;
  return new;
end $$;
-- [/antes]
