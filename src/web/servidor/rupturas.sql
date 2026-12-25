-- RUPTURA ATIVA: o evento dos dinossauros (pedido do dono, 24/12/2026). Em horas marcadas uma ruptura abre na praça. Até 10 pessoas por
-- grupo esperam no acampamento; na hora, a passagem abre, vêm cinco hordas e, no fim, o T-Rex Rubro. Quem ajudou a derrubá-lo recebe o prêmio
-- de chefe, uma vez, e tem 3% de chance do Ovo de T-Rex (pets.json → trex → quedas: 1 em 33,3333).
-- Tudo o que vale é decidido aqui: quem entra, quando começa, a vida de cada bicho, a horda seguinte, a vitória, o prêmio e o ovo.
-- As regras vêm de rupturas.json por `node servidor/gerar-rupturas.cjs` e entram em cat_config 'rupturas'.
-- Aplique depois de saque-e-dungeon.sql. Rodar de novo não muda nada. Nenhuma conta, personagem ou item é alterado. Volta: desfazer-rupturas.sql.
-- Só desligar, sem desfazer:   update rp_pixel_private.cat_config set valor=valor||'{"horarios":[],"cada":0}' where chave='rupturas';
-- Mudar os horários (Brasília): update rp_pixel_private.cat_config set valor=valor||'{"horarios":[10,15,20]}' where chave='rupturas';
-- Banco de teste, uma a cada 30 minutos o dia todo: update rp_pixel_private.cat_config set valor=valor||'{"cada":30}' where chave='rupturas';
insert into rp_pixel_private.cat_config(chave,valor) values('rupturas',$cfg${"versao":1,"mapa":900,"fuso":"America/Sao_Paulo","horarios":[10,15,20],"cada":0,"acampamentoMin":10,"entradaMin":5,"duracaoMin":25,"maximo":10,"vagas":6,"nivelMin":30,"voltaSeg":20,"ajudaPct":1,"ritmoMs":[700,150,200],"porta":[32,24],"chegada":[[3,3],[60,16],[3,29],[60,42]],"bichos":{"d_raptor":{"vida":0.8,"dano":0.95},"d_dilo":{"vida":0.75,"dano":1},"d_trik":{"vida":1.7,"dano":1.25},"d_rex":{"vida":35,"dano":3.9,"xp":5,"ouro":5}},"quantos":[4,5,12],"vidaPorHeroi":0.6,"chefePorHeroi":0.9,"hordas":[{"andar":1,"bichos":[[25,"d_raptor",45,16],[26,"d_raptor",40,18],[27,"d_raptor",43,14],[28,"d_raptor",37,16],[29,"d_raptor",34,18],[30,"d_raptor",47,18],[31,"d_raptor",41,15],[32,"d_raptor",36,14],[33,"d_raptor",32,16],[34,"d_raptor",39,17],[35,"d_raptor",46,15],[36,"d_raptor",34,15]]},{"andar":1,"bichos":[[37,"d_dilo",22,16],[38,"d_raptor",17,18],[39,"d_raptor",19,14],[40,"d_dilo",13,16],[41,"d_raptor",25,18],[42,"d_raptor",10,15],[43,"d_dilo",15,17],[44,"d_raptor",21,18],[45,"d_raptor",12,18],[46,"d_dilo",8,16],[47,"d_raptor",24,14],[48,"d_dilo",18,16]]},{"andar":2,"bichos":[[50,"d_trik",17,29],[51,"d_raptor",22,31],[52,"d_raptor",20,27],[53,"d_trik",26,29],[54,"d_raptor",29,31],[55,"d_raptor",14,31],[56,"d_trik",24,28],[57,"d_raptor",30,27],[58,"d_raptor",19,30],[59,"d_trik",27,31],[60,"d_raptor",32,29],[61,"d_raptor",16,27]]},{"andar":2,"bichos":[[62,"d_trik",42,29],[63,"d_dilo",47,31],[64,"d_dilo",50,28],[65,"d_raptor",45,27],[66,"d_trik",53,30],[67,"d_raptor",40,31],[68,"d_dilo",55,28],[69,"d_raptor",44,30],[70,"d_trik",49,29],[71,"d_raptor",38,28],[72,"d_dilo",52,31],[73,"d_raptor",56,30]]},{"andar":3,"bichos":[[76,"d_raptor",43,42],[77,"d_trik",37,44],[78,"d_dilo",40,40],[79,"d_raptor",34,42],[80,"d_trik",46,44],[81,"d_dilo",31,40],[82,"d_raptor",28,42],[83,"d_dilo",36,41],[84,"d_trik",25,44],[85,"d_raptor",48,41],[86,"d_dilo",22,42],[87,"d_raptor",33,44]]}],"chefe":[75,"d_rex",27,42]}$cfg$::jsonb)
  on conflict(chave) do update set valor=excluded.valor||jsonb_build_object('cada',coalesce(cat_config.valor->'cada','0'));
