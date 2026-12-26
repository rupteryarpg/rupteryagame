-- Volta de ruptura-teste.sql: o menu DEV deixa de abrir a Ruptura Ativa fora de hora. As de teste abertas nesse momento terminam.
-- Contas, itens, horários e prêmios não mudam. Rodar de novo não muda nada. Roda antes de desfazer-rupturas.sql e desfazer-chefes-teste.sql.
update rp_pixel_private.dungeons set fecha=least(fecha,now()) where evento ? 'teste';
do $migration$
declare src text; par text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.ruptura_command(uuid,text,integer,jsonb)'::regprocedure);
  if position('ruptura_de_teste' in src)=0 then return; end if;
  foreach par slice 1 in array array[
   ['variáveis',$a$ espera numeric; xx int; yy int; r rp_pixel_private.dungeons%rowtype; teste boolean:=false;$a$,$b$ espera numeric; xx int; yy int;$b$],
   ['janela',$a$  ini:=rp_pixel_private.ruptura_janela(t);
  -- Ruptura de teste (ruptura-teste.sql): só vale longe de uma abertura de verdade.
  if ini is null or t<ini-make_interval(mins=>(g->>'acampamentoMin')::int) or t>=ini+make_interval(mins=>(g->>'entradaMin')::int) then
    r:=rp_pixel_private.ruptura_de_teste(me,t);
    if acao='entrar' and payload->>'teste'='true' and rp_pixel_private.conta_dev(me) then
      -- Sem ninguém lá dentro, a de antes fecha e uma nova começa.
      if r.vaga is not null and rp_pixel_private.ruptura_lotacao(r.vaga,r.corrida,me,t)=0 and not exists(select from rp_pixel_private.combate cb where cb.user_id=me and (cb.estado->'morte'->>'em')::numeric>extract(epoch from t)-90) then
        update rp_pixel_private.dungeons z set fecha=t where z.vaga=r.vaga; r:=null; end if;
      teste:=r.vaga is null;
    end if;
    if teste then ini:=greatest(date_trunc('second',t)+interval '30 seconds',(select to_timestamp(max(w.janela)+1) from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.mapa=(g->>'mapa')::int)); elsif r.vaga is not null then ini:=to_timestamp(r.janela); teste:=true; end if;
  end if;$a$,$b$  ini:=rp_pixel_private.ruptura_janela(t);$b$],
   ['estado',$a$    return jsonb_build_object('ok',true,'teste',teste,'agora',$a$,$b$    return jsonb_build_object('ok',true,'agora',$b$],
   ['ruptura nova',$a$          jsonb_build_object('h',0,'n',1,'nt',0,'em',j)||case when teste then '{"teste":true}' else '{}' end::jsonb)$a$,$b$          jsonb_build_object('h',0,'n',1,'nt',0,'em',j))$b$],
   ['visita',$a$dungeon_visitas(user_id,heroi,mapa,janela,corrida,nivel,bau) values(me,ch,d.mapa,j,d.corrida,p_nivel,d.evento ? 'teste');$a$,$b$dungeon_visitas(user_id,heroi,mapa,janela,corrida,nivel) values(me,ch,d.mapa,j,d.corrida,p_nivel);$b$]
  ] loop
   if array_length(string_to_array(src,par[2]),1)<>2 then raise exception 'desfazer-ruptura-teste: trecho mudou (%)',par[1]; end if;
   src:=replace(src,par[2],par[3]);
  end loop;
  execute src;
end $migration$;
drop function if exists rp_pixel_private.ruptura_de_teste(uuid,timestamptz);
