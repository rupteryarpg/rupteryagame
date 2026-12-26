-- Volta de mais-um-dev.sql: tira a conta das duas listas. Tire também de dev-menu.js. Rodar de novo não muda nada.
do $migration$
declare f text;
begin
  foreach f in array array['rp_pixel_private.jogo_command(text,jsonb)','rp_pixel_private.conta_dev(uuid)'] loop
    execute replace(pg_get_functiondef(f::regprocedure),'''c02c0e46020acc0f1f3c5dfb1f4cdd56008a02407cabdd41401c4dd069a13779'',','');
  end loop;
end $migration$;
