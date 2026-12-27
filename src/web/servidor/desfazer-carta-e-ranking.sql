-- Volta de carta-e-ranking.sql: o ranking mede na hora, como antes, e a carta sai. Nenhuma conta muda. O jogo sem a carta continua funcionando;
-- com o site novo no ar, o ranking abre e só o clique no nome deixa de responder.
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.guilda_command(text,jsonb)'::regprocedure);
  if position('carta_do_heroi' in src)=0 then return; end if;
  antes:=src;
  src:=replace(src,$b$'inspecionar','ranking','carta') then raise exception 'invalid_operation'; end if;
  if op='carta' then return rp_pixel_private.carta_do_heroi(me,payload); end if;
  if op='ranking' and coalesce(payload->>'tipo','nivel') in('nivel','poder') then return rp_pixel_private.ranking_lista(me,payload); end if;$b$,$a$'inspecionar','ranking') then raise exception 'invalid_operation'; end if;$a$);
  if src=antes then raise exception 'desfazer carta-e-ranking: guilda_command mudou'; end if;
  execute src;
end $migration$;
drop function if exists rp_pixel_private.carta_do_heroi(uuid,jsonb);
drop function if exists rp_pixel_private.ranking_lista(uuid,jsonb);
drop function if exists rp_pixel_private.ranking_posicao(rp_pixel_private.ranking_herois,text,text,boolean);
drop function if exists rp_pixel_private.ranking_atualizar(boolean);
drop function if exists rp_pixel_private.ranking_medir(uuid,timestamptz,boolean);
drop table if exists rp_pixel_private.ranking_vez;
drop table if exists rp_pixel_private.ranking_herois;
