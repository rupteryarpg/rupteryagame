-- ITENS PRIMITIVOS (pedido do dono, 26/12/2026): "um pra cada heroi que a gente tem arma ou shield ou (orbe) eles deverão ser mais raros que os
-- miticos, deverão vim do boss T-REX, junto com o troféu dele, couraça drops que possam valer algum dinheiro, mas o mais comum é vim um drop que
-- vale 10mil de ouro"; "drop exclusivo da ruputura".
--  1. sétima raridade (6, Primitivo): oito peças, uma por herói, com fonte 'd_rex'. `premiar` sorteia cada uma pela chance dela só quando o T-Rex
--     Rubro da Ruptura Ativa cai; o sorteio geral, a loja, o baú e as salas só pegam peça sem fonte, então não vem de nenhum outro lugar;
--  2. o espólio do T-Rex: Dente (o mais comum, 10 mil de ouro), Couraça e Troféu. Mochila cheia: vira o ouro da venda, como todo espólio;
--  3. Primitivo cai sempre com três encaixes (joia_slots passa a conhecer a raridade 6) e tem os afixos dele.
-- As regras vêm de primitivos.json por `node servidor/gerar-primitivos.cjs`. Aplique depois de rupturas-mundos.sql, e de novo se rupturas.sql for desfeito e refeito. Rodar de novo não muda nada.
-- Nenhuma conta, personagem ou item existente é alterado. Volta: desfazer-primitivos.sql.
-- Mudar só a chance das peças: update rp_pixel_private.cat_itens set chance=0.002 where fonte='d_rex' and slot is not null;   (0.002 = 0,2% cada uma)
-- Mudar só o espólio:          update rp_pixel_private.cat_espolio set chance=0.5 where criatura='d_rex' and item='dente-de-t-rex';
-- [itens]
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos) values
  ('coracao-do-rex-rubro','coracao-do-rex-rubro','weapon',75,'{pyro}',1,true,false,false,null,'d_rex',0.001,6,null,null,0,50000,null,null,null,'{"atk":112,"crit":11,"bonus":{"fire":79},"kind":"magic","habilidade":18,"sangra":12,"haste":5,"fisico":8,"roubo":3,"afixos":1}'),
  ('costela-do-rex-rubro','costela-do-rex-rubro','weapon',75,'{arch}',2,true,false,false,null,'d_rex',0.001,6,null,null,0,50000,null,null,null,'{"atk":150,"crit":11,"bonus":{"nature":85},"kind":"pierce","penetra":15,"sangra":12,"roubo":3,"fisico":8,"haste":5,"afixos":1}'),
  ('couraca-de-t-rex','couraca-de-t-rex',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,25000,null,null,null,'{}'),
  ('cranio-do-rex-rubro','cranio-do-rex-rubro','offhand',75,'{glad}',1,true,false,false,null,'d_rex',0.001,6,null,null,0,50000,null,null,null,'{"atk":12,"def":52,"mdef":30,"hp":528,"bloqueio":16,"firmeza":15,"sangra":10,"crit":5,"cura":53,"resist":{"holy":9},"afixos":1}'),
  ('dente-de-t-rex','dente-de-t-rex',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,10000,null,null,null,'{}'),
  ('espinha-do-rex-rubro','espinha-do-rex-rubro','weapon',75,'{monk}',2,true,false,false,null,'d_rex',0.001,6,null,null,0,50000,null,null,null,'{"atk":150,"crit":11,"bonus":{"nature":85},"kind":"blunt","penetra":15,"sangra":12,"fisico":8,"roubo":3,"haste":5,"afixos":1}'),
  ('garra-do-rex-rubro','garra-do-rex-rubro','weapon',75,'{viking}',1,true,false,false,null,'d_rex',0.001,6,null,null,0,50000,null,null,null,'{"atk":112,"crit":11,"bonus":{"fire":79},"kind":"slash","critdano":30,"sangra":12,"fisico":8,"haste":5,"roubo":3,"afixos":1}'),
  ('mandibula-do-rex-rubro','mandibula-do-rex-rubro','weapon',75,'{dwarf}',2,true,false,false,null,'d_rex',0.001,6,null,null,0,50000,null,null,null,'{"atk":150,"crit":11,"bonus":{"fire":85},"kind":"slash","critdano":30,"sangra":12,"roubo":3,"fisico":8,"haste":5,"afixos":1}'),
  ('olho-do-rex-rubro','olho-do-rex-rubro','offhand',75,'{mage}',-1,true,false,false,null,'d_rex',0.001,6,null,null,0,50000,null,null,null,'{"mp":180,"atk":18,"elements":{"magic":20},"habilidade":18,"sangra":10,"resist":{"ice":9},"hp":208,"cura":53,"crit":5,"afixos":1}'),
  ('presa-do-rex-rubro','presa-do-rex-rubro','weapon',75,'{clerig}',1,true,false,false,null,'d_rex',0.001,6,null,null,0,50000,null,null,null,'{"atk":112,"crit":11,"bonus":{"holy":79},"kind":"holy","habilidade":12,"cura":60,"sangra":12,"fisico":8,"roubo":3,"haste":5,"afixos":1}'),
  ('trofeu-do-t-rex','trofeu-do-t-rex',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,4,null,null,0,100000,null,null,null,'{}')
  on conflict(id) do update set base=excluded.base,slot=excluded.slot,nivel=excluded.nivel,classes=excluded.classes,maos=excluded.maos,kit=excluded.kit,premium=excluded.premium,eco=excluded.eco,eco_de=excluded.eco_de,fonte=excluded.fonte,chance=excluded.chance,raridade=excluded.raridade,grupo=excluded.grupo,loja=excluded.loja,preco=excluded.preco,venda=excluded.venda,forja=excluded.forja,forja_custo=excluded.forja_custo,mana=excluded.mana,atributos=excluded.atributos;
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select i.id||'~'||j,i.id,i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,i.raridade,i.grupo,null,i.preco,i.venda,
 case when j<10 then i.id||'~'||(j+1) end,case when j<10 then round((10+10*i.nivel)*(j+1)*(j+1)*(1+.5*i.raridade)) end,i.mana,
 i.atributos||jsonb_build_object(k.k,(i.atributos->>k.k)::numeric+greatest(j*case when k.k in('hp','mp') then 5 else 1 end,floor((i.atributos->>k.k)::numeric*.04*j+.5)))
