-- Galerias do Esgoto: andar novo (id 14, chave 'esgotos') embaixo da Praça da Fonte, com Ratazanas e Slimes.
-- 1. cat_areas ganha a área 14 (caça, faixa 1, perfil equilibrado), igual ao catalogo.sql gerado pelo jogo.
-- 2. olimpo_spawns ganha as 36 vagas 13400–13435 (faixa dos mapas livres: 12000 + (14 − 7) × 200), na ordem de map-esgotos.json:
--    Ratazanas e Ratazanas Gigantes perto da ponte da gárgula, Slimes e Slimes Azuis nos cantos mais fundos.
-- 3. world_command aceita posições no andar 14 (antes o limite era o fim do andar 12) e a travessia pelo bueiro:
--    bueiro da praça (20,27) → ponte da gárgula (32, 14×64+17) e escada de corda (32, 14×64+16) → bueiro.
-- 4. a regra players_y_check da tabela players aceita o andar 14 (mesmo limite novo).
-- 5. olimpo_safe protege a chegada na ponte (2 SQMs), como nas outras chegadas.
-- Desfazer: desfazer-esgotos.sql. Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; antes text; n int;
begin
 insert into rp_pixel_private.cat_areas(id,chave,nivel,caca,xp,ouro) values (14,'esgotos',1,true,1,1)
  on conflict (id) do update set chave=excluded.chave,nivel=excluded.nivel,caca=excluded.caca,xp=excluded.xp,ouro=excluded.ouro;

 create temp table esgotos_vagas on commit drop as select * from (values
  (13400,'w_rat',22,910,7),(13401,'w_rat',21,911,7),(13402,'w_rat',23,911,7),
  (13403,'w_rat',43,909,7),(13404,'w_rat',42,910,7),(13405,'w_rat',44,910,7),
  (13406,'w_rat',21,917,7),(13407,'w_rat',20,918,7),(13408,'w_rat',22,918,7),
  (13409,'w_rat',40,917,7),(13410,'w_rat',39,918,7),(13411,'w_rat',41,918,7),
  (13412,'w_rat_gigante',8,908,7),(13413,'w_rat_gigante',7,909,7),(13414,'w_rat_gigante',9,909,7),
  (13415,'w_rat_gigante',56,912,7),(13416,'w_rat_gigante',55,913,7),(13417,'w_rat_gigante',57,913,7),
  (13418,'w_slime',10,923,9),(13419,'w_slime',9,924,9),(13420,'w_slime',11,924,9),
  (13421,'w_slime',21,929,9),(13422,'w_slime',20,930,9),(13423,'w_slime',22,930,9),
  (13424,'w_slime',44,928,9),(13425,'w_slime',43,929,9),(13426,'w_slime',45,929,9),
  (13427,'w_slime',55,933,9),(13428,'w_slime',54,934,9),(13429,'w_slime',56,934,9),
  (13430,'w_slime_azul',5,933,9),(13431,'w_slime_azul',4,934,9),(13432,'w_slime_azul',6,934,9),
  (13433,'w_slime_azul',61,924,9),(13434,'w_slime_azul',60,925,9),(13435,'w_slime_azul',62,925,9)
 ) as v(i,kind,hx,hy,cd);
 if exists(select 1 from rp_pixel_private.olimpo_spawns s where s.i between 13400 and 13599
   and not exists(select 1 from esgotos_vagas v where v.i=s.i and v.kind=s.kind and v.hx=s.hx and v.hy=s.hy)) then
  raise exception 'esgotos: a faixa 13400–13599 já tem outras vagas'; end if;
 insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown)
 select v.i,v.kind,v.hx,v.hy,c.unidades,v.cd from esgotos_vagas v join rp_pixel_private.cat_criaturas c on c.id=v.kind
 on conflict (i) do nothing;
 select count(*) into n from rp_pixel_private.olimpo_spawns s join esgotos_vagas v using (i,kind,hx,hy);
 if n<>36 then raise exception 'esgotos: % de 36 vagas',n; end if;

 src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
 if position('(1040,29232)' in src)=0 then
  antes:=src;src:=replace(src,'yy>=0 and yy<26112 and mod(','yy>=0 and yy<30208 and mod(');
  if src=antes then raise exception 'esgotos: trecho do limite de posição mudou'; end if;
  antes:=src;src:=replace(src,'(1040,25360),','(1040,25360),(1040,29232),');
  if src=antes then raise exception 'esgotos: trecho das chegadas mudou'; end if;
  antes:=src;src:=replace(src,'(1040,23248,1136,19632),','(1040,23248,1136,19632),(1040,29200,656,880),');
  if src=antes then raise exception 'esgotos: trecho das travessias mudou'; end if;
  execute src;
 end if;

 select pg_get_constraintdef(oid) into src from pg_constraint where conrelid='rp_pixel_private.players'::regclass and conname='players_y_check';
 if src is null then raise exception 'esgotos: regra players_y_check sumiu'; end if;
 if position('26112' in src)>0 then
  alter table rp_pixel_private.players drop constraint players_y_check;
  execute 'alter table rp_pixel_private.players add constraint players_y_check '||replace(src,'26112','30208');
 elsif position('30208' in src)=0 then raise exception 'esgotos: regra players_y_check mudou';
 end if;

 src:=pg_get_functiondef('rp_pixel_private.olimpo_safe(double precision,double precision)'::regprocedure);
 if position('(32,913)' in src)=0 then
  antes:=src;src:=replace(src,'(32,792),','(32,792),(32,913),');
  if src=antes then raise exception 'esgotos: trecho da zona segura mudou'; end if;
  execute src;
 end if;
end $migration$;
