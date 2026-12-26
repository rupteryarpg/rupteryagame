-- Volta de hunts-novas.sql: os andares 9,10,13 ficam vazios, os 9 monstros saem do catálogo e as funções voltam ao que eram. Gerado por servidor/gerar-hunts.cjs.
-- Não apaga nada de conta. Quem estiver num desses andares volta para a praça. Rodar de novo não muda nada. Use junto com a volta do jogo na Vercel.
do $migration$
declare src text;
begin
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  execute replace(replace(src,'(112,18768),(112,20816),(112,26960),',''),'(2032,18768,80,19536),(16,19536,1968,18768),(2032,20816,80,21584),(16,21584,1968,20816),(2032,26960,80,27728),(16,27728,1968,26960),','');
  src:=pg_get_functiondef('rp_pixel_private.chegada_hunt(double precision,double precision)'::regprocedure);
  execute replace(src,'(112,18768),(112,20816),(112,26960),','');
  update rp_pixel_private.players set x=1040,y=784 where floor(y/2048) in(9,10,13);
  delete from rp_pixel_private.olimpo_spawns where i<100000 and hy/64 in(9,10,13);
  update rp_pixel_private.cat_areas set chave='vago'||id,nivel=1,caca=false,xp=1,ouro=1 where id in(9,10,13);
  delete from rp_pixel_private.cat_espolio where criatura in('cs_cao','cs_viuva','cs_guarda','fs_mastim','fs_besteiro','fs_golem','pd_pera','pd_flor','pd_tronco');
  delete from rp_pixel_private.cat_criaturas where id in('cs_cao','cs_viuva','cs_guarda','fs_mastim','fs_besteiro','fs_golem','pd_pera','pd_flor','pd_tronco');
  update rp_pixel_private.cat_config set valor=valor#-'{areas,cais}'#-'{areas,fundicao}'#-'{areas,pomar}'#-'{regioes,mare}' where chave='joias';
end $migration$;
