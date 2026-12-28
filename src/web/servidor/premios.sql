-- Prêmios das quests (pedido do dono, 24/12/2026). O servidor paga uma vez por herói, quando a última conversa termina a quest.
--  · o que cada quest paga está em cat_config 'premios'; as peças só vêm de quest (fonte 'quest'): não caem, não estão na loja nem no baú
--  · cada herói recebe só as peças da classe dele. Mochila cheia: vai para o depot. Depot cheio também: nada é pago, e o prêmio espera
--  · quem terminou a quest antes de ela ter prêmio recebe pelo botão "Receber prêmio" (ação 'premio')
--  · `pets`: um da lista, por sorteio, entre os que o herói ainda não tem; já entra na coleção dele
-- Aplique depois de quests.sql, depot.sql e pets.sql. Rodar de novo não muda nada e não paga de novo (a coluna `premio` guarda o que saiu).
-- Nenhuma conta, personagem ou item existente é alterado. Para voltar atrás: desfazer-premios.sql.
-- Para tirar o prêmio de uma quest sem desfazer: update rp_pixel_private.cat_config set valor=valor #- '{quests,q005}' where chave='premios';
alter table rp_pixel_private.quests add column if not exists premio jsonb;
-- [itens]
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos) values
  ('anel-da-estrela-de-asterio','anel-da-estrela-de-asterio','ring',30,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,150,null,null,null,'{"mp":40,"crit":6,"resist":{"magic":4},"roubo":1,"afixos":1,"fisico":3,"magico":3}'),
  ('anel-dos-chifres-de-asterio','anel-dos-chifres-de-asterio','ring',30,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,150,null,null,null,'{"atk":6,"hp":100,"mp":41,"roubo":1,"afixos":1,"fisico":3,"magico":3}'),
  ('arco-do-rei-gosma','arco-do-rei-gosma','weapon',10,'{arch}',2,true,false,false,null,'quest',null,2,null,null,0,50,null,null,null,'{"atk":21,"bonus":{"poison":10},"kind":"pierce","haste":2,"afixos":1}'),
  ('bastao-do-rei-gosma','bastao-do-rei-gosma','weapon',10,'{lance,monk}',2,true,false,false,null,'quest',null,2,null,null,0,50,null,null,null,'{"atk":21,"bonus":{"poison":7},"kind":"blunt","crit":1,"fisico":3,"afixos":1}'),
  ('botas-da-cidade-de-pedra','botas-da-cidade-de-pedra','boots',20,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,2,null,null,0,100,null,null,null,'{"def":2,"mdef":5,"hp":62,"resist":{"ice":3},"afixos":1}'),
  ('botas-da-guarda-do-grifo','botas-da-guarda-do-grifo','boots',50,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,250,null,null,null,'{"def":14,"mdef":6,"resist":{"dark":5,"poison":7},"hp":218,"move":3,"afixos":1}'),
  ('botas-da-pena-do-grifo','botas-da-pena-do-grifo','boots',50,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,3,null,null,0,250,null,null,null,'{"def":6,"mdef":14,"resist":{"dark":5,"poison":7},"hp":218,"move":3,"afixos":1}'),
  ('botas-do-leviata-palido','botas-do-leviata-palido','boots',40,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,200,null,null,null,'{"def":11,"mdef":5,"resist":{"poison":5,"fire":6},"hp":162,"move":3,"afixos":1}'),
  ('botas-do-mar-sem-fundo','botas-do-mar-sem-fundo','boots',40,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,3,null,null,0,200,null,null,null,'{"def":5,"mdef":11,"resist":{"poison":5,"dark":6},"hp":162,"move":3,"afixos":1}'),
  ('cajado-do-rei-gosma','cajado-do-rei-gosma','weapon',10,'{mage,pyro}',1,true,false,false,null,'quest',null,2,null,null,0,50,null,null,null,'{"atk":14,"bonus":{"poison":8},"kind":"magic","haste":2,"fisico":3,"afixos":1}'),
  ('calcas-da-cidade-de-pedra','calcas-da-cidade-de-pedra','legs',20,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,2,null,null,0,100,null,null,null,'{"def":4,"mdef":9,"hp":42,"resist":{"ice":3},"move":2,"afixos":1}'),
  ('calcas-da-pena-do-grifo','calcas-da-pena-do-grifo','legs',50,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,3,null,null,0,250,null,null,null,'{"def":10,"mdef":23,"resist":{"dark":8,"fire":7},"hp":259,"move":3,"afixos":1}'),
  ('calcas-do-mar-sem-fundo','calcas-do-mar-sem-fundo','legs',40,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,3,null,null,0,200,null,null,null,'{"def":8,"mdef":18,"resist":{"poison":8,"dark":6},"hp":192,"move":3,"afixos":1}'),
  ('capuz-da-cidade-de-pedra','capuz-da-cidade-de-pedra','helmet',20,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,2,null,null,0,100,null,null,null,'{"def":3,"mdef":6,"hp":38,"crit":1,"resist":{"magic":3},"afixos":1}'),
  ('capuz-do-mar-sem-fundo','capuz-do-mar-sem-fundo','helmet',40,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,3,null,null,0,200,null,null,null,'{"def":5,"mdef":13,"resist":{"poison":6},"hp":177,"mp":63,"crit":2,"afixos":1}'),
  ('chapeu-da-pena-do-grifo','chapeu-da-pena-do-grifo','helmet',50,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,3,null,null,0,250,null,null,null,'{"def":7,"mdef":16,"resist":{"dark":6,"magic":7},"hp":238,"crit":3,"afixos":1}'),
  ('colar-do-fio-do-labirinto','colar-do-fio-do-labirinto','neck',30,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,150,null,null,null,'{"hp":190,"cura":12,"crit":2,"resist":{"fire":4},"afixos":1}'),
  ('elmo-da-guarda-do-grifo','elmo-da-guarda-do-grifo','helmet',50,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,250,null,null,null,'{"def":16,"mdef":7,"resist":{"dark":6},"hp":238,"mp":85,"crit":3,"afixos":1}'),
  ('elmo-do-colosso-partido','elmo-do-colosso-partido','helmet',20,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,2,null,null,0,100,null,null,null,'{"def":6,"mdef":3,"hp":72,"crit":1,"afixos":1}'),
  ('elmo-do-leviata-palido','elmo-do-leviata-palido','helmet',40,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,200,null,null,null,'{"def":13,"mdef":5,"resist":{"poison":6,"holy":6},"hp":177,"crit":2,"afixos":1}'),
  ('gemeo-do-rei-gosma','gemeo-do-rei-gosma','weapon',10,'{dwarf}',2,true,false,false,null,'quest',null,2,null,null,0,50,null,null,null,'{"atk":27,"bonus":{"poison":8},"kind":"slash","fisico":3,"roubo":1,"afixos":1}'),
  ('grevas-da-guarda-do-grifo','grevas-da-guarda-do-grifo','legs',50,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,250,null,null,null,'{"def":23,"mdef":10,"resist":{"dark":8,"magic":7},"hp":259,"move":3,"afixos":1}'),
  ('grevas-do-colosso-partido','grevas-do-colosso-partido','legs',20,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,2,null,null,0,100,null,null,null,'{"def":9,"mdef":4,"hp":48,"resist":{"ice":3},"move":2,"afixos":1}'),
  ('grevas-do-leviata-palido','grevas-do-leviata-palido','legs',40,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,200,null,null,null,'{"def":18,"mdef":8,"resist":{"poison":8,"magic":6},"hp":192,"move":3,"afixos":1}'),
  ('lamina-do-rei-gosma','lamina-do-rei-gosma','weapon',10,'{cent,glad,pal,sam}',1,true,false,false,null,'quest',null,2,null,null,0,50,null,null,null,'{"atk":20,"bonus":{"poison":9},"kind":"slash","fisico":3,"afixos":1}'),
  ('luvas-da-cidade-de-pedra','luvas-da-cidade-de-pedra','hands',20,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,2,null,null,0,100,null,null,null,'{"def":2,"mdef":5,"hp":44,"haste":2,"afixos":1}'),
  ('luvas-da-pena-do-grifo','luvas-da-pena-do-grifo','hands',50,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,3,null,null,0,250,null,null,null,'{"def":6,"mdef":13,"resist":{"dark":5,"poison":7},"crit":3,"haste":4,"afixos":1}'),
  ('luvas-do-leviata-palido','luvas-do-leviata-palido','hands',40,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,200,null,null,null,'{"def":10,"mdef":5,"resist":{"poison":5,"nature":6},"crit":2,"hp":94,"afixos":1}'),
  ('luvas-do-mar-sem-fundo','luvas-do-mar-sem-fundo','hands',40,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,3,null,null,0,200,null,null,null,'{"def":5,"mdef":10,"resist":{"poison":5,"magic":6},"haste":3,"crit":2,"afixos":1}'),
  ('maca-do-rei-gosma','maca-do-rei-gosma','weapon',10,'{clerig}',1,true,false,false,null,'quest',null,2,null,null,0,50,null,null,null,'{"atk":14,"bonus":{"poison":8},"kind":"holy","fisico":3,"haste":2,"afixos":1}'),
  ('machado-do-rei-gosma','machado-do-rei-gosma','weapon',10,'{hammer,viking}',1,true,false,false,null,'quest',null,2,null,null,0,50,null,null,null,'{"atk":20,"bonus":{"poison":9},"kind":"slash","fisico":3,"afixos":1}'),
  ('manoplas-da-guarda-do-grifo','manoplas-da-guarda-do-grifo','hands',50,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,250,null,null,null,'{"def":13,"mdef":6,"resist":{"dark":5,"holy":7},"crit":3,"hp":126,"afixos":1}'),
  ('manoplas-do-colosso-partido','manoplas-do-colosso-partido','hands',20,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,2,null,null,0,100,null,null,null,'{"def":5,"mdef":2,"hp":22,"resist":{"fire":3},"haste":2,"afixos":1}'),
  ('manto-da-cidade-de-pedra','manto-da-cidade-de-pedra','chest',20,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,2,null,null,0,100,null,null,null,'{"def":5,"mdef":12,"hp":76,"resist":{"dark":3},"afixos":1}'),
  ('manto-da-pena-do-grifo','manto-da-pena-do-grifo','chest',50,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,3,null,null,0,250,null,null,null,'{"def":13,"mdef":30,"resist":{"dark":10,"fire":7},"hp":289,"mp":85,"afixos":1}'),
  ('manto-do-mar-sem-fundo','manto-do-mar-sem-fundo','chest',40,'{clerig,mage,pyro}',0,true,false,false,null,'quest',null,3,null,null,0,200,null,null,null,'{"def":11,"mdef":24,"resist":{"poison":10,"dark":6},"hp":214,"mp":63,"afixos":1}'),
  ('peitoral-da-guarda-do-grifo','peitoral-da-guarda-do-grifo','chest',50,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,250,null,null,null,'{"def":30,"mdef":13,"resist":{"dark":10,"ice":7},"hp":289,"mp":85,"afixos":1}'),
  ('peitoral-do-colosso-partido','peitoral-do-colosso-partido','chest',20,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,2,null,null,0,100,null,null,null,'{"def":12,"mdef":5,"hp":82,"mp":19,"afixos":1}'),
  ('peitoral-do-leviata-palido','peitoral-do-leviata-palido','chest',40,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,3,null,null,0,200,null,null,null,'{"def":24,"mdef":11,"resist":{"poison":10,"ice":6},"hp":214,"mp":63,"afixos":1}'),
  ('sabatons-do-colosso-partido','sabatons-do-colosso-partido','boots',20,'{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}',0,true,false,false,null,'quest',null,2,null,null,0,100,null,null,null,'{"def":5,"mdef":2,"hp":68,"move":2,"afixos":1}')
  on conflict(id) do update set base=excluded.base,slot=excluded.slot,nivel=excluded.nivel,classes=excluded.classes,maos=excluded.maos,kit=excluded.kit,premium=excluded.premium,eco=excluded.eco,eco_de=excluded.eco_de,fonte=excluded.fonte,chance=excluded.chance,raridade=excluded.raridade,grupo=excluded.grupo,loja=excluded.loja,preco=excluded.preco,venda=excluded.venda,forja=excluded.forja,forja_custo=excluded.forja_custo,mana=excluded.mana,atributos=excluded.atributos;
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select i.id||'~'||j,i.id,i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,i.raridade,i.grupo,null,i.preco,i.venda,
 case when j<10 then i.id||'~'||(j+1) end,case when j<10 then round((10+10*i.nivel)*(j+1)*(j+1)*(1+.5*i.raridade)) end,i.mana,
 i.atributos||jsonb_build_object(k.k,(i.atributos->>k.k)::numeric+greatest(j*case when k.k in('hp','mp') then 5 else 1 end,floor((i.atributos->>k.k)::numeric*.04*j+.5)))
