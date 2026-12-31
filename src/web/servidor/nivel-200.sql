-- Nível máximo 200, PvP a partir do 50, chefes do 50 ao 75, itens até o nível 75 e +100 de vida nos monstros comuns.
--  1. premiar: o nível para no 200 (antes 1000);
--  2. world_command e jogo_command: PvP a partir do nível 50 (antes 151);
--  3. itens: o nível pedido cai para a escala até 75 (até o 20 igual; acima, 20 + (nível − 20) × 55 ÷ 150) e o custo da forja
--     acompanha o nível novo. Os atributos não mudam. É o mesmo que servidor/catalogo.sql (npm run catalogo) traz;
--  4. cat_criaturas do catálogo novo: chefes do 50 ao 75 e +80 unidades de vida (+100 na tela) nos monstros comuns;
--  5. toda vaga de monstro comum ganha as mesmas +80 unidades (só se ainda tiver a vida antiga).
-- Se alguma conferência falhar, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; antes text; n int;
begin
  src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
  if position('lv<1000' in src)>0 then
    antes:=src;src:=replace(replace(src,'lv<1000','lv<200'),'lv>=1000','lv>=200');
    if position('lv>=200' in src)=0 then raise exception 'nivel-200: premiar mudou'; end if;
    execute src;
  elsif position('lv<200' in src)=0 then raise exception 'nivel-200: premiar sem o limite de nível';
  end if;
  for n in 1..2 loop
    src:=pg_get_functiondef(case n when 1 then 'rp_pixel_private.world_command(text,jsonb)'::regprocedure else 'rp_pixel_private.jogo_command(text,jsonb)'::regprocedure end);
    if position('level<=150' in src)>0 or position('level>150' in src)>0 or position('''level'')::int,1)<=150' in src)>0 then
      src:=replace(replace(replace(src,'level<=150','level<50'),'level>150','level>=50'),'''level'')::int,1)<=150','''level'')::int,1)<50');execute src;
    end if;
  end loop;
end $migration$;
do $migration$
declare n int;
begin
  if exists(select from rp_pixel_private.cat_itens where fonte like 'fenda:%') then return; end if;
  if (select max(nivel) from rp_pixel_private.cat_itens)>75 then
    update rp_pixel_private.cat_itens set nivel=20+floor((nivel-20)*55/150.0+0.5)::int where nivel>20;
    update rp_pixel_private.cat_itens set forja_custo=round(((10+10*nivel)*power(coalesce(nullif(split_part(id,'~',2),'')::int,0)+1,2)::int*(1+.5*raridade))::numeric)
      where forja is not null;
  end if;
  if (select max(nivel) from rp_pixel_private.cat_itens)<>75 then raise exception 'nivel-200: itens não chegaram ao 75'; end if;
