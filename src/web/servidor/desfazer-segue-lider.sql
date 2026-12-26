-- Volta de segue-lider.sql: a party para de seguir o líder. O site novo com o banco assim continua funcionando, só não segue.
do $migration$
declare src text;
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  src:=replace(src,E'  if op=''seguir'' then return rp_pixel_private.seguir_lider(me,ch,(c->>''level'')::int); end if; -- segue-lider.sql\n','');
  src:=replace(src,E'  if op=''seguir'' then perform pg_advisory_xact_lock(89263452); end if; -- segue-lider.sql\n','');
  execute src;
  src:=pg_get_functiondef('public.rp_pixel_party(text,jsonb)'::regprocedure);
  execute replace(src,'return rp_pixel_private.party_command(op,payload)||rp_pixel_private.party_lugar(); -- segue-lider.sql','return rp_pixel_private.party_command(op,payload);');
end $migration$;
drop function if exists rp_pixel_private.party_lugar();
drop function if exists rp_pixel_private.seguir_lider(uuid,text,int);
drop function if exists rp_pixel_private.lugar_de(uuid,timestamptz);
