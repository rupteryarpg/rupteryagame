-- Visão lateral, mapas que voltam: Esgoto (14), Ruínas de Cnossos (19), Átrio (17), Éter (3), Harpias (15), Muralhas (5) e Coroa (16)
-- viram mapas de lado, e Vorgath (6) ganha o terceiro trecho. Aplique depois de dungeon.sql. Só acrescenta:
--  1. chegadas e passagens entre os trechos na lista que o servidor aceita (world_command);
--  2. 288 vagas novas: de 15400 a 16099 (100 números por mapa) e de 10036 a 10099 (o trecho novo de Vorgath);
--  3. nível das áreas (cat_areas): Esgoto passa a 5 e Cnossos a 15, que é onde cada mapa começa agora.
-- As vagas antigas desses mapas ficam: a versão anterior do jogo ainda as usa. Nada de conta, personagem ou item é alterado.
-- Se alguma conferência falhar, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-visao-lateral-mapas.sql.
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('(112,29008)' in src)=0 then
    antes:=src;src:=replace(src,'(112,8528),','(112,8528),(112,29008),(112,39120),(112,35152),(112,6480),(112,31056),(112,10576),(112,33104),');
    if src=antes then raise exception 'visao-lateral-mapas: aplique visao-lateral-hunts.sql antes'; end if;
    antes:=src;src:=replace(src,'(16,9296,1968,8528),','(16,9296,1968,8528),(2032,29008,80,29776),(16,29776,1968,29008),(2032,39120,80,39632),(16,39632,1968,39120),(2032,39632,80,40144),(16,40144,1968,39632),(2032,35152,80,35920),(16,35920,1968,35152),(2032,6480,80,7248),(16,7248,1968,6480),(2032,31056,80,31824),(16,31824,1968,31056),(2032,10576,80,11344),(16,11344,1968,10576),(2032,33104,80,33872),(16,33872,1968,33104),(2032,13392,80,13008),(16,13008,1968,13392),');
    if src=antes then raise exception 'visao-lateral-mapas: lista de passagens mudou'; end if;
    execute src;
  end if;
  if (select count(*) from rp_pixel_private.cat_areas a join (values (3,'ceu',60),(5,'muralhas',90),(6,'hades',130),(14,'esgotos',5),(15,'harpias',90),(16,'coroa',110),(17,'atrio',30),(19,'templo',15)) v(id,chave,nivel) on a.id=v.id and a.chave=v.chave)<>8 then
    raise exception 'visao-lateral-mapas: área com outro nome'; end if;
  update rp_pixel_private.cat_areas a set nivel=v.nivel,caca=true from (values (3,'ceu',60),(5,'muralhas',90),(6,'hades',130),(14,'esgotos',5),(15,'harpias',90),(16,'coroa',110),(17,'atrio',30),(19,'templo',15)) v(id,chave,nivel)
    where a.id=v.id and (a.nivel,a.caca) is distinct from (v.nivel,true);
  if exists(select from rp_pixel_private.olimpo_spawns where (i between 15400 and 16099 or i between 10036 and 10099) and hy/64 not in(3,5,6,14,15,16,17,19)) then
    raise exception 'visao-lateral-mapas: há vaga estranha nas faixas novas'; end if;
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values
   (10036,'w_drake',18,408,2948,30),(10037,'w_drake',8,404,2948,30),(10038,'w_drake',22,404,2948,30),(10039,'w_drake',13,406,2948,30),
   (10040,'w_imp',30,408,3234,30),(10041,'w_imp',26,406,3234,30),(10042,'w_imp',16,405,3234,30),(10043,'tiny',40,404,3344,30),
   (10044,'tiny',35,406,3344,30),(10045,'tiny',32,404,3344,30),(10046,'w_cerberus',48,408,3520,30),(10047,'w_cerberus',44,406,3520,30),
   (10048,'w_cerberus',38,408,3520,30),(10049,'w_cerberus',47,404,3520,30),(10050,'fly',56,405,3674,30),(10051,'fly',53,408,3674,30),
   (10052,'blood',59,408,3960,30),(10053,'blood',52,404,3960,30),(15400,'w_rat_gigante',31,907,230,30),(15401,'w_rat_gigante',12,907,230,30),
   (15402,'w_rat_gigante',21,904,230,30),(15403,'w_rat_gigante',25,908,230,30),(15404,'w_rat_gigante',8,904,230,30),(15405,'w_rat_gigante',16,904,230,30),
   (15406,'w_rat_gigante',18,908,230,30),(15407,'w_rat_gigante',34,904,230,30),(15408,'w_slime',47,904,277,30),(15409,'w_slime',58,908,277,30),
   (15410,'w_slime',42,908,277,30),(15411,'w_slime',53,905,277,30),(15412,'w_slime',38,906,277,30),(15413,'w_slime',28,904,277,30),
   (15414,'w_slime',50,908,277,30),(15415,'w_slime',35,908,277,30),(15416,'w_slime',56,904,277,30),(15417,'w_slime',44,905,277,30),
   (15418,'w_slime',21,929,277,30),(15419,'w_slime',8,928,277,30),(15420,'w_slime',30,931,277,30),(15421,'w_slime',14,932,277,30),
   (15422,'w_slime',25,932,277,30),(15423,'w_slime',27,928,277,30),(15424,'w_slime',17,928,277,30),(15425,'w_slime_azul',45,931,560,30),
   (15426,'w_slime_azul',59,930,560,30),(15427,'w_slime_azul',38,929,560,30),(15428,'w_slime_azul',52,928,560,30),(15429,'w_slime_azul',55,932,560,30),
   (15430,'w_slime_azul',33,928,560,30),(15431,'w_slime_azul',41,932,560,30),(15432,'w_slime_azul',49,932,560,30),(15433,'w_slime_azul',43,928,560,30),
   (15434,'w_slime_azul',35,932,560,30),(15435,'w_slime_azul',48,928,560,30),(15500,'w_centaur_patio',15,1224,394,30),(15501,'w_centaur_patio',27,1223,394,30),
   (15502,'w_centaur_patio',8,1220,394,30),(15503,'w_centaur_patio',20,1220,394,30),(15504,'w_centaur_patio',12,1221,394,30),(15505,'w_centaur_patio',23,1222,394,30),
   (15506,'w_cyclops_patio',43,1223,461,30),(15507,'w_cyclops_patio',35,1220,461,30),(15508,'w_cyclops_patio',32,1224,461,30),(15509,'w_cyclops_patio',38,1224,461,30),
   (15510,'w_cyclops_patio',30,1220,461,30),(15511,'w_cyclops_patio',40,1220,461,30),(15512,'w_minotaur_patio',55,1224,506,30),(15513,'w_minotaur_patio',49,1220,506,30),
   (15514,'w_minotaur_patio',59,1220,506,30),(15515,'w_minotaur_patio',47,1224,506,30),(15516,'w_minotaur_patio',52,1222,506,30),(15517,'w_minotaur_patio',45,1220,506,30),
   (15518,'w_centaur_templo',10,1239,550,30),(15519,'w_centaur_templo',24,1237,550,30),(15520,'w_centaur_templo',18,1240,550,30),(15521,'w_centaur_templo',14,1236,550,30),
   (15522,'w_centaur_templo',20,1236,550,30),(15523,'w_centaur_templo',22,1240,550,30),(15524,'w_satyr1',35,1240,572,30),(15525,'w_satyr1',31,1236,572,30),
   (15526,'w_satyr1',28,1240,572,30),(15527,'w_satyr1',36,1236,572,30),(15528,'w_cyclops_templo',46,1240,616,30),(15529,'w_cyclops_templo',41,1238,616,30),
   (15530,'w_cyclops_templo',44,1236,616,30),(15531,'w_cyclops_templo',38,1239,616,30),(15532,'w_minotaur_templo',59,1239,660,30),(15533,'w_minotaur_templo',52,1236,660,30),
   (15534,'w_minotaur_templo',55,1240,660,30),(15535,'w_minotaur_templo',49,1238,660,30),(15536,'w_centaur_labirinto',17,1252,682,30),(15537,'w_centaur_labirinto',28,1255,682,30),
   (15538,'w_centaur_labirinto',8,1256,682,30),(15539,'w_centaur_labirinto',22,1256,682,30),(15540,'w_centaur_labirinto',13,1255,682,30),(15541,'w_centaur_labirinto',10,1252,682,30),
   (15542,'w_cyclops_labirinto',42,1254,726,30),(15543,'w_cyclops_labirinto',35,1252,726,30),(15544,'w_cyclops_labirinto',25,1252,726,30),(15545,'w_cyclops_labirinto',38,1256,726,30),
   (15546,'w_cyclops_labirinto',32,1256,726,30),(15547,'w_cyclops_labirinto',30,1252,726,30),(15548,'w_minotaur_labirinto',54,1255,770,30),(15549,'w_minotaur_labirinto',48,1252,770,30),
   (15550,'w_minotaur_labirinto',57,1252,770,30),(15551,'w_minotaur_labirinto',46,1256,770,30),(15552,'w_minotaur_labirinto',50,1256,770,30),(15553,'w_asterio',58,1256,814,30),
   (15600,'lance',12,1096,748,30),(15601,'lance',28,1099,748,30),(15602,'lance',19,1100,748,30),(15603,'lance',36,1096,748,30),
   (15604,'lance',23,1096,748,30),(15605,'lance',8,1100,748,30),(15606,'lance',33,1100,748,30),(15607,'lance',16,1097,748,30),
   (15608,'lance',31,1096,748,30),(15609,'pal',49,1099,880,30),(15610,'pal',59,1096,880,30),(15611,'pal',41,1100,880,30),
   (15612,'pal',45,1096,880,30),(15613,'pal',53,1096,880,30),(15614,'pal',56,1100,880,30),(15615,'pal',38,1099,880,30),
   (15616,'pal',46,1100,880,30),(15617,'pal',52,1100,880,30),(15618,'hammer',30,1124,1012,30),(15619,'hammer',18,1124,1012,30),
   (15620,'hammer',8,1120,1012,30),(15621,'hammer',24,1120,1012,30),(15622,'hammer',36,1120,1012,30),(15623,'hammer',12,1124,1012,30),
   (15624,'hammer',15,1120,1012,30),(15625,'hammer',21,1122,1012,30),(15626,'hammer',27,1122,1012,30),(15627,'w_satyr_atrio',56,1123,1100,30),
   (15628,'w_satyr_atrio',45,1124,1100,30),(15629,'w_satyr_atrio',50,1120,1100,30),(15630,'w_satyr_atrio',40,1123,1100,30),(15631,'w_satyr_atrio',59,1120,1100,30),
   (15632,'w_satyr_atrio',43,1120,1100,30),(15633,'w_satyr_atrio',52,1124,1100,30),(15634,'w_satyr_atrio',33,1122,1100,30),(15635,'w_satyr_atrio',47,1121,1100,30),
   (15700,'w_golem',27,203,1408,30),(15701,'w_golem',8,201,1408,30),(15702,'w_golem',36,200,1408,30),(15703,'w_golem',18,200,1408,30),
   (15704,'w_golem',13,204,1408,30),(15705,'w_golem',32,204,1408,30),(15706,'w_golem',22,204,1408,30),(15707,'w_golem',30,200,1408,30),
   (15708,'w_golem',24,200,1408,30),(15709,'w_satyr2',48,201,1672,30),(15710,'w_satyr2',58,204,1672,30),(15711,'w_satyr2',42,204,1672,30),
   (15712,'w_satyr2',52,204,1672,30),(15713,'w_satyr2',55,201,1672,30),(15714,'w_satyr2',44,200,1672,30),(15715,'w_satyr2',39,202,1672,30),
   (15716,'w_satyr2',46,204,1672,30),(15717,'w_satyr2',59,200,1672,30),(15718,'w_satyr2',17,225,1672,30),(15719,'w_satyr2',28,228,1672,30),
   (15720,'w_satyr2',8,228,1672,30),(15721,'w_satyr2',23,224,1672,30),(15722,'w_satyr2',12,224,1672,30),(15723,'w_satyr2',21,228,1672,30),
   (15724,'w_satyr2',14,228,1672,30),(15725,'w_centaur',42,224,1936,30),(15726,'w_centaur',57,224,1936,30),(15727,'w_centaur',49,228,1936,30),
   (15728,'w_centaur',36,228,1936,30),(15729,'w_centaur',32,224,1936,30),(15730,'w_centaur',54,228,1936,30),(15731,'w_centaur',46,225,1936,30),
   (15732,'w_centaur',59,228,1936,30),(15733,'w_centaur',52,224,1936,30),(15734,'w_centaur',39,226,1936,30),(15735,'w_centaur',26,225,1936,30),
   (15800,'w_harpy_tempestade',32,970,2156,30),(15801,'w_harpy_tempestade',11,972,2156,30),(15802,'w_harpy_tempestade',21,969,2156,30),(15803,'w_harpy_tempestade',15,968,2156,30),
   (15804,'w_harpy_tempestade',26,972,2156,30),(15805,'w_harpy_tempestade',8,968,2156,30),(15806,'w_harpy_tempestade',36,972,2156,30),(15807,'w_harpy_tempestade',18,972,2156,30),
   (15808,'w_harpy_tempestade',28,968,2156,30),(15809,'w_satyr_ventos',57,970,2244,30),(15810,'w_satyr_ventos',45,968,2244,30),(15811,'w_satyr_ventos',51,972,2244,30),
   (15812,'w_satyr_ventos',42,972,2244,30),(15813,'w_satyr_ventos',39,969,2244,30),(15814,'w_satyr_ventos',47,972,2244,30),(15815,'w_satyr_ventos',53,968,2244,30),
   (15816,'w_satyr_ventos',49,968,2244,30),(15817,'w_satyr_ventos',54,972,2244,30),(15818,'w_centaur_celeste',13,992,2332,30),(15819,'w_centaur_celeste',34,994,2332,30),
   (15820,'w_centaur_celeste',23,996,2332,30),(15821,'w_centaur_celeste',28,992,2332,30),(15822,'w_centaur_celeste',8,996,2332,30),(15823,'w_centaur_celeste',18,994,2332,30),
   (15824,'w_centaur_celeste',31,996,2332,30),(15825,'w_centaur_celeste',15,996,2332,30),(15826,'w_centaur_celeste',21,993,2332,30),(15827,'w_gryphon_nuvens',46,995,2420,30),
   (15828,'w_gryphon_nuvens',58,993,2420,30),(15829,'w_gryphon_nuvens',53,996,2420,30),(15830,'w_gryphon_nuvens',41,992,2420,30),(15831,'w_gryphon_nuvens',50,992,2420,30),
   (15832,'w_gryphon_nuvens',38,996,2420,30),(15833,'w_gryphon_nuvens',55,992,2420,30),(15834,'w_gryphon_nuvens',43,996,2420,30),(15835,'w_gryphon_nuvens',37,992,2420,30),
   (15900,'w_gargoyle',20,331,2068,30),(15901,'w_gargoyle',36,329,2068,30),(15902,'w_gargoyle',8,328,2068,30),(15903,'w_gargoyle',29,332,2068,30),
   (15904,'w_gargoyle',13,332,2068,30),(15905,'w_gargoyle',25,328,2068,30),(15906,'w_gargoyle',16,328,2068,30),(15907,'w_gargoyle',32,328,2068,30),
   (15908,'w_gargoyle',34,332,2068,30),(15909,'w_gorgon1',56,332,2420,30),(15910,'w_gorgon1',47,328,2420,30),(15911,'w_gorgon1',41,332,2420,30),
   (15912,'w_gorgon1',52,329,2420,30),(15913,'w_gorgon1',59,328,2420,30),(15914,'w_gorgon1',45,332,2420,30),(15915,'w_gorgon1',50,332,2420,30),
   (15916,'w_gorgon1',43,328,2420,30),(15917,'w_gorgon1',39,328,2420,30),(15918,'w_gorgon2',23,356,2772,30),(15919,'w_gorgon2',10,352,2772,30),
   (15920,'w_gorgon2',30,352,2772,30),(15921,'w_gorgon2',18,352,2772,30),(15922,'w_gorgon2',14,356,2772,30),(15923,'w_gorgon2',26,353,2772,30),
   (15924,'w_gorgon3',43,353,2772,30),(15925,'w_gorgon3',36,356,2772,30),(15926,'w_gorgon3',39,352,2772,30),(15927,'w_gorgon3',46,356,2772,30),
   (15928,'w_gorgon3',32,356,2772,30),(15929,'w_gorgon3',34,352,2772,30),(15930,'w_cyclops',57,352,2772,30),(15931,'w_cyclops',52,355,2772,30),
   (15932,'w_cyclops',49,352,2772,30),(15933,'w_cyclops',59,356,2772,30),(15934,'w_cyclops',55,356,2772,30),(15935,'w_cyclops',41,356,2772,30),
   (16000,'w_harpy_dourada',16,1034,2508,30),(16001,'w_harpy_dourada',35,1033,2508,30),(16002,'w_harpy_dourada',26,1036,2508,30),(16003,'w_harpy_dourada',8,1036,2508,30),
   (16004,'w_harpy_dourada',21,1032,2508,30),(16005,'w_harpy_dourada',30,1032,2508,30),(16006,'w_harpy_dourada',11,1033,2508,30),(16007,'w_harpy_dourada',32,1036,2508,30),
   (16008,'w_harpy_dourada',13,1036,2508,30),(16009,'w_gargoyle_solar',59,1035,2640,30),(16010,'w_gargoyle_solar',46,1036,2640,30),(16011,'w_gargoyle_solar',52,1032,2640,30),
   (16012,'w_gargoyle_solar',42,1032,2640,30),(16013,'w_gargoyle_solar',39,1036,2640,30),(16014,'w_gargoyle_solar',54,1036,2640,30),(16015,'w_gargoyle_solar',49,1034,2640,30),
   (16016,'w_gargoyle_solar',56,1032,2640,30),(16017,'w_gargoyle_solar',38,1032,2640,30),(16018,'w_gryphon_aurora',30,1058,2772,30),(16019,'w_gryphon_aurora',17,1057,2772,30),
   (16020,'w_gryphon_aurora',40,1060,2772,30),(16021,'w_gryphon_aurora',8,1060,2772,30),(16022,'w_gryphon_aurora',23,1060,2772,30),(16023,'w_gryphon_aurora',36,1056,2772,30),
   (16024,'w_gryphon_aurora',12,1056,2772,30),(16025,'w_gryphon_aurora',26,1057,2772,30),(16026,'w_gryphon_aurora',14,1060,2772,30),(16027,'w_gryphon_aurora',34,1060,2772,30),
   (16028,'w_gryphon_solar',55,1057,2904,30),(16029,'w_gryphon_solar',48,1059,2904,30),(16030,'w_gryphon_solar',59,1060,2904,30),(16031,'w_gryphon_solar',44,1056,2904,30),
   (16032,'w_gryphon_solar',52,1060,2904,30),(16033,'w_gryphon_solar',50,1056,2904,30),(16034,'w_gryphon_solar',58,1056,2904,30),(16035,'w_gryphon_solar',41,1056,2904,30)
  on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown;
  if exists(select from rp_pixel_private.olimpo_spawns s where (s.i between 15400 and 16099 or s.i between 10036 and 10099) and not exists(select from rp_pixel_private.cat_criaturas c where c.id=s.kind and c.unidades=s.maxhp)) then
    raise exception 'visao-lateral-mapas: criatura fora do catálogo ou com outra vida'; end if;
end $migration$;
