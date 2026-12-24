-- Chefes liberados para teste (pedido do dono, 23/12/2026: entrar direto nos chefes ou tirar o tempo deles, pelo menu DEV).
-- Só para as contas do menu DEV: `enter` com `teste: true` abre a sala fora do horário e sem a espera de 24 horas. A party de quem abriu
-- entra junto na mesma sala, com as mesmas regras.
-- A luta é de teste: não dá prêmio, não conta como vitória, não paga recompensa por ajuda e não mexe na espera de ninguém. A sala com horário,
-- a de sempre, continua igual, com prêmio e 24 horas. Contas, itens e ouro não mudam.
-- Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-chefes-teste.sql.
alter table rp_pixel_private.boss_rooms add column if not exists teste boolean not null default false;

-- As contas do menu DEV, pelo SHA-256 do id: as mesmas de dev_nivel, dev_item e dev-menu.js.
create or replace function rp_pixel_private.conta_dev(conta uuid) returns boolean
language sql stable set search_path to '' as $$
  select coalesce(encode(sha256(convert_to(conta::text,'UTF8')),'hex') in ('5c33d93426a070b14293d00b2475142da758e54f5dc69c53f603bfb2c70cd7d7','51c7230e42e839556c553b91dc32ed91a1605d490dcc4c0613680c47c6930c93'),false) $$;
revoke all on function rp_pixel_private.conta_dev(uuid) from public,anon,authenticated;

do $migration$
declare src text; par text[];
begin
 src:=pg_get_functiondef('rp_pixel_private.boss_room_command(text,jsonb)'::regprocedure);
 if position('conta_dev' in src)=0 then
  foreach par slice 1 in array array[
   ['variáveis',$a$ mine boolean; won boolean;$a$,$b$ mine boolean; won boolean;
  teste boolean:=coalesce(payload->>'teste','')='true' and rp_pixel_private.conta_dev(auth.uid());$b$],
   ['consulta',$a$    return jsonb_build_object('remaining',cds,'janela',rp_pixel_private.sala_janela(t));$a$,$b$    -- da_party: a luta de teste que alguém da party abriu, para os outros entrarem fora do horário.
    return jsonb_build_object('remaining',cds,'janela',rp_pixel_private.sala_janela(t),'da_party',
      (select h.boss from rp_pixel_private.boss_rooms h join rp_pixel_private.party_members pm on pm.party_id=h.party_id
        where pm.user_id=me and h.teste and h.health>0 and h.seen>t-interval '15 seconds' limit 1));$b$],
   ['sala vazia',$a$           where m.run=h.run and m.seen>t-interval '15 seconds'));$a$,$b$           where m.run=h.run and m.seen>t-interval '15 seconds'))
      or (h.room_key=k and h.teste and h.health<=0);$b$],
   ['horário',$a$    if r.run is null and not (rp_pixel_private.sala_janela(t)->>'aberta')::boolean then$a$,$b$    if r.run is null and not teste and not (rp_pixel_private.sala_janela(t)->>'aberta')::boolean then$b$],
   ['espera',$a$    if exists(select from rp_pixel_private.boss_wins where player=me and hero=ch and boss=b and won_at>t-interval '24 hours')$a$,$b$    if not teste and not coalesce(r.teste,false) and exists(select from rp_pixel_private.boss_wins where player=me and hero=ch and boss=b and won_at>t-interval '24 hours')$b$],
   ['sala nova',$a$      insert into rp_pixel_private.boss_rooms(room_key,boss,party_id,health) values(k,b,g,mx) returning * into r;$a$,$b$      insert into rp_pixel_private.boss_rooms(room_key,boss,party_id,health,teste) values(k,b,g,mx,teste) returning * into r;$b$],
   ['entrada',$a$    return jsonb_build_object('run',r.run,'hp',r.health,'max',mx,'seq',a.seq);$a$,$b$    return jsonb_build_object('run',r.run,'hp',r.health,'max',mx,'seq',a.seq,'teste',r.teste);$b$],
   ['vitória',$a$      if r.health=0 then$a$,$b$      -- Luta de teste não conta como vitória: sem prêmio, sem espera e sem recompensa por ajuda.
      if r.health=0 and not r.teste then$b$],
   ['resultado',$a$  won:=r.health=0 and exists($a$,$b$  won:=r.health=0 and (r.teste and a.life>0 or exists($b$],
   ['fim do resultado',$a$where player=me and hero=ch and run=rid);
  select coalesce(jsonb_agg($a$,$b$where player=me and hero=ch and run=rid));
  select coalesce(jsonb_agg($b$]
  ] loop
   if (length(src)-length(replace(src,par[2],'')))/length(par[2])<>1 then raise exception 'chefes-teste: trecho mudou (%)',par[1]; end if;
   src:=replace(src,par[2],par[3]);
  end loop;
  execute src;
 end if;
end $migration$;
