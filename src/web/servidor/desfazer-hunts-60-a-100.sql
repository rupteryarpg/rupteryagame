-- Volta de hunts-60-a-100.sql: os andares 33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49 ficam vazios, os 51 monstros saem do catálogo e as funções voltam ao que eram. Gerado por servidor/gerar-hunts.cjs.
-- Não apaga nada de conta. Quem estiver num desses andares volta para a praça. Rodar de novo não muda nada. Use junto com a volta do jogo na Vercel. Vem antes de qualquer outra volta.
do $migration$
declare src text; par text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  execute replace(replace(src,'(112,67920),(112,69968),(112,72016),(112,74064),(112,76112),(112,78160),(112,80208),(112,82256),(112,84304),(112,86352),(112,88400),(112,90448),(112,92496),(112,94544),(112,96592),(112,98640),(112,100688),',''),'(2032,67920,80,68688),(16,68688,1968,67920),(2032,69968,80,70736),(16,70736,1968,69968),(2032,72016,80,72784),(16,72784,1968,72016),(2032,74064,80,74832),(16,74832,1968,74064),(2032,76112,80,76880),(16,76880,1968,76112),(2032,78160,80,78928),(16,78928,1968,78160),(2032,80208,80,80976),(16,80976,1968,80208),(2032,82256,80,83024),(16,83024,1968,82256),(2032,84304,80,85072),(16,85072,1968,84304),(2032,86352,80,87120),(16,87120,1968,86352),(2032,88400,80,89168),(16,89168,1968,88400),(2032,90448,80,91216),(16,91216,1968,90448),(2032,92496,80,93264),(16,93264,1968,92496),(2032,94544,80,95312),(16,95312,1968,94544),(2032,96592,80,97360),(16,97360,1968,96592),(2032,98640,80,99408),(16,99408,1968,98640),(2032,100688,80,101456),(16,101456,1968,100688),','');
  src:=pg_get_functiondef('rp_pixel_private.chegada_hunt(double precision,double precision)'::regprocedure);
  execute replace(src,'(112,67920),(112,69968),(112,72016),(112,74064),(112,76112),(112,78160),(112,80208),(112,82256),(112,84304),(112,86352),(112,88400),(112,90448),(112,92496),(112,94544),(112,96592),(112,98640),(112,100688),','');
  update rp_pixel_private.players set x=1040,y=784 where floor(y/2048) in(33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49);
  delete from rp_pixel_private.olimpo_spawns where hy/64 in(33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49);
  delete from rp_pixel_private.cat_areas where id in(33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49);
  delete from rp_pixel_private.cat_espolio where criatura in('sl_tesoura','sl_camarao','sl_ermitao','mo_traca','mo_broca','mo_abade','cv_faqueira','cv_atirador','cv_porteiro','ge_bode','ge_foca','ge_urso','pi_brasinha','pi_chamine','pi_carvoeiro','te_bailarina','te_ponto','te_rei','jo_cervo','jo_coruja','jo_coveiro','es_picotador','es_maquinista','es_passageira','ba_ariete','ba_garca','ba_carcereiro','en_vespa','en_louva','en_escaravelho','mg_salamandra','mg_ra','mg_sapo','ar_cao','ar_escriba','ar_atlas','re_moreia','re_raia','re_peixe','in_querubim','in_serafim','in_penitente','po_chacal','po_olho','po_brutamontes','os_raptor','os_mamute','os_tatu','bz_bolsa','bz_tapete','bz_balanca');
  delete from rp_pixel_private.cat_criaturas where id in('sl_tesoura','sl_camarao','sl_ermitao','mo_traca','mo_broca','mo_abade','cv_faqueira','cv_atirador','cv_porteiro','ge_bode','ge_foca','ge_urso','pi_brasinha','pi_chamine','pi_carvoeiro','te_bailarina','te_ponto','te_rei','jo_cervo','jo_coruja','jo_coveiro','es_picotador','es_maquinista','es_passageira','ba_ariete','ba_garca','ba_carcereiro','en_vespa','en_louva','en_escaravelho','mg_salamandra','mg_ra','mg_sapo','ar_cao','ar_escriba','ar_atlas','re_moreia','re_raia','re_peixe','in_querubim','in_serafim','in_penitente','po_chacal','po_olho','po_brutamontes','os_raptor','os_mamute','os_tatu','bz_bolsa','bz_tapete','bz_balanca');
  update rp_pixel_private.cat_config set valor=valor#-'{areas,salinas}'#-'{areas,mosteiro}'#-'{areas,caravana}'#-'{areas,geleira}'#-'{areas,piche}'#-'{areas,teatro}'#-'{areas,jardimossos}'#-'{areas,estacao}'#-'{areas,barragem}'#-'{areas,enxame}'#-'{areas,mangueolhos}'#-'{areas,arquivo}'#-'{areas,recife}'#-'{areas,invertida}'#-'{areas,poco}'#-'{areas,ossario}'#-'{areas,bazar}' where chave='joias';
  select pg_get_constraintdef(oid) into src from pg_constraint where conrelid='rp_pixel_private.players'::regclass and conname='players_y_check';
  if position('102400' in src)>0 then execute 'alter table rp_pixel_private.players drop constraint players_y_check, add constraint players_y_check '||replace(src,'102400','67584');
  elsif src is null or position('67584' in src)=0 then raise exception 'hunts-60-a-100: players_y_check mudou: %',src; end if;
  foreach par slice 1 in array array[
   ['world_command','yy>=0 and yy<102400 and mod','yy>=0 and yy<67584 and mod','1'],
   ['world_command','if yy>=43008 and yy<67584 and not exists','if yy>=43008 and not exists','1'],
   ['world_command','a.user_id is null or a.y>=43008 and a.y<67584 and floor','a.user_id is null or a.y>=43008 and floor','1'],
   ['world_command','(a.y>=43008 and a.y<67584 and floor(yy/2048)=floor(a.y/2048)','(a.y>=43008 and floor(yy/2048)=floor(a.y/2048)','1'],
   ['world_command','yy>=2048 and (yy<43008 or yy>=67584) and','yy>=2048 and yy<43008 and','1'],
   ['world_command','a.y>=2048 and (a.y<43008 or a.y>=67584) and payload->>''hunt''','a.y>=2048 and a.y<43008 and payload->>''hunt''','1'],
   ['world_command','or a.y>=43008 and a.y<67584 /* andares','or a.y>=43008 /* andares','1'],
   ['world_command','when (andar between 1 and 20 or andar>32) and','when andar between 1 and 20 and','1'],
   ['jogo_command','(n between 1 and 20 or n>32 or golpe between 1 and 20 or golpe>32)','(n between 1 and 20 or golpe between 1 and 20)','1'],
   ['jogo_command','if a.y>=2048 and (a.y<43008 or a.y>=67584) then','if a.y>=2048 and a.y<43008 then','1'],
   ['jogo_command','or a.y>=43008 and a.y<67584 and not exists','or a.y>=43008 and not exists','1'],
   ['jogo_command','if a.y>=43008 and a.y<67584 then','if a.y>=43008 then','1'],
   ['dungeon_command','if area not between 21 and 32 then','if area<21 then','1'],
   ['dungeon_estado','if area between 21 and 32 then','if area>=21 then','1'],
   ['dungeon_teste','if area between 21 and 32 or','if area>=21 or','1'],
   ['premiar','area between 21 and 32','area>=21','4'],
   ['premiar','area not between 21 and 32','area<21','1'],
   ['quest_command','if area not between 21 and 32 then','if area<21 then','1'],
   ['lugar_de','elsif area not between 21 and 32 then','elsif area<21 then','1'],
   ['seguir_lider','a.y>=2048 and (a.y<43008 or a.y>=67584) and','a.y>=2048 and a.y<43008 and','1'],
   ['trava_mapas','when (a between 1 and 20 or a>32) and c>0','when a between 1 and 20 and c>0','1']] loop
    select pg_get_functiondef(p.oid) into strict src from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=par[1];
    if position(par[3] in src)>0 and position(par[2] in src)=0 then continue; end if;
    if array_length(string_to_array(src,par[2]),1)-1 is distinct from par[4]::int then raise exception 'hunts-60-a-100: % mudou (%)',par[1],par[2]; end if;
    execute replace(src,par[2],par[3]);
  end loop;
end $migration$;
