-- Correção da Ruptura Ativa já no ar (25/12/2026): só o trecho [vaga] de rupturas.sql. Não mexe em conta, personagem nem item.
-- Rodar de novo não muda nada. Volta: drop trigger ruptura_vaga on rp_pixel_private.dungeons; drop function rp_pixel_private.ruptura_vaga();
-- [vaga]
-- Os 12 andares reservados servem à ruptura, às dungeons e às quests. Quando outra corrida ocupa um andar que foi de uma ruptura, o `evento`
-- antigo sai: sem isto a dungeon nasceria na horda em que a ruptura parou.
create or replace function rp_pixel_private.ruptura_vaga() returns trigger language plpgsql set search_path='' as $$
begin
  if new.mapa is distinct from (select (c.valor->>'mapa')::int from rp_pixel_private.cat_config c where c.chave='rupturas') then new.evento:=null; end if;
  return new;
end $$;
revoke all on function rp_pixel_private.ruptura_vaga() from public,anon,authenticated;
drop trigger if exists ruptura_vaga on rp_pixel_private.dungeons;
create trigger ruptura_vaga before insert or update on rp_pixel_private.dungeons for each row when (new.evento is not null) execute function rp_pixel_private.ruptura_vaga();
-- [/vaga]

