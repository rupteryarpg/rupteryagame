-- Volta de eco-nivel.sql: os Ecos voltam a pedir o nível 150. Quem os ligou abaixo do 150 fica com a escolha guardada, sem efeito.
-- Roda antes de qualquer outra volta que mexa em jogo_command. Junto com o site anterior.
do $migration$
declare src text; v text[];
begin
  update rp_pixel_private.cat_config set valor=valor#-'{eco,nivel}' where chave='salas';
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('eco-nivel.sql' in src)=0 then return; end if;
  foreach v slice 1 in array array[
    [$b$    -- 4. Eco pessoal: 1% por minuto de combate (até 1,5% em risco), do nível de cat_config 'salas' → eco.nivel em diante (eco-nivel.sql).$b$,
     $a$    -- 4. Eco pessoal: 1% por minuto de combate (até 1,5% em risco), do nível 150 em diante.$a$],
    [$b$((c->>'level')::int>400 or (coalesce((c->'ecos'->>'on')::boolean,false) and (c->>'level')::int>=coalesce((select (s.valor->'eco'->>'nivel')::int from rp_pixel_private.cat_config s where s.chave='salas'),50)))$b$,
     $a$((c->>'level')::int>400 or ((c->>'level')::int>=150 and coalesce((c->'ecos'->>'on')::boolean,false)))$a$],
    [$b$    if (c->>'level')::int not between coalesce((select (s.valor->'eco'->>'nivel')::int from rp_pixel_private.cat_config s where s.chave='salas'),50) and 400 then erro:='nivel_baixo'; else$b$,
     $a$    if (c->>'level')::int not between 150 and 400 then erro:='nivel_baixo'; else$a$]] loop
    if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'desfazer eco-nivel: trecho mudou: %',left(v[1],70); end if;
    src:=replace(src,v[1],v[2]);
  end loop;
  execute src;
end $migration$;
