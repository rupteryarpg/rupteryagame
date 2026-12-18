-- Conjuntos de classe do nível 110, 140 e 170 (120 peças, só caem em caçada) e o fim das capas.
-- 1. Capas: saem do catálogo (com os graus de forja) e das mochilas e do corpo de quem tiver. As marcas de Poeira das outras peças seguem no lugar.
-- 2. Peças novas e os graus de forja delas (mesma conta do catálogo). Não são vendidas na loja.
-- 3. jogo_command: o limite da mochila passa a contar os espaços de todas as peças vestidas, não só os da mochila.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
delete from rp_pixel_private.cat_itens where base=any(array['capa-escarlate','manto-do-batedor','capa-do-norte','veu-do-oraculo','capa-da-alvorada','plumas-da-noite']);
do $capas$
declare a record; h text; c jsonb; velha jsonb; novo jsonb; capas text[]:=array['capa-escarlate','manto-do-batedor','capa-do-norte','veu-do-oraculo','capa-da-alvorada','plumas-da-noite'];
begin
 for a in select user_id,data from rp_pixel_private.world_accounts where data::text ~ '(capa-escarlate|manto-do-batedor|capa-do-norte|veu-do-oraculo|capa-da-alvorada|plumas-da-noite)' loop
  novo:=a.data;
  for h,c in select key,value from jsonb_each(a.data->'characters') loop
   if jsonb_typeof(c->'bag')='array' then
    velha:=c->'bag';
    c:=jsonb_set(c,'{bag}',(select coalesce(jsonb_agg(e.v order by e.o),'[]'::jsonb) from jsonb_array_elements_text(velha) with ordinality e(v,o) where split_part(e.v,'~',1)<>all(capas)));
    if jsonb_typeof(c->'starKeys'->'bag')='object' then
     c:=jsonb_set(c,'{starKeys,bag}',(select coalesce(jsonb_object_agg((k.n-1)::text,c->'starKeys'->'bag'->((k.o-1)::text)),'{}'::jsonb)
       from (select e.o,row_number() over(order by e.o) n from jsonb_array_elements_text(velha) with ordinality e(v,o) where split_part(e.v,'~',1)<>all(capas)) k where c->'starKeys'->'bag' ? ((k.o-1)::text)));
    end if;
   end if;
   if split_part(coalesce(c->'equipment'->>'back',''),'~',1)=any(capas) then
    c:=jsonb_set(c,'{equipment}',(c->'equipment')-'back');
    if jsonb_typeof(c->'starKeys'->'equipment')='object' then c:=jsonb_set(c,'{starKeys,equipment}',(c->'starKeys'->'equipment')-'back'); end if;
   end if;
   novo:=jsonb_set(novo,array['characters',h],c);
  end loop;
  update rp_pixel_private.world_accounts set data=novo,rev=rev+1 where user_id=a.user_id;
 end loop;
