-- SÓ NO BANCO DE TESTE (prévias). Não aplicar na produção: lá a conta do dono já está na lista.
-- Acrescenta a conta de teste do dono às operações do menu DEV (dev_nivel, dev_item e os chefes liberados, conta_dev). A conta é guardada pelo SHA-256 do id.
-- Rodar de novo não muda nada.
do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  dono text:=$x$'51c7230e42e839556c553b91dc32ed91a1605d490dcc4c0613680c47c6930c93')$x$;
  novo text:=$x$'51c7230e42e839556c553b91dc32ed91a1605d490dcc4c0613680c47c6930c93','c1484623c947a560828bf6a02f9e07a9e3ad566471cc7ff9a23f86a06c8770be')$x$;
begin
  if strpos(src,'c1484623c947a560828bf6a02f9e07a9e3ad566471cc7ff9a23f86a06c8770be')>0 then return; end if;
  if array_length(string_to_array(src,dono),1)<>3 then raise exception 'dev-teste: a lista do menu DEV mudou'; end if;
  execute replace(src,dono,novo);
end $migration$;

do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.conta_dev(uuid)'::regprocedure);
  dono text:=$x$'51c7230e42e839556c553b91dc32ed91a1605d490dcc4c0613680c47c6930c93')$x$;
begin
  if strpos(src,'c1484623c947a560828bf6a02f9e07a9e3ad566471cc7ff9a23f86a06c8770be')>0 then return; end if;
  if array_length(string_to_array(src,dono),1)<>2 then raise exception 'dev-teste: a lista de conta_dev mudou'; end if;
  execute replace(src,dono,$x$'51c7230e42e839556c553b91dc32ed91a1605d490dcc4c0613680c47c6930c93','c1484623c947a560828bf6a02f9e07a9e3ad566471cc7ff9a23f86a06c8770be')$x$);
end $migration$;
