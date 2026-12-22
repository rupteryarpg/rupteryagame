-- Visão lateral, pacote 1: o andar 6 (Vorgath, 130–180) vira um mapa de lado com as criaturas do pacote infernal.
--  1. chegada da caçada em (3,10) → (112,12624) e os portais entre os dois trechos e a casa entram na lista aceita;
--  2. seis criaturas novas e o espólio delas (os mesmos valores do catalogo.sql gerado pelo jogo);
--  3. 36 vagas novas, de 10000 a 10035.
-- As vagas antigas do andar (193 a 232) ficam: o jogo novo ignora e o antigo ainda usa. Nada de conta, personagem ou item
-- é alterado. Se alguma conferência falhar, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-visao-lateral.sql.
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('(112,12624)' in src)=0 then
    antes:=src;src:=replace(src,'(1040,12560),','(1040,12560),(112,12624),');
    if src=antes then raise exception 'visao-lateral: lista de chegadas mudou'; end if;
    antes:=src;src:=replace(src,'(1776,13136,1040,13584),','(1776,13136,1040,13584),(2032,12624,80,13392),(16,13392,1968,12624),');
    if src=antes then raise exception 'visao-lateral: lista de portais mudou'; end if;
    execute src;
  end if;

  insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
   ('inf_anciao',178,1980,360,false,3960,4950,165,129,'{"dark":40,"holy":-35,"fire":30,"ice":-15}',false),
   ('inf_ardente',165,1837,334,false,3674,4593,154,119,'{"fire":50,"holy":-25,"ice":-30,"dark":20}',false),
   ('inf_condenado',132,1474,268,false,2948,3685,124,96,'{"holy":-30,"fire":20,"dark":25,"ice":-10}',false),
   ('inf_cranio',150,1672,304,false,3344,4180,140,109,'{"fire":45,"holy":-30,"ice":-20,"dark":20}',false),
   ('inf_diabrete',145,1617,294,false,3234,4043,136,106,'{"fire":40,"dark":30,"holy":-30,"ice":-20}',false),
   ('inf_olho',158,1760,320,false,3520,4400,147,115,'{"dark":40,"holy":-30,"fire":20,"pierce":-10}',false)
  on conflict(id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,
    vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;

  insert into rp_pixel_private.cat_espolio(criatura,item,chance)
  select v.c,v.i,v.p from (values
   ('inf_condenado','enxofre-de-vorgath',0.3),
   ('inf_condenado','barra-de-ouro',0.02),
   ('inf_diabrete','escama-de-dragao',0.3),
   ('inf_diabrete','rocha-de-brasa',0.04),
   ('inf_diabrete','ovo-draconico',0.0025),
   ('inf_cranio','enxofre-de-vorgath',0.3),
   ('inf_cranio','barra-de-ouro',0.02),
   ('inf_olho','chifre-de-demonio',0.3),
   ('inf_olho','barra-de-ouro',0.02),
   ('inf_ardente','enxofre-de-vorgath',0.3),
   ('inf_ardente','barra-de-ouro',0.02),
   ('inf_anciao','chifre-de-demonio',0.3),
   ('inf_anciao','barra-de-ouro',0.025),
   ('inf_anciao','pluma-de-fenix',0.01)
  ) v(c,i,p) where not exists(select 1 from rp_pixel_private.cat_espolio e where e.criatura=v.c and e.item=v.i);

  if exists(select 1 from rp_pixel_private.olimpo_spawns where i between 10000 and 10035 and kind not like 'inf\_%') then
    raise exception 'visao-lateral: há vaga estranha na faixa 10000'; end if;
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values
   (10000,'inf_condenado',26,393,2948,30),(10001,'inf_condenado',19,394,2948,30),(10002,'inf_condenado',9,394,2948,30),(10003,'inf_condenado',16,392,2948,30),
   (10004,'inf_condenado',13,396,2948,30),(10005,'inf_condenado',22,396,2948,30),(10006,'inf_condenado',22,392,2948,30),(10007,'inf_diabrete',34,393,3234,30),
   (10008,'inf_diabrete',38,396,3234,30),(10009,'inf_diabrete',30,394,3234,30),(10010,'inf_diabrete',44,392,3234,30),(10011,'inf_diabrete',40,393,3234,30),
   (10012,'inf_diabrete',42,396,3234,30),(10013,'inf_cranio',57,392,3344,30),(10014,'inf_cranio',56,396,3344,30),(10015,'inf_cranio',53,393,3344,30),
   (10016,'inf_cranio',47,394,3344,30),(10017,'inf_cranio',51,396,3344,30),(10018,'inf_olho',19,420,3520,30),(10019,'inf_olho',23,416,3520,30),
   (10020,'inf_olho',7,420,3520,30),(10021,'inf_olho',17,417,3520,30),(10022,'inf_olho',14,420,3520,30),(10023,'inf_olho',11,418,3520,30),
   (10024,'inf_ardente',37,418,3674,30),(10025,'inf_ardente',31,420,3674,30),(10026,'inf_ardente',42,418,3674,30),(10027,'inf_ardente',29,416,3674,30),
   (10028,'inf_ardente',25,419,3674,30),(10029,'inf_ardente',34,416,3674,30),(10030,'inf_ardente',44,420,3674,30),(10031,'inf_anciao',54,417,3960,30),
   (10032,'inf_anciao',59,416,3960,30),(10033,'inf_anciao',50,417,3960,30),(10034,'inf_anciao',59,420,3960,30),(10035,'inf_anciao',46,417,3960,30)
  on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown;
end $migration$;
