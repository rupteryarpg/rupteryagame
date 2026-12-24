-- Volta de monstros-repetidos.sql: rp_jogo como em luta-junta.sql. O jogo novo continua funcionando, só volta a receber a lista toda.
begin;
create or replace function public.rp_jogo(op text, payload jsonb default '{}'::jsonb)
 returns jsonb
 language plpgsql
 set search_path to ''
as $function$
declare texto text; codigo text;
begin
  perform rp_pixel_private.contar_pedido('jogo');
  begin
    if op='luta' then return rp_pixel_private.luta_so(payload); end if;
    if op='sync' or (op='sala' and payload->>'op'='fight') then
      return rp_pixel_private.luta_troca(payload,rp_pixel_private.jogo_command(op,payload-array['lances','ouvi','vp']::text[]));
    end if;
    return rp_pixel_private.jogo_command(op,payload);
  exception when others then get stacked diagnostics texto=message_text,codigo=returned_sqlstate;
  end;
  perform set_config('response.status','400',true);
  return jsonb_build_object('code',codigo,'message',texto);
end $function$;
commit;
