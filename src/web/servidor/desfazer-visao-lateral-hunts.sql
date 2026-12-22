-- Volta de visao-lateral-hunts.sql. Só depois de voltar o jogo para a versão anterior. Não mexe em contas, personagens nem itens.
do $migration$
begin
  delete from rp_pixel_private.olimpo_spawns where i between 15000 and 15399;
  execute replace(replace(pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure),'(112,12624),(112,22864),(112,24912),(112,4432),(112,8528),','(112,12624),'),'(2032,22864,80,23632),(16,23632,1968,22864),(2032,24912,80,25680),(16,25680,1968,24912),(2032,4432,80,5200),(16,5200,1968,4432),(2032,8528,80,9296),(16,9296,1968,8528),','');
end $migration$;
