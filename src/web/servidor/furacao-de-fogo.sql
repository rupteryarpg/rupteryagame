-- Furacão de fogo no lugar do Passo de brasas, no E do Pyromancer (pedido do dono, 25/12/2026: "gostaria de trocar pelo Furacão de fogo e remover
-- essa dash dele"). Só muda quanto essa habilidade pode causar por alvo: de 0,9 (3 × 30%) para 1,5 (5 × 30%). Custo (22) e recarga (7 s) são os mesmos.
-- É o que gerar-catalogo.cjs escreve a partir de habilidades.json. Rodar de novo não muda nada. Volta: desfazer-furacao-de-fogo.sql.
update rp_pixel_private.cat_habilidades set por_alvo=1.5 where heroi='pyro' and tecla='e' and custo=22 and recarga=7;
