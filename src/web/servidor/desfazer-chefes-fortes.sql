-- Volta de chefes-fortes.sql: vida 5× e dano 1,25× nas salas de chefe. Não mexe em contas, itens nem prêmios.
do $migration$
begin
 update rp_pixel_private.cat_config set valor=valor||'{"vidaX":5,"danoX":1.25}'::jsonb where chave='salas';
end $migration$;
