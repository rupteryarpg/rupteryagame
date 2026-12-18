-- Reorganização das hunts:
-- Arredores só com Lanceiro, Amazon e Berserker (sem a zona amaldiçoada e seus demônios);
-- Bosque Mágico com Lizardman e Kobold (primeira hunt); Estige com Orc Xamã e Bruxa na metade sul;
-- Hades com os três demônios na metade sul, já na faixa de nível de lá. Goblin e variações do Lobisomem saem.
-- Cada vaga é conferida pelo índice e pela posição. Se alguma não bater, nada é aplicado.
do $migration$
declare n int;
begin
 update rp_pixel_private.cat_criaturas set nivel=63,xp=715,ouro=130,unidades=1955,vida=2444,def=63,mdef=49 where id='blood';
 update rp_pixel_private.cat_criaturas set nivel=57,xp=649,ouro=118,unidades=1674,vida=2093,def=57,mdef=44 where id='fly';
 update rp_pixel_private.cat_criaturas set nivel=52,xp=594,ouro=108,unidades=1456,vida=1820,def=52,mdef=41 where id='tiny';
 update rp_pixel_private.cat_criaturas set nivel=16,xp=198,ouro=36,unidades=314,vida=393,def=19,mdef=15 where id='w_orc';
 update rp_pixel_private.cat_criaturas set nivel=21,xp=253,ouro=46,unidades=428,vida=535,def=24,mdef=19 where id='w_witch';
 delete from rp_pixel_private.cat_criaturas where id in ('w_goblin','w_wolf_black','w_wolf_red','w_wolf_white');
 insert into rp_pixel_private.cat_areas(id,chave,nivel,caca,xp,ouro) values (12,'bosque',1,true,1,1),(13,'plain',1,false,1,1)
  on conflict (id) do update set chave=excluded.chave,nivel=excluded.nivel,caca=excluded.caca,xp=excluded.xp,ouro=excluded.ouro;
 delete from rp_pixel_private.olimpo_spawns where i in (21,22,23,24,25,26) and kind in ('blood','fly','tiny');
 get diagnostics n=row_count; if n<>6 then raise exception 'reorganiza: % de 6 vagas removidas',n; end if;
 -- Vaga antiga de um mapa livre que ocupava o índice 10000, agora usado pelo Bosque.
 delete from rp_pixel_private.olimpo_spawns where i=10000 and kind='w_rider';
 with v(i,antes,kind,hx,hy,maxhp) as (values
  (0,'liz','lance',17,77,108),
  (2,'kob','hammer',16,80,148),
  (3,'liz','lance',13,78,108),
  (4,'w_goblin','pal',17,73,132),
  (5,'kob','lance',13,81,108),
  (6,'liz','pal',19,80,132),
  (7,'w_goblin','hammer',14,72,148),
  (8,'kob','lance',14,97,108),
  (9,'kob','pal',11,97,132),
  (10,'w_goblin','lance',17,97,108),
  (15,'w_goblin','pal',33,75,132),
  (16,'w_orc','hammer',34,78,148),
  (17,'w_orc','lance',30,75,108),
  (18,'kob','pal',36,75,132),
  (19,'w_goblin','lance',31,78,108),
  (20,'w_witch','pal',37,78,132),
  (27,'w_wolf','hammer',51,79,148),
  (28,'w_wolf_black','lance',51,76,108),
  (29,'w_wolf_white','pal',48,79,132),
  (30,'w_wolf_red','lance',54,78,108),
  (31,'w_wolf','pal',54,75,132),
  (32,'w_witch','hammer',48,76,148),
  (33,'w_orc','lance',54,99,108),
  (36,'w_witch','pal',51,98,132),
  (38,'w_orc','lance',51,101,108),
  (116,'w_skeleton','w_orc',19,293,314),
  (117,'w_skull','w_witch',15,293,428),
  (118,'w_skeleton','w_orc',19,289,314),
  (119,'w_skeleton','w_witch',11,284,428),
  (120,'w_skeleton','w_orc',11,281,314),
  (121,'w_skull','w_witch',8,284,428),
  (144,'w_skeleton','w_orc',45,281,314),
  (146,'w_skeleton','w_witch',52,284,428),
  (147,'w_watcher','w_orc',53,281,314),
  (148,'w_skull','w_witch',55,284,428),
  (149,'w_skeleton','w_orc',46,293,314),
  (150,'w_skull','w_witch',44,296,428),
  (151,'w_skeleton','w_orc',47,290,314),
  (194,'w_drake','w_imp',21,394,1629),
  (195,'w_imp','w_cerberus',17,393,1907),
  (198,'w_drake','w_imp',11,402,1629),
  (199,'w_imp','tiny',19,408,1456),
  (200,'w_drake','w_cerberus',16,407,1907),
  (201,'w_cerberus','fly',17,411,1674),
  (202,'w_cerberus','w_drake',32,406,1332),
  (204,'w_imp','w_cerberus',35,406,1907),
  (205,'w_imp','w_drake',44,406,1332),
  (206,'w_cerberus','blood',45,409,1955),
  (207,'w_drake','w_imp',47,406,1629),
  (209,'w_drake','w_cerberus',52,401,1907),
  (212,'w_drake','w_cerberus',45,390,1907),
  (213,'w_cerberus','w_drake',44,394,1332),
  (214,'w_imp','tiny',7,413,1456),
  (215,'w_imp','fly',10,413,1674),
  (216,'w_drake','blood',8,416,1955),
  (217,'w_cerberus','tiny',15,424,1456),
  (219,'w_imp','fly',18,423,1674),
  (220,'w_imp','blood',25,420,1955),
  (221,'w_cerberus','tiny',26,417,1456),
  (223,'w_cerberus','fly',30,419,1674),
  (224,'w_imp','blood',34,419,1955),
  (225,'w_cerberus','tiny',42,424,1456),
  (226,'w_drake','fly',42,427,1674),
  (227,'w_imp','blood',45,426,1955),
  (228,'w_imp','tiny',51,418,1456),
  (229,'w_drake','fly',48,419,1674),
  (231,'w_cerberus','blood',54,415,1955),
  (232,'w_imp','tiny',57,415,1456))
 update rp_pixel_private.olimpo_spawns s set kind=v.kind,maxhp=v.maxhp,hp=null from v where s.i=v.i and s.hx=v.hx and s.hy=v.hy and s.kind in (v.antes,v.kind);
 get diagnostics n=row_count; if n<>68 then raise exception 'reorganiza: % de 68 vagas conferem',n; end if;
 insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values
  (10000,'liz',9,775,75,6),
  (10001,'liz',8,778,75,6),
  (10002,'liz',11,778,75,6),
  (10003,'kob',24,774,95,6),
  (10004,'kob',21,771,95,6),
  (10005,'kob',21,774,95,6),
  (10006,'liz',42,776,75,6),
  (10007,'liz',39,773,75,6),
  (10008,'liz',39,777,75,6),
  (10009,'kob',54,778,95,6),
  (10010,'kob',51,775,95,6),
  (10011,'kob',51,778,95,6),
  (10012,'liz',8,790,75,6),
  (10013,'liz',5,787,75,6),
  (10014,'liz',5,791,75,6),
  (10015,'kob',19,798,95,6),
  (10016,'kob',22,796,95,6),
  (10017,'kob',22,799,95,6),
  (10018,'liz',46,792,75,6),
  (10019,'liz',43,789,75,6),
  (10020,'liz',43,795,75,6),
  (10021,'kob',56,800,95,6),
  (10022,'kob',53,800,95,6),
  (10023,'kob',53,803,95,6),
  (10024,'liz',11,809,75,6),
  (10025,'liz',14,809,75,6),
  (10026,'liz',8,809,75,6),
  (10027,'kob',50,808,95,6),
  (10028,'kob',47,805,95,6),
  (10029,'kob',47,808,95,6),
  (10030,'liz',22,785,75,6),
  (10031,'liz',19,782,75,6),
  (10032,'liz',19,785,75,6),
  (10033,'kob',42,785,95,6),
  (10034,'kob',39,782,95,6),
  (10035,'kob',39,787,95,6);
end $migration$;
