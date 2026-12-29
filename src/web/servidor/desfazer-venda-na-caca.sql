-- Volta de venda-na-caca.sql: o jogo volta a comprar só na cidade. O site novo continua funcionando: a venda da caçada é recusada e nada sai da mochila.
do $migration$
declare src text; v text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('venda-na-caca.sql' in src)>0 then
    foreach v slice 1 in array array[
      [$b$  elsif op in('vender_lote','vender_caca') then$b$,$a$  elsif op='vender_lote' then$a$],
      [$b$      elsif op='vender_caca' and rp_pixel_private.fica_na_caca(me,ch,c,b->'bolsa',ids) then erro:='fica'; -- venda-na-caca.sql
$b$,''],
      [$b$  if erro is null and op='vender_caca' and (a.user_id is null or a.y<1536) then erro:='fora_da_caca'; end if;
$b$,''],
      [$b$  if op in('vender','descartar','vender_lote','vender_caca') then
    recusas:=case when op in('vender_lote','vender_caca') then$b$,$a$  if op in('vender','descartar','vender_lote') then
    recusas:=case when op='vender_lote' then$a$]] loop
      if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'desfazer venda-na-caca: trecho mudou: %',left(v[1],70); end if;
      src:=replace(src,v[1],v[2]);
    end loop;
    execute src;
  end if;
end $migration$;
drop function if exists rp_pixel_private.fica_na_caca(uuid,text,jsonb,jsonb,int[]);