from rp_pixel_private.cat_itens i cross join generate_series(1,10) j
cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o) where coalesce((i.atributos->>k)::numeric,0)<>0 order by o limit 1) k
where i.fonte='quest' and i.id=i.base
  on conflict(id) do update set base=excluded.base,slot=excluded.slot,nivel=excluded.nivel,classes=excluded.classes,maos=excluded.maos,kit=excluded.kit,premium=excluded.premium,eco=excluded.eco,eco_de=excluded.eco_de,fonte=excluded.fonte,chance=excluded.chance,raridade=excluded.raridade,grupo=excluded.grupo,loja=excluded.loja,preco=excluded.preco,venda=excluded.venda,forja=excluded.forja,forja_custo=excluded.forja_custo,mana=excluded.mana,atributos=excluded.atributos;
update rp_pixel_private.cat_itens i set forja=i.id||'~1',forja_custo=round((10+10*i.nivel)*(1+.5*i.raridade)) where i.fonte='quest' and i.id=i.base;
-- [/itens]
-- [regras]
insert into rp_pixel_private.cat_config(chave,valor) values('premios',$cfg${"versao":1,"quests":{"q001":{"leva":[["ferro-ritual",5]]},"q005":{"leva":[["ferro-ritual",5],["selo-comum",2]]},"q010":{"itens":["lamina-do-rei-gosma","machado-do-rei-gosma","gemeo-do-rei-gosma","arco-do-rei-gosma","cajado-do-rei-gosma","maca-do-rei-gosma","bastao-do-rei-gosma"],"pets":["lebre","mariposa","camaleao"]},"q015":{"leva":[["ferro-ritual",5],["selo-incomum",2]]},"q020":{"itens":["elmo-do-colosso-partido","peitoral-do-colosso-partido","grevas-do-colosso-partido","manoplas-do-colosso-partido","sabatons-do-colosso-partido","capuz-da-cidade-de-pedra","manto-da-cidade-de-pedra","calcas-da-cidade-de-pedra","luvas-da-cidade-de-pedra","botas-da-cidade-de-pedra"]},"q025":{"leva":[["aco-estelar",3],["selo-incomum",2]]},"q030":{"itens":["anel-dos-chifres-de-asterio","anel-da-estrela-de-asterio","colar-do-fio-do-labirinto"]},"q035":{"leva":[["aco-estelar",4],["selo-raro",2]]},"q040":{"itens":["elmo-do-leviata-palido","peitoral-do-leviata-palido","grevas-do-leviata-palido","luvas-do-leviata-palido","botas-do-leviata-palido","capuz-do-mar-sem-fundo","manto-do-mar-sem-fundo","calcas-do-mar-sem-fundo","luvas-do-mar-sem-fundo","botas-do-mar-sem-fundo"]},"q045":{"leva":[["aco-estelar",5],["selo-arcano",2]]},"q050":{"itens":["elmo-da-guarda-do-grifo","peitoral-da-guarda-do-grifo","grevas-da-guarda-do-grifo","manoplas-da-guarda-do-grifo","botas-da-guarda-do-grifo","chapeu-da-pena-do-grifo","manto-da-pena-do-grifo","calcas-da-pena-do-grifo","luvas-da-pena-do-grifo","botas-da-pena-do-grifo"]}},"ganhos":{"q001":{"xp":200,"ouro":150,"pocoes":[["pocao-de-vida",30],["pocao-de-mana",10]]},"q005":{"xp":700,"ouro":300,"pocoes":[["pocao-de-vida",30],["pocao-de-mana",15]]},"q010":{"xp":1900,"ouro":500,"pocoes":[["pocao-de-vida",40],["pocao-de-mana",20]]},"q015":{"xp":4600,"ouro":750,"pocoes":[["pocao-de-vida",40],["pocao-de-mana",25]]},"q020":{"xp":8600,"ouro":1000,"pocoes":[["pocao-de-vida",50],["pocao-de-mana",30]]},"q025":{"xp":13800,"ouro":1250,"pocoes":[["pocao-de-vida-media",20],["pocao-de-mana-media",20]]},"q030":{"xp":20000,"ouro":1500,"pocoes":[["pocao-de-vida-media",20],["pocao-de-mana-media",20]]},"q035":{"xp":28000,"ouro":1750,"pocoes":[["pocao-de-vida-media",20],["pocao-de-mana-media",20]]},"q040":{"xp":37000,"ouro":2000,"pocoes":[["pocao-de-vida-grande",15],["pocao-de-mana-grande",15]]},"q045":{"xp":47000,"ouro":2250,"pocoes":[["pocao-de-vida-grande",15],["pocao-de-mana-grande",15]]},"q050":{"xp":59000,"ouro":2500,"pocoes":[["pocao-de-vida-grande",20],["pocao-de-mana-grande",20]]}}}$cfg$)
  on conflict(chave) do update set valor=excluded.valor;
