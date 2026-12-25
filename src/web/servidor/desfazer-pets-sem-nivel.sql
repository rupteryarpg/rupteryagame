-- Volta de pets-sem-nivel.sql: nível 20 para os pets que caem e 10 para os três da missão. Quem já adotou continua com o pet; ele só volta a contar no nível.
update rp_pixel_private.cat_config set valor=jsonb_set(jsonb_set(jsonb_set(jsonb_set(valor,'{nivel}','20'),'{pets,lebre,nivel}','10'),'{pets,mariposa,nivel}','10'),'{pets,camaleao,nivel}','10') where chave='pets';
update rp_pixel_private.cat_itens set nivel=case when id in('pet-lebre','pet-mariposa','pet-camaleao') then 10 else 20 end where id like 'pet-%';
