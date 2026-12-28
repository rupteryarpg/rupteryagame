-- Quests por nível. O jogo mostra a lista, as falas e o mapa; o servidor decide quem pode aceitar, conta os abates, abre a ruptura
-- (um andar só do jogador, ou da party dele, nos mesmos andares reservados da dungeon) e confere o resgate e o chefe.
-- As regras (nível, passos, bichos) vêm de quests.json por `node servidor/gerar-quests.cjs` e entram em cat_config 'quests'.
-- Recompensa: não é daqui. Quem entrega o prêmio de cada quest é premios.sql, que roda depois deste arquivo.
-- Aplique depois de dungeon.sql e de fila-por-andar.sql. Rodar de novo não muda nada. Nenhuma conta, personagem ou item é alterado.
-- Para voltar atrás: desfazer-quests.sql. Para fechar uma quest sem desfazer:
-- update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{lista,q005,pronta}','false') where chave='quests';
create table if not exists rp_pixel_private.quests(
  user_id uuid not null references auth.users(id) on delete cascade, heroi text not null, quest text not null,
  passo int not null default 0, conta jsonb not null default '{}', aceita timestamptz not null default now(), feita timestamptz,
  primary key(user_id,heroi,quest));
alter table rp_pixel_private.quests enable row level security;
revoke all on rp_pixel_private.quests from public,anon,authenticated,service_role;
alter table rp_pixel_private.dungeons add column if not exists solto boolean not null default false;

