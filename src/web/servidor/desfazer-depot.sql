-- Desfaz depot.sql: o servidor deixa de atender o depot. A tabela fica, com o que está guardado: ninguém perde item, e aplicar depot.sql de novo
-- devolve tudo como estava. Para apagar também os itens (sem volta): drop table rp_pixel_private.deposito.
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('depot_guardar' in src)>0 then
    antes:=src;src:=replace(src,$a$'encantar_rolar','encantar_escolher','depot_abrir','depot_guardar','depot_tirar') and not na_vila$a$,$b$'encantar_rolar','encantar_escolher') and not na_vila$b$);
    if src=antes then raise exception 'desfazer depot: lista da vila'; end if;
    antes:=src;src:=replace(src,$a$  elsif op in('depot_abrir','depot_guardar','depot_tirar') then
    -- Depot da conta (depot.sql): o baú do salão.
    x:=rp_pixel_private.deposito_mexe(me,ch,op,payload,c,b,(f->>'espacos')::int); erro:=x->>'erro';
    if erro is null then
      c:=x->'c'; b:=x->'b'; detalhe:=x->'detalhe';
      if op<>'depot_abrir' then perform rp_pixel_private.anotar(me,ch,op,(c->>'gold')::bigint,(c->>'gold')::bigint,detalhe-array['itens','espacos','ocupa','premium']); end if;
    end if;
$a$,'');
    if src=antes then raise exception 'desfazer depot: operações'; end if;
    execute src;
  end if;
  drop function if exists rp_pixel_private.deposito_mexe(uuid,text,text,jsonb,jsonb,jsonb,int);
  drop function if exists rp_pixel_private.quantas_cabem(boolean,int,int,int);
  drop function if exists rp_pixel_private.deposito_ocupa(jsonb);
end $migration$;
