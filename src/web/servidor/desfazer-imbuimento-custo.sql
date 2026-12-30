-- Volta o preço do imbuimento a 20 de Poeira e 100 + 30 × nível da peça em ouro (30/12/2026). Desfaz imbuimento-custo.sql.
-- Quem já pagou o preço novo fica com o imbuimento e com o tempo dele; a Poeira e o ouro gastos não voltam.
update rp_pixel_private.cat_config set valor=valor||'{"poeira":20,"ouro":100,"ouroNivel":30}'::jsonb where chave='imbuimento';