end $migration$;
delete from rp_pixel_private.cat_criaturas;
insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
('blood',178,1980,360,false,3960,4950,165,129,'{"slash":10,"holy":-25,"fire":-20,"poison":35,"dark":40,"nature":-10}',false),
('fly',165,1837,334,false,3674,4593,154,119,'{"fire":45,"holy":-35,"ice":-20,"dark":25}',false),
('hammer',14,176,32,false,353,441,18,14,'{}',false),
('kob',8,110,20,false,243,304,12,10,'{"fire":-15,"ice":-15,"poison":20}',false),
('lance',5,77,14,false,195,244,10,8,'{}',false),
('liz',2,44,8,false,153,191,7,5,'{"fire":-20,"ice":-10,"poison":40,"pierce":10}',false),
('pal',10,132,24,false,277,346,14,11,'{}',false),
('tiny',150,1672,304,false,3344,4180,140,109,'{"fire":35,"holy":-30,"ice":-15,"dark":20}',false),
('w_asterio',35,407,74,false,814,1018,37,29,'{"ice":-12,"nature":15}',false),
('w_centaur',86,968,176,false,1936,2420,82,64,'{"ice":30,"fire":-25}',false),
('w_centaur_celeste',104,1166,212,false,2332,2915,99,77,'{"ice":30,"fire":-25}',false),
('w_centaur_labirinto',29,341,62,false,682,853,31,24,'{"ice":30,"fire":-25}',false),
('w_centaur_patio',16,198,36,false,394,493,19,15,'{"ice":30,"fire":-25}',false),
('w_centaur_templo',23,275,50,false,550,688,26,20,'{"ice":30,"fire":-25}',false),
('w_cerberus',158,1760,320,false,3520,4400,147,115,'{"fire":40,"dark":25,"holy":-25,"ice":-25}',false),
('w_cyclops',124,1386,252,false,2772,3465,117,91,'{"poison":30,"fire":-25}',false),
('w_cyclops_labirinto',31,363,66,false,726,908,33,26,'{"poison":30,"fire":-25}',false),
('w_cyclops_patio',19,231,42,false,461,576,22,17,'{"poison":30,"fire":-25}',false),
('w_cyclops_templo',26,308,56,false,616,770,28,22,'{"poison":30,"fire":-25}',false),
('w_demon',75,2737,529,true,40350,56490,78,61,'{"dark":26,"holy":-27,"fire":18}',true),
('w_dragon',70,2562,494,true,37600,52640,73,57,'{"fire":35,"ice":-28}',true),
('w_drake',132,1474,268,false,2948,3685,124,96,'{"fire":60,"ice":-30}',false),
('w_eye',26,308,56,false,616,770,28,22,'{"blunt":-16,"pierce":14}',false),
('w_gargoyle',92,1034,188,false,2068,2585,88,68,'{"poison":40,"fire":-20,"pierce":15,"blunt":-15}',false),
('w_gargoyle_solar',118,1320,240,false,2640,3300,111,87,'{"poison":40,"fire":-20,"pierce":15,"blunt":-15}',false),
('w_golem',62,704,128,false,1408,1760,61,47,'{"ice":40,"fire":-10,"pierce":20,"blunt":-20}',false),
('w_gorgon1',108,1210,220,false,2420,3025,102,80,'{"poison":60,"fire":-30}',false),
('w_gorgon2',124,1386,252,false,2772,3465,117,91,'{"poison":25,"fire":-15}',false),
('w_gorgon3',124,1386,252,false,2772,3465,117,91,'{"poison":25,"fire":-15}',false),
('w_gryphon',50,1862,354,true,26600,37240,55,43,'{"fire":-15,"ice":12}',true),
('w_gryphon_aurora',124,1386,252,false,2772,3465,117,91,'{"fire":-15,"ice":12}',false),
('w_gryphon_nuvens',108,1210,220,false,2420,3025,102,80,'{"fire":-15,"ice":12}',false),
('w_gryphon_solar',130,1452,264,false,2904,3630,122,95,'{"fire":-15,"ice":12}',false),
('w_harpy',16,198,36,false,394,493,19,15,'{"dark":-20,"holy":25,"magic":15}',false),
('w_harpy_dourada',112,1254,228,false,2508,3135,106,82,'{"dark":-20,"holy":25,"magic":15}',false),
('w_harpy_tempestade',96,1078,196,false,2156,2695,91,71,'{"dark":-20,"holy":25,"magic":15}',false),
('w_imp',145,1617,294,false,3234,4043,136,106,'{"fire":40,"dark":30,"holy":-30,"ice":-20}',false),
('w_medusa',65,2387,459,true,34850,48790,69,54,'{"poison":25,"fire":-15}',true),
('w_mimic',23,275,50,false,550,688,26,20,'{"blunt":-16,"pierce":14}',false),
('w_minotaur',60,2212,424,true,32100,44940,64,50,'{"ice":-12,"nature":15}',true),
('w_minotaur_labirinto',33,385,70,false,770,963,35,27,'{"ice":-12,"nature":15}',false),
('w_minotaur_patio',21,253,46,false,506,633,24,19,'{"ice":-12,"nature":15}',false),
('w_minotaur_templo',28,330,60,false,660,825,30,24,'{"ice":-12,"nature":15}',false),
('w_orc',48,550,100,false,1100,1375,48,38,'{"holy":-25,"dark":30,"slash":-10}',false),
('w_rat',2,40,7,false,150,188,6,3,'{"fire":-15,"poison":20}',false),
('w_rat_gigante',7,99,18,false,230,288,11,6,'{"fire":-20,"blunt":-10,"poison":40}',false),
('w_rider',55,2037,389,true,29350,41090,60,47,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',true),
('w_satyr',24,286,52,false,572,715,27,21,'{"dark":-25,"holy":30}',false),
('w_satyr1',24,286,52,false,572,715,27,21,'{"ice":-12,"nature":15}',false),
('w_satyr2',74,836,152,false,1672,2090,72,56,'{"ice":35,"fire":-25}',false),
('w_satyr3',32,374,68,false,748,935,34,26,'{"dark":-25,"holy":35,"magic":20}',false),
('w_satyr_atrio',12,154,28,false,314,393,16,12,'{"dark":-25,"holy":30}',false),
('w_satyr_ventos',100,1122,204,false,2244,2805,95,74,'{"ice":35,"fire":-25}',false),
('w_skeleton',36,418,76,false,836,1045,37,29,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',false),
('w_skull',44,506,92,false,1012,1265,45,35,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',false),
('w_slime',12,160,28,false,360,450,16,10,'{"poison":100,"nature":40,"pierce":35,"slash":20,"fire":-30,"ice":-15}',false),
('w_slime_azul',20,250,44,false,560,700,22,16,'{"ice":100,"poison":40,"pierce":35,"slash":20,"fire":-35,"magic":-15}',false),
('w_watcher',52,594,108,false,1188,1485,52,40,'{"holy":-50,"dark":100,"poison":50,"blunt":-12}',false),
('w_witch',58,660,120,false,1320,1650,57,45,'{"holy":-30,"dark":40,"poison":40,"fire":-15}',false),
('w_wolf',8,110,20,false,243,304,12,10,'{"fire":-15,"ice":12}',false);
do $migration$
declare n int;
begin
  -- toda vaga de monstro comum fica com a vida do catálogo novo (as que o jogo usa e as que sobraram de mapas antigos)
  update rp_pixel_private.olimpo_spawns s set maxhp=c.unidades from rp_pixel_private.cat_criaturas c
   where c.id=s.kind and not c.chefe and s.maxhp=c.unidades-80;
  select count(*) into n from rp_pixel_private.olimpo_spawns s join rp_pixel_private.cat_criaturas c on c.id=s.kind where not c.chefe and s.maxhp<>c.unidades;
  if n<>0 then raise exception 'nivel-200: % vagas sem a vida nova',n; end if;
  select count(*) into n from rp_pixel_private.cat_criaturas;
  if n<>60 then raise exception 'nivel-200: % criaturas no catálogo',n; end if;
end $migration$;
