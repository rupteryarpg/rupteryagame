-- Arqueiro: o E virou Disparo de recuo e passa a causar dano (110% do ataque por alvo). Antes era só o salto, sem dano.
-- A Flecha caçadora (Q) e o Tiro em arco (R) não mudam nada no servidor: cada alvo continua limitado à força da habilidade usada.
update rp_pixel_private.cat_habilidades set por_alvo=1.1 where heroi='arch' and tecla='e';
-- O E virou Marca do caçador: mesma força (110%), recarga de 12 s (era 7).
update rp_pixel_private.cat_habilidades set recarga=12 where heroi='arch' and tecla='e';
