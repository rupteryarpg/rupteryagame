-- Esgoto da Cidade (mapa esgoto, área 14, nível 1–8): hunt de ratazanas perto da entrada e ratazanas gigantes no fundo.
-- Entrada pela Casa de Caça (Aldren) e pelo portal no cruzamento dos Arredores. As fichas das ratazanas já existem (hunts-iniciais.sql).
-- Aplique depois de hunts-iniciais.sql e do catalogo.sql novo. Faz, em uma transação só:
--  1. a área 14 vira caçada;
--  2. entram as 34 vagas do esgoto na faixa 13400–13433 (22 ratazanas, 12 ratazanas gigantes), iguais às do jogo (teste/criaturas.json).
-- Se alguma conferência falhar, nada é aplicado. Rodar de novo não muda nada.
-- Para desfazer: delete from rp_pixel_private.olimpo_spawns where i between 13400 and 13433; delete from rp_pixel_private.cat_areas where id=14;
do $migration$
declare n int;
begin
 if (select count(*) from rp_pixel_private.cat_criaturas where id in ('w_rat','w_rat_gigante'))<>2 then raise exception 'esgoto: faltam as fichas das ratazanas'; end if;
 insert into rp_pixel_private.cat_areas(id,chave,nivel,caca,xp,ouro) values (14,'esgoto',1,true,1,1)
  on conflict (id) do update set chave=excluded.chave,nivel=excluded.nivel,caca=excluded.caca,xp=excluded.xp,ouro=excluded.ouro;
 if exists(select 1 from rp_pixel_private.olimpo_spawns where i between 13434 and 13599) then raise exception 'esgoto: a faixa do esgoto já tem vagas de outro mapa'; end if;
 insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values
   (13400,'w_rat',10,916,70,7),
   (13401,'w_rat',15,912,70,7),
   (13402,'w_rat',10,904,70,7),
   (13403,'w_rat',15,923,70,7),
   (13404,'w_rat',5,902,70,7),
   (13405,'w_rat',4,906,70,7),
   (13406,'w_rat',7,900,70,7),
   (13407,'w_rat',6,930,70,7),
   (13408,'w_rat',20,926,70,7),
   (13409,'w_rat',22,930,70,7),
   (13410,'w_rat',6,936,70,7),
   (13411,'w_rat',12,939,70,7),
   (13412,'w_rat',16,935,70,7),
   (13413,'w_rat',19,939,70,7),
   (13414,'w_rat',26,935,70,7),
   (13415,'w_rat',30,940,70,7),
   (13416,'w_rat',36,936,70,7),
   (13417,'w_rat',38,939,70,7),
   (13418,'w_rat',42,930,70,7),
   (13419,'w_rat',44,926,70,7),
   (13420,'w_rat',48,916,70,7),
   (13421,'w_rat',53,913,70,7),
   (13422,'w_rat_gigante',23,901,150,7),
   (13423,'w_rat_gigante',26,908,150,7),
   (13424,'w_rat_gigante',38,908,150,7),
   (13425,'w_rat_gigante',41,901,150,7),
   (13426,'w_rat_gigante',36,902,150,7),
   (13427,'w_rat_gigante',57,900,150,7),
   (13428,'w_rat_gigante',60,905,150,7),
   (13429,'w_rat_gigante',56,907,150,7),
   (13430,'w_rat_gigante',47,936,150,7),
   (13431,'w_rat_gigante',51,940,150,7),
   (13432,'w_rat_gigante',58,935,150,7),
   (13433,'w_rat_gigante',52,922,150,7)
  on conflict (i) do nothing;
 select count(*) into n from rp_pixel_private.olimpo_spawns where i between 13400 and 13421 and kind='w_rat' and maxhp=70 and hy between 896 and 959;
 if n<>22 then raise exception 'esgoto: % de 22 ratazanas conferem',n; end if;
 select count(*) into n from rp_pixel_private.olimpo_spawns where i between 13422 and 13433 and kind='w_rat_gigante' and maxhp=150 and hy between 896 and 959;
 if n<>12 then raise exception 'esgoto: % de 12 ratazanas gigantes conferem',n; end if;
end $migration$;
