-- Volta furacao-de-fogo.sql: o E do Pyromancer torna a causar até 0,9 por alvo.
update rp_pixel_private.cat_habilidades set por_alvo=0.9 where heroi='pyro' and tecla='e';
