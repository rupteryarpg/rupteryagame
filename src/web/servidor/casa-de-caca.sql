-- Casa de Caça compra o espólio: operação nova `vender_espolio`, que vende de uma vez tudo o que não se veste, não é consumível nem Ferro Ritual.
-- Só vale na vila, como as outras vendas. Se a função não tiver os trechos esperados, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('vender_espolio' in src)=0 then
  antes:=src;src:=replace(src,$a$and op in('vender','comprar','comprar_pocao','forjar') and not na_vila$a$,$b$and op in('vender','vender_espolio','comprar','comprar_pocao','forjar') and not na_vila$b$);
  if src=antes then raise exception 'casa de caça: lista da vila mudou'; end if;
  antes:=src;src:=replace(src,$a$  elsif op='usar' then
    if i.grupo is distinct from 'Consumíveis'$a$,$b$  elsif op='vender_espolio' then
    -- Casa de Caça: compra de uma vez todo o espólio da mochila (o que não se veste, não é consumível nem Ferro Ritual).
    select coalesce(sum(t.venda),0),count(*) into golpe,n from jsonb_array_elements(b->'bolsa') e join rp_pixel_private.cat_itens t on t.id=e.value->>0
      where t.slot is null and t.grupo is distinct from 'Consumíveis' and t.id<>'ferro-ritual';
    if n=0 then erro:='sem_espolio'; else
      b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(e.value order by e.o),'[]') from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)
        where not exists(select from rp_pixel_private.cat_itens t where t.id=e.value->>0 and t.slot is null and t.grupo is distinct from 'Consumíveis' and t.id<>'ferro-ritual')));
      c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+golpe));detalhe:=jsonb_build_object('itens',n,'ganho',golpe);
    end if;
  elsif op='usar' then
    if i.grupo is distinct from 'Consumíveis'$b$);
  if src=antes then raise exception 'casa de caça: trecho de venda mudou'; end if;
  execute src;
 end if;
end $migration$;
