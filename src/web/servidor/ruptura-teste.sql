-- Ruptura Ativa na hora que o dono quiser (pedido do dono, 25/12/2026: "coloca no modo dev abertura da fenda a hora que eu quiser também").
-- Só para as contas do menu DEV (conta_dev): `entrar` com `teste: true` abre uma ruptura só para quem abriu e a party dele, com começo em 30 segundos.
-- É de teste: os bichos valem o de qualquer caçada, mas o T-Rex não paga prêmio nem ovo (a visita já nasce com `bau` recebido). Os horários de sempre,
-- a uma vez por conta em cada abertura e o prêmio delas não mudam: cada teste tem a janela dele. Perto de uma abertura de verdade, vale a de verdade.
-- Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Depois de rupturas.sql e chefes-teste.sql. Volta: desfazer-ruptura-teste.sql.
-- A ruptura de teste em que estou, ou que alguém da minha party abriu, enquanto a luta não acabou.
create or replace function rp_pixel_private.ruptura_de_teste(me uuid,t timestamptz) returns rp_pixel_private.dungeons language sql stable set search_path='' as $$
  select z.* from rp_pixel_private.dungeons z where z.evento ? 'teste' and not z.evento ? 'fim' and z.fecha>t
    and exists(select from rp_pixel_private.dungeon_visitas w where w.corrida=z.corrida and (w.user_id=me
      or exists(select from rp_pixel_private.party_members x join rp_pixel_private.party_members y using(party_id) where x.user_id=me and y.user_id=w.user_id)))
    order by z.aberta desc limit 1
$$;
revoke all on function rp_pixel_private.ruptura_de_teste(uuid,timestamptz) from public,anon,authenticated;
do $migration$
declare src text; par text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.ruptura_command(uuid,text,integer,jsonb)'::regprocedure);
  if position('ruptura_de_teste' in src)>0 then return; end if;
  foreach par slice 1 in array array[
   ['variáveis',$a$ espera numeric; xx int; yy int;$a$,$b$ espera numeric; xx int; yy int; r rp_pixel_private.dungeons%rowtype; teste boolean:=false;$b$],
   ['janela',$a$  ini:=rp_pixel_private.ruptura_janela(t);$a$,$b$  ini:=rp_pixel_private.ruptura_janela(t);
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
  end if;$b$],
   ['estado',$a$    return jsonb_build_object('ok',true,'agora',$a$,$b$    return jsonb_build_object('ok',true,'teste',teste,'agora',$b$],
   ['ruptura nova',$a$          jsonb_build_object('h',0,'n',1,'nt',0,'em',j))$a$,$b$          jsonb_build_object('h',0,'n',1,'nt',0,'em',j)||case when teste then '{"teste":true}' else '{}' end::jsonb)$b$],
   ['visita',$a$dungeon_visitas(user_id,heroi,mapa,janela,corrida,nivel) values(me,ch,d.mapa,j,d.corrida,p_nivel);$a$,$b$dungeon_visitas(user_id,heroi,mapa,janela,corrida,nivel,bau) values(me,ch,d.mapa,j,d.corrida,p_nivel,d.evento ? 'teste');$b$]
  ] loop
   if array_length(string_to_array(src,par[2]),1)<>2 then raise exception 'ruptura-teste: trecho mudou (%)',par[1]; end if;
   src:=replace(src,par[2],par[3]);
  end loop;
  execute src;
end $migration$;