-- [catalogo]
-- Criaturas do vale (as mesmas de catalogo.sql) e o que elas soltam. O nível do catálogo é só ficha: na ruptura vale o de cada herói.
insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
  ('d_dilo',30,352,64,false,704,880,32,25,'{"poison":40,"ice":-18,"blunt":-8}',false),
  ('d_raptor',30,352,64,false,704,880,32,25,'{"ice":-18,"nature":10}',false),
  ('d_rex',30,1162,214,true,15600,21840,37,29,'{"fire":20,"ice":-20,"blunt":-8}',false),
  ('d_trik',30,352,64,false,704,880,32,25,'{"pierce":14,"slash":8,"magic":-15,"ice":-10}',false)
  on conflict(id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;
insert into rp_pixel_private.cat_espolio(criatura,item,chance) values
  ('d_raptor','couro-de-lagarto',0.3),
  ('d_raptor','escama-rubra',0.04),
  ('d_dilo','couro-de-lagarto',0.3),
  ('d_dilo','escama-rubra',0.04),
  ('d_trik','rolo-de-couro',0.3)
  on conflict(criatura,item) do update set chance=excluded.chance;
-- Ovo de T-Rex: o item que vira o pet (igual a pets.json). `quedas` diz a chance: 1 em 33,3333 = 3%. `sangra`: chance, em %, de cada golpe sangrar.
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{pets,trex}',$cfg${"nome":"Filhote de T-Rex","item":"Ovo de T-Rex","rank":4,"voa":0,"passiva":"Mordida que sangra","ef":{"sangra":10},"quedas":[["d_rex",33.3333]]}$cfg$::jsonb) where chave='pets';
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
  select 'pet-trex','pet-trex',i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,4,i.grupo,i.loja,i.preco,40000,i.forja,i.forja_custo,i.mana,i.atributos from rp_pixel_private.cat_itens i where i.id='pet-gosma'
  on conflict(id) do update set raridade=excluded.raridade,venda=excluded.venda,nivel=excluded.nivel,classes=excluded.classes;
-- [/catalogo]
alter table rp_pixel_private.dungeons add column if not exists evento jsonb;
alter table rp_pixel_private.dungeon_visitas add column if not exists ajuda int not null default 0;
alter table rp_pixel_private.dungeon_visitas add column if not exists venceu boolean not null default false;

-- A abertura que está valendo ou a próxima. Uma abertura vale até o fim da luta (duracaoMin). Nulo: evento desligado.
create or replace function rp_pixel_private.ruptura_janela(t timestamptz) returns timestamptz language sql stable set search_path='' as $$
  select min(q.ini) from rp_pixel_private.cat_config c
    cross join lateral (select make_interval(mins=>(c.valor->>'duracaoMin')::int) dur,coalesce((c.valor->>'cada')::int,0)*60 cada,c.valor->>'fuso' fuso) p
    cross join lateral (
      select to_timestamp(ceil(extract(epoch from t-p.dur)/nullif(p.cada,0))*p.cada) ini where p.cada>0
      union all select (date_trunc('day',t at time zone p.fuso)+make_interval(days=>d,hours=>h.value::int)) at time zone p.fuso
        from jsonb_array_elements_text(c.valor->'horarios') h cross join generate_series(-1,1) d where p.cada<=0) q
    where c.chave='rupturas' and q.ini>=t-p.dur
$$;

-- Vida de cada bicho conforme quantos estão na ruptura, em %. Fica em olimpo_spawns.cooldown, que nos andares reservados não tem outro uso
-- (dungeon e quest guardam 86400 ali).
create or replace function rp_pixel_private.ruptura_fator(g jsonb,n int,chefe boolean) returns int language sql immutable set search_path='' as $$
  select round(100*(1+(g->>case when chefe then 'chefePorHeroi' else 'vidaPorHeroi' end)::numeric*(greatest(1,n)-1)))::int
$$;

-- Conta o tempo de uma ruptura: começa, chama a horda seguinte, o T-Rex e o fim. Vem em cada sincronização de quem está lá dentro, que já
-- espera a vez daquele andar (trava_mapas); por isso duas pessoas nunca chamam a mesma horda.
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

-- A passagem para o andar seguinte abre com a horda dele: o acampamento só na hora marcada, os outros quando as duas hordas do andar caem.
create or replace function rp_pixel_private.ruptura_passa(p_vaga int,p_andar int) returns boolean language sql stable set search_path='' as $$
  select coalesce((select (z.evento->>'h')::int>=2*p_andar+1 from rp_pixel_private.dungeons z where z.vaga=p_vaga and z.evento is not null),true)
$$;

-- O que o jogo mostra dentro da ruptura: horda, quantos estão nela, a vida dos bichos em %, a hora de começar e, no fim, se este herói venceu e já recebeu.
create or replace function rp_pixel_private.ruptura_resumo(d rp_pixel_private.dungeons,v rp_pixel_private.dungeon_visitas) returns jsonb language sql stable set search_path='' as $$
  select case when d.evento is null then '{}'::jsonb else jsonb_build_object('ev',jsonb_build_array((d.evento->>'h')::int,(d.evento->>'n')::int,
    rp_pixel_private.ruptura_fator(c.valor,(d.evento->>'n')::int,(d.evento->>'h')::int>jsonb_array_length(c.valor->'hordas')),round((d.evento->>'em')::numeric*1000),
    case when d.evento ? 'fim' then case when not v.venceu then 1 when v.bau then 3 else 2 end else 0 end)) end
  from rp_pixel_private.cat_config c where c.chave='rupturas'
$$;

-- Lugares ocupados: quem está lá dentro (ou saiu do ar há menos de 2 minutos) e quem caiu há menos de um minuto e meio e ainda pode voltar.
create or replace function rp_pixel_private.ruptura_lotacao(p_vaga int,p_corrida uuid,menos uuid,t timestamptz) returns int language sql stable set search_path='' as $$
  select count(*)::int from rp_pixel_private.dungeon_visitas w join rp_pixel_private.players pl on pl.user_id=w.user_id
    left join rp_pixel_private.combate cb on cb.user_id=w.user_id and cb.heroi=w.heroi
   where w.corrida=p_corrida and w.user_id<>menos and pl.updated_at>t-interval '2 minutes'
     and (floor(pl.y/2048)=21+p_vaga or (cb.estado->'morte'->>'em')::numeric>extract(epoch from t)-90)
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

-- [vaga]
-- Os 12 andares reservados servem à ruptura, às dungeons e às quests. Quando outra corrida ocupa um andar que foi de uma ruptura, o `evento`
-- antigo sai: sem isto a dungeon nasceria na horda em que a ruptura parou.
create or replace function rp_pixel_private.ruptura_vaga() returns trigger language plpgsql set search_path='' as $$
begin
  if new.mapa is distinct from (select (c.valor->>'mapa')::int from rp_pixel_private.cat_config c where c.chave='rupturas') then new.evento:=null; end if;
  return new;
end $$;
revoke all on function rp_pixel_private.ruptura_vaga() from public,anon,authenticated;
drop trigger if exists ruptura_vaga on rp_pixel_private.dungeons;
create trigger ruptura_vaga before insert or update on rp_pixel_private.dungeons for each row when (new.evento is not null) execute function rp_pixel_private.ruptura_vaga();
-- [/vaga]

-- O sangramento do T-Rex de estimação: chance própria, em todo golpe, com o dano que o golpe teria sem defesa nem resistência (dano verdadeiro).
-- Devolve 0 quando não sangra. Quem espalha o dano pelos segundos é sangrar_poe, a mesma do encantamento.
create or replace function rp_pixel_private.pet_sangra(f jsonb,m rp_pixel_private.cat_criaturas,aceito numeric) returns numeric language plpgsql volatile set search_path='' as $$
begin
  if coalesce(aceito,0)<=0 or m.id is null or not coalesce(f->'pet','{}') ? 'sangra' or random()*100>=(f->'pet'->>'sangra')::numeric then return 0; end if;
  m.def:=0;m.mdef:=0;m.resist:='{}';
  return aceito*rp_pixel_private.forca(f,m);
end $$;
revoke all on function rp_pixel_private.ruptura_janela(timestamptz),rp_pixel_private.ruptura_fator(jsonb,int,boolean),rp_pixel_private.ruptura_tica(int,timestamptz),rp_pixel_private.ruptura_passa(int,int),
  rp_pixel_private.ruptura_resumo(rp_pixel_private.dungeons,rp_pixel_private.dungeon_visitas),rp_pixel_private.ruptura_lotacao(int,uuid,uuid,timestamptz),rp_pixel_private.ruptura_command(uuid,text,int,jsonb),
  rp_pixel_private.pet_sangra(jsonb,rp_pixel_private.cat_criaturas,numeric) from public,anon,authenticated;

-- Ligações com o que já existe. Cada troca confere que o trecho aparece uma vez só. `rupturas.sql` no texto da função diz que ela já foi trocada.
do $migration$
declare src text; nome text; troca text[][]; k int; f regprocedure;
begin
  foreach nome in array array['jogo_command','world_command','premiar','dungeon_estado','dungeon_nivel','bicho_no_nivel'] loop
    select p.oid::regprocedure into strict f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    src:=pg_get_functiondef(f);
    if position('rupturas.sql' in src)>0 then continue; end if;
    troca:=case nome
-- [trocas]
     when 'jogo_command' then array[
      [$t$(select coalesce(jsonb_agg(v||jsonb_build_object('t',$t$,$t$(select coalesce(jsonb_agg(case when payload->'js' ? (v->>'id') then jsonb_strip_nulls(v-'{nick,outfit,class_id,level,team,cargo,guilda,pvp}'::text[]) else v end /* rupturas.sql: quem a tela já conhece vem sem nome e roupa */||jsonb_build_object('t',$t$],
      [$t$sangrou jsonb:='[]';
begin$t$,$t$sangrou jsonb:='[]'; rup boolean; ajudou int:=0; verd numeric; -- rupturas.sql
begin$t$],
      [$t$  elsif op in('join','leave','team','hit','respawn','dungeon') or $t$,$t$  elsif op in('join','leave','team','hit','respawn','dungeon') or op='ruptura' and payload->>'acao' is distinct from 'estado' or $t$],
      [$t$        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);
$t$,$t$        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);
        rup:=mob.i between 20000 and 21199 and mob.cooldown<86400;if rup then total:=round(total*mob.cooldown/100); end if; -- ruptura: a vida acompanha quantos estão nela
$t$],
      [$t$        if aceito>0 and random()*100<coalesce((f->>'sangra')::numeric,0) then
$t$,$t$        verd:=rp_pixel_private.pet_sangra(f,m,aceito);
        if verd>0 then st:=rp_pixel_private.sangrar_poe(st,mob.i::text,mob.generation::text,verd,agora);sangrou:=sangrou||jsonb_build_array(jsonb_build_array(mob.i,0,mob.generation)); end if;
        if aceito>0 and random()*100<coalesce((f->>'sangra')::numeric,0) then
$t$],
      [$t$        if golpe<=0 then continue; end if;
        if coalesce(mob.hp,mob.maxhp)>golpe then
$t$,$t$        if golpe<=0 then continue; end if;
        if rup and mob.i%100=75 then ajudou:=ajudou+least(golpe,coalesce(mob.hp,mob.maxhp)); end if;
        if coalesce(mob.hp,mob.maxhp)>golpe then
$t$],
      [$t$            where (pl.user_id=me or pl.user_id in (select$t$,$t$            where not(rup and mob.i%100=75) and (pl.user_id=me or rup or pl.user_id in (select$t$],
      [$t$select pl.user_id,pl.class_id,mob.i,mob.generation+1,cardinality(quem),t,$t$,$t$select pl.user_id,pl.class_id,mob.i,mob.generation+1,case when rup then 1 else cardinality(quem) end,t,$t$],
      [$t$    -- 2. Presença, posição e criaturas continuam na função original$t$,$t$    if ajudou>0 then update rp_pixel_private.dungeon_visitas w set ajuda=w.ajuda+ajudou from rp_pixel_private.dungeons z where z.vaga=floor(a.y/2048)::int-21 and w.corrida=z.corrida and w.user_id=me and w.heroi=ch; end if;
    if a.y>=43008 then perform rp_pixel_private.ruptura_tica(floor(a.y/2048)::int-21,t); end if;
    -- 2. Presença, posição e criaturas continuam na função original$t$],
      [$t$        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'eco',$t$,$t$        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*(1+coalesce((f->>'elite')::numeric,0)/100);
        if verd>0 then st:=rp_pixel_private.sangrar_poe(st,'eco',vivo->>'id',verd,agora);sangrou:=sangrou||'[["eco",0]]'::jsonb; end if;
        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'eco',$t$],
      [$t$        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'sala',$t$,$t$        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*(1+coalesce((f->>'elite')::numeric,0)/100);
        if verd>0 then st:=rp_pixel_private.sangrar_poe(st,'sala',payload->>'run',verd,agora);sangrou:=sangrou||'[["sala",0]]'::jsonb; end if;
        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'sala',$t$],
      [$t$  if op='dungeon' then
$t$,$t$  if op='ruptura' then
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
$t$]]
     when 'world_command' then array[
      [$t$     abs(hx*32+16-a.x)<1024 and abs(hy*32+16-a.y)<860$t$,$t$     abs(hx*32+16-a.x)<case when kind like 'd\_%' then 2048 else 1024 end /* rupturas.sql: no vale, o andar inteiro */ and abs(hy*32+16-a.y)<860$t$],
      [$t$           and (q.andar is null or not exists(select from rp_pixel_private.olimpo_spawns s where$t$,$t$           and (q.andar is null or rp_pixel_private.ruptura_passa(floor(a.y/2048)::int-21,q.andar) /* rupturas.sql */ and not exists(select from rp_pixel_private.olimpo_spawns s where$t$],
      [$t$   if floor(a.y/2048)<>floor(b.y/2048) or rp_pixel_private.olimpo_safe(a.x,a.y)$t$,$t$   if floor(a.y/2048)<>floor(b.y/2048) or a.y>=43008 /* andares reservados: sem PvP */ or rp_pixel_private.olimpo_safe(a.x,a.y)$t$]]
     when 'premiar' then array[
      [$t$  if modo='caca' and nivel_eco is not null then m:=$t$,$t$  if (modo='caca' or criatura='d_rex') /* rupturas.sql */ and nivel_eco is not null then m:=$t$]]
     when 'dungeon_estado' then array[
      [$t$return jsonb_build_object('dg',jsonb_build_object('nv',$t$,$t$return jsonb_build_object('dg',rp_pixel_private.ruptura_resumo(d,v) /* rupturas.sql */||jsonb_build_object('nv',$t$]]
     when 'dungeon_nivel' then array[
      [$t$  select w.nivel+(c.valor->'degraus'->>case when p_i%100=75 then 4 else (p_i%100)/25 end)::int
$t$,$t$  select w.nivel+case when d.evento is null then (c.valor->'degraus'->>case when p_i%100=75 then 4 else (p_i%100)/25 end)::int else 0 end -- rupturas.sql: no nível do herói
$t$],
      [$t$ and d.mapa<100$t$,$t$ and (d.mapa<100 or d.evento is not null)$t$]]
     when 'bicho_no_nivel' then array[
      [$t$  return m;
$t$,$t$  if m.id like 'd\_%' then -- rupturas.sql: cada bicho do vale em múltiplos do monstro comum do nível
    select round(m.vida*q.v),round(m.xp*q.x),round(m.ouro*q.o) into m.vida,m.xp,m.ouro from (values('d_dilo',0.75,1,1),('d_raptor',0.8,1,1),('d_rex',39.2,5,5),('d_trik',1.7,1,1)) q(id,v,x,o) where q.id=m.id;
  end if;
  return m;
$t$]]
-- [/trocas]
    end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'rupturas: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
