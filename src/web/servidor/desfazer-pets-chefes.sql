-- Desfaz só o bônus de drop do pet no equipamento dos chefes (pets-chefes.sql). Os pets continuam.
do $desfazer$
declare src text:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
begin
 if position('then .20*(1+' in src)=0 then raise exception 'desfazer-pets-chefes: nada a desfazer'; end if;
 src:=replace(src,$a$random()<least(1,t.chance*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100)) loop$a$,'random()<t.chance loop');
 src:=replace(src,$a$then .20*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100) else$a$,'then .20 else');
 execute src;
end $desfazer$;
