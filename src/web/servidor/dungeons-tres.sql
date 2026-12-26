-- As três dungeons do dono no lugar das cinco antigas (pedido dele, 26/12/2026): Campanário Partido (Morvane e Altheon), Enseada dos Afogados
-- (Nerethis) e A Praga de Nox (Bosque e Vorgath), com os 12 monstros dele. Gerado por servidor/gerar-dungeons-tres.cjs. Não edite à mão.
-- Aplique por último, depois de dev-nivel-livre.sql, junto com o site novo: o site antigo não conhece estes monstros. Volta: desfazer-dungeons-tres.sql.
--  1. cat_criaturas e cat_espolio: os 12 novos. O nível daqui é só o da ficha: na dungeon cada herói enfrenta todos no próprio nível, como antes;
--  2. cat_config 'dungeons', só o campo mapas. Horário, chance, vagas, graus, baú, saque e a visita dos sete mundos das rupturas não mudam;
--  3. cat_config 'quests': o Premier que as quests q030 e q040 pedem. O passo já cumprido continua cumprido;
--  4. quest_contar: a dungeon da quest vale em qualquer entrada dela. O Campanário abre em Altheon e em Morvane, com o mesmo chefe.
--     Rode este arquivo outra vez sempre que quests.sql e rupturas-mundos.sql rodarem, porque quests.sql refaz essa função.
-- Nenhuma conta, personagem ou item é alterado, e nenhum item é criado. Rodar de novo não muda nada. As dungeons já abertas ficam com os monstros
-- antigos até fechar (30 min): melhor aplicar sem ninguém dentro (select count(*) from rp_pixel_private.dungeons where mapa<100 and fecha>now()).
insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
  ('cp_gargula',30,352,64,false,704,880,32,25,'{"poison":40,"fire":-20,"pierce":15,"blunt":-15}',false),
  ('cp_pavio',30,352,64,false,704,880,32,25,'{"ice":-30,"holy":-20,"fire":55,"dark":20}',false),
  ('cp_sineiro',30,1162,214,false,15600,21840,37,29,'{"holy":-25,"blunt":-15,"pierce":30,"dark":40}',false),
  ('cp_sino',30,352,64,false,704,880,32,25,'{"blunt":-20,"holy":-25,"pierce":20,"dark":30}',false),
  ('ea_cofre',30,352,64,false,704,880,32,25,'{"holy":-20,"fire":-25,"dark":25}',false),
  ('ea_draco',30,352,64,false,704,880,32,25,'{"fire":-30,"pierce":-15,"ice":50}',false),
  ('ea_mordran',30,1162,214,false,15600,21840,37,29,'{"fire":-20,"slash":-15,"ice":40,"blunt":15}',false),
  ('ea_pinca',30,352,64,false,704,880,32,25,'{"blunt":-25,"ice":-15,"slash":30}',false),
  ('nx_baltor',30,1162,214,false,15600,21840,37,29,'{"holy":-25,"fire":-15,"poison":65,"dark":30}',false),
  ('nx_cuspidor',30,352,64,false,704,880,32,25,'{"holy":-20,"fire":-30,"poison":60}',false),
  ('nx_errante',30,352,64,false,704,880,32,25,'{"holy":-30,"fire":-20,"dark":30,"poison":45}',false),
  ('nx_veloz',30,352,64,false,704,880,32,25,'{"holy":-25,"fire":-20,"dark":25,"poison":35}',false)
  on conflict(id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;
insert into rp_pixel_private.cat_espolio(criatura,item,chance) values
  ('cp_sino','cranio-de-nerethis',0.3),
  ('cp_sino','barra-de-prata',0.04),
  ('cp_pavio','cranio-de-nerethis',0.3),
  ('cp_pavio','barra-de-prata',0.04),
  ('cp_gargula','lasca-de-gargula',0.3),
  ('cp_gargula','rubi-de-sangue',0.02),
  ('cp_sineiro','osso-de-nerethis',0.3),
  ('cp_sineiro','barra-de-prata',0.04),
  ('ea_pinca','osso-de-nerethis',0.3),
  ('ea_pinca','barra-de-prata',0.04),
  ('ea_draco','cranio-de-nerethis',0.3),
  ('ea_draco','barra-de-prata',0.04),
  ('ea_cofre','lasca-de-golem',0.3),
  ('ea_cofre','minerio-celeste',0.04),
  ('ea_mordran','lasca-de-golem',0.3),
  ('ea_mordran','minerio-celeste',0.04),
  ('nx_errante','osso-de-nerethis',0.3),
  ('nx_errante','barra-de-prata',0.04),
  ('nx_veloz','osso-de-nerethis',0.3),
  ('nx_veloz','barra-de-prata',0.04),
  ('nx_cuspidor','seda-da-penumbra',0.3),
  ('nx_cuspidor','cristais-do-norte',0.02),
  ('nx_baltor','osso-de-nerethis',0.3),
  ('nx_baltor','barra-de-prata',0.04)
  on conflict(criatura,item) do update set chance=excluded.chance;
update rp_pixel_private.cat_config set valor=valor||$cfg${"mapas":{"2":{"tema":"campanario","porta":"altheon","nome":"Campanário Partido","faixas":["Pátio dos Devotos","Nave dos Condenados","Torre das Badaladas","O Último Campanário"],"cenas":["dg_campanario1","dg_campanario2","dg_campanario3","dg_campanario4"],"especies":[["cp_pavio","cp_sino"],["cp_sino","cp_gargula"],["cp_gargula","cp_pavio","cp_sino"],["cp_pavio","cp_sino","cp_gargula"]],"premier":"cp_sineiro","vaos":[[10,33,53],[10,30,49]]},"4":{"tema":"enseada","porta":"nerethis","nome":"Enseada dos Afogados","faixas":["Porto dos Naufrágios","Gruta do Contrabando","Ruínas de Nerethis","Trono das Marés"],"cenas":["dg_enseada1","dg_enseada2","dg_enseada3","dg_enseada4"],"especies":[["ea_pinca","ea_cofre"],["ea_cofre","ea_draco"],["ea_draco","ea_pinca","ea_cofre"],["ea_pinca","ea_cofre","ea_draco"]],"premier":"ea_mordran","vaos":[[10,30,52],[11,31,50]]},"6":{"tema":"nox","porta":"vorgath","nome":"A Praga de Nox","faixas":["Distrito da Quarentena","Esgotos de Nox","Laboratório da Peste","Matadouro de Nox"],"cenas":["dg_nox1","dg_nox2","dg_nox3","dg_nox4"],"especies":[["nx_errante","nx_cuspidor"],["nx_cuspidor","nx_veloz"],["nx_veloz","nx_errante","nx_cuspidor"],["nx_errante","nx_cuspidor","nx_veloz"]],"premier":"nx_baltor","vaos":[[10,37,52],[10,33,53]]},"11":{"tema":"campanario","porta":"cursed","nome":"Campanário Partido","faixas":["Pátio dos Devotos","Nave dos Condenados","Torre das Badaladas","O Último Campanário"],"cenas":["dg_campanario1","dg_campanario2","dg_campanario3","dg_campanario4"],"especies":[["cp_pavio","cp_sino"],["cp_sino","cp_gargula"],["cp_gargula","cp_pavio","cp_sino"],["cp_pavio","cp_sino","cp_gargula"]],"premier":"cp_sineiro","vaos":[[10,28,53],[10,43,54]]},"12":{"tema":"nox","porta":"bosque","nome":"A Praga de Nox","faixas":["Distrito da Quarentena","Esgotos de Nox","Laboratório da Peste","Matadouro de Nox"],"cenas":["dg_nox1","dg_nox2","dg_nox3","dg_nox4"],"especies":[["nx_errante","nx_cuspidor"],["nx_cuspidor","nx_veloz"],["nx_veloz","nx_errante","nx_cuspidor"],["nx_errante","nx_cuspidor","nx_veloz"]],"premier":"nx_baltor","vaos":[[10,33,53],[10,30,53]]}}}$cfg$::jsonb where chave='dungeons';
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{lista,q030,passos,1,premier}','"cp_sineiro"') where chave='quests';
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{lista,q040,passos,1,premier}','"ea_mordran"') where chave='quests';
do $migration$
declare f text:=pg_get_functiondef('rp_pixel_private.quest_contar(uuid,text,jsonb)'::regprocedure);
begin
  if position($t$(d.mapa=(s->>'dungeon')::int or d.mapa in(select m.k::int from rp_pixel_private.cat_config c,jsonb_each(c.valor->'mapas') m(k,v) where c.chave='dungeons' and m.v->>'premier'=s->>'premier')) /* dungeons-tres */ and$t$ in f)>0 then return; end if;
  if array_length(string_to_array(f,$t$d.mapa=(s->>'dungeon')::int and$t$),1) is distinct from 2 then raise exception 'dungeons-tres: quest_contar mudou'; end if;
  execute replace(f,$t$d.mapa=(s->>'dungeon')::int and$t$,$t$(d.mapa=(s->>'dungeon')::int or d.mapa in(select m.k::int from rp_pixel_private.cat_config c,jsonb_each(c.valor->'mapas') m(k,v) where c.chave='dungeons' and m.v->>'premier'=s->>'premier')) /* dungeons-tres */ and$t$);
end $migration$;
