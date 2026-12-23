-- Dungeons: entradas que abrem em lugares sorteados das hunts e levam a um andar só do jogador (ou da party dele).
-- Lá dentro todo monstro é elite: andar 1 Branco, 2 Azul, 3 Vermelho e, no fundo, um Premier. O saque é melhor e há um baú.
-- As regras (tempo, criaturas, lugares) estão em dungeon.json, a mesma cópia que o jogo usa; aqui entram em cat_config 'dungeons'
-- (npm run catalogo). Aplique depois de visao-lateral-hunts.sql e com o catalogo.sql novo.
--  1. tabelas dungeons (12 andares reservados, 21 a 32) e dungeon_visitas (uma ida por entrada);
--  2. o mundo passa a ter 33 andares (y até 67584) e as passagens entre os andares da dungeon, que só descem com o andar limpo;
--  3. elite_grade: grau fixo pelas vagas da dungeon (20000 a 21199); quem morre lá não renasce;
--  4. premiar: na dungeon, saque e XP ×1,5 e raridade sorteada com o dobro da chance; o bônus de PvP não vale lá;
--  5. operação 'dungeon' em rp_jogo: entrar, sair, bau. O servidor confere lugar, hora, vaga e se o Premier caiu.
-- Nenhuma conta, personagem ou item é alterado. Rodar de novo não muda nada. Para fechar todas as entradas sem desfazer:
-- update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{chance}','0') where chave='dungeons'.
create table if not exists rp_pixel_private.dungeons(
  vaga int primary key check(vaga between 0 and 11), corrida uuid not null, mapa int not null, janela bigint not null,
  dono uuid not null, party uuid, saida_x int not null, saida_y int not null, aberta timestamptz not null, fecha timestamptz not null);
create table if not exists rp_pixel_private.dungeon_visitas(
  user_id uuid not null references auth.users(id) on delete cascade, heroi text not null, mapa int not null, janela bigint not null,
  corrida uuid not null, bau boolean not null default false, em timestamptz not null default now(), primary key(user_id,heroi,mapa,janela));
create index if not exists dungeon_visitas_corrida on rp_pixel_private.dungeon_visitas(corrida);
alter table rp_pixel_private.dungeons enable row level security;
alter table rp_pixel_private.dungeon_visitas enable row level security;
revoke all on rp_pixel_private.dungeons,rp_pixel_private.dungeon_visitas from public,anon,authenticated,service_role;

-- Dados do jogo (os mesmos de catalogo.sql, gerado por npm run catalogo; servidor/teste/dungeon.cjs confere que são iguais).
insert into rp_pixel_private.cat_config(chave,valor) values('dungeons',$cfg${"versao":1,"janelaMin":30,"abertaMin":20,"chance":80,"duracaoMin":30,"vagas":12,"area":21,"indice":20000,"linhas":[1,14,27,40],"lugares":[[0,12,2],[1,18,4],[2,24,1],[3,31,5],[4,37,3],[5,44,1],[6,50,4],[7,57,2],[25,51,15],[26,45,17],[27,39,14],[28,32,18],[29,26,16],[30,19,14],[31,13,17],[32,6,15],[50,12,28],[51,18,30],[52,24,27],[53,31,31],[54,37,29],[55,44,27],[56,50,30],[57,57,28],[75,21,42],[76,33,41],[77,29,43],[78,12,41]],"mapas":{"2":{"tema":"altheon","nome":"Relicário Partido","nivel":38,"especies":[["w_eye","w_centaur_labirinto"],["w_centaur_labirinto","w_cyclops_labirinto"],["w_cyclops_labirinto","w_minotaur_labirinto"],["w_minotaur_labirinto"]],"premier":"w_asterio","vaos":[[10,33,53],[10,30,49]]},"4":{"tema":"nerethis","nome":"Poço dos Afogados","nivel":70,"party":true,"especies":[["w_skeleton","w_skull"],["w_skull","w_watcher"],["w_watcher","w_witch"],["w_witch"]],"premier":"w_golem","vaos":[[10,30,52],[11,31,50]]},"6":{"tema":"vorgath","nome":"Forja do Abismo","nivel":180,"party":true,"especies":[["inf_condenado","inf_diabrete"],["inf_cranio","inf_condenado"],["inf_olho","inf_ardente"],["inf_ardente"]],"premier":"inf_anciao","vaos":[[10,37,52],[10,33,53]]},"11":{"tema":"cursed","nome":"Catacumbas de Morvane","nivel":15,"especies":[["w_skeleton_cripta","w_rat_gigante"],["w_skull_cripta","w_skeleton_cripta"],["w_skeleton_cripta","w_skull_cripta"],["w_skeleton_cripta"]],"premier":"w_rider_cripta","vaos":[[10,28,53],[10,43,54]]},"12":{"tema":"bosque","nome":"Raízes Profundas","nivel":25,"especies":[["kob","liz"],["w_slime_azul","kob"],["w_mimic","w_slime_azul"],["w_mimic"]],"premier":"w_minotaur_templo","vaos":[[10,33,53],[10,30,53]]}}}$cfg$::jsonb)
  on conflict(chave) do update set valor=excluded.valor;
