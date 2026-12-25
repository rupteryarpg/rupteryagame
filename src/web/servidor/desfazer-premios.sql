-- Desfaz premios.sql: terminar uma quest volta a não pagar nada. Quem já ganhou fica com o que ganhou, por isso ficam também as peças no catálogo,
-- os afixos delas e a coluna `premio` (sem ela, aplicar premios.sql de novo pagaria duas vezes). Volte junto o deploy anterior.
do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure); a int:=position('  if op=''quest'' then
    if payload->>''acao''=''premio''' in src); z text:=' else res end;
  end if;'; n int;
begin
  if a=0 then return; end if;
  n:=position(z in substr(src,a));
  if n=0 or n>3000 then raise exception 'desfazer-premios: o trecho mudou'; end if;
  execute substr(src,1,a-1)||'  if op=''quest'' then return rp_pixel_private.quest_command(me,ch,(c->>''level'')::int,payload); end if;'||substr(src,a+n-1+length(z));
end $migration$;
drop function if exists rp_pixel_private.quest_premio(jsonb,uuid,text,text,int),rp_pixel_private.quest_a_receber(uuid,text);
delete from rp_pixel_private.cat_config where chave='premios';
