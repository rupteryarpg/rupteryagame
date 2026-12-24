-- Só o passo 3b de pets.sql, para os bancos que já tinham os pets no ar antes de 24/12/2026 01:35 UTC. Pode rodar de novo.
do $migration$
declare src text; troca text[][]; k int;
begin
  src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
  if position('then .20*(1+' in src)=0 then
    troca:=array[
     ['t.fonte=criatura and t.base=t.id and random()<t.chance loop',$b$t.fonte=criatura and t.base=t.id and random()<least(1,t.chance*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100)) loop$b$],
     ['random()<(case when m.chefe then .20 else',$b$random()<(case when m.chefe then .20*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100) else$b$]];
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1)<>2 then raise exception 'pets: trecho % do saque de chefe mudou',k; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end if;
end $migration$;
