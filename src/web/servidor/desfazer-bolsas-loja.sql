-- Volta de bolsas-loja.sql: a Bolsa Carmesim e a Bolsa da Cripta voltam para a loja do Ferreiro.
update rp_pixel_private.cat_itens set loja='catalogo' where id in('bolsa-carmesim','bolsa-da-cripta') and loja is null;
