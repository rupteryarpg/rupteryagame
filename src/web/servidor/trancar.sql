-- Fecha as entradas antigas, que aceitavam nível, ouro, itens e dano prontos do navegador.
-- Rode só depois de publicar o jogo que usa rp_jogo. Quem estiver com a página antiga aberta vê o aviso para recarregar.
begin;
do $$
declare f text; alvo regprocedure;
begin
  -- Por dentro, rp_jogo continua usando estas funções. Só o acesso direto acaba.
  foreach f in array array['rp_pixel_private.world_command(text,jsonb)','rp_pixel_private.stellar_command(text,jsonb)','rp_pixel_private.boss_room_command(text,jsonb)',
    -- Versões anteriores do jogo. `command` gravava um personagem inteiro que depois era importado numa conta nova.
    'rp_pixel_private.command(text,jsonb)','rp_alpha_private.command(text,jsonb)','rp_alpha_private.armory(jsonb)',
    'public.rp_pixel_preview(text,jsonb)','public.rp_pixel_alpha(text,jsonb)','public.rp_pixel_gear(jsonb)'] loop
    alvo:=to_regprocedure(f);
    if alvo is not null then execute format('revoke all on function %s from public,anon,authenticated',alvo); end if;
  end loop;
end $$;
create or replace function public.rp_world(op text,payload jsonb default '{}') returns jsonb language plpgsql set search_path to '' as $$ begin raise exception 'O jogo foi atualizado. Recarregue a página.'; end $$;
create or replace function public.rp_stellar(op text,payload jsonb) returns jsonb language plpgsql set search_path to '' as $$ begin raise exception 'O jogo foi atualizado. Recarregue a página.'; end $$;
create or replace function public.rp_boss_room(op text,payload jsonb) returns jsonb language plpgsql set search_path to '' as $$ begin raise exception 'O jogo foi atualizado. Recarregue a página.'; end $$;
commit;
