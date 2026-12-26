-- Volta de dev-nivel-livre.sql: dev_nivel aceita só 1, 10, 50, 100, 150 e 200.
do $migration$
begin
  execute replace(pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure),'grau is null or grau not between 1 and 200 then','grau is null or grau not in(1,10,50,100,150,200) then');
end $migration$;
