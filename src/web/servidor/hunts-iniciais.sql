-- Hunts iniciais: Cemitério das Ratazanas (mapa legacy, 1–10) e Ruínas dos Slimes (mapa olympus, 10–25).
-- Aplique depois de elementos.sql. Faz, em uma transação só:
--  1. fichas das ratazanas e dos slimes; morto-vivo passa a ser imune a sombrio (o reflexo de 300% é do jogo), mais fraco a sagrado e resistente a veneno;
--  2. Pyromancer bate com fogo e Clériga com sagrado;
--  3. as duas áreas viram caçada;
--  4. cada mapa livre ganha a sua faixa de vagas: o Bosque sai de 10000 para 13000 (mesmas criaturas e posições) e entram 72 vagas novas.
-- Se alguma conferência falhar, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare n int;
begin
 insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
  ('w_rat',2,40,7,false,70,88,6,3,'{"fire":-15,"poison":20}',false),
  ('w_rat_gigante',7,99,18,false,150,188,11,6,'{"fire":-15,"blunt":-10,"poison":30}',false),
  ('w_slime',12,160,28,false,280,350,16,10,'{"poison":100,"nature":40,"pierce":35,"slash":20,"fire":-30,"ice":-15}',false),
  ('w_slime_azul',20,250,44,false,480,600,22,16,'{"ice":100,"poison":40,"pierce":35,"slash":20,"fire":-35,"magic":-15}',false)
  on conflict (id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;
 update rp_pixel_private.cat_criaturas set resist='{"holy":-50,"dark":100,"poison":50,"blunt":-12}' where id in ('w_rider','w_skeleton','w_skull','w_watcher');
 get diagnostics n=row_count; if n<>4 then raise exception 'hunts iniciais: % de 4 mortos-vivos',n; end if;
 update rp_pixel_private.cat_herois set tipo=case id when 'pyro' then 'fire' else 'holy' end where id in ('pyro','clerig');
 get diagnostics n=row_count; if n<>2 then raise exception 'hunts iniciais: % de 2 classes',n; end if;
 update rp_pixel_private.cat_areas set nivel=case id when 7 then 10 else 1 end,caca=true where (id,chave) in ((7,'olympus'),(11,'legacy'));
 get diagnostics n=row_count; if n<>2 then raise exception 'hunts iniciais: % de 2 áreas',n; end if;
 if not exists(select 1 from rp_pixel_private.olimpo_spawns where i>=12000) then
  update rp_pixel_private.world_shares set spawn=spawn+3000 where spawn between 10000 and 10035;
  update rp_pixel_private.olimpo_shares set spawn=spawn+3000 where spawn between 10000 and 10035;
  with v(i,kind,hx,hy) as (values
   (13000,'liz',9,775),
   (13001,'liz',8,778),
   (13002,'liz',11,778),
   (13003,'kob',24,774),
   (13004,'kob',21,771),
   (13005,'kob',21,774),
   (13006,'liz',42,776),
   (13007,'liz',39,773),
   (13008,'liz',39,777),
   (13009,'kob',54,778),
   (13010,'kob',51,775),
   (13011,'kob',51,778),
   (13012,'liz',8,790),
   (13013,'liz',5,787),
   (13014,'liz',5,791),
   (13015,'kob',19,798),
   (13016,'kob',22,796),
   (13017,'kob',22,799),
   (13018,'liz',46,792),
   (13019,'liz',43,789),
   (13020,'liz',43,795),
   (13021,'kob',56,800),
   (13022,'kob',53,800),
   (13023,'kob',53,803),
   (13024,'liz',11,809),
   (13025,'liz',14,809),
   (13026,'liz',8,809),
   (13027,'kob',50,808),
   (13028,'kob',47,805),
   (13029,'kob',47,808),
   (13030,'liz',22,785),
   (13031,'liz',19,782),
   (13032,'liz',19,785),
   (13033,'kob',42,785),
   (13034,'kob',39,782),
   (13035,'kob',39,787))
  update rp_pixel_private.olimpo_spawns s set i=v.i from v where s.i=v.i-3000 and s.kind=v.kind and s.hx=v.hx and s.hy=v.hy;
  get diagnostics n=row_count; if n<>36 then raise exception 'hunts iniciais: % de 36 vagas do Bosque conferem',n; end if;
  if exists(select 1 from rp_pixel_private.olimpo_spawns where i between 10000 and 11999) then raise exception 'hunts iniciais: sobrou vaga na faixa antiga'; end if;
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values
   (12000,'w_slime',40,471,280,9),
   (12001,'w_slime',38,472,280,9),
   (12002,'w_slime',42,472,280,9),
   (12003,'w_slime',35,486,280,9),
   (12004,'w_slime',33,487,280,9),
   (12005,'w_slime',37,487,280,9),
   (12006,'w_slime',14,471,280,9),
   (12007,'w_slime',12,472,280,9),
   (12008,'w_slime',16,472,280,9),
   (12009,'w_slime',51,471,280,9),
   (12010,'w_slime',49,472,280,9),
   (12011,'w_slime',53,472,280,9),
   (12012,'w_slime',26,454,280,9),
   (12013,'w_slime',24,455,280,9),
   (12014,'w_slime',28,455,280,9),
   (12015,'w_slime',38,453,280,9),
   (12016,'w_slime',40,454,280,9),
   (12017,'w_slime',38,455,280,9),
   (12018,'w_slime',50,487,280,9),
   (12019,'w_slime',48,488,280,9),
   (12020,'w_slime',52,488,280,9),
   (12021,'w_slime_azul',10,491,480,9),
   (12022,'w_slime_azul',12,492,480,9),
   (12023,'w_slime_azul',10,493,480,9),
   (12024,'w_slime_azul',15,454,480,9),
   (12025,'w_slime_azul',13,455,480,9),
   (12026,'w_slime_azul',15,456,480,9),
   (12027,'w_slime_azul',60,489,480,9),
   (12028,'w_slime_azul',58,490,480,9),
   (12029,'w_slime_azul',60,491,480,9),
   (12030,'w_slime_azul',52,451,480,9),
   (12031,'w_slime_azul',50,452,480,9),
   (12032,'w_slime_azul',54,452,480,9),
   (12033,'w_slime_azul',5,452,480,9),
   (12034,'w_slime_azul',3,453,480,9),
   (12035,'w_slime_azul',7,453,480,9),
   (12800,'w_rat',44,726,70,7),
   (12801,'w_rat',42,727,70,7),
   (12802,'w_rat',46,727,70,7),
   (12803,'w_rat',21,731,70,7),
   (12804,'w_rat',19,732,70,7),
   (12805,'w_rat',21,733,70,7),
   (12806,'w_rat',25,719,70,7),
   (12807,'w_rat',23,720,70,7),
   (12808,'w_rat',27,720,70,7),
   (12809,'w_rat',38,741,70,7),
   (12810,'w_rat',36,742,70,7),
   (12811,'w_rat',40,742,70,7),
   (12812,'w_rat',11,724,70,7),
   (12813,'w_rat',13,725,70,7),
   (12814,'w_rat',11,726,70,7),
   (12815,'w_rat',19,744,70,7),
   (12816,'w_rat',21,745,70,7),
   (12817,'w_rat',19,746,70,7),
   (12818,'w_rat',60,725,70,7),
   (12819,'w_rat',58,726,70,7),
   (12820,'w_rat',60,727,70,7),
   (12821,'w_rat_gigante',45,709,150,7),
   (12822,'w_rat_gigante',43,710,150,7),
   (12823,'w_rat_gigante',47,710,150,7),
   (12824,'w_rat_gigante',18,709,150,7),
   (12825,'w_rat_gigante',16,710,150,7),
   (12826,'w_rat_gigante',20,710,150,7),
   (12827,'w_rat_gigante',56,745,150,7),
   (12828,'w_rat_gigante',54,746,150,7),
   (12829,'w_rat_gigante',58,746,150,7),
   (12830,'w_rat_gigante',57,711,150,7),
   (12831,'w_rat_gigante',55,712,150,7),
   (12832,'w_rat_gigante',59,712,150,7),
   (12833,'w_rat_gigante',6,709,150,7),
   (12834,'w_rat_gigante',4,710,150,7),
   (12835,'w_rat_gigante',8,710,150,7);
 end if;
 select count(*) into n from rp_pixel_private.olimpo_spawns where i>=12000;
 if n<>108 then raise exception 'hunts iniciais: % de 108 vagas nos mapas livres',n; end if;
end $migration$;