-- [/regras]
-- Os afixos das peças novas entram no mapa que sorteia os valores de cada exemplar (afixos.sql).
do $migration$
declare
-- [afixos]
novos jsonb:=$afixos${"lamina-do-rei-gosma":{"bonus":{"poison":3},"fisico":3},"machado-do-rei-gosma":{"fisico":3,"bonus":{"poison":3}},"gemeo-do-rei-gosma":{"fisico":3,"roubo":1},"arco-do-rei-gosma":{"bonus":{"poison":3},"haste":2},"cajado-do-rei-gosma":{"haste":2,"fisico":3},"maca-do-rei-gosma":{"fisico":3,"haste":2},"bastao-do-rei-gosma":{"crit":1,"fisico":3},"elmo-do-colosso-partido":{"crit":1,"hp":28},"peitoral-do-colosso-partido":{"mp":19,"hp":28},"grevas-do-colosso-partido":{"resist":{"ice":3},"move":2},"manoplas-do-colosso-partido":{"resist":{"fire":3},"haste":2},"sabatons-do-colosso-partido":{"hp":28,"move":2},"capuz-da-cidade-de-pedra":{"crit":1,"resist":{"magic":3}},"manto-da-cidade-de-pedra":{"resist":{"dark":3},"hp":28},"calcas-da-cidade-de-pedra":{"resist":{"ice":3},"move":2},"luvas-da-cidade-de-pedra":{"hp":28,"haste":2},"botas-da-cidade-de-pedra":{"resist":{"ice":3},"hp":28},"anel-dos-chifres-de-asterio":{"hp":60,"mp":41,"roubo":1},"anel-da-estrela-de-asterio":{"resist":{"magic":4},"crit":2,"roubo":1},"colar-do-fio-do-labirinto":{"crit":2,"resist":{"fire":4},"hp":60},"elmo-do-leviata-palido":{"resist":{"holy":6},"crit":2,"hp":94},"peitoral-do-leviata-palido":{"resist":{"ice":6},"mp":63,"hp":94},"grevas-do-leviata-palido":{"hp":94,"resist":{"magic":6},"move":3},"luvas-do-leviata-palido":{"crit":2,"hp":94,"resist":{"nature":6}},"botas-do-leviata-palido":{"hp":94,"move":3,"resist":{"fire":6}},"capuz-do-mar-sem-fundo":{"mp":63,"hp":94,"crit":2},"manto-do-mar-sem-fundo":{"hp":94,"mp":63,"resist":{"dark":6}},"calcas-do-mar-sem-fundo":{"resist":{"dark":6},"move":3,"hp":94},"luvas-do-mar-sem-fundo":{"resist":{"magic":6},"haste":3,"crit":2},"botas-do-mar-sem-fundo":{"resist":{"dark":6},"hp":94,"move":3},"elmo-da-guarda-do-grifo":{"mp":85,"hp":126,"crit":3},"peitoral-da-guarda-do-grifo":{"resist":{"ice":7},"mp":85,"hp":126},"grevas-da-guarda-do-grifo":{"resist":{"magic":7},"hp":126,"move":3},"manoplas-da-guarda-do-grifo":{"crit":3,"hp":126,"resist":{"holy":7}},"botas-da-guarda-do-grifo":{"hp":126,"resist":{"poison":7},"move":3},"chapeu-da-pena-do-grifo":{"crit":3,"resist":{"magic":7},"hp":126},"manto-da-pena-do-grifo":{"resist":{"fire":7},"hp":126,"mp":85},"calcas-da-pena-do-grifo":{"move":3,"resist":{"fire":7},"hp":126},"luvas-da-pena-do-grifo":{"crit":3,"resist":{"poison":7},"haste":4},"botas-da-pena-do-grifo":{"move":3,"resist":{"poison":7},"hp":126}}$afixos$;
-- [/afixos]
begin
  execute format('create or replace function rp_pixel_private.afixos_mapa() returns jsonb language sql immutable set search_path to '''' as $f$ select %L::jsonb $f$',(rp_pixel_private.afixos_mapa()||novos)::text);
end $migration$;

-- Quests que este herói terminou e ainda não pagaram.
create or replace function rp_pixel_private.quest_a_receber(me uuid,ch text) returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(w.quest order by w.quest),'[]') from rp_pixel_private.quests w join rp_pixel_private.cat_config g on g.chave='premios' and g.valor->'quests' ? w.quest
    where w.user_id=me and w.heroi=ch and w.feita is not null and w.premio is null
$$;

-- Paga uma quest terminada: tudo ou nada. Quem chama grava o personagem que volta.
create or replace function rp_pixel_private.quest_premio(inout c jsonb,me uuid,ch text,p_quest text,p_espaco int,out premio jsonb) language plpgsql set search_path='' as $$
declare w rp_pixel_private.quests%rowtype; cfg jsonb; ids text[]; q text; itens jsonb:='[]'; no_depot jsonb:='[]'; pet text; antes jsonb:=c;
begin
  select * into w from rp_pixel_private.quests x where x.user_id=me and x.heroi=ch and x.quest=p_quest for update;
  select g.valor->'quests'->p_quest into cfg from rp_pixel_private.cat_config g where g.chave='premios';
  if w.quest is null or w.feita is null or cfg is null then premio:='{"erro":"nao_agora"}';return; end if;
  if w.premio is not null then premio:='{"erro":"ja_recebeu"}';return; end if;
  ids:=array(select t.id from jsonb_array_elements_text(coalesce(cfg->'itens','[]')) with ordinality e(v,o) join rp_pixel_private.cat_itens t on t.id=e.v where t.classes is null or ch=any(t.classes) order by e.o)
    ||array(select e.v->>0 from jsonb_array_elements(coalesce(cfg->'leva','[]')) with ordinality e(v,o) cross join lateral generate_series(1,(e.v->>1)::int) order by e.o);
  begin
    foreach q in array ids loop
      if not rp_pixel_private.cheia(c->'bag',q,p_espaco) then c:=rp_pixel_private.guardar(c,q);itens:=itens||to_jsonb(q);
      elsif rp_pixel_private.sobra_no_depot(q) then no_depot:=no_depot||to_jsonb(q);
      else raise exception 'sem_lugar' using errcode='P0R01'; end if;
    end loop;
  exception when sqlstate 'P0R01' then c:=antes;premio:='{"erro":"sem_lugar"}';return; -- o que já tinha ido para o depot volta junto
  end;
  select e.v into pet from jsonb_array_elements_text(coalesce(cfg->'pets','[]')) e(v) join rp_pixel_private.cat_config g on g.chave='pets' and g.valor->'pets' ? e.v
    where not coalesce(c->'pets'->'tem','[]') ? e.v order by random() limit 1;
  if pet is not null then c:=c||jsonb_build_object('pets',jsonb_build_object('tem',coalesce(c->'pets'->'tem','[]')||to_jsonb(pet),'ativo',coalesce(c->'pets'->>'ativo',pet))); end if;
  premio:=jsonb_build_object('quest',p_quest,'itens',itens,'depot',no_depot)||case when pet is null then '{}' else jsonb_build_object('pet',pet) end;
  update rp_pixel_private.quests x set premio=quest_premio.premio where x.user_id=me and x.heroi=ch and x.quest=p_quest;
end $$;
revoke all on function rp_pixel_private.quest_a_receber(uuid,text),rp_pixel_private.quest_premio(jsonb,uuid,text,text,int) from public,anon,authenticated;

-- Liga na operação 'quest'. A troca confere que o trecho aparece uma vez só.
do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure); de text:='  if op=''quest'' then return rp_pixel_private.quest_command(me,ch,(c->>''level'')::int,payload); end if;'; para text:='  if op=''quest'' then
    if payload->>''acao''=''premio'' and floor(coalesce(a.y,99999)/2048)<>0 then return ''{"erro":"longe"}''; end if;
    res:=case when payload->>''acao''=''premio'' then ''{"ok":true}''::jsonb else rp_pixel_private.quest_command(me,ch,(c->>''level'')::int,payload) end;
    if res ? ''ok'' and payload->>''acao'' in(''falar'',''premio'') then
      select p.c,p.premio into c,premio from rp_pixel_private.quest_premio(c,me,ch,payload->>''quest'',(f->>''espacos'')::int) p;
      if not premio ? ''erro'' then
        perform rp_pixel_private.anotar(me,ch,''quest'',(c->>''gold'')::bigint,(c->>''gold'')::bigint,premio);
        update rp_pixel_private.world_accounts set data=jsonb_set(data,array[''characters'',ch],c),rev=rev+1,saved_at=t where user_id=me returning * into conta;
        f:=rp_pixel_private.fazer_ficha(me,ch,c);update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>''ate'')::timestamptz where user_id=me;
        res:=res||jsonb_build_object(''premio'',premio,''rev'',conta.rev,''heroi'',c,''ficha'',f);
      elsif payload->>''acao''=''premio'' then return premio;
      elsif premio->>''erro''=''sem_lugar'' then res:=res||jsonb_build_object(''premio'',premio); end if;
    end if;
    return case when res ? ''ok'' then res||jsonb_build_object(''receber'',rp_pixel_private.quest_a_receber(me,ch)) else res end;
  end if;';
begin
  if position('quest_premio(' in src)>0 then return; end if;
  if array_length(string_to_array(src,de),1) is distinct from 2 then raise exception 'premios: a operação quest de jogo_command mudou'; end if;
  execute replace(src,de,para);
end $migration$;
