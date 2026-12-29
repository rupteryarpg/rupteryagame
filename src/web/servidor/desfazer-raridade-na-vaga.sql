-- Volta de raridade-na-vaga.sql: a função como estava até 29/12/2026, com o defeito.
create or replace function rp_pixel_private.dungeon_raridade_nova() returns trigger language plpgsql set search_path='' as $$
begin
  new.raridade:=case when new.mapa<100 and new.evento is null then rp_pixel_private.dungeon_sorteio(new.mapa,new.janela) end;
  return new;
end $$;
