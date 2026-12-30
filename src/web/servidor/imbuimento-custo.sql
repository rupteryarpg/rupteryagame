-- Após bigorna.sql. Preço único para criar, trocar ou renovar, independente do nível.
-- Preserva as opções, o aviso, a duração e os imbuimentos já pagos.
do $custo$
begin
 update rp_pixel_private.cat_config
 set valor=valor||'{"poeira":100,"ouro":5000,"ouroNivel":0}'::jsonb
 where chave='imbuimento' and jsonb_typeof(valor)='object' and valor ? 'escolhas' and valor ? 'duracao';
 if not found then raise exception 'Imbuimento ausente ou incompleto. Confira bigorna.sql.'; end if;
end $custo$;