insert into rp_pixel_private.cat_config(chave,valor) values('quests',$cfg${"versao":1,"maximo":5,"npc":[37,21],"lista":{"q001":{"nivel":1,"pronta":true,"passos":[{"t":"cacar","alvos":[["w_rat",8]]},{"t":"falar"}]},"q005":{"nivel":5,"pronta":true,"passos":[{"t":"cacar","alvos":[["w_rat_gigante",6]]},{"t":"ruptura","mapa":101,"preso":true,"chefe":"q_olho"},{"t":"falar"}]},"q010":{"nivel":10,"pronta":true,"passos":[{"t":"juntar","item":"gosma-de-ossyr","n":5},{"t":"ruptura","mapa":102,"preso":true,"chefe":"q_gosma"},{"t":"falar"}]},"q015":{"nivel":15,"pronta":true,"passos":[{"t":"cacar","alvos":[["liz",8]]},{"t":"juntar","item":"couro-de-lagarto","n":3},{"t":"ruptura","mapa":103,"preso":true,"chefe":"q_tirano"},{"t":"falar"}]},"q020":{"nivel":20,"pronta":true,"passos":[{"t":"cacar","alvos":[["w_cyclops_patio",8],["w_minotaur_patio",8]]},{"t":"ruptura","mapa":104,"preso":true,"chefe":"q_colosso"},{"t":"falar"}]},"q025":{"nivel":25,"pronta":true,"passos":[{"t":"juntar","item":"chifre-de-satiro","n":6},{"t":"ruptura","mapa":105,"preso":true,"chefe":"q_maestro"},{"t":"falar"}]},"q030":{"nivel":30,"pronta":true,"passos":[{"t":"cacar","alvos":[["w_centaur_labirinto",10],["w_minotaur_labirinto",10]]},{"t":"dungeon","dungeon":2,"premier":"cp_sineiro"},{"t":"falar"}]},"q035":{"nivel":35,"pronta":true,"passos":[{"t":"juntar","item":"rolo-de-couro","n":6},{"t":"ruptura","mapa":106,"preso":true,"chefe":"q_campeao"},{"t":"falar"}]},"q040":{"nivel":40,"pronta":true,"passos":[{"t":"juntar","item":"osso-de-nerethis","n":5},{"t":"dungeon","dungeon":4,"premier":"ea_mordran"},{"t":"ruptura","mapa":107,"preso":true,"chefe":"q_leviata"},{"t":"falar"}]},"q045":{"nivel":45,"pronta":true,"passos":[{"t":"juntar","item":"cranio-de-nerethis","n":6},{"t":"ruptura","mapa":108,"preso":true,"chefe":"q_fera"},{"t":"falar"}]},"q050":{"nivel":50,"pronta":true,"party":true,"passos":[{"t":"juntar","item":"seda-da-penumbra","n":6},{"t":"chefe","chefe":"w_gryphon"},{"t":"falar"}]},"q055":{"nivel":55,"pronta":false,"passos":[{"t":"cacar","alvos":[["w_witch",20]]},{"t":"chefe","chefe":"w_rider"},{"t":"falar"}]},"q060":{"nivel":60,"pronta":false,"passos":[{"t":"cacar","alvos":[["w_golem",20]]},{"t":"chefe","chefe":"w_minotaur"},{"t":"falar"}]},"q065":{"nivel":65,"pronta":false,"passos":[{"t":"cacar","alvos":[["w_golem",25]]},{"t":"chefe","chefe":"w_medusa"},{"t":"falar"}]},"q070":{"nivel":70,"pronta":false,"passos":[{"t":"cacar","alvos":[["w_satyr2",25]]},{"t":"ruptura","preso":true},{"t":"falar"}]},"q075":{"nivel":75,"pronta":false,"passos":[{"t":"cacar","alvos":[["w_satyr2",25]]},{"t":"chefe","chefe":"w_dragon"},{"t":"falar"}]},"q080":{"nivel":80,"pronta":false,"passos":[{"t":"cacar","alvos":[["w_centaur",25]]},{"t":"chefe","chefe":"w_demon"},{"t":"falar"}]},"q090":{"nivel":90,"pronta":false,"passos":[{"t":"cacar","alvos":[["w_gargoyle",30]]},{"t":"ruptura","preso":true},{"t":"falar"}]},"q100":{"nivel":100,"pronta":false,"passos":[{"t":"cacar","alvos":[["w_satyr_ventos",30]]},{"t":"ruptura","preso":true},{"t":"falar"}]},"q110":{"nivel":110,"pronta":false,"passos":[{"t":"cacar","alvos":[["w_gorgon1",30]]},{"t":"ruptura","preso":true},{"t":"falar"}]},"q120":{"nivel":120,"pronta":false,"passos":[{"t":"cacar","alvos":[["w_gargoyle_solar",30]]},{"t":"ruptura","preso":true},{"t":"falar"}]},"q130":{"nivel":130,"pronta":false,"passos":[{"t":"cacar","alvos":[["inf_condenado",30]]},{"t":"ruptura","preso":true},{"t":"falar"}]},"q145":{"nivel":145,"pronta":false,"passos":[{"t":"cacar","alvos":[["inf_diabrete",35]]},{"t":"ruptura","preso":true},{"t":"falar"}]},"q160":{"nivel":160,"pronta":false,"passos":[{"t":"cacar","alvos":[["inf_olho",35]]},{"t":"ruptura","preso":true},{"t":"falar"}]},"q180":{"nivel":180,"pronta":false,"passos":[{"t":"cacar","alvos":[["inf_anciao",35]]},{"t":"ruptura","preso":true},{"t":"falar"}]},"q200":{"nivel":200,"pronta":false,"party":true,"passos":[{"t":"ruptura"},{"t":"falar"}]}},"mapas":{"101":{"quest":"q005","min":20,"preso":[50,28,2],"monstros":[[0,"w_rat_fenda",14,2],[1,"w_rat_fenda",20,4],[2,"w_rat_fenda",30,1],[3,"w_rat_fenda",33,4],[4,"w_rat_fenda",45,2],[5,"w_rat_fenda",52,4],[25,"w_eye_fenda",14,15],[26,"w_eye_fenda",20,17],[27,"w_rat_fenda",26,16],[28,"w_eye_fenda",35,15],[29,"w_eye_fenda",45,17],[50,"w_rat_fenda",16,30],[51,"w_rat_fenda",18,28],[52,"w_eye_fenda",30,29],[53,"w_eye_fenda",40,30],[54,"w_rat_fenda",44,28],[75,"q_olho",39,42]]},"102":{"quest":"q010","min":20,"preso":[50,28,2],"monstros":[[0,"w_slime_fenda",12,2],[1,"w_slime_fenda",20,4],[2,"w_ratazana_fenda",31,1],[3,"w_slime_fenda",33,5],[4,"w_slime_fenda",45,2],[5,"w_ratazana_fenda",50,4],[25,"w_ratazana_fenda",15,15],[26,"w_slime_fenda",19,17],[27,"w_ratazana_fenda",25,14],[28,"w_ratazana_fenda",36,18],[29,"w_slime_fenda",44,16],[30,"w_ratazana_fenda",53,14],[50,"w_slime_fenda",13,30],[51,"w_ratazana_fenda",19,28],[52,"w_ratazana_fenda",32,29],[53,"w_slime_fenda",38,31],[54,"w_ratazana_fenda",44,28],[75,"q_gosma",39,42]]},"103":{"quest":"q015","min":20,"preso":[50,28,2],"monstros":[[0,"w_raptor_fenda",14,2],[1,"w_raptor_fenda",19,4],[2,"w_dilo_fenda",30,1],[3,"w_raptor_fenda",35,5],[4,"w_raptor_fenda",44,2],[5,"w_dilo_fenda",52,4],[25,"w_dilo_fenda",13,15],[26,"w_raptor_fenda",20,17],[27,"w_raptor_fenda",26,14],[28,"w_dilo_fenda",34,18],[29,"w_raptor_fenda",45,16],[30,"w_raptor_fenda",51,14],[50,"w_raptor_fenda",15,30],[51,"w_dilo_fenda",18,28],[52,"w_raptor_fenda",31,29],[53,"w_dilo_fenda",39,31],[54,"w_raptor_fenda",45,28],[75,"q_tirano",39,42]]},"104":{"quest":"q020","min":20,"preso":[50,28,2],"monstros":[[0,"w_satyr_fenda",15,2],[1,"w_satyr_fenda",18,4],[2,"w_cyclops_fenda",29,1],[3,"w_satyr_fenda",36,5],[4,"w_satyr_fenda",43,2],[5,"w_cyclops_fenda",53,4],[25,"w_cyclops_fenda",12,15],[26,"w_satyr_fenda",21,17],[27,"w_cyclops_fenda",27,14],[28,"w_cyclops_fenda",33,18],[29,"w_satyr_fenda",46,16],[30,"w_cyclops_fenda",50,14],[50,"w_satyr_fenda",16,30],[51,"w_cyclops_fenda",17,28],[52,"w_cyclops_fenda",30,29],[53,"w_satyr_fenda",41,31],[54,"w_cyclops_fenda",44,28],[75,"q_colosso",39,42]]},"105":{"quest":"q025","min":20,"preso":[50,28,2],"monstros":[[0,"w_satyr3_fenda",13,2],[1,"w_satyr3_fenda",21,4],[2,"w_mimic_fenda",27,1],[3,"w_satyr3_fenda",34,5],[4,"w_satyr3_fenda",46,2],[5,"w_mimic_fenda",51,4],[25,"w_mimic_fenda",14,15],[26,"w_satyr3_fenda",18,17],[27,"w_mimic_fenda",29,14],[28,"w_mimic_fenda",35,18],[29,"w_satyr3_fenda",43,16],[30,"w_mimic_fenda",52,14],[50,"w_satyr3_fenda",14,30],[51,"w_mimic_fenda",20,28],[52,"w_mimic_fenda",28,29],[53,"w_satyr3_fenda",39,31],[54,"w_mimic_fenda",44,28],[75,"q_maestro",39,42]]},"106":{"quest":"q035","min":25,"preso":[50,28,2],"monstros":[[0,"w_orc_fenda",16,2],[1,"w_orc_fenda",19,4],[2,"w_centaur_fenda",30,1],[3,"w_orc_fenda",32,5],[4,"w_orc_fenda",44,2],[5,"w_centaur_fenda",54,4],[25,"w_centaur_fenda",11,15],[26,"w_orc_fenda",20,17],[27,"w_centaur_fenda",26,14],[28,"w_centaur_fenda",37,18],[29,"w_orc_fenda",45,16],[30,"w_centaur_fenda",49,14],[50,"w_orc_fenda",17,30],[51,"w_centaur_fenda",18,28],[52,"w_centaur_fenda",31,29],[53,"w_orc_fenda",37,31],[54,"w_centaur_fenda",44,28],[75,"q_campeao",39,42]]},"107":{"quest":"q040","min":25,"preso":[50,28,2],"monstros":[[0,"w_skeleton_fenda",14,2],[1,"w_skeleton_fenda",22,4],[2,"w_gorgon1_fenda",28,1],[3,"w_skeleton_fenda",35,5],[4,"w_skeleton_fenda",42,2],[5,"w_gorgon1_fenda",52,4],[25,"w_gorgon1_fenda",13,15],[26,"w_skeleton_fenda",17,17],[27,"w_gorgon1_fenda",28,14],[28,"w_gorgon1_fenda",34,18],[29,"w_skeleton_fenda",47,16],[30,"w_gorgon1_fenda",51,14],[50,"w_skeleton_fenda",15,30],[51,"w_gorgon1_fenda",21,28],[52,"w_gorgon1_fenda",29,29],[53,"w_skeleton_fenda",40,31],[54,"w_gorgon1_fenda",44,28],[75,"q_leviata",39,42]]},"108":{"quest":"q045","min":25,"preso":[50,28,2],"monstros":[[0,"w_wolf_fenda",12,2],[1,"w_wolf_fenda",20,4],[2,"w_harpy_fenda",31,1],[3,"w_wolf_fenda",33,5],[4,"w_wolf_fenda",45,2],[5,"w_harpy_fenda",50,4],[25,"w_harpy_fenda",15,15],[26,"w_wolf_fenda",19,17],[27,"w_harpy_fenda",25,14],[28,"w_harpy_fenda",36,18],[29,"w_wolf_fenda",44,16],[30,"w_harpy_fenda",53,14],[50,"w_wolf_fenda",13,30],[51,"w_harpy_fenda",19,28],[52,"w_harpy_fenda",32,29],[53,"w_wolf_fenda",38,31],[54,"w_harpy_fenda",44,28],[75,"q_fera",39,42]]}}}$cfg$)
  on conflict(chave) do update set valor=excluded.valor;
