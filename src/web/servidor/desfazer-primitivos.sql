-- Desfaz primitivos.sql: o T-Rex Rubro volta a não soltar as peças Primitivas nem o espólio dele. Quem já ganhou fica com o que ganhou: por isso as
-- peças continuam no catálogo (com chance 0), com os afixos e os encaixes. Volte junto o deploy anterior só se ninguém ganhou nada: a tela antiga
-- não conhece estas peças. O troféu que já está na parede de alguém continua lá, e ainda dá para tirar: casa_command fica como está.
update rp_pixel_private.cat_itens set chance=0 where fonte='d_rex' and slot is not null;
delete from rp_pixel_private.cat_espolio where criatura='d_rex' and item in ('dente-de-t-rex','couraca-de-t-rex','trofeu-do-t-rex');
