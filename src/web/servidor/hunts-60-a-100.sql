-- Hunts de dados (hunts.json): Salinas de Vidro, Mosteiro das Traças, Caravana Sem Sol, Geleira dos Sinos Mudos, Fornalhas de Piche, Teatro dos Substitutos, Jardim de Ossos, Estação do Último Trem, Barragem de Basalto, Enxame da Lua Oca, Mangue dos Cem Olhos, Arquivo de Carne, Recife Suspenso, Catedral Invertida, Poço do Meio-Dia, Ossário das Horas, Bazar do Fim do Mundo. Gerado por servidor/gerar-hunts.cjs. Não edite à mão.
-- Muda no servidor:
--  1. cat_criaturas e cat_espolio: 51 monstros, com fraqueza -50, resistência 40 e imunidade 100, e o que cada um larga.
--  2. cat_areas 33 (salinas, nível 60), 34 (mosteiro, nível 65), 35 (caravana, nível 65), 36 (geleira, nível 70), 37 (piche, nível 70), 38 (teatro, nível 75), 39 (jardimossos, nível 75), 40 (estacao, nível 80), 41 (barragem, nível 80), 42 (enxame, nível 85), 43 (mangueolhos, nível 85), 44 (arquivo, nível 90), 45 (recife, nível 90), 46 (invertida, nível 95), 47 (poco, nível 95), 48 (ossario, nível 98), 49 (bazar, nível 98) e as vagas dos monstros (olimpo_spawns 16600 a 18235).
--  3. cat_config 'joias': a região de cada hunt.
--  4. world_command: a chegada e a ligação dos dois trechos; chegada_hunt: as chegadas entram na lista (mapa normal ou PvP).
--  5. Os andares 33 a 49 passam a valer: o limite do mundo (players_y_check e world_command) sobe para o andar 49, e dungeon volta a ser só do 21 ao 32 em 10 funções.
-- Não mexe em contas nem itens. Roda depois de runas.sql, por último, e de novo se um script recriar uma dessas funções. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Só acrescenta: não apaga linha nenhuma. Volta: desfazer-hunts-60-a-100.sql.
do $migration$
declare src text; par text[]; n int;
begin
  -- Os andares das dungeons continuam 21 a 32; do 33 em diante é caçada.
  foreach par slice 1 in array array[
   ['world_command','yy>=0 and yy<67584 and mod','yy>=0 and yy<102400 and mod','1'],
   ['world_command','if yy>=43008 and not exists','if yy>=43008 and yy<67584 and not exists','1'],
   ['world_command','a.user_id is null or a.y>=43008 and floor','a.user_id is null or a.y>=43008 and a.y<67584 and floor','1'],
   ['world_command','(a.y>=43008 and floor(yy/2048)=floor(a.y/2048)','(a.y>=43008 and a.y<67584 and floor(yy/2048)=floor(a.y/2048)','1'],
   ['world_command','yy>=2048 and yy<43008 and','yy>=2048 and (yy<43008 or yy>=67584) and','1'],
   ['world_command','a.y>=2048 and a.y<43008 and payload->>''hunt''','a.y>=2048 and (a.y<43008 or a.y>=67584) and payload->>''hunt''','1'],
   ['world_command','or a.y>=43008 /* andares','or a.y>=43008 and a.y<67584 /* andares','1'],
   ['world_command','when andar between 1 and 20 and','when (andar between 1 and 20 or andar>32) and','1'],
   ['jogo_command','(n between 1 and 20 or golpe between 1 and 20)','(n between 1 and 20 or n>32 or golpe between 1 and 20 or golpe>32)','1'],
   ['jogo_command','if a.y>=2048 and a.y<43008 then','if a.y>=2048 and (a.y<43008 or a.y>=67584) then','1'],
   ['jogo_command','or a.y>=43008 and not exists','or a.y>=43008 and a.y<67584 and not exists','1'],
   ['jogo_command','if a.y>=43008 then','if a.y>=43008 and a.y<67584 then','1'],
   ['dungeon_command','if area<21 then','if area not between 21 and 32 then','1'],
   ['dungeon_estado','if area>=21 then','if area between 21 and 32 then','1'],
   ['dungeon_teste','if area>=21 or','if area between 21 and 32 or','1'],
   ['premiar','area>=21','area between 21 and 32','4'],
   ['premiar','area<21','area not between 21 and 32','1'],
   ['quest_command','if area<21 then','if area not between 21 and 32 then','1'],
   ['lugar_de','elsif area<21 then','elsif area not between 21 and 32 then','1'],
   ['seguir_lider','a.y>=2048 and a.y<43008 and','a.y>=2048 and (a.y<43008 or a.y>=67584) and','1'],
   ['trava_mapas','when a between 1 and 20 and c>0','when (a between 1 and 20 or a>32) and c>0','1']] loop
    select pg_get_functiondef(p.oid) into strict src from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=par[1];
    if position(par[3] in src)>0 and position(par[2] in src)=0 then continue; end if;
    if array_length(string_to_array(src,par[2]),1)-1 is distinct from par[4]::int then raise exception 'hunts-60-a-100: % mudou (%)',par[1],par[2]; end if;
    execute replace(src,par[2],par[3]);
  end loop;
  select pg_get_constraintdef(oid) into src from pg_constraint where conrelid='rp_pixel_private.players'::regclass and conname='players_y_check';
  if position('67584' in src)>0 then execute 'alter table rp_pixel_private.players drop constraint players_y_check, add constraint players_y_check '||replace(src,'67584','102400');
  elsif src is null or position('102400' in src)=0 then raise exception 'hunts-60-a-100: players_y_check mudou: %',src; end if;
  if exists(select from rp_pixel_private.cat_areas where id in(33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49) and chave not like 'vago%' and (id,chave) not in((33,'salinas'),(34,'mosteiro'),(35,'caravana'),(36,'geleira'),(37,'piche'),(38,'teatro'),(39,'jardimossos'),(40,'estacao'),(41,'barragem'),(42,'enxame'),(43,'mangueolhos'),(44,'arquivo'),(45,'recife'),(46,'invertida'),(47,'poco'),(48,'ossario'),(49,'bazar'))) then
    raise exception 'hunts-60-a-100: um dos andares já tem outro mapa'; end if;
  if exists(select from rp_pixel_private.olimpo_spawns where i between 16600 and 18235 and hy/64 not in(33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49)) or exists(select from rp_pixel_private.olimpo_spawns where i<100000 and i not between 16600 and 18235 and hy/64 in(33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49)) then
    raise exception 'hunts-60-a-100: as vagas 16600 a 18235 ou os andares já têm outro uso'; end if;
  insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
    ('ar_atlas',96,1186,196,false,2372,2965,146,28,'{"blunt":40,"slash":-50,"poison":-50}',false),
    ('ar_cao',90,1012,184,false,1822,2278,34,107,'{"magic":40,"slash":-50,"fire":-50}',false),
    ('ar_escriba',93,1097,190,false,1777,2221,36,110,'{"dark":40,"slash":-50,"holy":-50,"magic":100}',false),
    ('ba_ariete',80,902,164,false,1624,2030,31,96,'{"slash":40,"blunt":-50,"magic":100,"fire":100,"ice":100,"holy":100,"dark":100,"nature":100,"poison":100}',false),
    ('ba_carcereiro',87,1077,178,false,2154,2693,33,104,'{"slash":40,"pierce":-50,"blunt":-50,"physical":40,"magic":100,"fire":100,"ice":100,"holy":100,"dark":100,"nature":100,"poison":100}',false),
    ('ba_garca',83,982,170,false,1590,1988,32,99,'{"pierce":40,"blunt":-50,"slash":-50,"magic":100,"fire":100,"ice":100,"holy":100,"dark":100,"nature":100,"poison":100}',false),
    ('bz_balanca',100,1234,204,false,2468,3085,152,30,'{"pierce":40,"magic":-50,"blunt":-50,"holy":100}',false),
    ('bz_bolsa',98,1100,200,false,1980,2475,149,29,'{"blunt":40,"magic":-50,"slash":-50,"poison":100}',false),
    ('bz_tapete',99,1167,202,false,1889,2361,150,29,'{"nature":40,"magic":-50,"fire":-50,"dark":100}',false),
    ('cv_atirador',68,809,140,false,1309,1636,26,83,'{"fire":40,"poison":-50,"ice":-50}',false),
    ('cv_faqueira',65,737,134,false,1327,1659,26,80,'{"dark":40,"poison":-50,"pierce":-50}',false),
    ('cv_porteiro',72,895,148,false,1791,2239,112,22,'{"slash":40,"poison":-50,"blunt":-50}',false),
    ('en_escaravelho',92,1137,188,false,2275,2844,141,27,'{"slash":40,"dark":-50,"blunt":-50,"holy":100}',false),
    ('en_louva',88,1040,180,false,1683,2104,34,106,'{"fire":40,"dark":-50,"pierce":-50,"holy":100}',false),
    ('en_vespa',85,957,174,false,1723,2154,33,101,'{"nature":40,"dark":-50,"pierce":-50,"holy":100}',false),
    ('es_maquinista',83,982,170,false,1870,2338,128,25,'{"fire":40,"ice":-50,"holy":-50,"slash":100,"pierce":100,"blunt":100,"physical":100}',false),
    ('es_passageira',87,1077,178,false,1860,2325,133,26,'{"holy":40,"ice":-50,"nature":-50,"slash":100,"pierce":100,"blunt":100,"physical":100}',false),
    ('es_picotador',80,902,164,false,1443,1804,123,24,'{"dark":40,"ice":-50,"magic":-50,"slash":100,"pierce":100,"blunt":100,"physical":100}',false),
    ('ge_bode',70,792,144,false,1426,1783,109,21,'{"blunt":40,"fire":-50,"slash":-50,"ice":100}',false),
    ('ge_foca',73,866,150,false,1403,1754,28,88,'{"nature":40,"fire":-50,"pierce":-50,"ice":100}',false),
    ('ge_urso',77,956,158,false,1912,2390,118,23,'{"pierce":40,"fire":-50,"blunt":-50,"ice":100}',false),
    ('in_penitente',100,1234,204,false,2468,3085,152,30,'{"slash":40,"dark":-50,"blunt":-50,"holy":100}',false),
    ('in_querubim',95,1067,194,false,1921,2401,36,114,'{"fire":40,"dark":-50,"ice":-50,"holy":100}',false),
    ('in_serafim',98,1155,200,false,1870,2338,37,117,'{"pierce":40,"dark":-50,"blunt":-50,"holy":100}',false),
    ('jo_cervo',75,847,154,false,1525,1906,117,23,'{"ice":40,"holy":-50,"blunt":-50,"poison":100}',false),
    ('jo_coruja',78,924,160,false,1496,1870,30,94,'{"dark":40,"holy":-50,"blunt":-50,"poison":100}',false),
    ('jo_coveiro',82,1016,168,false,2033,2541,126,24,'{"slash":40,"holy":-50,"fire":-50,"poison":100}',false),
    ('mg_ra',88,1040,180,false,1683,2104,34,106,'{"dark":40,"ice":-50,"pierce":-50,"poison":100}',false),
    ('mg_salamandra',85,957,174,false,1723,2154,131,25,'{"blunt":40,"ice":-50,"fire":-50,"poison":100}',false),
    ('mg_sapo',92,1137,188,false,2275,2844,141,27,'{"nature":40,"ice":-50,"slash":-50,"poison":100}',false),
    ('mo_abade',72,895,148,false,1547,1934,28,86,'{"magic":40,"fire":-50,"dark":-50,"holy":100}',false),
    ('mo_broca',68,809,140,false,1540,1925,106,21,'{"holy":40,"fire":-50,"blunt":-50,"poison":100}',false),
    ('mo_traca',65,737,134,false,1179,1474,102,20,'{"dark":40,"fire":-50,"pierce":-50}',false),
    ('os_mamute',99,1167,202,false,2222,2778,38,117,'{"ice":40,"blunt":-50,"holy":-50,"poison":100}',false),
    ('os_raptor',98,1100,200,false,1980,2475,37,117,'{"pierce":40,"blunt":-50,"fire":-50,"poison":100}',false),
    ('os_tatu',100,1234,204,false,2468,3085,152,30,'{"slash":40,"blunt":-50,"nature":-50,"poison":100}',false),
    ('pi_brasinha',70,792,144,false,1426,1783,27,85,'{"slash":40,"ice":-50,"blunt":-50,"fire":100}',false),
    ('pi_carvoeiro',77,956,158,false,1912,2390,118,23,'{"pierce":40,"ice":-50,"magic":-50,"fire":100}',false),
    ('pi_chamine',73,866,150,false,1403,1754,28,88,'{"poison":40,"ice":-50,"pierce":-50,"fire":100}',false),
    ('po_brutamontes',100,1234,204,false,2468,3085,152,30,'{"blunt":40,"holy":-50,"ice":-50,"fire":100}',false),
    ('po_chacal',95,1067,194,false,1921,2401,36,114,'{"fire":40,"holy":-50,"pierce":-50,"dark":100}',false),
    ('po_olho',98,1155,200,false,1870,2338,149,29,'{"poison":40,"holy":-50,"magic":-50,"dark":100}',false),
    ('re_moreia',90,1012,184,false,1822,2278,138,27,'{"ice":40,"nature":-50,"poison":-50}',false),
    ('re_peixe',96,1186,196,false,2048,2560,36,114,'{"magic":40,"nature":-50,"dark":-50,"holy":100}',false),
    ('re_raia',93,1097,190,false,1777,2221,142,28,'{"slash":40,"nature":-50,"blunt":-50,"ice":100}',false),
    ('sl_camarao',63,751,130,false,1216,1520,99,19,'{"fire":40,"blunt":-50,"ice":-50,"poison":100}',false),
    ('sl_ermitao',67,835,138,false,1670,2088,104,20,'{"pierce":40,"blunt":-50,"magic":-50}',false),
    ('sl_tesoura',60,682,124,false,1228,1535,94,18,'{"slash":40,"blunt":-50,"nature":-50,"ice":100}',false),
    ('te_bailarina',75,847,154,false,1525,1906,29,91,'{"blunt":40,"slash":-50,"fire":-50,"poison":100}',false),
    ('te_ponto',78,924,160,false,1496,1870,120,24,'{"holy":40,"slash":-50,"magic":-50,"poison":100}',false),
    ('te_rei',82,1016,168,false,2033,2541,32,98,'{"dark":40,"slash":-50,"fire":-50,"poison":100}',false)
    on conflict(id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;
  insert into rp_pixel_private.cat_espolio(criatura,item,chance) values
    ('sl_tesoura','perola-da-enseada',0.12),
    ('sl_tesoura','cristais-do-norte',0.06),
    ('sl_camarao','perola-da-enseada',0.14),
    ('sl_camarao','safira-da-mare',0.03),
    ('sl_ermitao','perola-da-enseada',0.18),
    ('sl_ermitao','safira-da-mare',0.04),
    ('mo_traca','seda-da-penumbra',0.35),
    ('mo_traca','rubi-de-sangue',0.025),
    ('mo_broca','seda-da-penumbra',0.2),
    ('mo_broca','minerio-celeste',0.08),
    ('mo_abade','seda-da-penumbra',0.4),
    ('mo_abade','rubi-de-sangue',0.03),
    ('cv_faqueira','minerio-de-ouro',0.08),
    ('cv_faqueira','rubi-de-sangue',0.02),
    ('cv_atirador','minerio-de-ouro',0.1),
    ('cv_atirador','rubi-de-sangue',0.02),
    ('cv_porteiro','minerio-de-ouro',0.12),
    ('cv_porteiro','barra-de-ouro',0.015),
    ('ge_bode','cristais-do-norte',0.07),
    ('ge_bode','pele-de-cervo',0.3),
    ('ge_foca','cristais-do-norte',0.09),
    ('ge_foca','safira-da-mare',0.02),
    ('ge_urso','cristais-do-norte',0.1),
    ('ge_urso','pele-de-cervo',0.4),
    ('pi_brasinha','rocha-de-brasa',0.07),
    ('pi_brasinha','resina-rubra',0.3),
    ('pi_chamine','rocha-de-brasa',0.09),
    ('pi_chamine','barra-de-cobre',0.3),
    ('pi_carvoeiro','rocha-de-brasa',0.1),
    ('pi_carvoeiro','rubi-de-sangue',0.02),
    ('te_bailarina','seda-da-penumbra',0.35),
    ('te_bailarina','esmeralda-real',0.03),
    ('te_ponto','seda-da-penumbra',0.3),
    ('te_ponto','rubi-de-sangue',0.03),
    ('te_rei','minerio-de-ouro',0.12),
    ('te_rei','barra-de-ouro',0.018),
    ('jo_cervo','osso-de-nerethis',0.35),
    ('jo_cervo','cranio-de-nerethis',0.3),
    ('jo_coruja','pena-de-harpia',0.3),
    ('jo_coruja','esmeralda-real',0.04),
    ('jo_coveiro','cranio-de-nerethis',0.35),
    ('jo_coveiro','rubi-de-sangue',0.04),
    ('es_picotador','seda-da-penumbra',0.35),
    ('es_picotador','barra-de-prata',0.14),
    ('es_maquinista','barra-de-prata',0.18),
    ('es_maquinista','rocha-de-brasa',0.05),
    ('es_passageira','barra-de-prata',0.18),
    ('es_passageira','safira-da-mare',0.03),
    ('ba_ariete','lasca-de-golem',0.35),
    ('ba_ariete','minerio-celeste',0.05),
    ('ba_garca','lasca-de-golem',0.3),
    ('ba_garca','minerio-celeste',0.07),
    ('ba_carcereiro','lasca-de-golem',0.4),
    ('ba_carcereiro','barra-de-ouro',0.018),
    ('en_vespa','gosma-de-ossyr',0.4),
    ('en_vespa','esmeralda-real',0.04),
    ('en_louva','chifre-do-eclipse',0.25),
    ('en_louva','esmeralda-real',0.03),
    ('en_escaravelho','chifre-do-eclipse',0.3),
    ('en_escaravelho','minerio-celeste',0.06),
    ('mg_salamandra','couro-de-lagarto',0.3),
    ('mg_salamandra','esmeralda-real',0.045),
    ('mg_ra','gosma-de-ossyr',0.4),
    ('mg_ra','esmeralda-real',0.045),
    ('mg_sapo','gosma-de-ossyr',0.4),
    ('mg_sapo','esmeralda-real',0.055),
    ('ar_cao','rolo-de-couro',0.4),
    ('ar_cao','rubi-de-sangue',0.055),
    ('ar_escriba','seda-da-penumbra',0.35),
    ('ar_escriba','rubi-de-sangue',0.04),
    ('ar_atlas','rolo-de-couro',0.4),
    ('ar_atlas','rubi-de-sangue',0.065),
    ('re_moreia','escama-de-gorgona',0.2),
    ('re_moreia','perola-da-enseada',0.12),
    ('re_raia','perola-da-enseada',0.25),
    ('re_raia','safira-da-mare',0.03),
    ('re_peixe','perola-da-enseada',0.25),
    ('re_peixe','safira-da-mare',0.045),
    ('in_querubim','pena-de-harpia',0.3),
    ('in_querubim','barra-de-ouro',0.028),
    ('in_serafim','pena-de-pavao',0.3),
    ('in_serafim','barra-de-ouro',0.032),
    ('in_penitente','barra-de-prata',0.2),
    ('in_penitente','barra-de-ouro',0.022),
    ('po_chacal','enxofre-de-vorgath',0.12),
    ('po_chacal','rocha-de-brasa',0.07),
    ('po_olho','enxofre-de-vorgath',0.14),
    ('po_olho','rubi-de-sangue',0.03),
    ('po_brutamontes','enxofre-de-vorgath',0.16),
    ('po_brutamontes','barra-de-ouro',0.018),
    ('os_raptor','pena-de-pavao',0.3),
    ('os_raptor','rubi-de-sangue',0.06),
    ('os_mamute','pele-de-cervo',0.4),
    ('os_mamute','rubi-de-sangue',0.065),
    ('os_tatu','cranio-de-nerethis',0.35),
    ('os_tatu','rubi-de-sangue',0.05),
    ('bz_bolsa','minerio-de-ouro',0.15),
    ('bz_bolsa','barra-de-ouro',0.014),
    ('bz_tapete','seda-da-penumbra',0.35),
    ('bz_tapete','barra-de-ouro',0.024),
    ('bz_balanca','minerio-de-ouro',0.18),
    ('bz_balanca','barra-de-ouro',0.018)
    on conflict(criatura,item) do update set chance=excluded.chance;
  insert into rp_pixel_private.cat_areas(id,chave,nivel,caca,xp,ouro) values (33,'salinas',60,true,1,1),(34,'mosteiro',65,true,1,1),(35,'caravana',65,true,1,1),(36,'geleira',70,true,1,1),(37,'piche',70,true,1,1),(38,'teatro',75,true,1,1),(39,'jardimossos',75,true,1,1),(40,'estacao',80,true,1,1),(41,'barragem',80,true,1,1),(42,'enxame',85,true,1,1),(43,'mangueolhos',85,true,1,1),(44,'arquivo',90,true,1,1),(45,'recife',90,true,1,1),(46,'invertida',95,true,1,1),(47,'poco',95,true,1,1),(48,'ossario',98,true,1,1),(49,'bazar',98,true,1,1)
    on conflict(id) do update set chave=excluded.chave,nivel=excluded.nivel,caca=excluded.caca,xp=excluded.xp,ouro=excluded.ouro;
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown)
  select v.de+g.o,v.trio[substr(v.qual,g.o+1,1)::int],8+3*(g.o%18),v.andar*64+case when g.o<18 then 8 else 32 end+substr(v.linha,g.o+1,1)::int,v.vida[substr(v.qual,g.o+1,1)::int],30 from (values
    (16600,33,array['sl_tesoura','sl_camarao','sl_ermitao'],array[1228,1216,1670],'121112332112111211221113233121331332','023043202404101231120230410234101020'),
    (16700,34,array['mo_broca','mo_traca','mo_abade'],array[1540,1179,1547],'122123121231312212133132132132112213','421013414232430320102343013134324132'),
    (16800,35,array['cv_faqueira','cv_atirador','cv_porteiro'],array[1327,1309,1791],'111232111211221113223331333121111223','202032343424324313320412421032030104'),
    (16900,36,array['ge_bode','ge_foca','ge_urso'],array[1426,1403,1912],'111121112211321123132121133131332322','420234141012034321213204101213240142'),
    (17000,37,array['pi_brasinha','pi_chamine','pi_carvoeiro'],array[1426,1403,1912],'112231112211111231221331211333322113','310120231423241021201041041340120421'),
    (17100,38,array['te_bailarina','te_ponto','te_rei'],array[1525,1496,2033],'121211111211211233123333212113312132','132024102012041010014043402020210403'),
    (17200,39,array['jo_cervo','jo_coruja','jo_coveiro'],array[1525,1496,2033],'112132131111211212312113311323212332','102013014023031301131412043204141342'),
    (17300,40,array['es_maquinista','es_picotador','es_passageira'],array[1870,1443,1860],'122132122121231231331221213121312313','202303243431403203204213201341304103'),
    (17400,41,array['ba_ariete','ba_garca','ba_carcereiro'],array[1624,1590,2154],'111112311211223112123231313132121233','231404313041032401031301231024203404'),
    (17500,42,array['en_vespa','en_louva','en_escaravelho'],array[1723,1683,2275],'112213111211312121123313331122131322','212021324341241230124213404024120342'),
    (17600,43,array['mg_salamandra','mg_ra','mg_sapo'],array[1723,1683,2275],'121223111111113221211333323212321131','424240321341043103303123234323240121'),
    (17700,44,array['ar_cao','ar_escriba','ar_atlas'],array[1822,1777,2372],'112111221311231112123312332211113233','241410243131324320041341230343132142'),
    (17800,45,array['re_moreia','re_raia','re_peixe'],array[1822,1777,2048],'121111121312121231231221331113212312','142314231303124140421342404304131434'),
    (17900,46,array['in_querubim','in_serafim','in_penitente'],array[1921,1870,2468],'111123221321111211121333121332332121','143102342014201314423214024132010232'),
    (18000,47,array['po_chacal','po_olho','po_brutamontes'],array[1921,1870,2468],'111212211111312213333212111133213223','432121320424104342021042321434130143'),
    (18100,48,array['os_mamute','os_raptor','os_tatu'],array[2222,1980,2468],'122112131222232231321321123333322211','424321241231040103040131234314121032'),
    (18200,49,array['bz_bolsa','bz_tapete','bz_balanca'],array[1980,1889,2468],'112111223113112211212313213113322313','402312041303021314124234013102101321')) v(de,andar,trio,vida,qual,linha), generate_series(0,35) g(o)
    on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown,hp=case when olimpo_spawns.kind=excluded.kind then olimpo_spawns.hp end;
  update rp_pixel_private.cat_config set valor=jsonb_set(jsonb_set(valor,'{areas}',(valor->'areas')||'{"salinas":"mare","mosteiro":"ruinas","caravana":"bosque","geleira":"mare","piche":"ruinas","teatro":"ruinas","jardimossos":"descida","estacao":"descida","barragem":"mare","enxame":"ceus","mangueolhos":"bosque","arquivo":"ruinas","recife":"mare","invertida":"ceus","poco":"descida","ossario":"bosque","bazar":"ruinas"}'),'{regioes}',(valor->'regioes')||'{"mare":["fisico","gelo","sombrio"],"ruinas":["veneno","natureza","fogo","magico"],"bosque":["fisico","natureza","veneno"],"descida":["sagrado","gelo","sombrio","fogo"],"ceus":["sombrio","fogo","sagrado","gelo"]}') where chave='joias';

  -- Chegada (x,y) e passagens (de x, de y, para x, para y), em px do mundo.
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  foreach par slice 1 in array array[
   ['(112,14672),(112,16720),','(112,14672),(112,16720),(112,67920),(112,69968),(112,72016),(112,74064),(112,76112),(112,78160),(112,80208),(112,82256),(112,84304),(112,86352),(112,88400),(112,90448),(112,92496),(112,94544),(112,96592),(112,98640),(112,100688),'],
   ['(16,17488,1968,17104),','(2032,67920,80,68688),(16,68688,1968,67920),(2032,69968,80,70736),(16,70736,1968,69968),(2032,72016,80,72784),(16,72784,1968,72016),(2032,74064,80,74832),(16,74832,1968,74064),(2032,76112,80,76880),(16,76880,1968,76112),(2032,78160,80,78928),(16,78928,1968,78160),(2032,80208,80,80976),(16,80976,1968,80208),(2032,82256,80,83024),(16,83024,1968,82256),(2032,84304,80,85072),(16,85072,1968,84304),(2032,86352,80,87120),(16,87120,1968,86352),(2032,88400,80,89168),(16,89168,1968,88400),(2032,90448,80,91216),(16,91216,1968,90448),(2032,92496,80,93264),(16,93264,1968,92496),(2032,94544,80,95312),(16,95312,1968,94544),(2032,96592,80,97360),(16,97360,1968,96592),(2032,98640,80,99408),(16,99408,1968,98640),(2032,100688,80,101456),(16,101456,1968,100688),(16,17488,1968,17104),']] loop
    if position(par[2] in src)>0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'hunts-60-a-100: world_command mudou (%)',par[1]; end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
  src:=pg_get_functiondef('rp_pixel_private.chegada_hunt(double precision,double precision)'::regprocedure);
  if position('(112,14672),(112,16720),(112,67920),(112,69968),(112,72016),(112,74064),(112,76112),(112,78160),(112,80208),(112,82256),(112,84304),(112,86352),(112,88400),(112,90448),(112,92496),(112,94544),(112,96592),(112,98640),(112,100688),' in src)=0 then
    if array_length(string_to_array(src,'(112,14672),(112,16720),'),1)<>2 then raise exception 'hunts-60-a-100: chegada_hunt mudou'; end if;
    execute replace(src,'(112,14672),(112,16720),','(112,14672),(112,16720),(112,67920),(112,69968),(112,72016),(112,74064),(112,76112),(112,78160),(112,80208),(112,82256),(112,84304),(112,86352),(112,88400),(112,90448),(112,92496),(112,94544),(112,96592),(112,98640),(112,100688),');
  end if;
end $migration$;