-- Criaturas da ruptura (as mesmas de catalogo.sql, gerado por npm run catalogo).
-- [criaturas]
insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
  ('q_campeao',36,1372,256,false,10800,15120,42,33,'{"slash":12,"blunt":-12}',false),
  ('q_colosso',21,847,151,false,4600,6440,29,23,'{"slash":10,"pierce":4,"blunt":-20}',false),
  ('q_fera',46,1722,326,false,15300,21420,51,40,'{"dark":20,"ice":20,"fire":-15}',false),
  ('q_gosma',11,497,81,false,3400,4760,20,16,'{"poison":60,"slash":12,"fire":-20}',false),
  ('q_leviata',41,1547,291,false,13500,18900,47,37,'{"ice":35,"poison":15,"nature":-20}',false),
  ('q_maestro',26,1022,186,false,8400,11760,33,26,'{"dark":30,"holy":-25}',false),
  ('q_olho',6,322,46,false,1800,2520,15,12,'{"blunt":-16,"pierce":14}',false),
  ('q_tirano',16,672,116,false,4300,6020,24,19,'{"nature":20,"slash":6,"ice":-20}',false),
  ('w_centaur_fenda',36,418,76,false,836,1045,37,29,'{"ice":30,"fire":-25}',false),
  ('w_cyclops_fenda',21,253,46,false,506,633,24,19,'{"poison":30,"fire":-25}',false),
  ('w_dilo_fenda',16,198,36,false,394,493,19,15,'{"poison":40,"ice":-18,"blunt":-8}',false),
  ('w_eye_fenda',6,88,16,false,210,263,10,8,'{"blunt":-16,"pierce":14}',false),
  ('w_gorgon1_fenda',41,473,86,false,946,1183,42,33,'{"poison":60,"fire":-30}',false),
  ('w_harpy_fenda',46,528,96,false,1056,1320,46,36,'{"dark":-20,"holy":25,"magic":15}',false),
  ('w_mimic_fenda',26,308,56,false,616,770,28,22,'{"blunt":-16,"pierce":14}',false),
  ('w_orc_fenda',35,407,74,false,814,1018,37,29,'{"holy":-25,"dark":30,"slash":-10}',false),
  ('w_raptor_fenda',15,187,34,false,373,466,19,15,'{"ice":-18,"nature":10}',false),
  ('w_rat_fenda',5,77,14,false,198,248,9,5,'{"fire":-20,"blunt":-10,"poison":40}',false),
  ('w_ratazana_fenda',10,132,24,false,277,346,14,11,'{"fire":-20,"blunt":-10,"poison":40}',false),
  ('w_satyr3_fenda',25,297,54,false,594,743,28,22,'{"dark":-25,"holy":35,"magic":20}',false),
  ('w_satyr_fenda',20,242,44,false,484,605,23,18,'{"dark":-25,"holy":30}',false),
  ('w_skeleton_fenda',40,462,84,false,924,1155,41,32,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',false),
  ('w_slime_fenda',10,132,24,false,277,346,14,11,'{"poison":100,"nature":40,"pierce":35,"slash":20,"fire":-30,"ice":-15}',false),
  ('w_wolf_fenda',45,517,94,false,1034,1293,46,35,'{"fire":-15,"ice":12}',false)
  on conflict(id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;
insert into rp_pixel_private.cat_espolio(criatura,item,chance) values
  ('w_rat_fenda','rabo-de-ratazana',0.3),
  ('w_rat_fenda','dente-de-ratazana',0.08),
  ('w_rat_fenda','anel-de-morvane',0.00333)
  on conflict(criatura,item) do update set chance=excluded.chance;
-- [/criaturas]

-- As quests de um herói: passo (p), contagem do passo (c) e se terminou (f).
create or replace function rp_pixel_private.quest_estado(me uuid,ch text) returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_object_agg(w.quest,jsonb_build_object('p',w.passo,'c',w.conta,'f',w.feita is not null)),'{}') from rp_pixel_private.quests w where w.user_id=me and w.heroi=ch
$$;

-- Grava a contagem e, se o passo está completo, passa para o seguinte. O passo "falar" só acaba na conversa.
create or replace function rp_pixel_private.quest_grava(me uuid,ch text,q text,p_passo int,p_conta jsonb,s jsonb) returns jsonb language plpgsql set search_path='' as $$
declare pronto boolean:=false; n int:=p_passo; c jsonb:=p_conta;
begin
  if s->>'t'='cacar' then pronto:=not exists(select from jsonb_array_elements(s->'alvos') a where coalesce((c->>(a->>0))::int,0)<(a->>1)::int);
  elsif s->>'t'='juntar' then pronto:=coalesce((c->>'n')::int,0)>=(s->>'n')::int;
  elsif s->>'t'='dungeon' then pronto:=c ? 'dungeon';
  elsif s->>'t'='chefe' then pronto:=c ? 'chefe';
  elsif s->>'t'='ruptura' then pronto:=c ? 'chefe' and (c ? 'solto' or not s ? 'preso'); end if;
  if pronto then n:=n+1;c:='{}'; end if;
  update rp_pixel_private.quests w set passo=n,conta=c where w.user_id=me and w.heroi=ch and w.quest=q;
  return jsonb_build_object(q,jsonb_build_object('p',n,'c',c,'f',false));
end $$;

-- Os prêmios que o servidor acabou de pagar contam para as quests abertas deste herói. Devolve só as que mudaram.
create or replace function rp_pixel_private.quest_contar(me uuid,ch text,p_premios jsonb) returns jsonb language plpgsql set search_path='' as $$
declare g jsonb; q record; s jsonb; novo jsonb; a jsonb; n int; saida jsonb:='{}';
begin
  if jsonb_array_length(p_premios)=0 or not exists(select from rp_pixel_private.quests w where w.user_id=me and w.heroi=ch and w.feita is null) then return null; end if;
  select valor into g from rp_pixel_private.cat_config where chave='quests';
  for q in select * from rp_pixel_private.quests w where w.user_id=me and w.heroi=ch and w.feita is null order by w.quest for update loop
    s:=g->'lista'->q.quest->'passos'->q.passo; novo:=q.conta;
    if s is null then continue; end if;
    if s->>'t'='cacar' then
      for a in select value from jsonb_array_elements(s->'alvos') loop
        select count(*) into n from jsonb_array_elements(p_premios) p where p->>'criatura'=a->>0 and p->>'modo'='caca';
        if n>0 then novo:=novo||jsonb_build_object(a->>0,least((a->>1)::int,coalesce((novo->>(a->>0))::int,0)+n)); end if;
      end loop;
    elsif s->>'t'='juntar' then
      -- O espólio conta na hora em que cai, também quando a mochila cheia o troca por ouro. Ninguém precisa guardar nem entregar.
      select count(*) into n from jsonb_array_elements(p_premios) p cross join lateral jsonb_array_elements(coalesce(p->'itens','[]')||coalesce(p->'perdidos','[]')) i where p->>'modo'='caca' and i=s->'item';
      if n>0 then novo:=novo||jsonb_build_object('n',least((s->>'n')::int,coalesce((novo->>'n')::int,0)+n)); end if;
    elsif s->>'t'='dungeon' then
      -- Vale quando o Premier da dungeon certa cai comigo lá dentro, em qualquer grupo.
      if exists(select from jsonb_array_elements(p_premios) p where p->>'criatura'=s->>'premier' and p->>'modo'='caca')
        and exists(select from rp_pixel_private.players pl join rp_pixel_private.dungeons d on d.vaga=floor(pl.y/2048)-21 join rp_pixel_private.olimpo_spawns o on o.i=20075+d.vaga*100
          where pl.user_id=me and d.mapa=(s->>'dungeon')::int and d.fecha>clock_timestamp() and o.wakes>clock_timestamp()) then novo:=novo||'{"dungeon":true}'; end if;
    elsif s ? 'chefe' and exists(select from jsonb_array_elements(p_premios) p where p->>'criatura'=s->>'chefe') then novo:=novo||'{"chefe":true}'; end if;
    if novo is distinct from q.conta then saida:=saida||rp_pixel_private.quest_grava(me,ch,q.quest,q.passo,novo,s); end if;
  end loop;
  return nullif(saida,'{}');
end $$;

-- O resgate é de cada herói. Quem já soltou, nesta ruptura ou numa que fechou, não vê mais a gaiola; quem ainda precisa vê e pode soltar, mesmo que a
-- party já tenha passado por ali. Quem só ajuda (sem este passo) vê o que aconteceu nesta ruptura.
create or replace function rp_pixel_private.quest_solto(me uuid,ch text,p_mapa int,p_solto boolean) returns boolean language sql stable set search_path='' as $$
  select coalesce((select case when w.feita is not null or w.passo>s.o-1 then true when w.passo=s.o-1 then w.conta ? 'solto' else p_solto end
    from rp_pixel_private.cat_config c cross join lateral (select c.valor->'mapas'->p_mapa::text->>'quest' q) m
      cross join lateral jsonb_array_elements(c.valor->'lista'->m.q->'passos') with ordinality s(v,o)
      join rp_pixel_private.quests w on w.user_id=me and w.heroi=ch and w.quest=m.q
    where c.chave='quests' and s.v->>'t'='ruptura' limit 1),p_solto)
$$;

-- Povoa o andar reservado com os bichos do mapa da quest. A geração sai do relógio, como na dungeon.
create or replace function rp_pixel_private.quest_povoar(p_vaga int,m jsonb,t timestamptz) returns void language plpgsql set search_path='' as $$
declare n int;
begin
  delete from rp_pixel_private.olimpo_spawns where i between 20000+p_vaga*100 and 20099+p_vaga*100;
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown,generation)
  select 20000+p_vaga*100+(e->>0)::int,c.id,(e->>2)::int,(21+p_vaga)*64+(e->>3)::int,c.unidades,86400,floor(extract(epoch from t)/10)::int
    from jsonb_array_elements(m->'monstros') e join rp_pixel_private.cat_criaturas c on c.id=e->>1;
  get diagnostics n=row_count;
  if n<>jsonb_array_length(m->'monstros') then raise exception 'quest_povoar: criatura fora do catálogo'; end if;
