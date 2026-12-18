-- As capas saíram do jogo: deixam de ser vendidas no catálogo e de cair dos monstros (nenhuma classe as usa).
-- Nada é apagado: quem já tem uma capa continua com ela e pode vender. Rodar de novo não muda nada.
update rp_pixel_private.cat_itens set classes='{}',loja=null where base in('capa-escarlate','manto-do-batedor','capa-do-norte','veu-do-oraculo','capa-da-alvorada','plumas-da-noite');
