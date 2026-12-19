-- A loja (catálogo) passa a vender só o básico: equipamento até o nível 20, bolsas, poções e o Ferro Ritual.
-- Equipamento acima do nível 20 (armas, armaduras, anéis, colares, secundárias) só cai dos monstros, pela regra de saque
-- que já existe em premiar, ou passa de um jogador para outro no Mercado. Quem já tem os itens continua com eles.
-- Não altera contas, personagens nem itens de ninguém. Rodar de novo não muda nada.
update rp_pixel_private.cat_itens set loja=null
where loja='catalogo' and slot is not null and slot<>'bag' and nivel>20;
