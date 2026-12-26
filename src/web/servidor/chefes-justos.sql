-- Golpe comum dos chefes de sala mais fraco, habilidade ainda dura (pedido do dono, 26/12/2026: "se o cara tomar uma habilidade ele deve ficar mal das
-- pernas msm. mas os ataque basicos eles podem ser um pouco mais fracos"). Só leva para o banco a cópia de salas.json → forca. O dano no herói é conta
-- do jogo de cada um (salas.js e rpg-system.js): nada no servidor muda de comportamento, e vida, horários, mecânicas e prêmios ficam como estão.
-- Rodar de novo não muda nada. Rode depois de chefes-dificeis.sql e inferno-e-praga.sql, que gravam os números antigos. Volta: desfazer-chefes-justos.sql.
update rp_pixel_private.cat_config set valor=valor||'{"forca":{"golpe":4.2,"magia":4.6,"magiaDe":{"w_rainha":6.1},"espera":[1.8,1.1],"piso":9,"teto":[20,78],"ajuste":{"w_gryphon":1.15,"w_rider":1.35,"w_minotaur":1.1,"w_medusa":1.15,"w_dragon":1.05,"w_demon":1.18,"w_rainha":0.9},"grupo":0.78,"solo":{"nivel":200,"porNivel":1.1,"folga":8}}}'::jsonb where chave='salas';
