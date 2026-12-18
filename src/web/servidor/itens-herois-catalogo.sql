-- Catálogo em produção: itens do Monge e da Clériga e a troca das habilidades do Monge (só a diferença; o catalogo.sql inteiro dá o mesmo resultado).
-- Não apaga nada. Rodar de novo não muda nada.
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos) values
('baculo-da-aurora','baculo-da-aurora','weapon',70,'{clerig}',1,true,false,false,null,null,null,4,null,'catalogo',3550,1775,null,null,null,'{"atk":40,"kind":"holy","bonus":{"holy":16}}'),
('baculo-dos-vigias','baculo-dos-vigias','weapon',45,'{clerig}',1,true,false,false,null,null,null,3,null,'catalogo',1840,920,null,null,null,'{"atk":30,"kind":"holy","bonus":{"holy":12}}'),
('bastao-das-rupturas','bastao-das-rupturas','weapon',100,'{monk}',2,true,false,false,null,null,null,5,null,'catalogo',6060,3030,null,null,null,'{"atk":72,"kind":"blunt","bonus":{"dark":26}}'),
('bastao-de-azgarath','bastao-de-azgarath','weapon',70,'{monk}',2,true,false,false,null,null,null,4,null,'catalogo',3550,1775,null,null,null,'{"atk":52,"kind":"blunt","bonus":{"fire":18}}'),
('bastao-de-bambu','bastao-de-bambu','weapon',15,'{monk}',2,true,false,false,null,null,null,1,null,'catalogo',320,160,null,null,null,'{"atk":17,"kind":"blunt","bonus":{"nature":7}}'),
('bastao-de-freixo','bastao-de-freixo','weapon',1,'{monk}',2,true,false,false,null,null,null,0,null,'catalogo',20,10,null,null,null,'{"atk":9,"kind":"blunt"}'),
('bastao-de-kharveth','bastao-de-kharveth','weapon',45,'{monk}',2,true,false,false,null,null,null,3,null,'catalogo',1840,920,null,null,null,'{"atk":38,"kind":"blunt"}'),
('cajado-dos-peregrinos','cajado-dos-peregrinos','weapon',30,'{monk}',2,true,false,false,null,null,null,2,null,'catalogo',930,465,null,null,null,'{"atk":27,"kind":"blunt","bonus":{"holy":10}}'),
('cetro-das-mares','cetro-das-mares','weapon',30,'{clerig}',1,true,false,false,null,null,null,2,null,'catalogo',930,465,null,null,null,'{"atk":20,"kind":"holy","bonus":{"ice":8}}'),
('cetro-das-novicas','cetro-das-novicas','weapon',1,'{clerig}',1,true,false,false,null,null,null,0,null,'catalogo',20,10,null,null,null,'{"atk":5,"kind":"holy","bonus":{"holy":3}}'),
('cetro-de-hera','cetro-de-hera','weapon',15,'{clerig}',1,true,false,false,null,null,null,1,null,'catalogo',320,160,null,null,null,'{"atk":12,"kind":"holy","bonus":{"nature":6}}'),
('contas-de-caelgard','contas-de-caelgard','offhand',60,'{monk}',-1,true,false,false,null,null,null,3,null,'catalogo',2440,1220,null,null,null,'{"hp":60,"crit":3,"resist":{"ice":8,"fire":-6}}'),
('contas-de-elarion','contas-de-elarion','offhand',5,'{monk}',-1,true,false,false,null,null,null,0,null,'catalogo',90,45,null,null,null,'{"hp":20}'),
('lumenar','lumenar','weapon',100,'{clerig}',1,true,false,false,null,null,null,5,null,'catalogo',6060,3030,null,null,null,'{"atk":52,"kind":"holy","bonus":{"holy":22}}'),
('relicario-da-aurora','relicario-da-aurora','offhand',60,'{clerig}',-1,true,false,false,null,null,null,3,null,'catalogo',2440,1220,null,null,null,'{"mp":60,"resist":{"dark":8},"elements":{"holy":10}}'),
('relicario-de-elarion','relicario-de-elarion','offhand',5,'{clerig}',-1,true,false,false,null,null,null,0,null,'catalogo',90,45,null,null,null,'{"mp":20}')
on conflict(id) do nothing;
-- graus de forja das peças novas (mesma conta do catálogo)
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select i.id||'~'||j,i.id,i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,i.raridade,i.grupo,null,i.preco,i.venda,
 case when j<10 then i.id||'~'||(j+1) end,case when j<10 then round((10+10*i.nivel)*(j+1)*(j+1)*(1+.5*i.raridade)) end,i.mana,
 i.atributos||jsonb_build_object(k.k,(i.atributos->>k.k)::numeric+greatest(j*case when k.k in('hp','mp') then 5 else 1 end,floor((i.atributos->>k.k)::numeric*.04*j+.5)))
from rp_pixel_private.cat_itens i cross join generate_series(1,10) j
cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o) where coalesce((i.atributos->>k)::numeric,0)<>0 order by o limit 1) k
where i.id=any(array['bastao-de-freixo','bastao-de-bambu','cajado-dos-peregrinos','bastao-de-kharveth','bastao-de-azgarath','bastao-das-rupturas','contas-de-elarion','contas-de-caelgard','cetro-das-novicas','cetro-de-hera','cetro-das-mares','baculo-dos-vigias','baculo-da-aurora','lumenar','relicario-de-elarion','relicario-da-aurora']) on conflict(id) do nothing;
update rp_pixel_private.cat_itens i set forja=i.id||'~1',forja_custo=round((10+10*i.nivel)*(1+.5*i.raridade)) where i.id=any(array['bastao-de-freixo','bastao-de-bambu','cajado-dos-peregrinos','bastao-de-kharveth','bastao-de-azgarath','bastao-das-rupturas','contas-de-elarion','contas-de-caelgard','cetro-das-novicas','cetro-de-hera','cetro-das-mares','baculo-dos-vigias','baculo-da-aurora','lumenar','relicario-de-elarion','relicario-da-aurora']);
-- o Monge fica só com os bastões como arma
update rp_pixel_private.cat_itens set classes=array_remove(classes,'monk') where kit and slot='weapon' and 'lance'=any(classes) and 'monk'=any(classes);
update rp_pixel_private.cat_herois set inicio='{bastao-de-freixo,colete-de-peles,botas-de-trilha,aro-de-cobre,mochila-de-couro}' where id='monk';
update rp_pixel_private.cat_herois set inicio='{cetro-das-novicas,colete-de-peles,botas-de-trilha,aro-de-cobre,mochila-de-couro}' where id='clerig';
update rp_pixel_private.cat_habilidades set custo=45,recarga=22,por_alvo=4.2 where heroi='monk' and tecla='f';
update rp_pixel_private.cat_habilidades set custo=30,recarga=16,por_alvo=2.2 where heroi='monk' and tecla='r';
