-- Ecos das hunts a partir do nível 50 (pedido do dono, 29/12/2026): "ecos da hunts eles devem ser liberados no level 50 e nao no 150, até o 150 o pessoal já
-- vai ter o item verdadeiro"; e, sobre a força e as peças, "eu quero que vc veja as melhores opções e coloque".
--  1. Nível: `eco.nivel` em cat_config 'salas', a mesma cópia de salas.json. jogo_command o lê no sorteio do Eco e no botão que liga e desliga.
--  2. Força: no nível em que abre, o Eco tem a parte `eco.comeca` da vida e do dano, que sobe em linha até a de sempre no nível `eco.cheio`. Dali em diante nada
--     muda. A vida é conta daqui (eco_forca); o dano no herói é conta do jogo de cada um, com os mesmos números (ecos.js).
--  3. Peças Eco e espólios do Eco: pedem o nível 50 (era 68). Os atributos são os mesmos, e nenhuma peça de conta alguma é trocada.
-- As chances, o ouro e o XP do Eco não mudam. Um Eco que já esteja na luta termina com a vida com que nasceu.
-- Entra por último, e de novo se classes-itens.sql rodar outra vez (traz o 68 escrito). Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada nem desfaz um número trocado depois. Volta: desfazer-eco-nivel.sql.
create or replace function rp_pixel_private.eco_forca(n int) returns numeric language sql stable set search_path to '' as $$
  select coalesce((select least(1,greatest(e.p,e.p+(1-e.p)*(n-e.de)/greatest(1,e.ate-e.de))) from
    (select (s.valor->'eco'->>'comeca')::numeric p,(s.valor->'eco'->>'nivel')::numeric de,(s.valor->'eco'->>'cheio')::numeric ate from rp_pixel_private.cat_config s where s.chave='salas') e),1)
$$;
revoke all on function rp_pixel_private.eco_forca(int) from public,anon,authenticated;

do $migration$
declare src text; v text[];
begin
  update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{eco}','{"nivel":50,"comeca":0.5,"cheio":150}'::jsonb||(valor->'eco')) where chave='salas' and jsonb_typeof(valor->'eco')='object';
  update rp_pixel_private.cat_itens set nivel=50 where eco and nivel=68;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('eco-nivel.sql' in src)>0 then return; end if;
  foreach v slice 1 in array array[
    [$a$    -- 4. Eco pessoal: 1% por minuto de combate (até 1,5% em risco), do nível 150 em diante.$a$,
     $b$    -- 4. Eco pessoal: 1% por minuto de combate (até 1,5% em risco), do nível de cat_config 'salas' → eco.nivel em diante (eco-nivel.sql).$b$],
    [$a$((c->>'level')::int>400 or ((c->>'level')::int>=150 and coalesce((c->'ecos'->>'on')::boolean,false)))$a$,
     $b$((c->>'level')::int>400 or (coalesce((c->'ecos'->>'on')::boolean,false) and (c->>'level')::int>=coalesce((select (s.valor->'eco'->>'nivel')::int from rp_pixel_private.cat_config s where s.chave='salas'),50)))$b$],
    [$a$total:=round((42*n+m.unidades*.6)*coalesce((select (s.valor->'eco'->>'vida')::numeric from rp_pixel_private.cat_config s where s.chave='salas'),1));$a$,
     $b$total:=round((42*n+m.unidades*.6)*coalesce((select (s.valor->'eco'->>'vida')::numeric from rp_pixel_private.cat_config s where s.chave='salas'),1)*rp_pixel_private.eco_forca(n));$b$],
    [$a$    if (c->>'level')::int not between 150 and 400 then erro:='nivel_baixo'; else$a$,
     $b$    if (c->>'level')::int not between coalesce((select (s.valor->'eco'->>'nivel')::int from rp_pixel_private.cat_config s where s.chave='salas'),50) and 400 then erro:='nivel_baixo'; else$b$]] loop
    if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'eco-nivel: trecho mudou: %',left(v[1],70); end if;
    src:=replace(src,v[1],v[2]);
  end loop;
  execute src;
end $migration$;
