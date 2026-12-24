-- Volta de chefes-teste.sql: o menu DEV deixa de abrir a sala fora do horário e sem a espera de 24 horas.
-- As salas de teste abertas nesse momento terminam. Contas, itens, vitórias e horários não mudam. Rodar de novo não muda nada.
do $migration$
declare src text; par text[];
begin
 src:=pg_get_functiondef('rp_pixel_private.boss_room_command(text,jsonb)'::regprocedure);
 if position('conta_dev' in src)>0 then
  foreach par slice 1 in array array[
   ['fim do resultado',$a$where player=me and hero=ch and run=rid));
  select coalesce(jsonb_agg($a$,$b$where player=me and hero=ch and run=rid);
  select coalesce(jsonb_agg($b$],
   ['resultado',$a$  won:=r.health=0 and (r.teste and a.life>0 or exists($a$,$b$  won:=r.health=0 and exists($b$],
   ['vitória',$a$      -- Luta de teste não conta como vitória: sem prêmio, sem espera e sem recompensa por ajuda.
      if r.health=0 and not r.teste then$a$,$b$      if r.health=0 then$b$],
   ['entrada',$a$    return jsonb_build_object('run',r.run,'hp',r.health,'max',mx,'seq',a.seq,'teste',r.teste);$a$,$b$    return jsonb_build_object('run',r.run,'hp',r.health,'max',mx,'seq',a.seq);$b$],
   ['sala nova',$a$      insert into rp_pixel_private.boss_rooms(room_key,boss,party_id,health,teste) values(k,b,g,mx,teste) returning * into r;$a$,$b$      insert into rp_pixel_private.boss_rooms(room_key,boss,party_id,health) values(k,b,g,mx) returning * into r;$b$],
   ['espera',$a$    if not teste and not coalesce(r.teste,false) and exists(select from rp_pixel_private.boss_wins where player=me and hero=ch and boss=b and won_at>t-interval '24 hours')$a$,$b$    if exists(select from rp_pixel_private.boss_wins where player=me and hero=ch and boss=b and won_at>t-interval '24 hours')$b$],
   ['horário',$a$    if r.run is null and not teste and not (rp_pixel_private.sala_janela(t)->>'aberta')::boolean then$a$,$b$    if r.run is null and not (rp_pixel_private.sala_janela(t)->>'aberta')::boolean then$b$],
   ['sala vazia',$a$           where m.run=h.run and m.seen>t-interval '15 seconds'))
      or (h.room_key=k and h.teste and h.health<=0);$a$,$b$           where m.run=h.run and m.seen>t-interval '15 seconds'));$b$],
   ['consulta',$a$    -- da_party: a luta de teste que alguém da party abriu, para os outros entrarem fora do horário.
    return jsonb_build_object('remaining',cds,'janela',rp_pixel_private.sala_janela(t),'da_party',
      (select h.boss from rp_pixel_private.boss_rooms h join rp_pixel_private.party_members pm on pm.party_id=h.party_id
        where pm.user_id=me and h.teste and h.health>0 and h.seen>t-interval '15 seconds' limit 1));$a$,$b$    return jsonb_build_object('remaining',cds,'janela',rp_pixel_private.sala_janela(t));$b$],
   ['variáveis',$a$ mine boolean; won boolean;
  teste boolean:=coalesce(payload->>'teste','')='true' and rp_pixel_private.conta_dev(auth.uid());$a$,$b$ mine boolean; won boolean;$b$]
  ] loop
   if (length(src)-length(replace(src,par[2],'')))/length(par[2])<>1 then raise exception 'desfazer-chefes-teste: trecho mudou (%)',par[1]; end if;
   src:=replace(src,par[2],par[3]);
  end loop;
  execute src;
  delete from rp_pixel_private.boss_rooms where teste;
 end if;
end $migration$;
alter table rp_pixel_private.boss_rooms drop column if exists teste;
drop function if exists rp_pixel_private.conta_dev(uuid);