end $$;

-- op 'quest': lista, aceitar, falar, entrar, soltar, desistir.
create or replace function rp_pixel_private.quest_command(me uuid,ch text,p_nivel int,payload jsonb) returns jsonb language plpgsql set search_path='' as $$
declare t timestamptz:=clock_timestamp(); g jsonb; acao text:=payload->>'acao'; id text:=payload->>'quest'; q rp_pixel_private.quests%rowtype; def jsonb; s jsonb; a rp_pixel_private.players%rowtype;
  d rp_pixel_private.dungeons%rowtype; grupo uuid; n int; area int; m jsonb; quem record; falta boolean;
begin
  select valor into strict g from rp_pixel_private.cat_config where chave='quests';
  select x.party_id into grupo from rp_pixel_private.party_members x where x.user_id=me;
  if acao='lista' then
    return jsonb_build_object('ok',true,'quests',rp_pixel_private.quest_estado(me,ch),
      'ajuda',(select coalesce(jsonb_agg(distinct g->'mapas'->z.mapa::text->>'quest'),'[]') from rp_pixel_private.dungeons z where z.mapa>=100 and z.fecha>t and grupo is not null and z.party=grupo));
  end if;
  def:=g->'lista'->id;
  if def is null then raise exception 'invalid_operation'; end if;
  select * into a from rp_pixel_private.players where user_id=me for update;
  if a.user_id is null or not a.joined_world or a.updated_at<t-interval '15 seconds' then return '{"erro":"offline"}'; end if;
  area:=floor(a.y/2048);
  select * into q from rp_pixel_private.quests w where w.user_id=me and w.heroi=ch and w.quest=id for update;
  s:=def->'passos'->q.passo;
  if acao='aceitar' then
    if not (def->>'pronta')::boolean then return '{"erro":"em_criacao"}'; end if;
    if area<>0 then return '{"erro":"longe"}'; end if;
    if q.quest is not null then return '{"erro":"ja_tem"}'; end if;
    if p_nivel<(def->>'nivel')::int then return '{"erro":"nivel"}'; end if;
    if (select count(*) from rp_pixel_private.quests w where w.user_id=me and w.heroi=ch and w.feita is null)>=(g->>'maximo')::int then return '{"erro":"muitas"}'; end if;
    insert into rp_pixel_private.quests(user_id,heroi,quest) values(me,ch,id);
  elsif acao='desistir' then
    delete from rp_pixel_private.quests w where w.user_id=me and w.heroi=ch and w.quest=id and w.feita is null;
    if not found then return '{"erro":"nao_tem"}'; end if;
  elsif acao='falar' then
    if q.quest is null or q.feita is not null or s->>'t' is distinct from 'falar' then return '{"erro":"nao_agora"}'; end if;
    if area<>0 then return '{"erro":"longe"}'; end if;
    update rp_pixel_private.quests w set passo=q.passo+1,conta='{}',feita=case when def->'passos'->(q.passo+1) is null then t end where w.user_id=me and w.heroi=ch and w.quest=id;
  elsif acao='entrar' then
    if a.hp<=0 then return '{"erro":"offline"}'; end if;
    if area<>0 then return '{"erro":"longe"}'; end if;
    select k::int,v into n,m from jsonb_each(g->'mapas') e(k,v) where v->>'quest'=id;
    if m is null then return '{"erro":"em_criacao"}'; end if;
    -- A ruptura desta quest que já está aberta: a que eu abri (com ou sem party), a da minha party ou a que visitei sozinho.
    -- Se ainda preciso do chefe, não serve uma em que ele já caiu: quem morreu e voltou tarde abre outra, e a party pode ajudar.
    falta:=coalesce(s->>'t'='ruptura' and not q.conta ? 'chefe',false);
    select z.* into d from rp_pixel_private.dungeons z cross join lateral (select exists(select from rp_pixel_private.olimpo_spawns o where o.i=20075+z.vaga*100 and (o.wakes is null or o.wakes<=t)) vivo) o
      where z.mapa=n and z.fecha>t and (o.vivo or not falta)
        and (z.dono=me or grupo is not null and z.party=grupo or z.party is null and exists(select from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.corrida=z.corrida))
      order by o.vivo desc,(z.dono=me) desc,z.aberta limit 1;
    -- Quem não está neste passo só entra para ajudar a party.
    if s->>'t' is distinct from 'ruptura' and (d.vaga is null or d.party is null) then return '{"erro":"nao_agora"}'; end if;
    -- Entrei sozinho e depois formei uma party: a ruptura passa a ser dela.
    if d.dono=me and grupo is not null and d.party is distinct from grupo then update rp_pixel_private.dungeons z set party=grupo where z.vaga=d.vaga returning * into d; end if;
    if d.vaga is null then
      -- Uma ruptura aberta por conta. A que já não serve fecha quando a nova abre, se ninguém mais estiver nela, e a nova só um minuto depois da última.
      if exists(select from rp_pixel_private.dungeons z where z.dono=me and z.mapa>=100 and z.aberta>t-interval '1 minute') then return '{"erro":"espere"}'; end if;
      update rp_pixel_private.dungeons z set fecha=t where z.dono=me and z.mapa>=100 and z.fecha>t
        and not exists(select from rp_pixel_private.players pl where pl.user_id<>me and floor(pl.y/2048)=21+z.vaga and pl.updated_at>t-interval '15 seconds');
      select z into area from generate_series(0,least(12,(select (c.valor->>'vagas')::int from rp_pixel_private.cat_config c where c.chave='dungeons'))-1) z left join rp_pixel_private.dungeons o on o.vaga=z
        where o.vaga is null or o.fecha<=t or (o.aberta<t-interval '2 minutes' and not exists(select from rp_pixel_private.players pl where floor(pl.y/2048)=21+z and pl.updated_at>t-interval '2 minutes'))
        order by (o.vaga is null or o.fecha<=t) desc,o.fecha nulls first,z limit 1;
      if area is null then return '{"erro":"cheias"}'; end if;
      insert into rp_pixel_private.dungeons(vaga,corrida,mapa,janela,dono,party,saida_x,saida_y,aberta,fecha)
        values(area,gen_random_uuid(),n,floor(extract(epoch from t)),me,grupo,(g->'npc'->>0)::int*32-32,(g->'npc'->>1)::int*32+80,t,t+make_interval(mins=>(m->>'min')::int))
        on conflict(vaga) do update set corrida=excluded.corrida,mapa=excluded.mapa,janela=excluded.janela,dono=excluded.dono,party=excluded.party,saida_x=excluded.saida_x,saida_y=excluded.saida_y,
          aberta=excluded.aberta,fecha=excluded.fecha,solto=false returning * into d;
      perform rp_pixel_private.quest_povoar(d.vaga,m,t);
    end if;
    insert into rp_pixel_private.dungeon_visitas as v(user_id,heroi,mapa,janela,corrida) values(me,ch,d.mapa,d.janela,d.corrida) on conflict(user_id,heroi,mapa,janela) do update set corrida=excluded.corrida where v.corrida<>excluded.corrida;
    update rp_pixel_private.players set x=112,y=(21+d.vaga)*2048+112,moving=false,updated_at=t where user_id=me;
    return jsonb_build_object('ok',true,'quests',rp_pixel_private.quest_estado(me,ch),'dungeon',jsonb_build_object('v',d.vaga,'mapa',d.mapa,'x',112,'y',(21+d.vaga)*2048+112,'fim',round(extract(epoch from d.fecha)*1000),'solto',rp_pixel_private.quest_solto(me,ch,d.mapa,d.solto)));
  elsif acao='soltar' then
    if area<21 then return '{"erro":"longe"}'; end if;
    select z.* into d from rp_pixel_private.dungeons z join rp_pixel_private.dungeon_visitas w on w.corrida=z.corrida and w.user_id=me and w.heroi=ch where z.vaga=area-21 and z.fecha>t;
    m:=g->'mapas'->d.mapa::text;
    if d.vaga is null or m->>'quest' is distinct from id or not m ? 'preso' then return '{"erro":"nao_agora"}'; end if;
    if abs(a.x-((m->'preso'->>0)::int*32+16))>112 or abs(mod(a.y::numeric,2048)-((m->'preso'->>1)::int*32+16))>144 then return '{"erro":"longe"}'; end if;
    n:=20000+d.vaga*100+(m->'preso'->>2)::int*25;
    if exists(select from rp_pixel_private.olimpo_spawns o where o.i between n and n+24 and (o.wakes is null or o.wakes<=t)) then return '{"erro":"guardas"}'; end if;
    update rp_pixel_private.dungeons z set solto=true where z.vaga=d.vaga and z.corrida=d.corrida;
    -- Conta para todos os que estão nesta ruptura com esta quest no mesmo passo.
    for quem in select w.* from rp_pixel_private.quests w join rp_pixel_private.dungeon_visitas v on v.user_id=w.user_id and v.heroi=w.heroi and v.corrida=d.corrida
        where w.quest=id and w.feita is null and def->'passos'->w.passo->>'t'='ruptura' order by w.user_id for update of w loop
      perform rp_pixel_private.quest_grava(quem.user_id,quem.heroi,id,quem.passo,quem.conta||'{"solto":true}',def->'passos'->quem.passo);
    end loop;
  else raise exception 'invalid_operation'; end if;
  return jsonb_build_object('ok',true,'quests',rp_pixel_private.quest_estado(me,ch));
