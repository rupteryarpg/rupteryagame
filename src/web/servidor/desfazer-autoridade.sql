-- Volta ao modelo antigo, junto com a republicação da versão anterior do jogo na Vercel.
-- Os personagens ficam como estão: o formato salvo é o mesmo. Para recuperar o estado de antes da mudança, use rp_pixel_private.copia_antes_da_autoridade.
begin;
create or replace function public.rp_world(op text,payload jsonb default '{}') returns jsonb language sql set search_path to '' as $$ select rp_pixel_private.world_command(op,payload) $$;
create or replace function public.rp_stellar(op text,payload jsonb) returns jsonb language sql set search_path to '' as $$ select rp_pixel_private.stellar_command(op,payload) $$;
create or replace function public.rp_boss_room(op text,payload jsonb) returns jsonb language sql set search_path to '' as $$ select rp_pixel_private.boss_room_command(op,payload) $$;
grant execute on function rp_pixel_private.world_command(text,jsonb),rp_pixel_private.stellar_command(text,jsonb),rp_pixel_private.boss_room_command(text,jsonb) to authenticated;
revoke all on function public.rp_jogo(text,jsonb),rp_pixel_private.jogo_command(text,jsonb) from authenticated;
commit;
