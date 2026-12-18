-- Hunts em faixas de nível e chefes a partir do 150.
--  Bosque e Arredores 1–15, Olimpo 15–35, Estige 35–60, Céu 60–90, Muralhas Vivas 90–130, Hades 130–180 (Ratazanas 1–10 e Slimes 10–25 não mudam).
--  Vida de monstro comum: igual até o nível 20, depois +22 por nível. Chefes de sala: níveis 150 a 200 e vida 25 vezes a de um monstro comum do nível.
-- Faz, em uma transação só:
--  1. a sala de chefe passa a ler a vida do catálogo (antes era um número fixo na função);
--  2. fichas de todas as criaturas e níveis das áreas iguais aos do catálogo;
--  3. vagas do mundo com a vida nova (voltam cheias).
-- Se um trecho não for encontrado, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.boss_room_command(text,jsonb)'::regprocedure);
 if position('select c.vida into mx from rp_pixel_private.cat_criaturas c' in src)=0 then
  antes:=src;
  src:=replace(src,$a$mx:=case b when 'w_gryphon' then 903 when 'w_rider' then 1616 when 'w_minotaur' then 3294
       when 'w_medusa' then 4472 when 'w_dragon' then 5817 when 'w_demon' then 7330 end;$a$,
   $b$select c.vida into mx from rp_pixel_private.cat_criaturas c where c.id=b and c.chefe;$b$);
  if src=antes then raise exception 'faixas: boss_room_command mudou'; end if;
  execute src;
 end if;
 insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
('blood',178,1980,360,false,3880,4850,165,129,'{"slash":10,"holy":-25,"fire":-20,"poison":35,"dark":40,"nature":-10}',false),
('fly',165,1837,334,false,3594,4493,154,119,'{"fire":45,"holy":-35,"ice":-20,"dark":25}',false),
('hammer',14,176,32,false,273,341,18,14,'{}',false),
('kob',8,110,20,false,163,204,12,10,'{"blunt":-15,"pierce":10,"fire":5,"ice":-10}',false),
('lance',5,77,14,false,115,144,10,8,'{}',false),
('liz',2,44,8,false,73,91,7,5,'{"slash":-10,"pierce":10,"blunt":-5,"fire":-15,"ice":10,"poison":25,"nature":10}',false),
('pal',10,132,24,false,197,246,14,11,'{}',false),
('tiny',150,1672,304,false,3264,4080,140,109,'{"fire":35,"holy":-30,"ice":-15,"dark":20}',false),
('w_centaur',86,968,176,false,1856,2320,82,64,'{"ice":-12,"nature":15}',false),
('w_cerberus',158,1760,320,false,3440,4300,147,115,'{"dark":26,"holy":-27,"fire":18}',false),
('w_cyclops',124,1386,252,false,2692,3365,117,91,'{"poison":25,"fire":-15}',false),
('w_demon',200,7112,1404,true,109100,152740,190,148,'{"dark":26,"holy":-27,"fire":18}',true),
('w_dragon',190,6762,1334,true,103600,145040,181,141,'{"fire":35,"ice":-28}',true),
('w_drake',132,1474,268,false,2868,3585,124,96,'{"fire":35,"ice":-28}',false),
('w_eye',26,308,56,false,536,670,28,22,'{"blunt":-16,"pierce":14}',false),
('w_gargoyle',92,1034,188,false,1988,2485,88,68,'{"blunt":-16,"pierce":14}',false),
('w_golem',62,704,128,false,1328,1660,61,47,'{"blunt":-16,"pierce":14}',false),
('w_gorgon1',108,1210,220,false,2340,2925,102,80,'{"poison":25,"fire":-15}',false),
('w_gorgon2',124,1386,252,false,2692,3365,117,91,'{"poison":25,"fire":-15}',false),
('w_gorgon3',124,1386,252,false,2692,3365,117,91,'{"poison":25,"fire":-15}',false),
('w_gryphon',150,5362,1054,true,81600,114240,145,113,'{"fire":-15,"ice":12}',true),
('w_harpy',16,198,36,false,314,393,19,15,'{"fire":-15,"ice":12}',false),
('w_imp',145,1617,294,false,3154,3943,136,106,'{"dark":26,"holy":-27,"fire":18}',false),
('w_medusa',180,6412,1264,true,98100,137340,172,134,'{"poison":25,"fire":-15}',true),
('w_mimic',23,275,50,false,470,588,26,20,'{"blunt":-16,"pierce":14}',false),
('w_minotaur',170,6062,1194,true,92600,129640,163,127,'{"ice":-12,"nature":15}',true),
('w_orc',48,550,100,false,1020,1275,48,38,'{"slash":-10,"pierce":8}',false),
('w_rat',2,40,7,false,70,88,6,3,'{"fire":-15,"poison":20}',false),
('w_rat_gigante',7,99,18,false,150,188,11,6,'{"fire":-15,"blunt":-10,"poison":30}',false),
('w_rider',160,5712,1124,true,87100,121940,154,120,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',true),
('w_satyr',24,286,52,false,492,615,27,21,'{"ice":-12,"nature":15}',false),
('w_satyr1',24,286,52,false,492,615,27,21,'{"ice":-12,"nature":15}',false),
('w_satyr2',74,836,152,false,1592,1990,72,56,'{"ice":-12,"nature":15}',false),
('w_satyr3',32,374,68,false,668,835,34,26,'{"ice":-12,"nature":15}',false),
('w_skeleton',36,418,76,false,756,945,37,29,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',false),
('w_skull',44,506,92,false,932,1165,45,35,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',false),
('w_slime',12,160,28,false,280,350,16,10,'{"poison":100,"nature":40,"pierce":35,"slash":20,"fire":-30,"ice":-15}',false),
('w_slime_azul',20,250,44,false,480,600,22,16,'{"ice":100,"poison":40,"pierce":35,"slash":20,"fire":-35,"magic":-15}',false),
('w_watcher',52,594,108,false,1108,1385,52,40,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',false),
('w_witch',58,660,120,false,1240,1550,57,45,'{"slash":-10,"pierce":8}',false),
('w_wolf',8,110,20,false,163,204,12,10,'{"fire":-15,"ice":12}',false)
  on conflict (id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;
 insert into rp_pixel_private.cat_areas(id,chave,nivel,caca,xp,ouro) values
(0,'inicial',1,false,1,1),
(1,'arredores',1,true,1,1),
(2,'olimpo',15,true,1.25,0.85),
(3,'ceu',60,true,1,1),
(4,'estige',35,true,0.85,1.3),
(5,'muralhas',90,true,1.25,0.85),
(6,'hades',130,true,0.85,1.3),
(7,'olympus',10,true,1,1),
(8,'v2',1,false,1,1),
(9,'ossuary',1,false,1,1),
(10,'camp',1,false,1,1),
(11,'legacy',1,true,1,1),
(12,'bosque',1,true,1,1),
(13,'plain',1,false,1,1)
  on conflict (id) do update set chave=excluded.chave,nivel=excluded.nivel,caca=excluded.caca,xp=excluded.xp,ouro=excluded.ouro;
 update rp_pixel_private.olimpo_spawns s set maxhp=c.unidades,hp=null from rp_pixel_private.cat_criaturas c where c.id=s.kind and s.maxhp<>c.unidades;
end $migration$;
