-- Galerias do Esgoto: andar 14 (y de 28672 a 30207), hunt de ratazanas e slimes (1–15).
--  1. a posição aceita os andares até o 14 (antes ia só até o 12): players_y_check e world_command;
--  2. chegada da hunt em (32,17) → (1040, 29232) entra na lista de chegadas aceitas;
--  3. a área 14 vira caçada (cat_areas) e ganha 36 vagas, de 13400 a 13435 (12000 + 200 × (14 − 7)).
-- As vagas são as de servidor/teste/criaturas.json (geradas pelo jogo com npm run catalogo).
-- Se alguma conferência falhar, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; antes text; n int; def text;
begin
  select pg_get_constraintdef(oid) into def from pg_constraint where conrelid='rp_pixel_private.players'::regclass and conname='players_y_check';
  if def is null then raise exception 'esgotos: players_y_check não existe'; end if;
  if position('26112' in def)>0 then
    execute 'alter table rp_pixel_private.players drop constraint players_y_check';
    execute 'alter table rp_pixel_private.players add constraint players_y_check '||replace(def,'(26112)','(30208)');
  elsif position('30208' in def)=0 then raise exception 'esgotos: players_y_check mudou: %',def;
  end if;

  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('(1040,29232)' in src)=0 then
    antes:=src;src:=replace(src,'yy>=0 and yy<26112 and mod(floor(yy)::int,2048)<1536','yy>=0 and yy<30208 and mod(floor(yy)::int,2048)<1536');
    if src=antes then raise exception 'esgotos: limite de posição mudou'; end if;
    antes:=src;src:=replace(src,'(1040,25360),','(1040,25360),(1040,29232),');
    if src=antes then raise exception 'esgotos: lista de chegadas mudou'; end if;
    execute src;
  end if;

  insert into rp_pixel_private.cat_areas(id,chave,nivel,caca,xp,ouro) values (14,'esgotos',1,true,1,1)
    on conflict (id) do update set chave=excluded.chave,nivel=excluded.nivel,caca=excluded.caca,xp=excluded.xp,ouro=excluded.ouro;

  if exists(select 1 from rp_pixel_private.olimpo_spawns where i between 13400 and 13599 and i>13435) then raise exception 'esgotos: há vaga estranha na faixa 13400'; end if;
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values
   (13400,'w_rat',19,909,70,7),(13401,'w_rat',19,911,70,7),(13402,'w_rat',21,909,70,7),
   (13403,'w_rat',44,910,70,7),(13404,'w_rat',45,912,70,7),(13405,'w_rat',42,910,70,7),
   (13406,'w_rat',22,918,70,7),(13407,'w_rat',21,916,70,7),(13408,'w_rat',19,916,70,7),
   (13409,'w_rat',45,916,70,7),(13410,'w_rat',41,918,70,7),(13411,'w_rat',42,914,70,7),
   (13412,'w_rat_gigante',9,905,150,7),(13413,'w_rat_gigante',9,907,150,7),(13414,'w_rat_gigante',7,905,150,7),
   (13415,'w_rat_gigante',56,911,150,7),(13416,'w_rat_gigante',58,911,150,7),(13417,'w_rat_gigante',56,913,150,7),
   (13418,'w_rat_gigante',8,924,150,7),(13419,'w_rat_gigante',6,923,150,7),(13420,'w_rat_gigante',10,924,150,7),
   (13421,'w_rat_gigante',60,923,150,7),(13422,'w_rat_gigante',60,925,150,7),(13423,'w_rat_gigante',62,924,150,7),
   (13424,'w_slime',7,933,280,9),(13425,'w_slime',5,933,280,9),(13426,'w_slime',9,932,280,9),
   (13427,'w_slime',24,933,280,9),(13428,'w_slime',22,933,280,9),(13429,'w_slime',24,931,280,9),
   (13430,'w_slime',45,934,280,9),(13431,'w_slime',47,933,280,9),(13432,'w_slime',43,933,280,9),
   (13433,'w_slime',57,934,280,9),(13434,'w_slime',55,934,280,9),(13435,'w_slime',57,936,280,9)
   on conflict (i) do nothing;
  select count(*) into n from rp_pixel_private.olimpo_spawns s join (values
   (13400,'w_rat',19,909),(13401,'w_rat',19,911),(13402,'w_rat',21,909),(13403,'w_rat',44,910),(13404,'w_rat',45,912),(13405,'w_rat',42,910),
   (13406,'w_rat',22,918),(13407,'w_rat',21,916),(13408,'w_rat',19,916),(13409,'w_rat',45,916),(13410,'w_rat',41,918),(13411,'w_rat',42,914),
   (13412,'w_rat_gigante',9,905),(13413,'w_rat_gigante',9,907),(13414,'w_rat_gigante',7,905),(13415,'w_rat_gigante',56,911),(13416,'w_rat_gigante',58,911),(13417,'w_rat_gigante',56,913),
   (13418,'w_rat_gigante',8,924),(13419,'w_rat_gigante',6,923),(13420,'w_rat_gigante',10,924),(13421,'w_rat_gigante',60,923),(13422,'w_rat_gigante',60,925),(13423,'w_rat_gigante',62,924),
   (13424,'w_slime',7,933),(13425,'w_slime',5,933),(13426,'w_slime',9,932),(13427,'w_slime',24,933),(13428,'w_slime',22,933),(13429,'w_slime',24,931),
   (13430,'w_slime',45,934),(13431,'w_slime',47,933),(13432,'w_slime',43,933),(13433,'w_slime',57,934),(13434,'w_slime',55,934),(13435,'w_slime',57,936)
  ) v(i,kind,hx,hy) on s.i=v.i and s.kind=v.kind and s.hx=v.hx and s.hy=v.hy;
  if n<>36 then raise exception 'esgotos: % de 36 vagas conferem',n; end if;
end $migration$;
