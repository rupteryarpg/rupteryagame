-- Ecos das hunts a partir do nível 50 (pedido do dono, 29/12/2026): "ecos da hunts eles devem ser liberados no level 50 e nao no 150, até o 150 o pessoal já
-- vai ter o item verdadeiro".
-- O nível é um número só: `eco.nivel` em cat_config 'salas', a mesma cópia de salas.json. jogo_command o lê nos dois lugares em que o 150 estava escrito: no
-- sorteio do Eco e no botão que liga e desliga. Abaixo dele não nasce Eco, e o botão recusa. A força, as chances e as peças do Eco não mudam, nem as contas.
-- Entra por último. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada nem desfaz um nível trocado depois. Volta: desfazer-eco-nivel.sql.
do $migration$
declare src text; v text[];
begin
  update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{eco,nivel}','50') where chave='salas' and jsonb_typeof(valor->'eco')='object' and not valor->'eco' ? 'nivel';
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('eco-nivel.sql' in src)>0 then return; end if;
  foreach v slice 1 in array array[
    [$a$    -- 4. Eco pessoal: 1% por minuto de combate (até 1,5% em risco), do nível 150 em diante.$a$,
     $b$    -- 4. Eco pessoal: 1% por minuto de combate (até 1,5% em risco), do nível de cat_config 'salas' → eco.nivel em diante (eco-nivel.sql).$b$],
    [$a$((c->>'level')::int>400 or ((c->>'level')::int>=150 and coalesce((c->'ecos'->>'on')::boolean,false)))$a$,
     $b$((c->>'level')::int>400 or (coalesce((c->'ecos'->>'on')::boolean,false) and (c->>'level')::int>=coalesce((select (s.valor->'eco'->>'nivel')::int from rp_pixel_private.cat_config s where s.chave='salas'),50)))$b$],
    [$a$    if (c->>'level')::int not between 150 and 400 then erro:='nivel_baixo'; else$a$,
     $b$    if (c->>'level')::int not between coalesce((select (s.valor->'eco'->>'nivel')::int from rp_pixel_private.cat_config s where s.chave='salas'),50) and 400 then erro:='nivel_baixo'; else$b$]] loop
    if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'eco-nivel: trecho mudou: %',left(v[1],70); end if;
    src:=replace(src,v[1],v[2]);
  end loop;
  execute src;
end $migration$;