insert into rp_pixel_private.cat_areas(id,chave,nivel,caca,xp,ouro) values (21,'dg0',1,false,1,1.6),(22,'dg1',1,false,1,1.6),(23,'dg2',1,false,1,1.6),(24,'dg3',1,false,1,1.6),(25,'dg4',1,false,1,1.6),(26,'dg5',1,false,1,1.6),(27,'dg6',1,false,1,1.6),(28,'dg7',1,false,1,1.6),(29,'dg8',1,false,1,1.6),(30,'dg9',1,false,1,1.6),(31,'dg10',1,false,1,1.6),(32,'dg11',1,false,1,1.6)
  on conflict(id) do update set chave=excluded.chave,nivel=excluded.nivel,caca=excluded.caca,xp=excluded.xp,ouro=excluded.ouro;
insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
  ('w_rider_cripta',16,198,36,false,394,493,19,15,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',false),
  ('w_skeleton_cripta',10,132,24,false,277,346,14,11,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',false),
  ('w_skull_cripta',12,154,28,false,314,393,16,12,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',false)
  on conflict(id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;
insert into rp_pixel_private.cat_espolio(criatura,item,chance) values
  ('w_skeleton_cripta','osso-de-nerethis',0.3),
  ('w_skeleton_cripta','barra-de-prata',0.04),
  ('w_skull_cripta','cranio-de-nerethis',0.3),
  ('w_skull_cripta','barra-de-prata',0.04),
  ('w_rider_cripta','osso-de-nerethis',0.3),
  ('w_rider_cripta','barra-de-prata',0.04)
  on conflict(criatura,item) do update set chance=excluded.chance;

-- Entrada do mapa neste período: lugar e hora saem de um sorteio fixo pelo número do período, igual para todos.
create or replace function rp_pixel_private.dungeon_entrada(p_mapa int,t timestamptz)
returns table(janela bigint,faixa int,coluna int,abre timestamptz,fecha timestamptz) language sql stable set search_path='' as $$
  with g as (select valor v from rp_pixel_private.cat_config where chave='dungeons'),
   m as (select v->'mapas'->p_mapa::text z,(v->>'janelaMin')::int*60 jan,(v->>'abertaMin')::int*60 dura,(v->>'chance')::int chance from g),
   j as (select m.*,floor(extract(epoch from t)/jan)::bigint n from m where z is not null),
   h as (select j.*,(pg_catalog.hashtextextended(p_mapa::text||'/'||n::text,51807)&2147483647)::bigint r from j)
  select n,1+(r%2)::int,(z->'vaos'->(r%2)::int->>((r/2)%jsonb_array_length(z->'vaos'->(r%2)::int))::int)::int,
    to_timestamp(n*jan+(r/128)%(jan-dura+1)),to_timestamp(n*jan+(r/128)%(jan-dura+1)+dura)
  from h where (r/16)%100<chance
$$;

-- Repovoa o andar reservado. A geração sai do relógio: um pacote atrasado da corrida anterior não acerta ninguém.
create or replace function rp_pixel_private.dungeon_povoar(p_vaga int,p_mapa int,t timestamptz) returns int language plpgsql set search_path='' as $$
declare g jsonb; z jsonb; n int;
begin
  select valor into strict g from rp_pixel_private.cat_config where chave='dungeons';
  z:=g->'mapas'->p_mapa::text;
  delete from rp_pixel_private.olimpo_spawns where i between 20000+p_vaga*100 and 20099+p_vaga*100;
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown,generation)
  select 20000+p_vaga*100+l.i,c.id,l.x,(21+p_vaga)*64+l.y,c.unidades,86400,floor(extract(epoch from t)/10)::int
    from (select (e->>0)::int i,(e->>1)::int x,(e->>2)::int y from jsonb_array_elements(g->'lugares') e) l
    join rp_pixel_private.cat_criaturas c on c.id=case when l.i=75 then z->>'premier'
      else z->'especies'->(l.i/25)->>((l.i%25)%jsonb_array_length(z->'especies'->(l.i/25))) end;
  get diagnostics n=row_count;
  if n<>jsonb_array_length(g->'lugares') then raise exception 'dungeon_povoar: criatura fora do catálogo no mapa %',p_mapa; end if;
  return n;
end $$;

-- O que o jogo mostra a cada sincronização: a entrada aberta neste mapa ou a corrida em que o herói está.
create or replace function rp_pixel_private.dungeon_estado(me uuid,ch text,area int,t timestamptz) returns jsonb language plpgsql stable set search_path='' as $$
declare d rp_pixel_private.dungeons%rowtype; v rp_pixel_private.dungeon_visitas%rowtype; e record;
begin
  if area>=21 then
    select * into d from rp_pixel_private.dungeons q where q.vaga=area-21 and q.fecha>t;
    if d.vaga is not null then select * into v from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.corrida=d.corrida; end if;
    if v.user_id is null then return '{"dg":{"fora":true}}'; end if;
    -- vivos: elites que restam em cada andar. O jogo só recebe os monstros perto do herói; assim a conta vale para quem está longe.
    return jsonb_build_object('dg',jsonb_build_object('v',d.vaga,'mapa',d.mapa,'fim',round(extract(epoch from d.fecha)*1000),'bau',v.bau,
      'vivos',(select jsonb_build_array(count(*) filter(where n=0),count(*) filter(where n=1),count(*) filter(where n=2),count(*) filter(where n=3))
        from (select (s.i%100)/25 n from rp_pixel_private.olimpo_spawns s where s.i between 20000+d.vaga*100 and 20099+d.vaga*100 and (s.wakes is null or s.wakes<=t)) q),
      'premier',exists(select from rp_pixel_private.olimpo_spawns s where s.i=20075+d.vaga*100 and (s.wakes is null or s.wakes<=t))));
  end if;
  select * into e from rp_pixel_private.dungeon_entrada(area,t);
  if e.janela is null or t<e.abre or t>=e.fecha then return '{}'; end if;
  return jsonb_build_object('dg',jsonb_build_object('j',e.janela,'f',e.faixa,'x',e.coluna,'fim',round(extract(epoch from e.fecha)*1000),
    'foi',exists(select from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.mapa=area and w.janela=e.janela)
      and not exists(select from rp_pixel_private.dungeons q join rp_pixel_private.dungeon_visitas w using(corrida) where w.user_id=me and w.heroi=ch and q.mapa=area and q.janela=e.janela and q.fecha>t)));
end $$;

create or replace function rp_pixel_private.dungeon_command(me uuid,ch text,payload jsonb) returns jsonb language plpgsql set search_path='' as $$
declare t timestamptz:=clock_timestamp(); a rp_pixel_private.players%rowtype; d rp_pixel_private.dungeons%rowtype; e record; g jsonb; area int; grupo uuid; n int; premier int;
begin
  select * into a from rp_pixel_private.players where user_id=me for update;
  if a.user_id is null or not a.joined_world or a.hp<=0 or a.updated_at<t-interval '15 seconds' then return '{"erro":"offline"}'; end if;
  select valor into g from rp_pixel_private.cat_config where chave='dungeons';
  area:=floor(a.y/2048);
  if payload->>'acao'='entrar' then
    select * into e from rp_pixel_private.dungeon_entrada(area,t);
    if e.janela is null or t<e.abre or t>=e.fecha then return '{"erro":"fechada"}'; end if;
    if abs(a.x-(e.coluna*32+16))>144 or abs(a.y-((area*64+case e.faixa when 1 then 8 else 32 end)*32+16))>192 then return '{"erro":"longe"}'; end if;
    select m.party_id into grupo from rp_pixel_private.party_members m where m.user_id=me;
    -- Corrida desta entrada que já é minha, ou da minha party: volta para ela.
    select q.* into d from rp_pixel_private.dungeons q where q.mapa=area and q.janela=e.janela and q.fecha>t
      and (exists(select from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.corrida=q.corrida) or grupo is not null and q.party=grupo)
      order by (q.dono=me) desc,q.aberta limit 1;
    if d.vaga is null then
      if exists(select from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.mapa=area and w.janela=e.janela) then return '{"erro":"ja_foi"}'; end if;
      -- Andar livre: nunca usado ou vencido primeiro; depois, um que ficou vazio por mais de dois minutos.
      select s into n from generate_series(0,least(12,(g->>'vagas')::int)-1) s left join rp_pixel_private.dungeons q on q.vaga=s
        where q.vaga is null or q.fecha<=t or (q.aberta<t-interval '2 minutes' and not exists(select from rp_pixel_private.players pl where floor(pl.y/2048)=21+s and pl.updated_at>t-interval '2 minutes'))
        order by (q.vaga is null or q.fecha<=t) desc,q.fecha nulls first,s limit 1;
      if n is null then return '{"erro":"cheias"}'; end if;
      insert into rp_pixel_private.dungeons(vaga,corrida,mapa,janela,dono,party,saida_x,saida_y,aberta,fecha)
        values(n,gen_random_uuid(),area,e.janela,me,grupo,e.coluna*32+16,(area*64+case e.faixa when 1 then 10 else 34 end)*32+16,t,t+make_interval(mins=>(g->>'duracaoMin')::int))
        on conflict(vaga) do update set corrida=excluded.corrida,mapa=excluded.mapa,janela=excluded.janela,dono=excluded.dono,party=excluded.party,
          saida_x=excluded.saida_x,saida_y=excluded.saida_y,aberta=excluded.aberta,fecha=excluded.fecha returning * into d;
      perform rp_pixel_private.dungeon_povoar(n,area,t);
      delete from rp_pixel_private.dungeon_visitas w where w.em<t-interval '2 days';
    end if;
    insert into rp_pixel_private.dungeon_visitas(user_id,heroi,mapa,janela,corrida) values(me,ch,area,e.janela,d.corrida) on conflict do nothing;
    update rp_pixel_private.players set x=112,y=(21+d.vaga)*2048+112,moving=false,updated_at=t,imune_ate=t+interval '5 seconds' where user_id=me;
    return jsonb_build_object('ok',true,'dungeon',jsonb_build_object('v',d.vaga,'mapa',d.mapa,'x',112,'y',(21+d.vaga)*2048+112,'fim',round(extract(epoch from d.fecha)*1000)));
  end if;
  if area<21 then return '{"erro":"fora"}'; end if;
  select q.* into d from rp_pixel_private.dungeons q where q.vaga=area-21
    and exists(select from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.corrida=q.corrida);
  if payload->>'acao'='sair' then
    -- A corrida acabou ou o andar já é de outro: volta para casa.
    update rp_pixel_private.players set x=coalesce(d.saida_x,1040),y=coalesce(d.saida_y,784),moving=false,updated_at=t,imune_ate=t+interval '5 seconds' where user_id=me returning * into a;
    return jsonb_build_object('ok',true,'x',a.x,'y',a.y);
  elsif payload->>'acao'='bau' then
    if d.vaga is null then return '{"erro":"fora"}'; end if;
    -- O baú fica no covil (quarto andar): só abre para quem chegou até ele.
    if abs(a.x-348)>160 or abs(mod(a.y::numeric,2048)-1344)>160 then return '{"erro":"longe_bau"}'; end if;
    premier:=20075+d.vaga*100;
    if not exists(select from rp_pixel_private.olimpo_spawns s where s.i=premier and s.wakes>t) then return '{"erro":"premier"}'; end if;
    update rp_pixel_private.dungeon_visitas w set bau=true where w.user_id=me and w.heroi=ch and w.corrida=d.corrida and not w.bau;
    if not found then return '{"erro":"vazio"}'; end if;
    return jsonb_build_object('ok',true,'pagar',(select c.nivel from rp_pixel_private.olimpo_spawns s join rp_pixel_private.cat_criaturas c on c.id=s.kind where s.i=premier),'mapa',d.mapa);
  end if;
  raise exception 'invalid_operation';
end $$;

-- Baú do Premier: uma peça da classe (Raro 50%, Épico 32%, Lendário 15%, Mítico 3%), ouro e, conforme o nível, uma jóia ou três ferros rituais.
create or replace function rp_pixel_private.dungeon_bau(inout c jsonb,ch text,f jsonb,p_nivel int,p_mapa int,out premio jsonb) language plpgsql set search_path='' as $$
declare lv int:=(c->>'level')::int; espaco int:=(f->>'espacos')::int; ouro int:=round((60+p_nivel*14)*(.85+random()*.3)); cfg jsonb; grupo text[]; r numeric:=random(); limite int:=least(lv+3,p_nivel+15);
  itens jsonb:='[]'; perdidos jsonb:='[]'; ids text[]:='{}'; achado text; q text;
begin
  select t.id into achado from rp_pixel_private.cat_itens t
    where t.kit and t.base=t.id and t.fonte is null and t.slot is not null and t.slot<>'bag' and not t.premium and t.nivel<=limite
      and (t.classes is null or ch=any(t.classes)) and t.raridade<=case when r<.03 then 5 when r<.18 then 4 when r<.5 then 3 else 2 end
    order by t.raridade desc,(t.nivel>=limite-30) desc,random() limit 1;
  if achado is not null then ids:=ids||achado; end if;
  if p_nivel>=35 then
    select valor into cfg from rp_pixel_private.cat_config where chave='joias';r:=random();
    grupo:=array(select jsonb_array_elements_text(coalesce(cfg->'regioes'->(cfg->'areas'->>(select z.chave from rp_pixel_private.cat_areas z where z.id=p_mapa)),'[]')))
      ||case when r>=.04 and (cfg->>'universalAte')::int>=2 or r>=.25 then array(select jsonb_array_elements_text(cfg->'universal')) else '{}'::text[] end;
    if cardinality(grupo)>0 then ids:=ids||('joia-'||grupo[1+floor(random()*cardinality(grupo))::int]||'-'||case when r<.04 then 3 when r<.25 then 2 else 1 end); end if;
  else ids:=ids||array['ferro-ritual','ferro-ritual','ferro-ritual']; end if;
  foreach q in array ids loop
    if rp_pixel_private.cheia(c->'bag',q,espaco+3) then perdidos:=perdidos||to_jsonb(q);
    elsif q like 'joia-%' then c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(q));itens:=itens||to_jsonb(q);
    else c:=rp_pixel_private.guardar(c,q);itens:=itens||to_jsonb(q); end if;
  end loop;
  c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+ouro));
  premio:=jsonb_build_object('modo','bau','xp',0,'raw',0,'ouro',ouro,'niveis',0,'itens',itens,'perdidos',perdidos,'troca',0,'serie',0,'partes',1);
