-- Campos dos Céus: Campos das Harpias (andar 15, 90–110) e Coroa da Aurora (andar 16, 110–130).
--  1. a posição aceita os andares até o 16 (antes ia até o 14): players_y_check e world_command (y < 34816);
--  2. chegadas aceitas: Harpias (14,38) → (464, 31952) e Coroa (32,40) → (1040, 34064);
--     portais novos: Harpias (14,36) → Jardins (54,24), Jardins (54,22) → Harpias (14,36),
--     Coroa (32,38) → Harpias (52,16) e Coroa (32,25) → Trono Solar (32,13).
--     Altheon → Harpias e Estige → Hades chegam no ponto de cada hunt, que já está na lista.
--  3. oito monstros novos (os nossos, em nível mais alto: cat_criaturas e cat_espolio, de servidor/catalogo.sql);
--  4. as áreas 15 e 16 viram caçada (cat_areas) e ganham 38 vagas cada: 13600–13637 e 13800–13837.
-- Se alguma conferência falhar, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; antes text; n int; def text;
begin
  select pg_get_constraintdef(oid) into def from pg_constraint where conrelid='rp_pixel_private.players'::regclass and conname='players_y_check';
  if def is null then raise exception 'ceus: players_y_check não existe'; end if;
  if position('30208' in def)>0 then
    execute 'alter table rp_pixel_private.players drop constraint players_y_check';
    execute 'alter table rp_pixel_private.players add constraint players_y_check '||replace(def,'(30208)','(34816)');
  elsif position('34816' in def)=0 then raise exception 'ceus: players_y_check mudou: %',def;
  end if;

  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('(1040,34064)' in src)=0 then
    antes:=src;src:=replace(src,'yy>=0 and yy<30208 and mod(floor(yy)::int,2048)<1536','yy>=0 and yy<34816 and mod(floor(yy)::int,2048)<1536');
    if src=antes then raise exception 'ceus: limite de posição mudou'; end if;
    antes:=src;src:=replace(src,'(1040,29232),','(1040,29232),(464,31952),(1040,34064),');
    if src=antes then raise exception 'ceus: lista de chegadas mudou'; end if;
    antes:=src;src:=replace(src,'(1776,13136,1040,13584)) as d(fx,fy,tx,ty)','(1776,13136,1040,13584),(464,31888,1744,6928),(1744,6864,464,31888),(1040,34000,1680,31248),(1040,33584,1040,33200)) as d(fx,fy,tx,ty)');
    if src=antes then raise exception 'ceus: lista de portais mudou'; end if;
    execute src;
  end if;

  insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
   ('w_centaur_celeste',104,1166,212,false,2252,2815,99,77,'{"ice":30,"fire":-25}',false),
   ('w_gargoyle_solar',118,1320,240,false,2560,3200,111,87,'{"poison":40,"fire":-20,"pierce":15,"blunt":-15}',false),
   ('w_gryphon_aurora',124,1386,252,false,2692,3365,117,91,'{"fire":-15,"ice":12}',false),
   ('w_gryphon_nuvens',108,1210,220,false,2340,2925,102,80,'{"fire":-15,"ice":12}',false),
   ('w_gryphon_solar',130,1452,264,false,2824,3530,122,95,'{"fire":-15,"ice":12}',false),
   ('w_harpy_dourada',112,1254,228,false,2428,3035,106,82,'{"dark":-20,"holy":25,"magic":15}',false),
   ('w_harpy_tempestade',96,1078,196,false,2076,2595,91,71,'{"dark":-20,"holy":25,"magic":15}',false),
   ('w_satyr_ventos',100,1122,204,false,2164,2705,95,74,'{"ice":35,"fire":-25}',false)
   on conflict (id) do nothing;
  insert into rp_pixel_private.cat_espolio(criatura,item,chance)
  select v.* from (values
   ('w_harpy_tempestade','pena-de-harpia',0.3),
   ('w_harpy_tempestade','pena-de-pavao',0.04),
   ('w_satyr_ventos','chifre-do-eclipse',0.3),
   ('w_satyr_ventos','minerio-celeste',0.04),
   ('w_centaur_celeste','crina-de-centauro',0.3),
   ('w_centaur_celeste','minerio-celeste',0.04),
   ('w_centaur_celeste','ferradura-celeste',0.00333),
   ('w_gryphon_nuvens','pena-de-harpia',0.3),
   ('w_gryphon_nuvens','pena-de-pavao',0.04),
   ('w_harpy_dourada','pena-de-harpia',0.3),
   ('w_harpy_dourada','pena-de-pavao',0.04),
   ('w_gargoyle_solar','lasca-de-gargula',0.3),
   ('w_gargoyle_solar','rubi-de-sangue',0.02),
   ('w_gryphon_aurora','pena-de-harpia',0.3),
   ('w_gryphon_aurora','pena-de-pavao',0.04),
   ('w_gryphon_solar','pena-de-harpia',0.3),
   ('w_gryphon_solar','pena-de-pavao',0.04)
  ) v(criatura,item,chance) where not exists(select 1 from rp_pixel_private.cat_espolio e where e.criatura=v.criatura and e.item=v.item);

  insert into rp_pixel_private.cat_areas(id,chave,nivel,caca,xp,ouro) values (15,'harpias',90,true,1,1),(16,'coroa',110,true,1,1)
    on conflict (id) do update set chave=excluded.chave,nivel=excluded.nivel,caca=excluded.caca,xp=excluded.xp,ouro=excluded.ouro;

  if exists(select 1 from rp_pixel_private.olimpo_spawns where (i between 13600 and 13799 and i>13637) or (i between 13800 and 13999 and i>13837)) then raise exception 'ceus: há vaga estranha nas faixas 13600/13800'; end if;
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values
   (13600,'w_harpy_tempestade',7,994,2076,12),
   (13601,'w_harpy_tempestade',7,996,2076,12),
   (13602,'w_centaur_celeste',21,997,2252,12),
   (13603,'w_harpy_tempestade',18,992,2076,12),
   (13604,'w_harpy_tempestade',24,999,2076,12),
   (13605,'w_centaur_celeste',21,995,2252,12),
   (13606,'w_harpy_tempestade',6,977,2076,12),
   (13607,'w_harpy_tempestade',10,979,2076,12),
   (13608,'w_satyr_ventos',14,977,2164,12),
   (13609,'w_harpy_tempestade',9,971,2076,12),
   (13610,'w_harpy_tempestade',16,972,2076,12),
   (13611,'w_satyr_ventos',19,970,2164,12),
   (13612,'w_harpy_tempestade',12,985,2076,12),
   (13613,'w_harpy_tempestade',30,967,2076,12),
   (13614,'w_harpy_tempestade',32,968,2076,12),
   (13615,'w_harpy_tempestade',34,966,2076,12),
   (13616,'w_harpy_tempestade',29,970,2076,12),
   (13617,'w_centaur_celeste',26,980,2252,12),
   (13618,'w_harpy_tempestade',30,982,2076,12),
   (13619,'w_harpy_tempestade',32,979,2076,12),
   (13620,'w_centaur_celeste',36,980,2252,12),
   (13621,'w_harpy_tempestade',37,984,2076,12),
   (13622,'w_harpy_tempestade',33,985,2076,12),
   (13623,'w_harpy_tempestade',47,978,2076,12),
   (13624,'w_gryphon_nuvens',48,972,2340,12),
   (13625,'w_harpy_tempestade',56,971,2076,12),
   (13626,'w_harpy_tempestade',59,977,2076,12),
   (13627,'w_gryphon_nuvens',53,980,2340,12),
   (13628,'w_harpy_tempestade',50,983,2076,12),
   (13629,'w_harpy_tempestade',52,989,2076,12),
   (13630,'w_centaur_celeste',48,994,2252,12),
   (13631,'w_harpy_tempestade',55,994,2076,12),
   (13632,'w_harpy_tempestade',52,998,2076,12),
   (13633,'w_centaur_celeste',46,1000,2252,12),
   (13634,'w_harpy_tempestade',41,997,2076,12),
   (13635,'w_harpy_tempestade',36,994,2076,12),
   (13636,'w_centaur_celeste',32,993,2252,12),
   (13637,'w_harpy_tempestade',35,997,2076,12),
   (13800,'w_gryphon_aurora',25,1064,2692,12),
   (13801,'w_gargoyle_solar',39,1064,2560,12),
   (13802,'w_gryphon_aurora',19,1056,2692,12),
   (13803,'w_gargoyle_solar',13,1060,2560,12),
   (13804,'w_gryphon_aurora',10,1055,2692,12),
   (13805,'w_gargoyle_solar',16,1060,2560,12),
   (13806,'w_gryphon_aurora',14,1054,2692,12),
   (13807,'w_gargoyle_solar',21,1058,2560,12),
   (13808,'w_gryphon_aurora',11,1044,2692,12),
   (13809,'w_harpy_dourada',17,1042,2428,12),
   (13810,'w_gryphon_aurora',9,1038,2692,12),
   (13811,'w_gryphon_aurora',12,1035,2692,12),
   (13812,'w_harpy_dourada',6,1035,2428,12),
   (13813,'w_gryphon_aurora',9,1032,2692,12),
   (13814,'w_gryphon_aurora',23,1032,2692,12),
   (13815,'w_gargoyle_solar',26,1034,2560,12),
   (13816,'w_gryphon_aurora',38,1034,2692,12),
   (13817,'w_gargoyle_solar',42,1033,2560,12),
   (13818,'w_gryphon_aurora',25,1036,2692,12),
   (13819,'w_gargoyle_solar',39,1036,2560,12),
   (13820,'w_gryphon_solar',32,1033,2824,12),
   (13821,'w_gryphon_aurora',53,1044,2692,12),
   (13822,'w_harpy_dourada',47,1042,2428,12),
   (13823,'w_gryphon_aurora',55,1038,2692,12),
   (13824,'w_gryphon_aurora',52,1035,2692,12),
   (13825,'w_harpy_dourada',58,1035,2428,12),
   (13826,'w_gryphon_aurora',55,1031,2692,12),
   (13827,'w_gryphon_aurora',45,1056,2692,12),
   (13828,'w_gargoyle_solar',51,1059,2560,12),
   (13829,'w_gryphon_aurora',54,1055,2692,12),
   (13830,'w_gargoyle_solar',48,1060,2560,12),
   (13831,'w_gryphon_aurora',50,1054,2692,12),
   (13832,'w_gargoyle_solar',43,1058,2560,12),
   (13833,'w_gargoyle_solar',27,1047,2560,12),
   (13834,'w_gryphon_aurora',37,1047,2692,12),
   (13835,'w_gargoyle_solar',32,1052,2560,12),
   (13836,'w_gryphon_aurora',30,1053,2692,12),
   (13837,'w_gargoyle_solar',34,1053,2560,12)
   on conflict (i) do nothing;
  select count(*) into n from rp_pixel_private.olimpo_spawns s join (values
   (13600,'w_harpy_tempestade',7,994),
   (13601,'w_harpy_tempestade',7,996),
   (13602,'w_centaur_celeste',21,997),
   (13603,'w_harpy_tempestade',18,992),
   (13604,'w_harpy_tempestade',24,999),
   (13605,'w_centaur_celeste',21,995),
   (13606,'w_harpy_tempestade',6,977),
   (13607,'w_harpy_tempestade',10,979),
   (13608,'w_satyr_ventos',14,977),
   (13609,'w_harpy_tempestade',9,971),
   (13610,'w_harpy_tempestade',16,972),
   (13611,'w_satyr_ventos',19,970),
   (13612,'w_harpy_tempestade',12,985),
   (13613,'w_harpy_tempestade',30,967),
   (13614,'w_harpy_tempestade',32,968),
   (13615,'w_harpy_tempestade',34,966),
   (13616,'w_harpy_tempestade',29,970),
   (13617,'w_centaur_celeste',26,980),
   (13618,'w_harpy_tempestade',30,982),
   (13619,'w_harpy_tempestade',32,979),
   (13620,'w_centaur_celeste',36,980),
   (13621,'w_harpy_tempestade',37,984),
   (13622,'w_harpy_tempestade',33,985),
   (13623,'w_harpy_tempestade',47,978),
   (13624,'w_gryphon_nuvens',48,972),
   (13625,'w_harpy_tempestade',56,971),
   (13626,'w_harpy_tempestade',59,977),
   (13627,'w_gryphon_nuvens',53,980),
   (13628,'w_harpy_tempestade',50,983),
   (13629,'w_harpy_tempestade',52,989),
   (13630,'w_centaur_celeste',48,994),
   (13631,'w_harpy_tempestade',55,994),
   (13632,'w_harpy_tempestade',52,998),
   (13633,'w_centaur_celeste',46,1000),
   (13634,'w_harpy_tempestade',41,997),
   (13635,'w_harpy_tempestade',36,994),
   (13636,'w_centaur_celeste',32,993),
   (13637,'w_harpy_tempestade',35,997),
   (13800,'w_gryphon_aurora',25,1064),
   (13801,'w_gargoyle_solar',39,1064),
   (13802,'w_gryphon_aurora',19,1056),
   (13803,'w_gargoyle_solar',13,1060),
   (13804,'w_gryphon_aurora',10,1055),
   (13805,'w_gargoyle_solar',16,1060),
   (13806,'w_gryphon_aurora',14,1054),
   (13807,'w_gargoyle_solar',21,1058),
   (13808,'w_gryphon_aurora',11,1044),
   (13809,'w_harpy_dourada',17,1042),
   (13810,'w_gryphon_aurora',9,1038),
   (13811,'w_gryphon_aurora',12,1035),
   (13812,'w_harpy_dourada',6,1035),
   (13813,'w_gryphon_aurora',9,1032),
   (13814,'w_gryphon_aurora',23,1032),
   (13815,'w_gargoyle_solar',26,1034),
   (13816,'w_gryphon_aurora',38,1034),
   (13817,'w_gargoyle_solar',42,1033),
   (13818,'w_gryphon_aurora',25,1036),
   (13819,'w_gargoyle_solar',39,1036),
   (13820,'w_gryphon_solar',32,1033),
   (13821,'w_gryphon_aurora',53,1044),
   (13822,'w_harpy_dourada',47,1042),
   (13823,'w_gryphon_aurora',55,1038),
   (13824,'w_gryphon_aurora',52,1035),
   (13825,'w_harpy_dourada',58,1035),
   (13826,'w_gryphon_aurora',55,1031),
   (13827,'w_gryphon_aurora',45,1056),
   (13828,'w_gargoyle_solar',51,1059),
   (13829,'w_gryphon_aurora',54,1055),
   (13830,'w_gargoyle_solar',48,1060),
   (13831,'w_gryphon_aurora',50,1054),
   (13832,'w_gargoyle_solar',43,1058),
   (13833,'w_gargoyle_solar',27,1047),
   (13834,'w_gryphon_aurora',37,1047),
   (13835,'w_gargoyle_solar',32,1052),
   (13836,'w_gryphon_aurora',30,1053),
   (13837,'w_gargoyle_solar',34,1053)
  ) v(i,kind,hx,hy) on s.i=v.i and s.kind=v.kind and s.hx=v.hx and s.hy=v.hy;
  if n<>76 then raise exception 'ceus: % de 76 vagas conferem',n; end if;
  select count(*) into n from rp_pixel_private.cat_criaturas where id in ('w_harpy_tempestade','w_satyr_ventos','w_centaur_celeste','w_gryphon_nuvens','w_harpy_dourada','w_gargoyle_solar','w_gryphon_aurora','w_gryphon_solar');
  if n<>8 then raise exception 'ceus: % de 8 monstros no catálogo',n; end if;
end $migration$;
