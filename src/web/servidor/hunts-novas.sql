-- Hunts de dados (hunts.json): Cais dos Afogados, Fundição do Silêncio, Pomar de Dentes. Gerado por servidor/gerar-hunts.cjs. Não edite à mão.
-- Muda no servidor:
--  1. cat_criaturas e cat_espolio: 9 monstros, com fraqueza -50, resistência 40 e imunidade 100, e o que cada um larga.
--  2. cat_areas 9 (cais, nível 55), 10 (fundicao, nível 55), 13 (pomar, nível 60) e as vagas dos monstros (olimpo_spawns 16300 a 16535).
--  3. cat_config 'joias': a região de cada hunt.
--  4. world_command: a chegada e a ligação dos dois trechos; chegada_hunt: as chegadas entram na lista (mapa normal ou PvP).
-- Não mexe em contas nem itens. Roda depois de inferno-e-praga.sql. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-hunts-novas.sql.
do $migration$
declare src text; par text[]; n int;
begin
  if exists(select from rp_pixel_private.cat_areas where id in(9,10,13) and chave not like 'vago%' and (id,chave) not in((9,'cais'),(10,'fundicao'),(13,'pomar'))) or (select count(*) from rp_pixel_private.cat_areas where id in(9,10,13))<>3 then
    raise exception 'hunts-novas: um dos andares já tem outro mapa'; end if;
  if exists(select from rp_pixel_private.olimpo_spawns where i between 16300 and 16535 and hy/64 not in(9,10,13)) or exists(select from rp_pixel_private.olimpo_spawns where i<100000 and i not between 16300 and 16535 and hy/64 in(9,10,13)) then
    raise exception 'hunts-novas: as vagas 16300 a 16535 ou os andares já têm outro uso'; end if;
  insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
    ('cs_cao',55,627,114,false,1129,1411,88,17,'{"dark":40,"holy":-50,"fire":-50,"slash":100,"pierce":100,"blunt":100,"physical":100}',false),
    ('cs_guarda',62,774,128,false,1549,1936,98,19,'{"ice":40,"holy":-50,"nature":-50,"slash":100,"pierce":100,"blunt":100,"physical":100}',false),
    ('cs_viuva',58,693,120,false,1122,1403,91,18,'{"dark":40,"holy":-50,"magic":-50,"slash":100,"pierce":100,"blunt":100,"physical":100}',false),
    ('fs_besteiro',58,693,120,false,1122,1403,23,72,'{"slash":40,"pierce":-50,"magic":100,"fire":100,"ice":100,"holy":100,"dark":100,"nature":100,"poison":100}',false),
    ('fs_golem',62,774,128,false,1549,1936,24,75,'{"pierce":40,"blunt":-50,"magic":100,"fire":100,"ice":100,"holy":100,"dark":100,"nature":100,"poison":100}',false),
    ('fs_mastim',55,627,114,false,1129,1411,22,69,'{"blunt":40,"slash":-50,"magic":100,"fire":100,"ice":100,"holy":100,"dark":100,"nature":100,"poison":100}',false),
    ('pd_flor',63,751,130,false,1216,1520,25,77,'{"poison":40,"fire":-50,"pierce":-50,"nature":100}',false),
    ('pd_pera',60,682,124,false,1228,1535,24,74,'{"nature":40,"fire":-50,"slash":-50,"poison":100}',false),
    ('pd_tronco',67,835,138,false,1670,2088,104,20,'{"pierce":40,"fire":-50,"blunt":-50}',false)
    on conflict(id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;
  delete from rp_pixel_private.cat_espolio where criatura in('cs_cao','cs_viuva','cs_guarda','fs_mastim','fs_besteiro','fs_golem','pd_pera','pd_flor','pd_tronco');
  insert into rp_pixel_private.cat_espolio(criatura,item,chance) values
    ('cs_cao','osso-de-nerethis',0.3),
    ('cs_cao','barra-de-prata',0.06),
    ('cs_viuva','seda-da-penumbra',0.3),
    ('cs_viuva','perola-da-enseada',0.08),
    ('cs_guarda','barra-de-prata',0.2),
    ('cs_guarda','safira-da-mare',0.02),
    ('fs_mastim','lasca-de-golem',0.25),
    ('fs_mastim','minerio-celeste',0.02),
    ('fs_besteiro','minerio-de-ouro',0.12),
    ('fs_besteiro','minerio-celeste',0.02),
    ('fs_golem','lasca-de-golem',0.35),
    ('fs_golem','minerio-celeste',0.05),
    ('pd_pera','resina-rubra',0.3),
    ('pd_pera','esmeralda-real',0.035),
    ('pd_flor','resina-rubra',0.3),
    ('pd_flor','esmeralda-real',0.045),
    ('pd_tronco','tronco-de-carvalho',0.35),
    ('pd_tronco','rubi-de-sangue',0.06);
  update rp_pixel_private.cat_areas a set chave=v.chave,nivel=v.nivel,caca=v.caca,xp=v.xp,ouro=v.ouro from (values (9,'cais',55,true,1,1),(10,'fundicao',55,true,1,1),(13,'pomar',60,true,1,1)) v(id,chave,nivel,caca,xp,ouro) where a.id=v.id;
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values
    (16300,'cs_cao',8,586,1129,30),(16301,'cs_cao',11,587,1129,30),(16302,'cs_cao',14,587,1129,30),(16303,'cs_viuva',17,584,1122,30),(16304,'cs_cao',20,585,1129,30),(16305,'cs_cao',23,588,1129,30),
    (16306,'cs_guarda',26,585,1549,30),(16307,'cs_cao',29,588,1129,30),(16308,'cs_cao',32,586,1129,30),(16309,'cs_viuva',35,585,1122,30),(16310,'cs_cao',38,585,1129,30),(16311,'cs_cao',41,585,1129,30),
    (16312,'cs_viuva',44,585,1122,30),(16313,'cs_cao',47,585,1129,30),(16314,'cs_guarda',50,587,1549,30),(16315,'cs_viuva',53,584,1122,30),(16316,'cs_cao',56,584,1129,30),(16317,'cs_viuva',59,588,1122,30),
    (16318,'cs_guarda',8,612,1549,30),(16319,'cs_viuva',11,608,1122,30),(16320,'cs_cao',14,611,1129,30),(16321,'cs_guarda',17,610,1549,30),(16322,'cs_cao',20,610,1129,30),(16323,'cs_cao',23,612,1129,30),
    (16324,'cs_viuva',26,611,1122,30),(16325,'cs_guarda',29,610,1549,30),(16326,'cs_guarda',32,612,1549,30),(16327,'cs_viuva',35,608,1122,30),(16328,'cs_cao',38,612,1129,30),(16329,'cs_cao',41,608,1129,30),
    (16330,'cs_guarda',44,611,1549,30),(16331,'cs_viuva',47,612,1122,30),(16332,'cs_guarda',50,612,1549,30),(16333,'cs_cao',53,611,1129,30),(16334,'cs_viuva',56,611,1122,30),(16335,'cs_guarda',59,611,1549,30),
    (16400,'fs_mastim',8,650,1129,30),(16401,'fs_mastim',11,648,1129,30),(16402,'fs_besteiro',14,649,1122,30),(16403,'fs_mastim',17,652,1129,30),(16404,'fs_mastim',20,650,1129,30),(16405,'fs_mastim',23,649,1129,30),
    (16406,'fs_golem',26,648,1549,30),(16407,'fs_besteiro',29,648,1122,30),(16408,'fs_mastim',32,648,1129,30),(16409,'fs_mastim',35,652,1129,30),(16410,'fs_besteiro',38,648,1122,30),(16411,'fs_mastim',41,650,1129,30),
    (16412,'fs_mastim',44,648,1129,30),(16413,'fs_golem',47,652,1549,30),(16414,'fs_mastim',50,652,1129,30),(16415,'fs_besteiro',53,652,1122,30),(16416,'fs_mastim',56,649,1129,30),(16417,'fs_besteiro',59,651,1122,30),
    (16418,'fs_golem',8,672,1549,30),(16419,'fs_mastim',11,673,1129,30),(16420,'fs_besteiro',14,675,1122,30),(16421,'fs_golem',17,672,1549,30),(16422,'fs_mastim',20,676,1129,30),(16423,'fs_golem',23,675,1549,30),
    (16424,'fs_besteiro',26,675,1122,30),(16425,'fs_mastim',29,673,1129,30),(16426,'fs_mastim',32,674,1129,30),(16427,'fs_golem',35,675,1549,30),(16428,'fs_besteiro',38,672,1122,30),(16429,'fs_golem',41,676,1549,30),
    (16430,'fs_mastim',44,676,1129,30),(16431,'fs_mastim',47,676,1129,30),(16432,'fs_besteiro',50,675,1122,30),(16433,'fs_golem',53,672,1549,30),(16434,'fs_besteiro',56,673,1122,30),(16435,'fs_golem',59,672,1549,30),
    (16500,'pd_pera',8,844,1228,30),(16501,'pd_pera',11,842,1228,30),(16502,'pd_pera',14,843,1228,30),(16503,'pd_flor',17,844,1216,30),(16504,'pd_pera',20,842,1228,30),(16505,'pd_pera',23,840,1228,30),
    (16506,'pd_pera',26,840,1228,30),(16507,'pd_tronco',29,842,1670,30),(16508,'pd_pera',32,843,1228,30),(16509,'pd_flor',35,843,1216,30),(16510,'pd_pera',38,840,1228,30),(16511,'pd_pera',41,844,1228,30),
    (16512,'pd_pera',44,844,1228,30),(16513,'pd_tronco',47,842,1670,30),(16514,'pd_pera',50,840,1228,30),(16515,'pd_pera',53,841,1228,30),(16516,'pd_flor',56,840,1216,30),(16517,'pd_pera',59,840,1228,30),
    (16518,'pd_pera',8,868,1228,30),(16519,'pd_tronco',11,867,1670,30),(16520,'pd_pera',14,867,1228,30),(16521,'pd_flor',17,867,1216,30),(16522,'pd_tronco',20,865,1670,30),(16523,'pd_pera',23,867,1228,30),
    (16524,'pd_pera',26,864,1228,30),(16525,'pd_tronco',29,868,1670,30),(16526,'pd_flor',32,867,1216,30),(16527,'pd_pera',35,865,1228,30),(16528,'pd_tronco',38,866,1670,30),(16529,'pd_pera',41,866,1228,30),
    (16530,'pd_pera',44,867,1228,30),(16531,'pd_flor',47,868,1216,30),(16532,'pd_tronco',50,865,1670,30),(16533,'pd_pera',53,864,1228,30),(16534,'pd_tronco',56,866,1670,30),(16535,'pd_flor',59,868,1216,30)
    on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown,hp=case when olimpo_spawns.kind=excluded.kind then olimpo_spawns.hp end;
  update rp_pixel_private.cat_config set valor=jsonb_set(jsonb_set(valor,'{areas}',(valor->'areas')||'{"cais":"mare","fundicao":"ruinas","pomar":"bosque"}'),'{regioes}',(valor->'regioes')||'{"mare":["fisico","gelo","sombrio"],"ruinas":["veneno","natureza","fogo","magico"],"bosque":["fisico","natureza","veneno"]}') where chave='joias';

  -- Chegada (x,y) e passagens (de x, de y, para x, para y), em px do mundo.
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  foreach par slice 1 in array array[
   ['(112,14672),(112,16720),','(112,18768),(112,20816),(112,26960),(112,14672),(112,16720),'],
   ['(16,17488,1968,17104),','(16,17488,1968,17104),(2032,18768,80,19536),(16,19536,1968,18768),(2032,20816,80,21584),(16,21584,1968,20816),(2032,26960,80,27728),(16,27728,1968,26960),']] loop
    if position(par[2] in src)>0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'hunts-novas: world_command mudou (%)',par[1]; end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
  src:=pg_get_functiondef('rp_pixel_private.chegada_hunt(double precision,double precision)'::regprocedure);
  if position('(112,18768),(112,20816),(112,26960),(112,14672),(112,16720),' in src)=0 then
    if array_length(string_to_array(src,'(112,14672),(112,16720),'),1)<>2 then raise exception 'hunts-novas: chegada_hunt mudou'; end if;
    execute replace(src,'(112,14672),(112,16720),','(112,18768),(112,20816),(112,26960),(112,14672),(112,16720),');
  end if;
end $migration$;
