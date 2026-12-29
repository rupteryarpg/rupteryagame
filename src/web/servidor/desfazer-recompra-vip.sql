-- Retira apenas a recompra. Mantém as compras já feitas e as demais vantagens da conta.
do $mig$
declare
  src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  de int:=position('  -- inicio recompra-vip' in src);
  fim text:=E'  -- fim recompra-vip\n';
  ate int:=position(fim in src);
  campo text:=$a$,'recompra',coalesce((select l.valor->'vip' ? 'recompra' from rp_pixel_private.cat_config l where l.chave='loja'),false)$a$;
begin
  if de=0 then return; end if;
  if ate<=de or position(campo in src)=0 then raise exception 'recompra-vip: o trecho mudou'; end if;
  execute replace(substr(src,1,de-1)||substr(src,ate+length(fim)),campo,'');
  update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{vip}',(valor->'vip')-'recompra') where chave='loja';
end $mig$;