end $capas$;
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos) values
('arma-acolito-das-cinzas','arma-acolito-das-cinzas','weapon',110,'{pyro}',1,true,false,false,null,null,null,3,null,null,5200,2600,null,null,null,'{"atk":57,"crit":1,"kind":"magic","bonus":{"fire":24}}'),
('arma-adepto-de-arka','arma-adepto-de-arka','weapon',110,'{clerig,mage}',1,true,false,false,null,null,null,3,null,null,5200,2600,null,null,null,'{"atk":57,"crit":1,"kind":"magic","bonus":{"dark":24}}'),
('arma-anjo-hazael','arma-anjo-hazael','weapon',170,'{clerig}',1,true,false,false,null,null,null,5,null,null,16000,8000,null,null,null,'{"atk":88,"crit":3,"kind":"holy","bonus":{"holy":37}}'),
('arma-arquimago-de-arka','arma-arquimago-de-arka','weapon',170,'{clerig,mage}',1,true,false,false,null,null,null,5,null,null,16000,8000,null,null,null,'{"atk":88,"crit":3,"kind":"magic","bonus":{"dark":37}}'),
('arma-campeao-de-eldravya','arma-campeao-de-eldravya','weapon',170,'{glad}',1,true,false,false,null,null,null,5,null,null,16000,8000,null,null,null,'{"atk":88,"crit":3,"kind":"slash","bonus":{"holy":37}}'),
('arma-crepusculo-de-sylvaren','arma-crepusculo-de-sylvaren','weapon',170,'{arch}',2,true,false,false,null,null,null,5,null,null,16000,8000,null,null,null,'{"atk":122,"crit":3,"kind":"pierce","bonus":{"dark":44}}'),
('arma-discipulo-de-ryukuzan','arma-discipulo-de-ryukuzan','weapon',110,'{monk}',2,true,false,false,null,null,null,3,null,null,5200,2600,null,null,null,'{"atk":79,"crit":1,"kind":"pierce","bonus":{"nature":29}}'),
('arma-dragao-de-ryukuzan','arma-dragao-de-ryukuzan','weapon',170,'{monk}',2,true,false,false,null,null,null,5,null,null,16000,8000,null,null,null,'{"atk":122,"crit":3,"kind":"blunt","bonus":{"holy":44}}'),
('arma-forja-viva-de-thrundar','arma-forja-viva-de-thrundar','weapon',170,'{dwarf}',2,true,false,false,null,null,null,5,null,null,16000,8000,null,null,null,'{"atk":122,"crit":3,"kind":"slash","bonus":{"fire":44}}'),
('arma-guarda-de-thrundar','arma-guarda-de-thrundar','weapon',110,'{dwarf}',2,true,false,false,null,null,null,3,null,null,5200,2600,null,null,null,'{"atk":79,"crit":1,"kind":"slash","bonus":{"fire":29}}'),
('arma-guarda-real-de-eldravya','arma-guarda-real-de-eldravya','weapon',140,'{glad}',1,true,false,false,null,null,null,4,null,null,9800,4900,null,null,null,'{"atk":73,"crit":2,"kind":"slash","bonus":{"holy":31}}'),
('arma-incendiario-de-arka','arma-incendiario-de-arka','weapon',140,'{pyro}',1,true,false,false,null,null,null,4,null,null,9800,4900,null,null,null,'{"atk":73,"crit":2,"kind":"magic","bonus":{"fire":31}}'),
('arma-jarl-de-skaldheim','arma-jarl-de-skaldheim','weapon',140,'{viking}',1,true,false,false,null,null,null,4,null,null,9800,4900,null,null,null,'{"atk":73,"crit":2,"kind":"slash","bonus":{"ice":31}}'),
('arma-lobo-de-skaldheim','arma-lobo-de-skaldheim','weapon',110,'{viking}',1,true,false,false,null,null,null,3,null,null,5200,2600,null,null,null,'{"atk":57,"crit":1,"kind":"slash","bonus":{"ice":24}}'),
('arma-luar-de-sylvaren','arma-luar-de-sylvaren','weapon',140,'{arch}',2,true,false,false,null,null,null,4,null,null,9800,4900,null,null,null,'{"atk":101,"crit":2,"kind":"pierce","bonus":{"ice":36}}'),
('arma-magistrado-de-arka','arma-magistrado-de-arka','weapon',140,'{clerig,mage}',1,true,false,false,null,null,null,4,null,null,9800,4900,null,null,null,'{"atk":73,"crit":2,"kind":"magic","bonus":{"ice":31}}'),
('arma-mestre-de-ryukuzan','arma-mestre-de-ryukuzan','weapon',140,'{monk}',2,true,false,false,null,null,null,4,null,null,9800,4900,null,null,null,'{"atk":101,"crit":2,"kind":"slash","bonus":{"nature":36}}'),
('arma-mestre-ferreiro-de-thrundar','arma-mestre-ferreiro-de-thrundar','weapon',140,'{dwarf}',2,true,false,false,null,null,null,4,null,null,9800,4900,null,null,null,'{"atk":101,"crit":2,"kind":"blunt","bonus":{"fire":36}}'),
('arma-novica-de-kadesh-ael','arma-novica-de-kadesh-ael','weapon',110,'{clerig}',1,true,false,false,null,null,null,3,null,null,5200,2600,null,null,null,'{"atk":57,"crit":1,"kind":"holy","bonus":{"holy":24}}'),
('arma-outono-de-sylvaren','arma-outono-de-sylvaren','weapon',110,'{arch}',2,true,false,false,null,null,null,3,null,null,5200,2600,null,null,null,'{"atk":79,"crit":1,"kind":"pierce","bonus":{"nature":29}}'),
('arma-sacerdotisa-de-kadesh-ael','arma-sacerdotisa-de-kadesh-ael','weapon',140,'{clerig}',1,true,false,false,null,null,null,4,null,null,9800,4900,null,null,null,'{"atk":73,"crit":2,"kind":"holy","bonus":{"holy":31}}'),
('arma-senhor-das-cinzas','arma-senhor-das-cinzas','weapon',170,'{pyro}',1,true,false,false,null,null,null,5,null,null,16000,8000,null,null,null,'{"atk":88,"crit":3,"kind":"magic","bonus":{"fire":37}}'),
('arma-sentinela-de-eldravya','arma-sentinela-de-eldravya','weapon',110,'{glad}',1,true,false,false,null,null,null,3,null,null,5200,2600,null,null,null,'{"atk":57,"crit":1,"kind":"slash","bonus":{"holy":24}}'),
('arma-trovao-de-skaldheim','arma-trovao-de-skaldheim','weapon',170,'{viking}',1,true,false,false,null,null,null,5,null,null,16000,8000,null,null,null,'{"atk":88,"crit":3,"kind":"slash","bonus":{"holy":37}}'),
('botas-acolito-das-cinzas','botas-acolito-das-cinzas','boots',110,'{pyro}',0,true,false,false,null,null,null,3,null,null,2340,1170,null,null,null,'{"def":9,"mdef":18,"resist":{"poison":7},"capacity":1}'),
('botas-adepto-de-arka','botas-adepto-de-arka','boots',110,'{clerig,mage}',0,true,false,false,null,null,null,3,null,null,2340,1170,null,null,null,'{"def":9,"mdef":18,"resist":{"poison":7},"capacity":1}'),
('botas-anjo-hazael','botas-anjo-hazael','boots',170,'{clerig}',0,true,false,false,null,null,null,5,null,null,7200,3600,null,null,null,'{"def":15,"mdef":28,"resist":{"dark":10,"fire":7},"capacity":3}'),
('botas-arquimago-de-arka','botas-arquimago-de-arka','boots',170,'{clerig,mage}',0,true,false,false,null,null,null,5,null,null,7200,3600,null,null,null,'{"def":15,"mdef":28,"resist":{"dark":5,"fire":7},"capacity":3}'),
('botas-campeao-de-eldravya','botas-campeao-de-eldravya','boots',170,'{glad}',0,true,false,false,null,null,null,5,null,null,7200,3600,null,null,null,'{"def":28,"mdef":12,"resist":{"dark":5,"fire":7},"capacity":3}'),
('botas-crepusculo-de-sylvaren','botas-crepusculo-de-sylvaren','boots',170,'{arch}',0,true,false,false,null,null,null,5,null,null,7200,3600,null,null,null,'{"def":21,"mdef":17,"resist":{"dark":5,"fire":7},"capacity":3}'),
('botas-discipulo-de-ryukuzan','botas-discipulo-de-ryukuzan','boots',110,'{monk}',0,true,false,false,null,null,null,3,null,null,2340,1170,null,null,null,'{"def":13,"mdef":11,"resist":{"poison":7},"capacity":1}'),
('botas-dragao-de-ryukuzan','botas-dragao-de-ryukuzan','boots',170,'{monk}',0,true,false,false,null,null,null,5,null,null,7200,3600,null,null,null,'{"def":21,"mdef":17,"resist":{"dark":5,"fire":7},"capacity":3}'),
('botas-forja-viva-de-thrundar','botas-forja-viva-de-thrundar','boots',170,'{dwarf}',0,true,false,false,null,null,null,5,null,null,7200,3600,null,null,null,'{"def":28,"mdef":12,"resist":{"dark":5,"fire":7},"capacity":3}'),
('botas-guarda-de-thrundar','botas-guarda-de-thrundar','boots',110,'{dwarf}',0,true,false,false,null,null,null,3,null,null,2340,1170,null,null,null,'{"def":18,"mdef":8,"resist":{"poison":7},"capacity":1}'),
('botas-guarda-real-de-eldravya','botas-guarda-real-de-eldravya','boots',140,'{glad}',0,true,false,false,null,null,null,4,null,null,4410,2205,null,null,null,'{"def":23,"mdef":10,"resist":{"fire":7},"capacity":2}'),
('botas-incendiario-de-arka','botas-incendiario-de-arka','boots',140,'{pyro}',0,true,false,false,null,null,null,4,null,null,4410,2205,null,null,null,'{"def":12,"mdef":23,"resist":{"fire":7},"capacity":2}'),
('botas-jarl-de-skaldheim','botas-jarl-de-skaldheim','boots',140,'{viking}',0,true,false,false,null,null,null,4,null,null,4410,2205,null,null,null,'{"def":23,"mdef":10,"resist":{"fire":7},"capacity":2}'),
('botas-lobo-de-skaldheim','botas-lobo-de-skaldheim','boots',110,'{viking}',0,true,false,false,null,null,null,3,null,null,2340,1170,null,null,null,'{"def":18,"mdef":8,"resist":{"poison":7},"capacity":1}'),
('botas-luar-de-sylvaren','botas-luar-de-sylvaren','boots',140,'{arch}',0,true,false,false,null,null,null,4,null,null,4410,2205,null,null,null,'{"def":17,"mdef":14,"resist":{"fire":7},"capacity":2}'),
('botas-magistrado-de-arka','botas-magistrado-de-arka','boots',140,'{clerig,mage}',0,true,false,false,null,null,null,4,null,null,4410,2205,null,null,null,'{"def":12,"mdef":23,"resist":{"fire":7},"capacity":2}'),
('botas-mestre-de-ryukuzan','botas-mestre-de-ryukuzan','boots',140,'{monk}',0,true,false,false,null,null,null,4,null,null,4410,2205,null,null,null,'{"def":17,"mdef":14,"resist":{"fire":7},"capacity":2}'),
('botas-mestre-ferreiro-de-thrundar','botas-mestre-ferreiro-de-thrundar','boots',140,'{dwarf}',0,true,false,false,null,null,null,4,null,null,4410,2205,null,null,null,'{"def":23,"mdef":10,"resist":{"fire":7},"capacity":2}'),
('botas-novica-de-kadesh-ael','botas-novica-de-kadesh-ael','boots',110,'{clerig}',0,true,false,false,null,null,null,3,null,null,2340,1170,null,null,null,'{"def":9,"mdef":18,"resist":{"poison":7},"capacity":1}'),
('botas-outono-de-sylvaren','botas-outono-de-sylvaren','boots',110,'{arch}',0,true,false,false,null,null,null,3,null,null,2340,1170,null,null,null,'{"def":13,"mdef":11,"resist":{"poison":7},"capacity":1}'),
('botas-sacerdotisa-de-kadesh-ael','botas-sacerdotisa-de-kadesh-ael','boots',140,'{clerig}',0,true,false,false,null,null,null,4,null,null,4410,2205,null,null,null,'{"def":12,"mdef":23,"resist":{"fire":7},"capacity":2}'),
('botas-senhor-das-cinzas','botas-senhor-das-cinzas','boots',170,'{pyro}',0,true,false,false,null,null,null,5,null,null,7200,3600,null,null,null,'{"def":15,"mdef":28,"resist":{"dark":5,"fire":7},"capacity":3}'),
('botas-sentinela-de-eldravya','botas-sentinela-de-eldravya','boots',110,'{glad}',0,true,false,false,null,null,null,3,null,null,2340,1170,null,null,null,'{"def":18,"mdef":8,"resist":{"poison":7},"capacity":1}'),
('botas-trovao-de-skaldheim','botas-trovao-de-skaldheim','boots',170,'{viking}',0,true,false,false,null,null,null,5,null,null,7200,3600,null,null,null,'{"def":28,"mdef":12,"resist":{"dark":5,"fire":7},"capacity":3}'),
('elmo-acolito-das-cinzas','elmo-acolito-das-cinzas','helmet',110,'{pyro}',0,true,false,false,null,null,null,3,null,null,2600,1300,null,null,null,'{"mp":22,"def":11,"mdef":21,"resist":{"poison":8}}'),
('elmo-adepto-de-arka','elmo-adepto-de-arka','helmet',110,'{clerig,mage}',0,true,false,false,null,null,null,3,null,null,2600,1300,null,null,null,'{"mp":22,"def":11,"mdef":21,"resist":{"poison":8}}'),
('elmo-anjo-hazael','elmo-anjo-hazael','helmet',170,'{clerig}',0,true,false,false,null,null,null,5,null,null,8000,4000,null,null,null,'{"mp":34,"def":17,"mdef":33,"resist":{"dark":12,"fire":8}}'),
('elmo-arquimago-de-arka','elmo-arquimago-de-arka','helmet',170,'{clerig,mage}',0,true,false,false,null,null,null,5,null,null,8000,4000,null,null,null,'{"mp":34,"def":17,"mdef":33,"resist":{"dark":6,"fire":8}}'),
('elmo-campeao-de-eldravya','elmo-campeao-de-eldravya','helmet',170,'{glad}',0,true,false,false,null,null,null,5,null,null,8000,4000,null,null,null,'{"hp":34,"def":32,"mdef":14,"resist":{"dark":6,"fire":8}}'),
('elmo-crepusculo-de-sylvaren','elmo-crepusculo-de-sylvaren','helmet',170,'{arch}',0,true,false,false,null,null,null,5,null,null,8000,4000,null,null,null,'{"hp":34,"def":24,"mdef":19,"resist":{"dark":6,"fire":8}}'),
('elmo-discipulo-de-ryukuzan','elmo-discipulo-de-ryukuzan','helmet',110,'{monk}',0,true,false,false,null,null,null,3,null,null,2600,1300,null,null,null,'{"hp":22,"def":15,"mdef":13,"resist":{"poison":8}}'),
('elmo-dragao-de-ryukuzan','elmo-dragao-de-ryukuzan','helmet',170,'{monk}',0,true,false,false,null,null,null,5,null,null,8000,4000,null,null,null,'{"hp":34,"def":24,"mdef":19,"resist":{"dark":6,"fire":8}}'),
('elmo-forja-viva-de-thrundar','elmo-forja-viva-de-thrundar','helmet',170,'{dwarf}',0,true,false,false,null,null,null,5,null,null,8000,4000,null,null,null,'{"hp":34,"def":32,"mdef":14,"resist":{"dark":6,"fire":8}}'),
('elmo-guarda-de-thrundar','elmo-guarda-de-thrundar','helmet',110,'{dwarf}',0,true,false,false,null,null,null,3,null,null,2600,1300,null,null,null,'{"hp":22,"def":21,"mdef":9,"resist":{"poison":8}}'),
('elmo-guarda-real-de-eldravya','elmo-guarda-real-de-eldravya','helmet',140,'{glad}',0,true,false,false,null,null,null,4,null,null,4900,2450,null,null,null,'{"hp":28,"def":26,"mdef":12,"resist":{"fire":8}}'),
('elmo-incendiario-de-arka','elmo-incendiario-de-arka','helmet',140,'{pyro}',0,true,false,false,null,null,null,4,null,null,4900,2450,null,null,null,'{"mp":28,"def":14,"mdef":27,"resist":{"fire":8}}'),
('elmo-jarl-de-skaldheim','elmo-jarl-de-skaldheim','helmet',140,'{viking}',0,true,false,false,null,null,null,4,null,null,4900,2450,null,null,null,'{"hp":28,"def":26,"mdef":12,"resist":{"fire":8}}'),
('elmo-lobo-de-skaldheim','elmo-lobo-de-skaldheim','helmet',110,'{viking}',0,true,false,false,null,null,null,3,null,null,2600,1300,null,null,null,'{"hp":22,"def":21,"mdef":9,"resist":{"poison":8}}'),
('elmo-luar-de-sylvaren','elmo-luar-de-sylvaren','helmet',140,'{arch}',0,true,false,false,null,null,null,4,null,null,4900,2450,null,null,null,'{"hp":28,"def":20,"mdef":16,"resist":{"fire":8}}'),
('elmo-magistrado-de-arka','elmo-magistrado-de-arka','helmet',140,'{clerig,mage}',0,true,false,false,null,null,null,4,null,null,4900,2450,null,null,null,'{"mp":28,"def":14,"mdef":27,"resist":{"fire":8}}'),
('elmo-mestre-de-ryukuzan','elmo-mestre-de-ryukuzan','helmet',140,'{monk}',0,true,false,false,null,null,null,4,null,null,4900,2450,null,null,null,'{"hp":28,"def":20,"mdef":16,"resist":{"fire":8}}'),
('elmo-mestre-ferreiro-de-thrundar','elmo-mestre-ferreiro-de-thrundar','helmet',140,'{dwarf}',0,true,false,false,null,null,null,4,null,null,4900,2450,null,null,null,'{"hp":28,"def":26,"mdef":12,"resist":{"fire":8}}'),
('elmo-novica-de-kadesh-ael','elmo-novica-de-kadesh-ael','helmet',110,'{clerig}',0,true,false,false,null,null,null,3,null,null,2600,1300,null,null,null,'{"mp":22,"def":11,"mdef":21,"resist":{"poison":8}}'),
('elmo-outono-de-sylvaren','elmo-outono-de-sylvaren','helmet',110,'{arch}',0,true,false,false,null,null,null,3,null,null,2600,1300,null,null,null,'{"hp":22,"def":15,"mdef":13,"resist":{"poison":8}}'),
('elmo-sacerdotisa-de-kadesh-ael','elmo-sacerdotisa-de-kadesh-ael','helmet',140,'{clerig}',0,true,false,false,null,null,null,4,null,null,4900,2450,null,null,null,'{"mp":28,"def":14,"mdef":27,"resist":{"fire":8}}'),
('elmo-senhor-das-cinzas','elmo-senhor-das-cinzas','helmet',170,'{pyro}',0,true,false,false,null,null,null,5,null,null,8000,4000,null,null,null,'{"mp":34,"def":17,"mdef":33,"resist":{"dark":6,"fire":8}}'),
('elmo-sentinela-de-eldravya','elmo-sentinela-de-eldravya','helmet',110,'{glad}',0,true,false,false,null,null,null,3,null,null,2600,1300,null,null,null,'{"hp":22,"def":21,"mdef":9,"resist":{"poison":8}}'),
('elmo-trovao-de-skaldheim','elmo-trovao-de-skaldheim','helmet',170,'{viking}',0,true,false,false,null,null,null,5,null,null,8000,4000,null,null,null,'{"hp":34,"def":32,"mdef":14,"resist":{"dark":6,"fire":8}}'),
('peito-acolito-das-cinzas','peito-acolito-das-cinzas','chest',110,'{pyro}',0,true,false,false,null,null,null,3,null,null,4160,2080,null,null,null,'{"mp":55,"def":21,"mdef":41,"resist":{"poison":13},"capacity":2}'),
('peito-adepto-de-arka','peito-adepto-de-arka','chest',110,'{clerig,mage}',0,true,false,false,null,null,null,3,null,null,4160,2080,null,null,null,'{"mp":55,"def":21,"mdef":41,"resist":{"poison":13},"capacity":2}'),
('peito-anjo-hazael','peito-anjo-hazael','chest',170,'{clerig}',0,true,false,false,null,null,null,5,null,null,12800,6400,null,null,null,'{"mp":85,"def":32,"mdef":63,"resist":{"dark":20,"fire":13},"capacity":6,"elements":{"holy":12}}'),
('peito-arquimago-de-arka','peito-arquimago-de-arka','chest',170,'{clerig,mage}',0,true,false,false,null,null,null,5,null,null,12800,6400,null,null,null,'{"mp":85,"def":32,"mdef":63,"resist":{"dark":10,"fire":13},"capacity":6}'),
('peito-campeao-de-eldravya','peito-campeao-de-eldravya','chest',170,'{glad}',0,true,false,false,null,null,null,5,null,null,12800,6400,null,null,null,'{"hp":102,"def":61,"mdef":27,"resist":{"dark":10,"fire":13},"capacity":6}'),
('peito-crepusculo-de-sylvaren','peito-crepusculo-de-sylvaren','chest',170,'{arch}',0,true,false,false,null,null,null,5,null,null,12800,6400,null,null,null,'{"hp":59,"def":46,"crit":4,"mdef":37,"resist":{"dark":10,"fire":13},"capacity":6}'),
('peito-discipulo-de-ryukuzan','peito-discipulo-de-ryukuzan','chest',110,'{monk}',0,true,false,false,null,null,null,3,null,null,4160,2080,null,null,null,'{"hp":39,"def":30,"crit":2,"mdef":24,"resist":{"poison":13},"capacity":2}'),
('peito-dragao-de-ryukuzan','peito-dragao-de-ryukuzan','chest',170,'{monk}',0,true,false,false,null,null,null,5,null,null,12800,6400,null,null,null,'{"hp":59,"def":46,"crit":4,"mdef":37,"resist":{"dark":10,"fire":13},"capacity":6}'),
('peito-forja-viva-de-thrundar','peito-forja-viva-de-thrundar','chest',170,'{dwarf}',0,true,false,false,null,null,null,5,null,null,12800,6400,null,null,null,'{"hp":102,"def":61,"mdef":27,"resist":{"dark":10,"fire":13},"capacity":6}'),
('peito-guarda-de-thrundar','peito-guarda-de-thrundar','chest',110,'{dwarf}',0,true,false,false,null,null,null,3,null,null,4160,2080,null,null,null,'{"hp":66,"def":40,"mdef":18,"resist":{"poison":13},"capacity":2}'),
('peito-guarda-real-de-eldravya','peito-guarda-real-de-eldravya','chest',140,'{glad}',0,true,false,false,null,null,null,4,null,null,7840,3920,null,null,null,'{"hp":84,"def":50,"mdef":22,"resist":{"fire":13},"capacity":4}'),
('peito-incendiario-de-arka','peito-incendiario-de-arka','chest',140,'{pyro}',0,true,false,false,null,null,null,4,null,null,7840,3920,null,null,null,'{"mp":70,"def":27,"mdef":52,"resist":{"fire":13},"capacity":4}'),
('peito-jarl-de-skaldheim','peito-jarl-de-skaldheim','chest',140,'{viking}',0,true,false,false,null,null,null,4,null,null,7840,3920,null,null,null,'{"hp":84,"def":50,"mdef":22,"resist":{"fire":13},"capacity":4}'),
('peito-lobo-de-skaldheim','peito-lobo-de-skaldheim','chest',110,'{viking}',0,true,false,false,null,null,null,3,null,null,4160,2080,null,null,null,'{"hp":66,"def":40,"mdef":18,"resist":{"poison":13},"capacity":2}'),
('peito-luar-de-sylvaren','peito-luar-de-sylvaren','chest',140,'{arch}',0,true,false,false,null,null,null,4,null,null,7840,3920,null,null,null,'{"hp":49,"def":38,"crit":3,"mdef":31,"resist":{"fire":13},"capacity":4}'),
('peito-magistrado-de-arka','peito-magistrado-de-arka','chest',140,'{clerig,mage}',0,true,false,false,null,null,null,4,null,null,7840,3920,null,null,null,'{"mp":70,"def":27,"mdef":52,"resist":{"fire":13},"capacity":4}'),
('peito-mestre-de-ryukuzan','peito-mestre-de-ryukuzan','chest',140,'{monk}',0,true,false,false,null,null,null,4,null,null,7840,3920,null,null,null,'{"hp":49,"def":38,"crit":3,"mdef":31,"resist":{"fire":13},"capacity":4}'),
('peito-mestre-ferreiro-de-thrundar','peito-mestre-ferreiro-de-thrundar','chest',140,'{dwarf}',0,true,false,false,null,null,null,4,null,null,7840,3920,null,null,null,'{"hp":84,"def":50,"mdef":22,"resist":{"fire":13},"capacity":4}'),
('peito-novica-de-kadesh-ael','peito-novica-de-kadesh-ael','chest',110,'{clerig}',0,true,false,false,null,null,null,3,null,null,4160,2080,null,null,null,'{"mp":55,"def":21,"mdef":41,"resist":{"poison":13},"capacity":2}'),
('peito-outono-de-sylvaren','peito-outono-de-sylvaren','chest',110,'{arch}',0,true,false,false,null,null,null,3,null,null,4160,2080,null,null,null,'{"hp":39,"def":30,"crit":2,"mdef":24,"resist":{"poison":13},"capacity":2}'),
('peito-sacerdotisa-de-kadesh-ael','peito-sacerdotisa-de-kadesh-ael','chest',140,'{clerig}',0,true,false,false,null,null,null,4,null,null,7840,3920,null,null,null,'{"mp":70,"def":27,"mdef":52,"resist":{"fire":13},"capacity":4}'),
('peito-senhor-das-cinzas','peito-senhor-das-cinzas','chest',170,'{pyro}',0,true,false,false,null,null,null,5,null,null,12800,6400,null,null,null,'{"mp":85,"def":32,"mdef":63,"resist":{"dark":10,"fire":13},"capacity":6}'),
('peito-sentinela-de-eldravya','peito-sentinela-de-eldravya','chest',110,'{glad}',0,true,false,false,null,null,null,3,null,null,4160,2080,null,null,null,'{"hp":66,"def":40,"mdef":18,"resist":{"poison":13},"capacity":2}'),
('peito-trovao-de-skaldheim','peito-trovao-de-skaldheim','chest',170,'{viking}',0,true,false,false,null,null,null,5,null,null,12800,6400,null,null,null,'{"hp":102,"def":61,"mdef":27,"resist":{"dark":10,"fire":13},"capacity":6}'),
('pernas-acolito-das-cinzas','pernas-acolito-das-cinzas','legs',110,'{pyro}',0,true,false,false,null,null,null,3,null,null,3380,1690,null,null,null,'{"def":16,"mdef":32,"resist":{"poison":10}}'),
('pernas-adepto-de-arka','pernas-adepto-de-arka','legs',110,'{clerig,mage}',0,true,false,false,null,null,null,3,null,null,3380,1690,null,null,null,'{"def":16,"mdef":32,"resist":{"poison":10}}'),
('pernas-anjo-hazael','pernas-anjo-hazael','legs',170,'{clerig}',0,true,false,false,null,null,null,5,null,null,10400,5200,null,null,null,'{"def":25,"mdef":49,"resist":{"dark":16,"fire":10}}'),
('pernas-arquimago-de-arka','pernas-arquimago-de-arka','legs',170,'{clerig,mage}',0,true,false,false,null,null,null,5,null,null,10400,5200,null,null,null,'{"def":25,"mdef":49,"resist":{"dark":8,"fire":10}}'),
('pernas-campeao-de-eldravya','pernas-campeao-de-eldravya','legs',170,'{glad}',0,true,false,false,null,null,null,5,null,null,10400,5200,null,null,null,'{"def":48,"mdef":21,"resist":{"dark":8,"fire":10}}'),
('pernas-crepusculo-de-sylvaren','pernas-crepusculo-de-sylvaren','legs',170,'{arch}',0,true,false,false,null,null,null,5,null,null,10400,5200,null,null,null,'{"def":36,"mdef":29,"resist":{"dark":8,"fire":10}}'),
('pernas-discipulo-de-ryukuzan','pernas-discipulo-de-ryukuzan','legs',110,'{monk}',0,true,false,false,null,null,null,3,null,null,3380,1690,null,null,null,'{"def":23,"mdef":19,"resist":{"poison":10}}'),
('pernas-dragao-de-ryukuzan','pernas-dragao-de-ryukuzan','legs',170,'{monk}',0,true,false,false,null,null,null,5,null,null,10400,5200,null,null,null,'{"def":36,"mdef":29,"resist":{"dark":8,"fire":10}}'),
('pernas-forja-viva-de-thrundar','pernas-forja-viva-de-thrundar','legs',170,'{dwarf}',0,true,false,false,null,null,null,5,null,null,10400,5200,null,null,null,'{"def":48,"mdef":21,"resist":{"dark":8,"fire":10}}'),
('pernas-guarda-de-thrundar','pernas-guarda-de-thrundar','legs',110,'{dwarf}',0,true,false,false,null,null,null,3,null,null,3380,1690,null,null,null,'{"def":31,"mdef":14,"resist":{"poison":10}}'),
('pernas-guarda-real-de-eldravya','pernas-guarda-real-de-eldravya','legs',140,'{glad}',0,true,false,false,null,null,null,4,null,null,6370,3185,null,null,null,'{"def":39,"mdef":17,"resist":{"fire":10}}'),
('pernas-incendiario-de-arka','pernas-incendiario-de-arka','legs',140,'{pyro}',0,true,false,false,null,null,null,4,null,null,6370,3185,null,null,null,'{"def":21,"mdef":40,"resist":{"fire":10}}'),
('pernas-jarl-de-skaldheim','pernas-jarl-de-skaldheim','legs',140,'{viking}',0,true,false,false,null,null,null,4,null,null,6370,3185,null,null,null,'{"def":39,"mdef":17,"resist":{"fire":10}}'),
('pernas-lobo-de-skaldheim','pernas-lobo-de-skaldheim','legs',110,'{viking}',0,true,false,false,null,null,null,3,null,null,3380,1690,null,null,null,'{"def":31,"mdef":14,"resist":{"poison":10}}'),
('pernas-luar-de-sylvaren','pernas-luar-de-sylvaren','legs',140,'{arch}',0,true,false,false,null,null,null,4,null,null,6370,3185,null,null,null,'{"def":29,"mdef":24,"resist":{"fire":10}}'),
('pernas-magistrado-de-arka','pernas-magistrado-de-arka','legs',140,'{clerig,mage}',0,true,false,false,null,null,null,4,null,null,6370,3185,null,null,null,'{"def":21,"mdef":40,"resist":{"fire":10}}'),
('pernas-mestre-de-ryukuzan','pernas-mestre-de-ryukuzan','legs',140,'{monk}',0,true,false,false,null,null,null,4,null,null,6370,3185,null,null,null,'{"def":29,"mdef":24,"resist":{"fire":10}}'),
('pernas-mestre-ferreiro-de-thrundar','pernas-mestre-ferreiro-de-thrundar','legs',140,'{dwarf}',0,true,false,false,null,null,null,4,null,null,6370,3185,null,null,null,'{"def":39,"mdef":17,"resist":{"fire":10}}'),
('pernas-novica-de-kadesh-ael','pernas-novica-de-kadesh-ael','legs',110,'{clerig}',0,true,false,false,null,null,null,3,null,null,3380,1690,null,null,null,'{"def":16,"mdef":32,"resist":{"poison":10}}'),
('pernas-outono-de-sylvaren','pernas-outono-de-sylvaren','legs',110,'{arch}',0,true,false,false,null,null,null,3,null,null,3380,1690,null,null,null,'{"def":23,"mdef":19,"resist":{"poison":10}}'),
('pernas-sacerdotisa-de-kadesh-ael','pernas-sacerdotisa-de-kadesh-ael','legs',140,'{clerig}',0,true,false,false,null,null,null,4,null,null,6370,3185,null,null,null,'{"def":21,"mdef":40,"resist":{"fire":10}}'),
('pernas-senhor-das-cinzas','pernas-senhor-das-cinzas','legs',170,'{pyro}',0,true,false,false,null,null,null,5,null,null,10400,5200,null,null,null,'{"def":25,"mdef":49,"resist":{"dark":8,"fire":10}}'),
('pernas-sentinela-de-eldravya','pernas-sentinela-de-eldravya','legs',110,'{glad}',0,true,false,false,null,null,null,3,null,null,3380,1690,null,null,null,'{"def":31,"mdef":14,"resist":{"poison":10}}'),
('pernas-trovao-de-skaldheim','pernas-trovao-de-skaldheim','legs',170,'{viking}',0,true,false,false,null,null,null,5,null,null,10400,5200,null,null,null,'{"def":48,"mdef":21,"resist":{"dark":8,"fire":10}}')
on conflict(id) do nothing;
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select i.id||'~'||j,i.id,i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,i.raridade,i.grupo,null,i.preco,i.venda,
 case when j<10 then i.id||'~'||(j+1) end,case when j<10 then round((10+10*i.nivel)*(j+1)*(j+1)*(1+.5*i.raridade)) end,i.mana,
 i.atributos||jsonb_build_object(k.k,(i.atributos->>k.k)::numeric+greatest(j*case when k.k in('hp','mp') then 5 else 1 end,floor((i.atributos->>k.k)::numeric*.04*j+.5)))
