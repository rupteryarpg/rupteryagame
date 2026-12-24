-- Bolsas na loja (pedido do dono, 24/12/2026): o Ferreiro vende só até a azul (Raro). A Bolsa Carmesim (Épico) e a Bolsa da Cripta (Lendário)
-- saem da loja e continuam caindo de monstro e de chefe (o baú da dungeon não dá bolsa). Quem já tem uma fica com ela: nenhuma conta é alterada.
-- Rodar de novo não muda nada. Volta: desfazer-bolsas-loja.sql. A mesma regra está em gerar-catalogo.cjs e em fontes.js → vende.
update rp_pixel_private.cat_itens set loja=null where slot='bag' and raridade>2 and loja='catalogo';
