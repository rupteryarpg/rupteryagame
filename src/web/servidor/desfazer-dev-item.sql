-- Desativa a criação sem remover itens já entregues ou mudar as contas.
do $migration$
declare
  src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  inicio int:=strpos(src,$a$  elsif op='dev_item' then$a$);
  fim int:=strpos(src,$a$  elsif op='dev_nivel' then$a$);
begin
  if inicio=0 then return; end if;
  if fim<=inicio or strpos(substr(src,inicio+1,fim-inicio-1),E'\n  elsif op')>0
     or strpos(substr(src,inicio,fim-inicio),'for unidade_dev in 1..n loop')=0 then
    raise exception 'O trecho de dev_item mudou. Confira antes de reverter.';
  end if;
  execute overlay(src placing '' from inicio for fim-inicio);
end $migration$;
