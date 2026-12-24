-- Volta de vigia.sql: tira os gatilhos, as anotações e as duas colunas. O jogo fica como antes.
begin;
drop trigger if exists vigia_caca on rp_pixel_private.combate;
drop trigger if exists vigia_sala on rp_pixel_private.boss_members;
drop trigger if exists vigia_vitoria on rp_pixel_private.boss_wins;
drop function if exists rp_pixel_private.vigia_caca(),rp_pixel_private.vigia_sala(),rp_pixel_private.vigia_vitoria(),rp_pixel_private.vigia_resumo(int);
alter table rp_pixel_private.boss_members drop column if exists menor,drop column if exists caiu;
drop table if exists rp_pixel_private.vigia;
update rp_pixel_private.combate set estado=estado-'vigia' where estado ? 'vigia';
commit;
