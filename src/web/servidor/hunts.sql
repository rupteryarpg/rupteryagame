-- Hunts com no máximo três tipos de monstro e níveis de acordo com a faixa de cada uma:
-- Olimpo 8–16 (Harpia, Sátiro Arqueiro, Sátiro Flautista), Estige 14–26 (Esqueleto, Caveira Venenosa, Olho Sepulcral),
-- Céu 28–38 (Golem, Sátiro do Eclipse, Centauro), Muralhas 38–47 (Gárgula, Górgona, Ciclope), Hades 49–65 (Dragão Filhote, Diabrete, Cérbero).
-- Só troca o tipo e a vida das vagas que continuam no mesmo lugar (i, hx, hy) e com o tipo antigo esperado.
-- Se alguma vaga não bater, nada é aplicado.
do $migration$
declare n int; total int:=0;
begin
 update rp_pixel_private.cat_criaturas set nivel=36,xp=418,ouro=76,unidades=856,vida=1070,def=37,mdef=29 where id='w_centaur';
 update rp_pixel_private.cat_criaturas set nivel=62,xp=704,ouro=128,unidades=1907,vida=2384,def=61,mdef=47 where id='w_cerberus';
 update rp_pixel_private.cat_criaturas set nivel=46,xp=528,ouro=96,unidades=1214,vida=1518,def=46,mdef=36 where id='w_cyclops';
 update rp_pixel_private.cat_criaturas set nivel=38,xp=440,ouro=80,unidades=923,vida=1154,def=39,mdef=31 where id='w_gargoyle';
 update rp_pixel_private.cat_criaturas set nivel=42,xp=484,ouro=88,unidades=1064,vida=1330,def=43,mdef=33 where id='w_gorgon1';
 update rp_pixel_private.cat_criaturas set nivel=46,xp=528,ouro=96,unidades=1214,vida=1518,def=46,mdef=36 where id='w_gorgon2';
 update rp_pixel_private.cat_criaturas set nivel=46,xp=528,ouro=96,unidades=1214,vida=1518,def=46,mdef=36 where id='w_gorgon3';
 update rp_pixel_private.cat_criaturas set nivel=56,xp=638,ouro=116,unidades=1629,vida=2036,def=55,mdef=43 where id='w_imp';
 update rp_pixel_private.cat_criaturas set nivel=13,xp=165,ouro=30,unidades=253,vida=316,def=17,mdef=13 where id='w_satyr';
 update rp_pixel_private.cat_criaturas set nivel=13,xp=165,ouro=30,unidades=253,vida=316,def=17,mdef=13 where id='w_satyr1';
 update rp_pixel_private.cat_criaturas set nivel=32,xp=374,ouro=68,unidades=729,vida=911,def=34,mdef=26 where id='w_satyr2';
 update rp_pixel_private.cat_criaturas set nivel=16,xp=198,ouro=36,unidades=314,vida=393,def=19,mdef=15 where id='w_satyr3';
 update rp_pixel_private.cat_criaturas set nivel=19,xp=231,ouro=42,unidades=381,vida=476,def=22,mdef=17 where id='w_skull';
 update rp_pixel_private.cat_criaturas set nivel=24,xp=286,ouro=52,unidades=503,vida=629,def=27,mdef=21 where id='w_watcher';
 update rp_pixel_private.cat_areas set nivel=8 where id=2 and chave='olimpo';
 update rp_pixel_private.cat_areas set nivel=28 where id=3 and chave='ceu';
 update rp_pixel_private.cat_areas set nivel=38 where id=5 and chave='muralhas';
 with v(i,antes,kind,hx,hy,maxhp) as (values
  (40,'w_satyr1','w_harpy',27,156,197),
  (41,'w_satyr3','w_satyr3',24,151,314),
  (42,'w_satyr','w_satyr',37,155,253),
  (43,'w_satyr2','w_satyr',40,152,253),
  (44,'w_satyr3','w_satyr3',34,145,314),
  (45,'w_satyr1','w_harpy',31,145,197),
  (46,'w_satyr2','w_satyr',9,134,253),
  (47,'w_satyr3','w_satyr3',8,137,314),
  (48,'w_satyr','w_satyr',6,133,253),
  (49,'w_satyr2','w_satyr',9,131,253),
  (50,'w_centaur','w_satyr3',12,133,314),
  (51,'w_satyr1','w_harpy',9,152,197),
  (52,'w_satyr','w_satyr',9,149,253),
  (53,'w_satyr3','w_satyr3',12,152,314),
  (54,'w_satyr1','w_harpy',6,153,197),
  (56,'w_satyr2','w_satyr',54,152,253),
  (57,'w_satyr3','w_satyr3',57,152,314),
  (58,'w_satyr','w_satyr',54,155,253),
  (59,'w_centaur','w_satyr3',53,149,314),
  (62,'w_satyr2','w_satyr',53,137,253),
  (63,'w_centaur','w_satyr3',57,135,314),
  (64,'w_satyr','w_satyr',53,131,253),
  (65,'w_satyr1','w_harpy',57,131,197),
  (69,'w_satyr3','w_satyr3',6,166,314),
  (71,'w_satyr1','w_harpy',54,168,197),
  (72,'w_satyr3','w_satyr3',55,165,314),
  (73,'w_satyr2','w_satyr',57,169,253),
  (74,'w_centaur','w_satyr3',51,168,314),
  (78,'w_satyr','w_satyr',30,168,253),
  (79,'w_satyr1','w_harpy',34,164,197),
  (81,'w_centaur','w_centaur',12,204,856),
  (84,'w_satyr2','w_satyr2',18,198,729),
  (85,'w_centaur','w_centaur',16,201,856),
  (88,'w_satyr1','w_satyr2',17,227,729),
  (89,'w_satyr3','w_satyr2',18,230,729),
  (92,'w_centaur','w_centaur',31,213,856),
  (96,'w_centaur','w_centaur',52,215,856),
  (97,'w_centaur','w_centaur',53,205,856),
  (102,'w_centaur','w_centaur',44,230,856),
  (103,'w_satyr','w_satyr2',48,230,729),
  (108,'w_satyr3','w_satyr2',53,226,729),
  (110,'w_centaur','w_centaur',56,226,856),
  (113,'w_centaur','w_centaur',11,221,856),
  (114,'w_satyr1','w_satyr2',14,222,729),
  (117,'w_skull','w_skull',15,293,381),
  (121,'w_skull','w_skull',8,284,381),
  (122,'w_watcher','w_watcher',20,277,503),
  (123,'w_skull','w_skull',16,277,381),
  (126,'w_skull','w_skull',12,272,381),
  (130,'w_skull','w_skull',22,263,381),
  (131,'w_watcher','w_watcher',29,267,503),
  (132,'w_skull','w_skull',29,270,381),
  (133,'w_mimic','w_watcher',26,268,503),
  (134,'w_watcher','w_watcher',40,262,503),
  (135,'w_mimic','w_watcher',43,263,503),
  (137,'w_mimic','w_watcher',48,269,503),
  (138,'w_watcher','w_watcher',51,269,503),
  (139,'w_eye','w_skull',50,272,381),
  (140,'w_watcher','w_watcher',54,274,503),
  (143,'w_skull','w_skull',44,278,381),
  (145,'w_watcher','w_watcher',41,277,503),
  (147,'w_mimic','w_watcher',53,281,503),
  (148,'w_skull','w_skull',55,284,381),
  (150,'w_skull','w_skull',44,296,381),
  (152,'w_eye','w_gargoyle',8,347,923),
  (153,'w_gargoyle','w_gargoyle',11,347,923),
  (154,'w_golem','w_cyclops',8,343,1214),
  (155,'w_gargoyle','w_gargoyle',15,340,923),
  (156,'w_golem','w_cyclops',19,340,1214),
  (157,'w_eye','w_gargoyle',16,337,923),
  (158,'w_golem','w_cyclops',11,330,1214),
  (159,'w_cyclops','w_cyclops',8,329,1214),
  (160,'w_gargoyle','w_gargoyle',9,333,923),
  (162,'w_cyclops','w_cyclops',24,327,1214),
  (163,'w_golem','w_cyclops',21,330,1214),
  (164,'w_eye','w_gargoyle',30,335,923),
  (165,'w_gargoyle','w_gargoyle',27,335,923),
  (166,'w_cyclops','w_cyclops',29,338,1214),
  (167,'w_cyclops','w_cyclops',32,345,1214),
  (169,'w_cyclops','w_cyclops',29,345,1214),
  (170,'w_golem','w_cyclops',28,353,1214),
  (171,'w_gargoyle','w_gargoyle',31,354,923),
  (172,'w_eye','w_gargoyle',25,354,923),
  (173,'w_golem','w_cyclops',20,360,1214),
  (174,'w_eye','w_gargoyle',20,357,923),
  (175,'w_gargoyle','w_gargoyle',23,359,923),
  (176,'w_gorgon1','w_gorgon1',43,328,1064),
  (177,'w_gorgon3','w_gorgon1',46,328,1064),
  (179,'w_gorgon2','w_gorgon1',53,334,1064),
  (181,'w_gorgon2','w_gorgon1',56,342,1064),
  (182,'w_gorgon1','w_gorgon1',56,345,1064),
  (183,'w_cyclops','w_cyclops',59,342,1214),
  (184,'w_gorgon3','w_gorgon1',47,347,1064),
  (185,'w_gorgon2','w_gorgon1',44,346,1064),
  (186,'w_gorgon3','w_gorgon1',44,349,1064),
  (187,'w_gorgon3','w_gorgon1',52,356,1064),
  (188,'w_gorgon1','w_gorgon1',53,359,1064),
  (190,'w_gorgon1','w_gorgon1',43,361,1064),
  (191,'w_cyclops','w_cyclops',40,363,1214),
  (192,'w_gorgon2','w_gorgon1',43,364,1064),
  (195,'w_imp','w_imp',17,393,1629),
  (199,'w_imp','w_imp',19,408,1629),
  (201,'w_cerberus','w_cerberus',17,411,1907),
  (202,'w_cerberus','w_cerberus',32,406,1907),
  (203,'w_imp','w_imp',29,407,1629),
  (204,'w_imp','w_imp',35,406,1629),
  (205,'w_imp','w_imp',44,406,1629),
  (206,'w_cerberus','w_cerberus',45,409,1907),
  (211,'w_imp','w_imp',41,391,1629),
  (213,'w_cerberus','w_cerberus',44,394,1907),
  (214,'w_imp','w_imp',7,413,1629),
  (215,'w_imp','w_imp',10,413,1629),
  (217,'w_cerberus','w_cerberus',15,424,1907),
  (219,'w_imp','w_imp',18,423,1629),
  (220,'w_imp','w_imp',25,420,1629),
  (221,'w_cerberus','w_cerberus',26,417,1907),
  (223,'w_cerberus','w_cerberus',30,419,1907),
  (224,'w_imp','w_imp',34,419,1629),
  (225,'w_cerberus','w_cerberus',42,424,1907),
  (227,'w_imp','w_imp',45,426,1629),
  (228,'w_imp','w_imp',51,418,1629),
  (231,'w_cerberus','w_cerberus',54,415,1907),
  (232,'w_imp','w_imp',57,415,1629))
 update rp_pixel_private.olimpo_spawns s set kind=v.kind,maxhp=v.maxhp,hp=null from v where s.i=v.i and s.hx=v.hx and s.hy=v.hy and s.kind in (v.antes,v.kind);
 get diagnostics n=row_count;
 if n<>123 then raise exception 'hunts: % de 123 vagas conferem',n; end if;
end $migration$;
