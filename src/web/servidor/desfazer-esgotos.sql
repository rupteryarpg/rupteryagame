-- Desfaz esgotos.sql: tira as 36 vagas e a área 14 e volta world_command e olimpo_safe ao que eram.
-- Antes, volte o jogo publicado para uma versão sem os Esgotos: quem estiver no andar 14 deixa de ser aceito pelo servidor
-- (posição recusada) até voltar para a cidade.
do $migration$
declare src text; antes text;
begin
 delete from rp_pixel_private.world_shares where spawn between 13400 and 13435;
 delete from rp_pixel_private.olimpo_shares where spawn between 13400 and 13435;
 delete from rp_pixel_private.olimpo_spawns where i between 13400 and 13435;
 delete from rp_pixel_private.cat_areas where id=14 and chave='esgotos';
 src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
 if position('(1040,29232)' in src)>0 then
  antes:=src;src:=replace(replace(replace(src,'yy>=0 and yy<30208 and mod(','yy>=0 and yy<26112 and mod('),'(1040,25360),(1040,29232),','(1040,25360),'),'(1040,23248,1136,19632),(1040,29200,656,880),','(1040,23248,1136,19632),');
  if src=antes then raise exception 'desfazer esgotos: world_command mudou'; end if;
  execute src;
 end if;
 select pg_get_constraintdef(oid) into src from pg_constraint where conrelid='rp_pixel_private.players'::regclass and conname='players_y_check';
 if position('30208' in src)>0 then
  alter table rp_pixel_private.players drop constraint players_y_check;
  execute 'alter table rp_pixel_private.players add constraint players_y_check '||replace(src,'30208','26112');
 end if;
 src:=pg_get_functiondef('rp_pixel_private.olimpo_safe(double precision,double precision)'::regprocedure);
 if position('(32,913)' in src)>0 then execute replace(src,'(32,792),(32,913),','(32,792),'); end if;
end $migration$;
