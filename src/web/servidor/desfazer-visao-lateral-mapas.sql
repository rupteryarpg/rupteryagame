-- Volta de visao-lateral-mapas.sql. Só depois de voltar o jogo para a versão anterior. Não mexe em contas, personagens nem itens.
-- Quem estiver num desses mapas é levado para casa pela própria versão anterior, que os tem fechados.
do $migration$
begin
  delete from rp_pixel_private.olimpo_spawns where i between 15400 and 16099 or i between 10036 and 10099;
  update rp_pixel_private.cat_areas set nivel=case id when 14 then 1 else 22 end where (id,chave) in ((14,'esgotos'),(19,'templo'));
  execute replace(replace(pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure),'(112,29008),(112,39120),(112,35152),(112,6480),(112,31056),(112,10576),(112,33104),',''),'(2032,29008,80,29776),(16,29776,1968,29008),(2032,39120,80,39632),(16,39632,1968,39120),(2032,39632,80,40144),(16,40144,1968,39632),(2032,35152,80,35920),(16,35920,1968,35152),(2032,6480,80,7248),(16,7248,1968,6480),(2032,31056,80,31824),(16,31824,1968,31056),(2032,10576,80,11344),(16,11344,1968,10576),(2032,33104,80,33872),(16,33872,1968,33104),(2032,13392,80,13008),(16,13008,1968,13392),','');
end $migration$;
