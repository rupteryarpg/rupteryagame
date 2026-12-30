-- Épico mais raro nas hunts (pedido do dono, 29/12/2026): "da uma olhada nos drops epicos, eles estão caindo com mt facilidade nos mapas [...] eles
-- deveriam ser um pouco mais dificil de vim nos mapas".
-- O sorteio é 6% Épico, 2,5% Lendário e 0,5% Mítico; como a hunt para no Épico, ele levava as três partes: 9 de cada 100 peças. Agora quem manda é
-- `epicoHunt`, em cat_config 'saque' (saque.json): quantas de cada 100 peças de hunt são Épicas, de 0 a 9. O que sai dele cai como Raro, então o total de
-- peças não muda. Sem o número, vale o de antes. Só nas hunts (monstro comum e Elite, mapa normal ou PvP): dungeon, baú, chefe, Eco, ruptura, espólio,
-- jóia, selo, material e pet ficam iguais.
-- Mudar depois, só no banco (e em saque.json, para a wiki): update rp_pixel_private.cat_config set valor=valor||'{"epicoHunt":3}' where chave='saque';
-- 30/12/2026, dono: "quero que demore a montar os sets epicos bons  coloca um a cada 3000 por enquanto". Monstro comum solta peça em 8% dos abates, então
-- 1 a cada 3.000 abates é 0.4167 de cada 100 peças. Antes, no ar em 29/12, era 4.5 (1 a cada 278).
-- Não mexe em conta, herói nem item. Entra por último, e de novo se um script recriar `premiar` ou o cat_config 'saque'. Rodar de novo não muda nada, nem o
-- número já calibrado. Se o trecho não bater, nada é aplicado. Volta: desfazer-epico-mais-raro.sql.
update rp_pixel_private.cat_config set valor='{"epicoHunt":0.4167}'::jsonb||valor where chave='saque';
do $migration$
declare src text;
  a constant text:='      select t.id into achado from rp_pixel_private.cat_itens t
        where t.kit and t.base=t.id and t.fonte is null';
  b constant text:='      -- epico-mais-raro.sql: na hunt, `epicoHunt` de cada 100 peças são Épicas; o resto da parte dele cai como Raro.
      if modo=''caca'' and not m.chefe and (area<=20 or area>=33) and sorte<.09
        and sorte>=coalesce((select (s.valor->>''epicoHunt'')::numeric/100 from rp_pixel_private.cat_config s where s.chave=''saque''),.09) then sorte:=.09; end if;
';
begin
  src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
  if position('epico-mais-raro.sql' in src)>0 then return; end if;
  if array_length(string_to_array(src,a),1) is distinct from 2 then raise exception 'epico-mais-raro: o sorteio de premiar mudou'; end if;
  execute replace(src,a,b||a);
end $migration$;
