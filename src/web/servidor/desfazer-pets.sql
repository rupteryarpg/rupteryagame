-- Desfaz pets.sql: volta jogo_command, premiar, forca, dungeon_bau e fazer_ficha guardadas em copia_pets antes da migração.
-- Se outra migração mudou essas funções depois, não rode: a volta apagaria a mudança dela.
-- encantos.sql (24/12/2026) mudou: rode desfazer-encantos.sql antes. ouro-da-conta.sql e depot.sql também: aplique os dois de novo depois.
-- Fica como está: os itens pet-* em cat_itens (quem já tem continua com eles na mochila), a tabela 'pets' em cat_config e c.pets nos
-- personagens (as funções antigas não leem esse campo; aplicar pets.sql de novo devolve a coleção). Volte junto o deploy anterior.
do $desfazer$
declare r record;
begin
 if not exists(select from rp_pixel_private.copia_pets) then raise exception 'desfazer-pets: sem cópia'; end if;
 drop function if exists rp_pixel_private.fazer_ficha(uuid,text,jsonb);
 for r in select * from rp_pixel_private.copia_pets loop execute r.def; end loop;
 revoke all on function rp_pixel_private.fazer_ficha(uuid,text,jsonb) from public,anon,authenticated;
 drop function if exists rp_pixel_private.ficha_v2(uuid,text,jsonb);
 drop function if exists rp_pixel_private.pet_ficha(jsonb,jsonb);
 drop function if exists rp_pixel_private.pet_sorteio(text,numeric);
 delete from rp_pixel_private.copia_pets;
end $desfazer$;
