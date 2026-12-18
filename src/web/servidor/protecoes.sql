-- Elementos por hunt e proteção elemental nos equipamentos.
--  1. Resistências e fraquezas dos monstros de cada hunt (com o que eles batem fica no jogo: game.js, tabela de elementos).
--  2. Peças de conjunto, escudos e acessórios ganham proteção a um elemento e, pela metade, fraqueza ao oposto (atributo `resist`).
-- Só troca as linhas que mudaram no catálogo. Rodar de novo não muda nada.
insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
('kob',8,110,20,false,163,204,12,10,'{"fire":-15,"ice":-15,"poison":20}',false),
('liz',2,44,8,false,73,91,7,5,'{"fire":-20,"ice":-10,"poison":40,"pierce":10}',false),
('w_centaur',86,968,176,false,1856,2320,82,64,'{"ice":30,"fire":-25}',false),
('w_cerberus',158,1760,320,false,3440,4300,147,115,'{"fire":40,"dark":25,"holy":-25,"ice":-25}',false),
('w_cyclops',124,1386,252,false,2692,3365,117,91,'{"poison":30,"fire":-25}',false),
('w_drake',132,1474,268,false,2868,3585,124,96,'{"fire":60,"ice":-30}',false),
('w_gargoyle',92,1034,188,false,1988,2485,88,68,'{"poison":40,"fire":-20,"pierce":15,"blunt":-15}',false),
('w_golem',62,704,128,false,1328,1660,61,47,'{"ice":40,"fire":-10,"pierce":20,"blunt":-20}',false),
('w_gorgon1',108,1210,220,false,2340,2925,102,80,'{"poison":60,"fire":-30}',false),
('w_harpy',16,198,36,false,314,393,19,15,'{"dark":-20,"holy":25,"magic":15}',false),
('w_imp',145,1617,294,false,3154,3943,136,106,'{"fire":40,"dark":30,"holy":-30,"ice":-20}',false),
('w_orc',48,550,100,false,1020,1275,48,38,'{"holy":-25,"dark":30,"slash":-10}',false),
('w_rat_gigante',7,99,18,false,150,188,11,6,'{"fire":-20,"blunt":-10,"poison":40}',false),
('w_satyr',24,286,52,false,492,615,27,21,'{"dark":-25,"holy":30}',false),
('w_satyr2',74,836,152,false,1592,1990,72,56,'{"ice":35,"fire":-25}',false),
('w_satyr3',32,374,68,false,668,835,34,26,'{"dark":-25,"holy":35,"magic":20}',false),
('w_witch',58,660,120,false,1240,1550,57,45,'{"holy":-30,"dark":40,"poison":40,"fire":-15}',false)
 on conflict (id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;
-- Equipamentos: o atributo novo entra na peça de base, nas três forjas dela (base + o grau da forja) e na versão Eco (um quarto), como no catálogo.
do $migration$
declare n int;
begin
 with v(id,a) as (values
  ('amuleto-do-ossario','{"atk":9,"resist":{"dark":11,"holy":-6}}'::jsonb),
  ('anel-da-fagulha','{"atk":3,"resist":{"fire":4,"ice":-2}}'::jsonb),
  ('anel-da-fornalha','{"atk":8,"resist":{"fire":10,"ice":-5}}'::jsonb),
  ('anel-de-inverno','{"mp":42,"resist":{"ice":8,"fire":-4}}'::jsonb),
  ('arco-da-cripta','{"def":27,"mdef":9,"resist":{"poison":13,"magic":-7}}'::jsonb),
  ('armadura-do-oni','{"def":29,"mdef":13,"resist":{"dark":10,"holy":-5}}'::jsonb),
  ('asas-de-safira','{"mp":25,"resist":{"magic":6,"poison":-3}}'::jsonb),
  ('bastiao-glacial','{"def":19,"mdef":6,"resist":{"ice":10,"fire":-5}}'::jsonb),
  ('botas-da-caldeira','{"def":12,"mdef":5,"resist":{"fire":5,"ice":-3}}'::jsonb),
  ('botas-da-geada','{"def":10,"mdef":5,"resist":{"ice":5,"fire":-3}}'::jsonb),
  ('botas-da-lua-velada','{"def":9,"mdef":16,"resist":{"poison":5,"magic":-3}}'::jsonb),
  ('botas-das-mares','{"def":3,"mdef":6,"resist":{"magic":5,"poison":-3}}'::jsonb),
  ('botas-do-bosque','{"def":3,"mdef":2,"resist":{"poison":5,"magic":-3}}'::jsonb),
  ('botas-do-oni','{"def":13,"mdef":6,"resist":{"dark":5,"holy":-3}}'::jsonb),
  ('calcas-da-lua-velada','{"def":15,"mdef":29,"resist":{"poison":8,"magic":-4}}'::jsonb),
  ('calcas-das-mares','{"def":5,"mdef":10,"resist":{"magic":8,"poison":-4}}'::jsonb),
  ('calcas-do-bosque','{"def":6,"mdef":3,"resist":{"poison":8,"magic":-4}}'::jsonb),
  ('capa-da-alvorada','{"mdef":13,"resist":{"dark":10,"holy":-5}}'::jsonb),
  ('capa-do-norte','{"def":8,"resist":{"ice":7,"fire":-4}}'::jsonb),
  ('capuz-da-lua-velada','{"def":10,"mdef":19,"resist":{"poison":6,"magic":-3}}'::jsonb),
  ('capuz-do-bosque','{"def":4,"mdef":2,"resist":{"poison":6,"magic":-3}}'::jsonb),
  ('chapeu-das-mares','{"def":4,"mdef":7,"resist":{"magic":6,"poison":-3}}'::jsonb),
  ('cinto-do-estuario','{"mdef":6,"resist":{"magic":5,"poison":-3}}'::jsonb),
  ('colete-do-bosque','{"def":7,"mdef":3,"resist":{"poison":10,"magic":-5}}'::jsonb),
  ('couraca-da-caldeira','{"def":26,"mdef":11,"resist":{"fire":10,"ice":-5}}'::jsonb),
  ('couraca-do-juramento','{"def":18,"mdef":8,"resist":{"dark":10,"holy":-5}}'::jsonb),
  ('elmo-da-caldeira','{"def":14,"mdef":6,"resist":{"fire":6,"ice":-3}}'::jsonb),
  ('elmo-da-geada','{"def":12,"mdef":5,"resist":{"ice":6,"fire":-3}}'::jsonb),
  ('elmo-do-juramento','{"def":10,"mdef":4,"resist":{"dark":6,"holy":-3}}'::jsonb),
  ('escamas-de-jade','{"def":15,"mdef":5,"resist":{"poison":8,"magic":-4}}'::jsonb),
  ('escudo-do-meio-dia','{"def":16,"mdef":8,"resist":{"dark":9,"holy":-5}}'::jsonb),
  ('escudo-do-oni','{"def":24,"mdef":13,"resist":{"dark":12,"holy":-6}}'::jsonb),
  ('gota-de-jade','{"hp":42,"resist":{"poison":10,"magic":-5}}'::jsonb),
  ('grevas-da-caldeira','{"def":20,"mdef":9,"resist":{"fire":8,"ice":-4}}'::jsonb),
  ('grevas-da-geada','{"def":18,"mdef":8,"resist":{"ice":8,"fire":-4}}'::jsonb),
  ('grevas-do-juramento','{"def":14,"mdef":6,"resist":{"dark":8,"holy":-4}}'::jsonb),
  ('haidate-do-oni','{"def":23,"mdef":10,"resist":{"dark":8,"holy":-4}}'::jsonb),
  ('kabuto-do-oni','{"def":15,"mdef":7,"resist":{"dark":6,"holy":-3}}'::jsonb),
  ('lagrima-astral','{"mp":75,"resist":{"magic":14,"poison":-7}}'::jsonb),
  ('lua-do-eclipse','{"def":29,"mdef":16,"resist":{"dark":14,"holy":-7}}'::jsonb),
  ('luvas-da-geada','{"def":10,"mdef":5,"resist":{"ice":5,"fire":-3}}'::jsonb),
  ('luvas-da-lua-velada','{"def":8,"mdef":16,"resist":{"poison":5,"magic":-3}}'::jsonb),
  ('luvas-das-mares','{"def":3,"mdef":6,"resist":{"magic":5,"poison":-3}}'::jsonb),
  ('luvas-do-bosque','{"def":3,"mdef":2,"resist":{"poison":5,"magic":-3}}'::jsonb),
  ('luvas-do-oni','{"def":13,"mdef":6,"resist":{"dark":5,"holy":-3}}'::jsonb),
  ('manoplas-da-caldeira','{"def":11,"mdef":5,"resist":{"fire":5,"ice":-3}}'::jsonb),
  ('manoplas-do-juramento','{"def":8,"mdef":4,"resist":{"dark":5,"holy":-3}}'::jsonb),
  ('manto-da-lua-velada','{"def":19,"mdef":37,"resist":{"poison":10,"magic":-5}}'::jsonb),
  ('medalha-do-sol','{"def":9,"resist":{"dark":8,"holy":-4}}'::jsonb),
  ('olho-da-penumbra','{"crit":6,"resist":{"dark":12,"holy":-6}}'::jsonb),
  ('peitoral-da-geada','{"def":22,"mdef":10,"resist":{"ice":10,"fire":-5}}'::jsonb),
  ('plumas-da-noite','{"hp":66,"resist":{"fire":12,"ice":-6}}'::jsonb),
  ('pulso-de-jade','{"mdef":10,"resist":{"poison":7,"magic":-4}}'::jsonb),
  ('sabatons-do-juramento','{"def":8,"mdef":4,"resist":{"dark":5,"holy":-3}}'::jsonb),
  ('selo-de-esmeralda','{"crit":2,"resist":{"poison":6,"magic":-3}}'::jsonb),
  ('tunica-das-mares','{"def":7,"mdef":13,"resist":{"magic":10,"poison":-5}}'::jsonb),
  ('veu-do-oraculo','{"mp":42,"resist":{"magic":8,"poison":-4}}'::jsonb),
  ('vigia-da-caldeira','{"def":22,"mdef":7,"resist":{"fire":11,"ice":-6}}'::jsonb)),
 base as (update rp_pixel_private.cat_itens i set atributos=v.a from v where i.id=v.id returning i.id)
 select count(*) into n from base;
 if n<>58 then raise exception 'proteções: % de 58 peças encontradas',n; end if;
 update rp_pixel_private.cat_itens f set atributos=i.atributos||jsonb_build_object(k.k,(i.atributos->>k.k)::numeric+split_part(f.id,'~',2)::int*case when k.k in('hp','mp') then 5 else 1 end)
  from rp_pixel_private.cat_itens i
  cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o) where coalesce((i.atributos->>k)::numeric,0)<>0 order by o limit 1) k
  where f.base=i.id and f.id like i.id||'~_' and i.atributos ? 'resist' and i.kit and not i.eco;
 update rp_pixel_private.cat_itens e set atributos=(select jsonb_object_agg(key,case jsonb_typeof(value) when 'number' then to_jsonb(value::text::numeric/4)
   when 'object' then (select jsonb_object_agg(k,v::numeric/4) from jsonb_each_text(value) y(k,v)) else value end) from jsonb_each(o.atributos))
  from rp_pixel_private.cat_itens o where o.id=e.eco_de and o.atributos ? 'resist';
end $migration$;
