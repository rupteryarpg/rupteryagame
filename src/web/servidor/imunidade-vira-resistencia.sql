-- Cais (golpe físico) e Fundição (magia): a imunidade de grupo vira resistência, 60% do golpe passa. NÃO USAR: o dono decidiu em 27/12/2026 que imune é imune ("ONDE TEM IMUNIDADE É IMUNE E ACABOU").
-- Gerado por servidor/gerar-ajuste.cjs. Roda depois de ajuste-sets-e-hunts.sql. O jogo pega ao entrar de novo.
-- Volta (imunes outra vez):
--   update rp_pixel_private.cat_criaturas set resist=resist||'{"slash":100,"pierce":100,"blunt":100,"physical":100}' where id in('cs_cao','cs_viuva','cs_guarda');
--   update rp_pixel_private.cat_criaturas set resist=resist||'{"magic":100,"fire":100,"ice":100,"holy":100,"dark":100,"nature":100,"poison":100}' where id in('fs_mastim','fs_besteiro','fs_golem');
--   update rp_pixel_private.cat_config set valor=valor||'{"imunidade":100}' where chave='calibragem';
begin;
update rp_pixel_private.cat_criaturas set resist=resist||'{"slash":40,"pierce":40,"blunt":40,"physical":40}' where id in('cs_cao','cs_viuva','cs_guarda');
update rp_pixel_private.cat_criaturas set resist=resist||'{"magic":40,"fire":40,"ice":40,"holy":40,"dark":40,"nature":40,"poison":40}' where id in('fs_mastim','fs_besteiro','fs_golem');
update rp_pixel_private.cat_config set valor=valor||'{"imunidade":40}' where chave='calibragem';
commit;
