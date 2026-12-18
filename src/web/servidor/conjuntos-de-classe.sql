-- Conjuntos de classe do nível 110, 140 e 170 (120 peças, só caem em caçada) e o fim das capas.
-- 1. Capas: saem do catálogo (com os graus de forja) e das mochilas e do corpo de quem tiver. As marcas de Poeira das outras peças seguem no lugar.
-- 2. Peças novas e os graus de forja delas (mesma conta do catálogo). Não são vendidas na loja. Cada peça é de uma classe só.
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
-- id|classe|mãos|nível|preço|atributos. O espaço vem do começo do id; raridade 3, 4 ou 5 conforme o nível; venda = metade do preço.
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,raridade,preco,venda,atributos)
select l[1],l[1],case split_part(l[1],'-',1) when 'arma' then 'weapon' when 'elmo' then 'helmet' when 'peito' then 'chest' when 'pernas' then 'legs' else 'boots' end,
 l[4]::int,array[l[2]],l[3]::int,true,false,false,(l[4]::int-110)/30+3,l[5]::int,l[5]::int/2,l[6]::jsonb
from regexp_split_to_table($itens$arma-acolito-das-cinzas|pyro|1|110|5200|{"atk":57,"crit":1,"kind":"magic","bonus":{"fire":24}}
arma-adepto-de-arka|mage|1|110|5200|{"atk":57,"crit":1,"kind":"magic","bonus":{"dark":24}}
arma-anjo-hazael|clerig|1|170|16000|{"atk":88,"crit":3,"kind":"holy","bonus":{"holy":37}}
arma-arquimago-de-arka|mage|1|170|16000|{"atk":88,"crit":3,"kind":"magic","bonus":{"dark":37}}
arma-campeao-de-eldravya|glad|1|170|16000|{"atk":88,"crit":3,"kind":"slash","bonus":{"holy":37}}
arma-crepusculo-de-sylvaren|arch|2|170|16000|{"atk":122,"crit":3,"kind":"pierce","bonus":{"dark":44}}
arma-discipulo-de-ryukuzan|monk|2|110|5200|{"atk":79,"crit":1,"kind":"pierce","bonus":{"nature":29}}
arma-dragao-de-ryukuzan|monk|2|170|16000|{"atk":122,"crit":3,"kind":"blunt","bonus":{"holy":44}}
arma-forja-viva-de-thrundar|dwarf|2|170|16000|{"atk":122,"crit":3,"kind":"slash","bonus":{"fire":44}}
arma-guarda-de-thrundar|dwarf|2|110|5200|{"atk":79,"crit":1,"kind":"slash","bonus":{"fire":29}}
arma-guarda-real-de-eldravya|glad|1|140|9800|{"atk":73,"crit":2,"kind":"slash","bonus":{"holy":31}}
arma-incendiario-de-arka|pyro|1|140|9800|{"atk":73,"crit":2,"kind":"magic","bonus":{"fire":31}}
arma-jarl-de-skaldheim|viking|1|140|9800|{"atk":73,"crit":2,"kind":"slash","bonus":{"ice":31}}
arma-lobo-de-skaldheim|viking|1|110|5200|{"atk":57,"crit":1,"kind":"slash","bonus":{"ice":24}}
arma-luar-de-sylvaren|arch|2|140|9800|{"atk":101,"crit":2,"kind":"pierce","bonus":{"ice":36}}
arma-magistrado-de-arka|mage|1|140|9800|{"atk":73,"crit":2,"kind":"magic","bonus":{"ice":31}}
arma-mestre-de-ryukuzan|monk|2|140|9800|{"atk":101,"crit":2,"kind":"slash","bonus":{"nature":36}}
arma-mestre-ferreiro-de-thrundar|dwarf|2|140|9800|{"atk":101,"crit":2,"kind":"blunt","bonus":{"fire":36}}
arma-novica-de-kadesh-ael|clerig|1|110|5200|{"atk":57,"crit":1,"kind":"holy","bonus":{"holy":24}}
arma-outono-de-sylvaren|arch|2|110|5200|{"atk":79,"crit":1,"kind":"pierce","bonus":{"nature":29}}
arma-sacerdotisa-de-kadesh-ael|clerig|1|140|9800|{"atk":73,"crit":2,"kind":"holy","bonus":{"holy":31}}
arma-senhor-das-cinzas|pyro|1|170|16000|{"atk":88,"crit":3,"kind":"magic","bonus":{"fire":37}}
arma-sentinela-de-eldravya|glad|1|110|5200|{"atk":57,"crit":1,"kind":"slash","bonus":{"holy":24}}
arma-trovao-de-skaldheim|viking|1|170|16000|{"atk":88,"crit":3,"kind":"slash","bonus":{"holy":37}}
botas-acolito-das-cinzas|pyro|0|110|2340|{"def":9,"mdef":18,"resist":{"poison":7},"capacity":1}
botas-adepto-de-arka|mage|0|110|2340|{"def":9,"mdef":18,"resist":{"poison":7},"capacity":1}
botas-anjo-hazael|clerig|0|170|7200|{"def":15,"mdef":28,"resist":{"dark":10,"fire":7},"capacity":3}
botas-arquimago-de-arka|mage|0|170|7200|{"def":15,"mdef":28,"resist":{"dark":5,"fire":7},"capacity":3}
botas-campeao-de-eldravya|glad|0|170|7200|{"def":28,"mdef":12,"resist":{"dark":5,"fire":7},"capacity":3}
botas-crepusculo-de-sylvaren|arch|0|170|7200|{"def":21,"mdef":17,"resist":{"dark":5,"fire":7},"capacity":3}
botas-discipulo-de-ryukuzan|monk|0|110|2340|{"def":13,"mdef":11,"resist":{"poison":7},"capacity":1}
botas-dragao-de-ryukuzan|monk|0|170|7200|{"def":21,"mdef":17,"resist":{"dark":5,"fire":7},"capacity":3}
botas-forja-viva-de-thrundar|dwarf|0|170|7200|{"def":28,"mdef":12,"resist":{"dark":5,"fire":7},"capacity":3}
botas-guarda-de-thrundar|dwarf|0|110|2340|{"def":18,"mdef":8,"resist":{"poison":7},"capacity":1}
botas-guarda-real-de-eldravya|glad|0|140|4410|{"def":23,"mdef":10,"resist":{"fire":7},"capacity":2}
botas-incendiario-de-arka|pyro|0|140|4410|{"def":12,"mdef":23,"resist":{"fire":7},"capacity":2}
botas-jarl-de-skaldheim|viking|0|140|4410|{"def":23,"mdef":10,"resist":{"fire":7},"capacity":2}
botas-lobo-de-skaldheim|viking|0|110|2340|{"def":18,"mdef":8,"resist":{"poison":7},"capacity":1}
botas-luar-de-sylvaren|arch|0|140|4410|{"def":17,"mdef":14,"resist":{"fire":7},"capacity":2}
botas-magistrado-de-arka|mage|0|140|4410|{"def":12,"mdef":23,"resist":{"fire":7},"capacity":2}
botas-mestre-de-ryukuzan|monk|0|140|4410|{"def":17,"mdef":14,"resist":{"fire":7},"capacity":2}
botas-mestre-ferreiro-de-thrundar|dwarf|0|140|4410|{"def":23,"mdef":10,"resist":{"fire":7},"capacity":2}
botas-novica-de-kadesh-ael|clerig|0|110|2340|{"def":9,"mdef":18,"resist":{"poison":7},"capacity":1}
botas-outono-de-sylvaren|arch|0|110|2340|{"def":13,"mdef":11,"resist":{"poison":7},"capacity":1}
botas-sacerdotisa-de-kadesh-ael|clerig|0|140|4410|{"def":12,"mdef":23,"resist":{"fire":7},"capacity":2}
botas-senhor-das-cinzas|pyro|0|170|7200|{"def":15,"mdef":28,"resist":{"dark":5,"fire":7},"capacity":3}
botas-sentinela-de-eldravya|glad|0|110|2340|{"def":18,"mdef":8,"resist":{"poison":7},"capacity":1}
botas-trovao-de-skaldheim|viking|0|170|7200|{"def":28,"mdef":12,"resist":{"dark":5,"fire":7},"capacity":3}
elmo-acolito-das-cinzas|pyro|0|110|2600|{"mp":22,"def":11,"mdef":21,"resist":{"poison":8}}
elmo-adepto-de-arka|mage|0|110|2600|{"mp":22,"def":11,"mdef":21,"resist":{"poison":8}}
elmo-anjo-hazael|clerig|0|170|8000|{"mp":34,"def":17,"mdef":33,"resist":{"dark":12,"fire":8}}
elmo-arquimago-de-arka|mage|0|170|8000|{"mp":34,"def":17,"mdef":33,"resist":{"dark":6,"fire":8}}
elmo-campeao-de-eldravya|glad|0|170|8000|{"hp":34,"def":32,"mdef":14,"resist":{"dark":6,"fire":8}}
elmo-crepusculo-de-sylvaren|arch|0|170|8000|{"hp":34,"def":24,"mdef":19,"resist":{"dark":6,"fire":8}}
elmo-discipulo-de-ryukuzan|monk|0|110|2600|{"hp":22,"def":15,"mdef":13,"resist":{"poison":8}}
elmo-dragao-de-ryukuzan|monk|0|170|8000|{"hp":34,"def":24,"mdef":19,"resist":{"dark":6,"fire":8}}
elmo-forja-viva-de-thrundar|dwarf|0|170|8000|{"hp":34,"def":32,"mdef":14,"resist":{"dark":6,"fire":8}}
elmo-guarda-de-thrundar|dwarf|0|110|2600|{"hp":22,"def":21,"mdef":9,"resist":{"poison":8}}
elmo-guarda-real-de-eldravya|glad|0|140|4900|{"hp":28,"def":26,"mdef":12,"resist":{"fire":8}}
elmo-incendiario-de-arka|pyro|0|140|4900|{"mp":28,"def":14,"mdef":27,"resist":{"fire":8}}
elmo-jarl-de-skaldheim|viking|0|140|4900|{"hp":28,"def":26,"mdef":12,"resist":{"fire":8}}
elmo-lobo-de-skaldheim|viking|0|110|2600|{"hp":22,"def":21,"mdef":9,"resist":{"poison":8}}
elmo-luar-de-sylvaren|arch|0|140|4900|{"hp":28,"def":20,"mdef":16,"resist":{"fire":8}}
elmo-magistrado-de-arka|mage|0|140|4900|{"mp":28,"def":14,"mdef":27,"resist":{"fire":8}}
elmo-mestre-de-ryukuzan|monk|0|140|4900|{"hp":28,"def":20,"mdef":16,"resist":{"fire":8}}
elmo-mestre-ferreiro-de-thrundar|dwarf|0|140|4900|{"hp":28,"def":26,"mdef":12,"resist":{"fire":8}}
elmo-novica-de-kadesh-ael|clerig|0|110|2600|{"mp":22,"def":11,"mdef":21,"resist":{"poison":8}}
elmo-outono-de-sylvaren|arch|0|110|2600|{"hp":22,"def":15,"mdef":13,"resist":{"poison":8}}
elmo-sacerdotisa-de-kadesh-ael|clerig|0|140|4900|{"mp":28,"def":14,"mdef":27,"resist":{"fire":8}}
elmo-senhor-das-cinzas|pyro|0|170|8000|{"mp":34,"def":17,"mdef":33,"resist":{"dark":6,"fire":8}}
elmo-sentinela-de-eldravya|glad|0|110|2600|{"hp":22,"def":21,"mdef":9,"resist":{"poison":8}}
elmo-trovao-de-skaldheim|viking|0|170|8000|{"hp":34,"def":32,"mdef":14,"resist":{"dark":6,"fire":8}}
peito-acolito-das-cinzas|pyro|0|110|4160|{"mp":55,"def":21,"mdef":41,"resist":{"poison":13},"capacity":2}
peito-adepto-de-arka|mage|0|110|4160|{"mp":55,"def":21,"mdef":41,"resist":{"poison":13},"capacity":2}
peito-anjo-hazael|clerig|0|170|12800|{"mp":85,"def":32,"mdef":63,"resist":{"dark":20,"fire":13},"capacity":6,"elements":{"holy":12}}
peito-arquimago-de-arka|mage|0|170|12800|{"mp":85,"def":32,"mdef":63,"resist":{"dark":10,"fire":13},"capacity":6}
peito-campeao-de-eldravya|glad|0|170|12800|{"hp":102,"def":61,"mdef":27,"resist":{"dark":10,"fire":13},"capacity":6}
peito-crepusculo-de-sylvaren|arch|0|170|12800|{"hp":59,"def":46,"crit":4,"mdef":37,"resist":{"dark":10,"fire":13},"capacity":6}
peito-discipulo-de-ryukuzan|monk|0|110|4160|{"hp":39,"def":30,"crit":2,"mdef":24,"resist":{"poison":13},"capacity":2}
peito-dragao-de-ryukuzan|monk|0|170|12800|{"hp":59,"def":46,"crit":4,"mdef":37,"resist":{"dark":10,"fire":13},"capacity":6}
peito-forja-viva-de-thrundar|dwarf|0|170|12800|{"hp":102,"def":61,"mdef":27,"resist":{"dark":10,"fire":13},"capacity":6}
peito-guarda-de-thrundar|dwarf|0|110|4160|{"hp":66,"def":40,"mdef":18,"resist":{"poison":13},"capacity":2}
peito-guarda-real-de-eldravya|glad|0|140|7840|{"hp":84,"def":50,"mdef":22,"resist":{"fire":13},"capacity":4}
peito-incendiario-de-arka|pyro|0|140|7840|{"mp":70,"def":27,"mdef":52,"resist":{"fire":13},"capacity":4}
peito-jarl-de-skaldheim|viking|0|140|7840|{"hp":84,"def":50,"mdef":22,"resist":{"fire":13},"capacity":4}
peito-lobo-de-skaldheim|viking|0|110|4160|{"hp":66,"def":40,"mdef":18,"resist":{"poison":13},"capacity":2}
peito-luar-de-sylvaren|arch|0|140|7840|{"hp":49,"def":38,"crit":3,"mdef":31,"resist":{"fire":13},"capacity":4}
peito-magistrado-de-arka|mage|0|140|7840|{"mp":70,"def":27,"mdef":52,"resist":{"fire":13},"capacity":4}
peito-mestre-de-ryukuzan|monk|0|140|7840|{"hp":49,"def":38,"crit":3,"mdef":31,"resist":{"fire":13},"capacity":4}
peito-mestre-ferreiro-de-thrundar|dwarf|0|140|7840|{"hp":84,"def":50,"mdef":22,"resist":{"fire":13},"capacity":4}
peito-novica-de-kadesh-ael|clerig|0|110|4160|{"mp":55,"def":21,"mdef":41,"resist":{"poison":13},"capacity":2}
peito-outono-de-sylvaren|arch|0|110|4160|{"hp":39,"def":30,"crit":2,"mdef":24,"resist":{"poison":13},"capacity":2}
peito-sacerdotisa-de-kadesh-ael|clerig|0|140|7840|{"mp":70,"def":27,"mdef":52,"resist":{"fire":13},"capacity":4}
peito-senhor-das-cinzas|pyro|0|170|12800|{"mp":85,"def":32,"mdef":63,"resist":{"dark":10,"fire":13},"capacity":6}
peito-sentinela-de-eldravya|glad|0|110|4160|{"hp":66,"def":40,"mdef":18,"resist":{"poison":13},"capacity":2}
peito-trovao-de-skaldheim|viking|0|170|12800|{"hp":102,"def":61,"mdef":27,"resist":{"dark":10,"fire":13},"capacity":6}
pernas-acolito-das-cinzas|pyro|0|110|3380|{"def":16,"mdef":32,"resist":{"poison":10}}
pernas-adepto-de-arka|mage|0|110|3380|{"def":16,"mdef":32,"resist":{"poison":10}}
pernas-anjo-hazael|clerig|0|170|10400|{"def":25,"mdef":49,"resist":{"dark":16,"fire":10}}
pernas-arquimago-de-arka|mage|0|170|10400|{"def":25,"mdef":49,"resist":{"dark":8,"fire":10}}
pernas-campeao-de-eldravya|glad|0|170|10400|{"def":48,"mdef":21,"resist":{"dark":8,"fire":10}}
pernas-crepusculo-de-sylvaren|arch|0|170|10400|{"def":36,"mdef":29,"resist":{"dark":8,"fire":10}}
pernas-discipulo-de-ryukuzan|monk|0|110|3380|{"def":23,"mdef":19,"resist":{"poison":10}}
pernas-dragao-de-ryukuzan|monk|0|170|10400|{"def":36,"mdef":29,"resist":{"dark":8,"fire":10}}
pernas-forja-viva-de-thrundar|dwarf|0|170|10400|{"def":48,"mdef":21,"resist":{"dark":8,"fire":10}}
pernas-guarda-de-thrundar|dwarf|0|110|3380|{"def":31,"mdef":14,"resist":{"poison":10}}
pernas-guarda-real-de-eldravya|glad|0|140|6370|{"def":39,"mdef":17,"resist":{"fire":10}}
pernas-incendiario-de-arka|pyro|0|140|6370|{"def":21,"mdef":40,"resist":{"fire":10}}
pernas-jarl-de-skaldheim|viking|0|140|6370|{"def":39,"mdef":17,"resist":{"fire":10}}
pernas-lobo-de-skaldheim|viking|0|110|3380|{"def":31,"mdef":14,"resist":{"poison":10}}
pernas-luar-de-sylvaren|arch|0|140|6370|{"def":29,"mdef":24,"resist":{"fire":10}}
pernas-magistrado-de-arka|mage|0|140|6370|{"def":21,"mdef":40,"resist":{"fire":10}}
pernas-mestre-de-ryukuzan|monk|0|140|6370|{"def":29,"mdef":24,"resist":{"fire":10}}
pernas-mestre-ferreiro-de-thrundar|dwarf|0|140|6370|{"def":39,"mdef":17,"resist":{"fire":10}}
pernas-novica-de-kadesh-ael|clerig|0|110|3380|{"def":16,"mdef":32,"resist":{"poison":10}}
pernas-outono-de-sylvaren|arch|0|110|3380|{"def":23,"mdef":19,"resist":{"poison":10}}
pernas-sacerdotisa-de-kadesh-ael|clerig|0|140|6370|{"def":21,"mdef":40,"resist":{"fire":10}}
pernas-senhor-das-cinzas|pyro|0|170|10400|{"def":25,"mdef":49,"resist":{"dark":8,"fire":10}}
pernas-sentinela-de-eldravya|glad|0|110|3380|{"def":31,"mdef":14,"resist":{"poison":10}}
pernas-trovao-de-skaldheim|viking|0|170|10400|{"def":48,"mdef":21,"resist":{"dark":8,"fire":10}}$itens$,E'\n') x cross join lateral string_to_array(x,'|') l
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
