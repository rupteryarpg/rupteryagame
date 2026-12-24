-- Volta de casa-do-jogador.sql: tira a porta, os gatilhos e as funções. A tabela `casas` fica guardada (móvel e troféu são do jogador);
-- para apagar também, rode à parte: drop table rp_pixel_private.casas;
begin;
do $migration$
declare src text:=pg_get_functiondef('public.rp_jogo(text,jsonb)'::regprocedure);
begin
  src:=replace(src,$b$
    if op='casa' then return rp_pixel_private.casa_command(payload); end if;$b$,'');
  if position('casa_command' in src)>0 then raise exception 'desfazer casa: rp_jogo mudou'; end if;
  execute src;
end $migration$;
drop trigger if exists casa_descanso on rp_pixel_private.world_accounts;
drop trigger if exists casa_trofeu on rp_pixel_private.boss_wins;
drop function if exists rp_pixel_private.casa_command(jsonb),rp_pixel_private.casa_ver(uuid),rp_pixel_private.casa_pagar(jsonb,jsonb),rp_pixel_private.casa_xp_total(int,bigint),
  rp_pixel_private.casa_descanso(),rp_pixel_private.casa_trofeu();
delete from rp_pixel_private.cat_config where chave='casa';
commit;
