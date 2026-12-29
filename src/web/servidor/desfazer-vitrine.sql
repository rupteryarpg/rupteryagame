-- Volta de vitrine.sql: sai a loja da conta. O VIP que cada um já resgatou continua até vencer (é de vip.sql), e a lista de resgates fica guardada;
-- para apagar, drop table rp_pixel_private.loja_resgates. Rodar antes de desfazer-vip.sql.
begin;
do $migration$
declare v text[]; src text; velho text:='coalesce(d.premium_ate>clock_timestamp(),false)'; novo text;
begin
  foreach v slice 1 in array array[['rp_pixel_private.deposito_mexe(uuid,text,text,jsonb,jsonb,jsonb,int)','deposito'],['rp_pixel_private.sobra_no_depot(text)','deposito'],
    ['rp_pixel_private.trancada_mexe(uuid,text,jsonb,jsonb,jsonb,int)','bolsa']] loop
    src:=pg_get_functiondef(v[1]::regprocedure); novo:='('||velho||' or rp_pixel_private.vip_da(me,'''||v[2]||'''))';
    if position('vip_da(' in src)=0 then continue; end if;
    if array_length(string_to_array(src,novo),1) is distinct from 2 then raise exception 'desfazer vitrine: trecho mudou em %',v[1]; end if;
    execute replace(src,novo,velho);
  end loop;
end $migration$;
drop function if exists public.rp_loja(text,jsonb);
drop function if exists rp_pixel_private.loja_command(text,jsonb);
drop function if exists rp_pixel_private.loja_ver(uuid);
drop function if exists rp_pixel_private.vip_da(uuid,text);
delete from rp_pixel_private.cat_config where chave='loja';
commit;