end $$;

create or replace function rp_pixel_private.elite_grade(spawn_id int, gen int)
returns integer language sql stable strict set search_path='' as $$
  select case when spawn_id between 20000 and 21199 then case when spawn_id%100=75 then 4 else least(3,1+(spawn_id%100)/25) end
    when exists(select 1 from rp_pixel_private.olimpo_spawns v join rp_pixel_private.cat_criaturas c on c.id=v.kind where v.i=spawn_id and c.nivel<10) then 0
    when n<20 then 4 when n<100 then 3 when n<300 then 2 when n<800 then 1 else 0 end
  from (select (pg_catalog.hashtextextended(spawn_id::text||'/'||gen::text,74297)&2147483647)%10000 n) s
$$;
revoke all on function rp_pixel_private.elite_grade(int,int),rp_pixel_private.dungeon_entrada(int,timestamptz),rp_pixel_private.dungeon_povoar(int,int,timestamptz),
  rp_pixel_private.dungeon_estado(uuid,text,int,timestamptz),rp_pixel_private.dungeon_command(uuid,text,jsonb),rp_pixel_private.dungeon_bau(jsonb,text,jsonb,int,int) from public,anon,authenticated;

do $migration$
declare src text; nome text;
  troca text[][]; k int;
begin
  -- Mundo com 33 andares. A regra nova aceita tudo o que a antiga aceitava.
  if not exists(select from pg_constraint where conrelid='rp_pixel_private.players'::regclass and conname='players_y_check' and pg_get_constraintdef(oid) like '%67584%') then
    alter table rp_pixel_private.players drop constraint players_y_check;
    alter table rp_pixel_private.players add constraint players_y_check check((y>=0 and (y<3360 or y>=4480 and y<6016 or y>=7040 and y<8576 or y>=9600 and y<11136)) or (y>=0 and y<67584 and mod(floor(y)::int,2048)<1536));
  end if;

  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('67584' in src)=0 then
    troca:=array[
     ['yy<43008','yy<67584'],
     ['         where abs(a.x-d.fx)<=160 and abs(a.y-d.fy)<=160 and abs(xx-d.tx)<=48 and abs(yy-d.ty)<=48)',
      '         where abs(a.x-d.fx)<=160 and abs(a.y-d.fy)<=160 and abs(xx-d.tx)<=48 and abs(yy-d.ty)<=48) or
       -- Dungeon: passagem entre os andares (posição dentro do andar reservado). Só desce com o andar limpo.
       (a.y>=43008 and floor(yy/2048)=floor(a.y/2048) and exists(select 1 from (values (2032,112,1936,528,0),(2032,528,1936,112,null),(16,528,112,944,1),(16,944,112,528,null),(2032,944,1936,1360,2),(2032,1360,1936,944,null)) as q(fx,fy,tx,ty,andar)
         where abs(a.x-q.fx)<=160 and abs(a.y-floor(a.y/2048)*2048-q.fy)<=160 and abs(xx-q.tx)<=48 and abs(yy-floor(yy/2048)*2048-q.ty)<=48
           and (q.andar is null or not exists(select from rp_pixel_private.olimpo_spawns s where s.i between 20000+(floor(a.y/2048)::int-21)*100+q.andar*25 and 20024+(floor(a.y/2048)::int-21)*100+q.andar*25 and (s.wakes is null or s.wakes<=t)))))']];
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1)<>2 then raise exception 'dungeon: trecho % de world_command mudou',k; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end if;

  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('dungeon' in src)=0 then
    troca:=array[
     ['if op in(''join'',''sync'',''leave'',''team'',''hit'',''respawn'') then perform','if op in(''join'',''sync'',''leave'',''team'',''hit'',''respawn'',''dungeon'') then perform'],
     ['wakes=t+make_interval(secs=>30)','wakes=t+make_interval(secs=>case when s.i between 20000 and 21199 then 86400 else 30 end)'],
     ['''rev'',conta.rev,''creditos'',recebidos);','''rev'',conta.rev,''creditos'',recebidos)||rp_pixel_private.dungeon_estado(me,ch,area,t);'],
     ['  if op=''sala'' then','  if op=''dungeon'' then
    res:=rp_pixel_private.dungeon_command(me,ch,payload);
    if res ? ''pagar'' then
      select p.c,p.premio into c,premio from rp_pixel_private.dungeon_bau(c,ch,f,(res->>''pagar'')::int,(res->>''mapa'')::int) p;
      perform rp_pixel_private.anotar(me,ch,''dungeon_bau'',(c0->>''gold'')::bigint,(c->>''gold'')::bigint,premio);
      insert into rp_pixel_private.star_wallets(owner_id,hero,dust,revision) values(me,ch,20,1)
        on conflict(owner_id,hero) do update set dust=star_wallets.dust+20,revision=star_wallets.revision+1 returning * into carteira;
      update rp_pixel_private.world_accounts set data=jsonb_set(data,array[''characters'',ch],c),rev=rev+1,saved_at=t where user_id=me returning * into conta;
      res:=(res-''pagar'')||jsonb_build_object(''bau'',premio,''rev'',conta.rev,''heroi'',conta.data->''characters''->ch,''stellar'',jsonb_build_object(''dust'',carteira.dust,''marks'',coalesce(carteira.marks,''{}''),''tag'',carteira.active_tag,
        ''start'',coalesce(floor(extract(epoch from carteira.activated)*1000),0),''now'',floor(extract(epoch from t)*1000),''revision'',carteira.revision,''earned'',20));
    end if;
    return res;
  end if;

  if op=''sala'' then']];
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1)<>2 then raise exception 'dungeon: trecho % de jogo_command mudou',k; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end if;

  select pg_get_functiondef(p.oid) into strict src from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname='premiar';
  if position('dungeon' in src)=0 then
    troca:=array[
     ['  bonus:=coalesce(risco,false) and modo<>''sala'';
  taxa:=case when bonus then 1.5 else 1 end;','  bonus:=coalesce(risco,false) and modo<>''sala'' and area<21;
  taxa:=case when bonus or modo=''caca'' and area>=21 then 1.5 else 1 end; -- dungeon (andares 21 em diante): saque melhor'],
     ['      sorte:=random();
      select t.id into achado','      sorte:=random()*case when modo=''caca'' and area>=21 then .5 else 1 end;
      select t.id into achado']];
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1)<>2 then raise exception 'dungeon: trecho % de premiar mudou',k; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end if;
end $migration$;
