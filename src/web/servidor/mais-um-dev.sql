-- Mais uma conta no menu DEV (pedido do dono, 26/12/2026: "é um dev"). As contas são guardadas pelo SHA-256 do id, como as outras duas: aqui não entra e-mail.
-- Vale para dev_nivel, dev_item (jogo_command), as salas liberadas e a ruptura de teste (conta_dev). O menu na tela confere a mesma lista em dev-menu.js.
-- Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-mais-um-dev.sql.
do $migration$
declare src text; f record; novo text:='''c02c0e46020acc0f1f3c5dfb1f4cdd56008a02407cabdd41401c4dd069a13779'',';primeiro text:='''5c33d93426a070b14293d00b2475142da758e54f5dc69c53f603bfb2c70cd7d7''';
begin
  for f in select * from (values('rp_pixel_private.jogo_command(text,jsonb)',2),('rp_pixel_private.conta_dev(uuid)',1)) q(nome,vezes) loop
    src:=pg_get_functiondef(f.nome::regprocedure);
    if position(novo in src)>0 then continue; end if;
    if array_length(string_to_array(src,primeiro),1)<>f.vezes+1 then raise exception 'mais-um-dev: a lista de % mudou',f.nome; end if;
    execute replace(src,primeiro,novo||primeiro);
  end loop;
end $migration$;