from rp_pixel_private.cat_itens i cross join generate_series(1,10) j
cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o) where coalesce((i.atributos->>k)::numeric,0)<>0 order by o limit 1) k
where i.base=i.id and i.nivel in(110,140,170) and i.loja is null and i.kit and i.fonte is null and i.slot is not null on conflict(id) do nothing;
update rp_pixel_private.cat_itens i set forja=i.id||'~1',forja_custo=round((10+10*i.nivel)*(1+.5*i.raridade)) where i.base=i.id and i.nivel in(110,140,170) and i.loja is null and i.kit and i.fonte is null and i.slot is not null;
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('jsonb_each_text(c->''equipment'') e join' in src)=0 then
  antes:=src;src:=replace(src,$a$      if n>19+coalesce((select (atributos->>'capacity')::int from rp_pixel_private.cat_itens where id=c->'equipment'->>'bag'),0) and n>=rp_pixel_private.ocupa(c0->'bag') then erro:='cheia'; end if;$a$,$b$      if n>19+coalesce((select sum((t.atributos->>'capacity')::int) from jsonb_each_text(c->'equipment') e join rp_pixel_private.cat_itens t on t.id=e.value),0) and n>=rp_pixel_private.ocupa(c0->'bag') then erro:='cheia'; end if;$b$);
  if src=antes then raise exception 'conjuntos: trecho do limite da mochila mudou'; end if;
  execute src;
 end if;
end $migration$;
