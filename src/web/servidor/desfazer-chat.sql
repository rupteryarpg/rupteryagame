-- Volta de chat.sql: tira a carona de rp_jogo, a entrada rp_chat e as tabelas do chat (as falas guardadas se perdem). Nenhuma conta, personagem ou item muda.
-- O site com o chat continua funcionando sem isto: a janela some. Para só esconder o chat, sem apagar nada, use o "ligado":false de chat.sql.
begin;
do $carona$
declare src text:=pg_get_functiondef('public.rp_jogo(text,jsonb)'::regprocedure); k int; pares text[][]:=array[
  [$a$,'pt']::text[]));
$a$,$b$,'pt','ch']::text[]));
      -- Chat de carona: as falas novas ou 1, quando não há nada. Um erro aqui não derruba o pedido (chat.sql).
      if jsonb_typeof(payload->'ch')='number' then
        begin r:=r||jsonb_build_object('ch',rp_pixel_private.chat_ler((payload->>'ch')::bigint));
        exception when others then null; end;
      end if;
$b$]];
begin
  if position('chat.sql' in src)>0 then
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][2],'')))<>length(pares[k][2]) then raise exception 'desfazer-chat: o trecho % de rp_jogo mudou',k; end if;
      src:=replace(src,pares[k][2],pares[k][1]);
    end loop;
    execute src;
  end if;
end $carona$;
drop function if exists public.rp_chat(text,jsonb);
drop function if exists rp_pixel_private.chat_command(text,jsonb);
drop function if exists rp_pixel_private.chat_ler(bigint);
drop function if exists rp_pixel_private.chat_limpo(text);
drop function if exists rp_pixel_private.chat_apagar_velhas();
drop table if exists rp_pixel_private.chat_silencios,rp_pixel_private.chat_falas,rp_pixel_private.chat_contas;
delete from rp_pixel_private.cat_config where chave='chat';
commit;
do $cron$ begin perform cron.unschedule(jobid) from cron.job where jobname='rupterya-chat-limpa'; exception when others then raise notice 'pg_cron indisponível: %',sqlerrm; end $cron$;