end $$;
revoke all on function rp_pixel_private.quest_solto(uuid,text,int,boolean),rp_pixel_private.quest_estado(uuid,text),rp_pixel_private.quest_grava(uuid,text,text,int,jsonb,jsonb),rp_pixel_private.quest_contar(uuid,text,jsonb),
  rp_pixel_private.quest_povoar(int,jsonb,timestamptz),rp_pixel_private.quest_command(uuid,text,int,jsonb) from public,anon,authenticated;

-- Ligações com o que já existe. Cada troca confere que o trecho aparece uma vez só.
do $migration$
declare src text; nome text; troca text[][]; k int;
begin
  foreach nome in array array['jogo_command(text,jsonb)','elite_grade(int,int)','dungeon_estado(uuid,text,int,timestamptz)','excluir_personagem(uuid,text)','dungeon_command(uuid,text,jsonb)','world_command(text,jsonb)'] loop
    src:=pg_get_functiondef(('rp_pixel_private.'||nome)::regprocedure);
    if position('quest' in src)>0 then continue; end if;
    troca:=case split_part(nome,'(',1)
     when 'jogo_command' then array[
      ['pend record; recebidos jsonb','missoes jsonb; pend record; recebidos jsonb'],
      ['  elsif op in(''join'',''leave'',''team'',''hit'',''respawn'',''dungeon'') then perform','  elsif op in(''join'',''leave'',''team'',''hit'',''respawn'',''dungeon'') or op=''quest'' and payload->>''acao'' in(''entrar'',''soltar'') then perform'],
      ['    if premios<>''[]'' then f:=rp_pixel_private.fazer_ficha(me,ch,c); end if;
    update rp_pixel_private.world_accounts set data=jsonb_set(data,array[''characters'',ch],c),rev=rev+1,saved_at=t','    if premios<>''[]'' then f:=rp_pixel_private.fazer_ficha(me,ch,c);perform rp_pixel_private.quest_contar(me,ch,premios); end if;
    update rp_pixel_private.world_accounts set data=jsonb_set(data,array[''characters'',ch],c),rev=rev+1,saved_at=t'],
      ['      if mob.hy>=64 then poeira:=poeira+(array[0,1,3,6,12])[grau+1]; end if;
    end loop;','      if mob.hy>=64 then poeira:=poeira+(array[0,1,3,6,12])[grau+1]; end if;
    end loop;
    if premios<>''[]'' then missoes:=rp_pixel_private.quest_contar(me,ch,premios); end if;'],
      ['||rp_pixel_private.dungeon_estado(me,ch,area,t);','||rp_pixel_private.dungeon_estado(me,ch,area,t)||case when missoes is null then ''{}'' else jsonb_build_object(''quests'',missoes) end;'],
      ['        premios:=jsonb_build_array(premio||jsonb_build_object(''i'',''sala''));','        premios:=jsonb_build_array(premio||jsonb_build_object(''i'',''sala''));missoes:=rp_pixel_private.quest_contar(me,ch,premios);'],
      ['    res:=res||jsonb_build_object(''premios'',premios,''criticos'',criticos,''sangrias'',sangrou,''recusas'',recusas,''mp'',st->''mp'',''rev'',conta.rev);','    res:=res||jsonb_build_object(''premios'',premios,''criticos'',criticos,''sangrias'',sangrou,''recusas'',recusas,''mp'',st->''mp'',''rev'',conta.rev)||case when missoes is null then ''{}'' else jsonb_build_object(''quests'',missoes) end;'],
      ['  if op=''dungeon'' then
    res:=','  if op=''quest'' then return rp_pixel_private.quest_command(me,ch,(c->>''level'')::int,payload); end if;
  if op=''dungeon'' then
    res:='],
      -- Golpe em andar reservado só conta com visita à corrida aberta ali: quem ficou no andar depois que a dele venceu não bate no chefe do próximo dono.
      ['floor(a.y/2048)<>mob.hy/64
          or greatest(','floor(a.y/2048)<>mob.hy/64
          or a.y>=43008 and not exists(select from rp_pixel_private.dungeons z join rp_pixel_private.dungeon_visitas w on w.corrida=z.corrida where z.vaga=mob.hy/64-21 and z.fecha>t and w.user_id=me and w.heroi=ch)
          or greatest(']]
     -- Os bichos da ruptura são comuns, não elites: a quest começa no nível 5.
     when 'elite_grade' then array[['if spawn_id between 20000 and 21199 then return case','if spawn_id between 20000 and 21199 then return case when exists(select from rp_pixel_private.dungeons d where d.vaga=(spawn_id-20000)/100 and d.mapa>=100) then 0 /* quest */']]
     when 'dungeon_estado' then array[['''bau'',v.bau,','''bau'',v.bau,''solto'',case when d.mapa>=100 then rp_pixel_private.quest_solto(me,ch,d.mapa,d.solto) else d.solto end /* quest */,']]
     -- A ruptura não tem baú: o do Premier é só da dungeon.
     when 'dungeon_command' then array[['    if d.vaga is null then return ''{"erro":"fora"}''; end if;
    -- O baú','    if d.vaga is null or d.mapa>=100 /* quest */ then return ''{"erro":"fora"}''; end if;
    -- O baú']]
     -- Andar reservado, de dungeon ou de ruptura: a posição só vale para quem tem visita à corrida aberta ali. Sem isso, quem ficava 15 s calado aparecia
     -- na dungeon dos outros, batia no chefe deles e levava o prêmio. Quem está fora fica onde estava. Quem ficou num andar que venceu não anda mais
     -- por ele (o jogo o leva para a cidade), e o golpe dele não conta (jogo_command, acima).
     when 'world_command' then array[['then raise exception ''invalid_position'';end if;
   dd:=','then raise exception ''invalid_position'';end if;
   if yy>=43008 and not exists(select from rp_pixel_private.dungeons z join rp_pixel_private.dungeon_visitas w on w.corrida=z.corrida where z.vaga=floor(yy/2048)::int-21 and z.fecha>t and w.user_id=me and w.heroi=account.active) then -- quest
     if a.user_id is null or a.y>=43008 and floor(a.y/2048)<>floor(yy/2048) then xx:=1040; yy:=784; else xx:=a.x; yy:=a.y; end if;
   end if;
   dd:=']]
     else array[['  delete from rp_pixel_private.boss_wins where player=me and hero=ch;','  delete from rp_pixel_private.boss_wins where player=me and hero=ch;
  delete from rp_pixel_private.quests where user_id=me and heroi=ch;']] end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'quests: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
