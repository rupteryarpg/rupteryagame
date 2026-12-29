-- Poções durante a caçada. Aplicar depois de vitrine.sql. Volta em desfazer-recompra-vip.sql.
-- O pedido traz apenas o herói e a poção. No mesmo bloqueio da conta, conferimos o estoque
-- e encaminhamos a quantidade exata para a compra normal do Alquimista, com o preço e o
-- limite de espaço dele. Nenhum item ou ouro é gravado se a compra for recusada.
do $mig$
declare
  src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  entrada text:=$a$  if erro is not null then null;
  elsif op='equipar' then$a$;
  vip text:=$a$jsonb_build_object('vip',rp_pixel_private.vip_ver(me)); end if; -- vip.sql$a$;
begin
  if position('-- inicio recompra-vip' in src)>0 then return; end if;
  if to_regprocedure('rp_pixel_private.vip_da(uuid,text)') is null or
    array_length(string_to_array(src,entrada),1)<>2 or array_length(string_to_array(src,vip),1)<>2
    or position('comprar_pocao' in substr(src,1,position(entrada in src)))=0
    then raise exception 'recompra-vip: confira as migrações da Loja e do Alquimista'; end if;
  update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{vip}',(valor->'vip')||'["recompra"]'::jsonb)
    where chave='loja' and not (valor->'vip' ? 'recompra');
  src:=replace(src,vip,$a$jsonb_build_object('vip',rp_pixel_private.vip_ver(me),'recompra',coalesce((select l.valor->'vip' ? 'recompra' from rp_pixel_private.cat_config l where l.chave='loja'),false)); end if; -- vip.sql$a$);
  src:=replace(src,entrada,$a$  -- inicio recompra-vip
  if erro is null and op='repor_vip' then
    k:=payload->>'item';
    if not rp_pixel_private.vip_da(me,'recompra') then erro:='sem_vip';
    elsif payload->>'class_id' is distinct from ch then erro:='mudou';
    elsif a.user_id is null or a.y is null or a.y<1536 then erro:='fora_da_caca';
    elsif coalesce((st->>'vivo_em')::numeric,0)<(st->'morte'->>'em')::numeric then erro:='morto';
    elsif k is null or k not in('pocoes','pocao-de-vida-media','pocao-de-vida-grande',
      'pocao-de-mana','pocao-de-mana-media','pocao-de-mana-grande') then erro:='item_invalido';
    else
      if k='pocoes' then n:=(c->>'pots')::int;
      else select count(*) into n from jsonb_array_elements(b->'bolsa') e where e.value->>0=k; end if;
      if n<>0 then erro:='estoque_suficiente';
      else
        payload:=jsonb_build_object('item',k,'quantas',100);
        op:=case when k='pocoes' then 'comprar_pocao' else 'comprar' end;
      end if;
    end if;
  end if;
  -- fim recompra-vip
$a$||entrada);
  execute src;
end $mig$;
