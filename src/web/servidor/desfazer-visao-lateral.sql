-- Volta de visao-lateral.sql: tira as vagas novas, as criaturas e o espólio delas, e as chegadas do andar 6.
-- Só depois de voltar o jogo para a versão anterior. Não mexe em contas, personagens nem itens.
do $migration$
declare src text;
begin
  delete from rp_pixel_private.olimpo_spawns where i between 10000 and 10035 and kind like 'inf\_%';
  delete from rp_pixel_private.cat_espolio where criatura like 'inf\_%';
  delete from rp_pixel_private.cat_criaturas where id like 'inf\_%';
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  src:=replace(replace(src,'(1040,12560),(112,12624),','(1040,12560),'),'(2032,12624,80,13392),(16,13392,1968,12624),','');
  execute src;
end $migration$;