from rp_pixel_private.cat_itens i cross join generate_series(1,10) j
cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o) where coalesce((i.atributos->>k)::numeric,0)<>0 order by o limit 1) k
where i.fonte='d_rex' and i.slot is not null and i.id=i.base
  on conflict(id) do update set base=excluded.base,slot=excluded.slot,nivel=excluded.nivel,classes=excluded.classes,maos=excluded.maos,kit=excluded.kit,premium=excluded.premium,eco=excluded.eco,eco_de=excluded.eco_de,fonte=excluded.fonte,chance=excluded.chance,raridade=excluded.raridade,grupo=excluded.grupo,loja=excluded.loja,preco=excluded.preco,venda=excluded.venda,forja=excluded.forja,forja_custo=excluded.forja_custo,mana=excluded.mana,atributos=excluded.atributos;
update rp_pixel_private.cat_itens i set forja=i.id||'~1',forja_custo=round((10+10*i.nivel)*(1+.5*i.raridade)) where i.fonte='d_rex' and i.slot is not null and i.id=i.base;
-- [/itens]
-- [espolio]
insert into rp_pixel_private.cat_espolio(criatura,item,chance) values
  ('d_rex','dente-de-t-rex',0.8),
  ('d_rex','couraca-de-t-rex',0.25),
  ('d_rex','trofeu-do-t-rex',0.03)
  on conflict(criatura,item) do update set chance=excluded.chance;
-- [/espolio]
-- [encaixes]
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{slotsPorRaridade}','[[70,20,7,3],[70,20,7,3],[70,20,7,3],[50,30,14,6],[35,35,20,10],[20,35,30,15],[0,0,0,100]]') where chave='joias';
-- [/encaixes]
-- Encaixes de uma peça que cai, pela raridade (0 a 6).
create or replace function rp_pixel_private.joia_slots(raridade int) returns int
language sql volatile set search_path to '' as $$
  select coalesce((select case when r<(t->>0)::numeric then 0 when r<(t->>0)::numeric+(t->>1)::numeric then 1
      when r<(t->>0)::numeric+(t->>1)::numeric+(t->>2)::numeric then 2 else 3 end
    from (select random()*100 r,c.valor->'slotsPorRaridade'->greatest(0,least(6,coalesce(raridade,0))) t
      from rp_pixel_private.cat_config c where c.chave='joias') x where t is not null),0)
$$;
revoke all on function rp_pixel_private.joia_slots(int) from public,anon,authenticated;
do $migration$
declare
-- [afixos]
novos jsonb:=$afixos${"cranio-do-rex-rubro":{"hp":208,"crit":5,"cura":53,"resist":{"holy":9}},"garra-do-rex-rubro":{"fisico":8,"bonus":{"fire":27},"haste":5,"crit":5,"roubo":3},"mandibula-do-rex-rubro":{"crit":5,"roubo":3,"bonus":{"fire":27},"fisico":8,"haste":5},"espinha-do-rex-rubro":{"bonus":{"nature":27},"fisico":8,"roubo":3,"haste":5,"crit":5},"costela-do-rex-rubro":{"roubo":3,"fisico":8,"crit":5,"bonus":{"nature":27},"haste":5},"olho-do-rex-rubro":{"resist":{"ice":9},"hp":208,"cura":53,"crit":5},"coracao-do-rex-rubro":{"crit":5,"haste":5,"bonus":{"fire":27},"fisico":8,"roubo":3},"presa-do-rex-rubro":{"fisico":8,"crit":5,"bonus":{"holy":27},"roubo":3,"haste":5}}$afixos$;
-- [/afixos]
begin
  execute format('create or replace function rp_pixel_private.afixos_mapa() returns jsonb language sql immutable set search_path to '''' as $f$ select %L::jsonb $f$',(rp_pixel_private.afixos_mapa()||novos)::text);
end $migration$;
