-- Volta de epico-mais-raro.sql: na hunt, o Épico leva de novo a parte do Lendário e do Mítico (9 de cada 100 peças). Ninguém perde nada. Rodar de novo não
-- muda nada. Só deixar como era, sem mexer na função: update rp_pixel_private.cat_config set valor=valor||'{"epicoHunt":9}' where chave='saque';
do $migration$
declare src text;
  b constant text:='      -- epico-mais-raro.sql: na hunt, `epicoHunt` de cada 100 peças são Épicas; o resto da parte dele cai como Raro.
      if modo=''caca'' and not m.chefe and (area<=20 or area>=33) and sorte<.09
        and sorte>=coalesce((select (s.valor->>''epicoHunt'')::numeric/100 from rp_pixel_private.cat_config s where s.chave=''saque''),.09) then sorte:=.09; end if;
';
begin
  src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
  if position('epico-mais-raro.sql' in src)>0 then
    if array_length(string_to_array(src,b),1) is distinct from 2 then raise exception 'desfazer epico-mais-raro: o trecho mudou'; end if;
    execute replace(src,b,'');
  end if;
end $migration$;
update rp_pixel_private.cat_config set valor=valor-'epicoHunt' where chave='saque';
