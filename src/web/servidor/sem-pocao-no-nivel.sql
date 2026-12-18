-- Poção de vida não vem mais de subir de nível: só comprando. Se o trecho não bater, nada é aplicado.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,int,int,int,boolean,text,int)'::regprocedure);
 if position('pocoes:=least(1000000,pocoes+1);' in src)>0 then
  antes:=src;src:=replace(src,$a$lv:=lv+1;pocoes:=least(1000000,pocoes+1);$a$,$b$lv:=lv+1;-- poção não vem mais de subir de nível: só comprando$b$);
  if src=antes then raise exception 'poção: premiar mudou'; end if;
  execute src;
 end if;
end $migration$;
