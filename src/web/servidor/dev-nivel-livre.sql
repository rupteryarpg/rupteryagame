-- Menu DEV: "coloca no menu dev para eu colocar o level que eu quiser até 200 [...] ao invés de está presetado" (pedido do dono, 26/12/2026).
-- dev_nivel passa a aceitar qualquer nível inteiro de 1 a 200, e não só 1, 10, 50, 100, 150 e 200. Quem pode usar não muda: as contas do menu DEV.
-- Depois de autoridade.sql. Para sozinho se o trecho mudou; rodar de novo não muda nada. Volta: desfazer-dev-nivel-livre.sql.
do $migration$
declare
  src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  antes text:='grau is null or grau not in(1,10,50,100,150,200) then';
  depois text:='grau is null or grau not between 1 and 200 then';
begin
  if position(depois in src)>0 then return; end if;
  if array_length(string_to_array(src,antes),1) is distinct from 2 then raise exception 'dev-nivel-livre: o trecho de dev_nivel mudou'; end if;
  execute replace(src,antes,depois);
end $migration$;
