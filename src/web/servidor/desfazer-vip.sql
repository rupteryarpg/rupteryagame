-- Volta de vip.sql: sai a marca de VIP. A tabela `vip` fica guardada, para ninguém perder o tempo que tiver; para apagar, drop table rp_pixel_private.vip.
do $migration$
declare src text; v text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('vip.sql' in src)>0 then
    foreach v slice 1 in array array[
      [$b$    if payload->>'stellar'='true' then res:=res||jsonb_build_object('vip',rp_pixel_private.vip_ver(me)); end if; -- vip.sql
$b$,''],
      [$b$  elsif op='dev_vip' then -- vip.sql
    if not rp_pixel_private.conta_dev(me) then erro:='sem_permissao';
    elsif jsonb_typeof(payload->'ligar') is distinct from 'boolean' then erro:='mudou';
    else
      if (payload->>'ligar')::boolean then if not rp_pixel_private.eh_vip(me) then perform rp_pixel_private.vip_dar(me,30,'dev'); end if;
      else perform rp_pixel_private.vip_tirar(me); end if;
      detalhe:=jsonb_build_object('vip',rp_pixel_private.vip_ver(me));
    end if;
$b$,'']] loop
      if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'desfazer vip: trecho mudou: %',left(v[1],70); end if;
      src:=replace(src,v[1],v[2]);
    end loop;
    execute src;
  end if;
end $migration$;
drop function if exists rp_pixel_private.eh_vip(uuid,timestamptz);
drop function if exists rp_pixel_private.vip_ver(uuid);
drop function if exists rp_pixel_private.vip_dar(uuid,numeric,text);
drop function if exists rp_pixel_private.vip_tirar(uuid);
