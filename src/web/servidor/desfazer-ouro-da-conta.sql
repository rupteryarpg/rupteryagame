-- Desfaz ouro-da-conta.sql: cada personagem volta a ter o seu ouro. O ouro da conta fica inteiro no personagem em uso (ou no de maior nível),
-- porque a divisão de antes não vale mais: ela está no livro-razão (tipo ouro_da_conta, detalhe.tinha).
do $migration$
declare src text; antes text; r record; dono text; total bigint;
begin
  if exists(select from pg_trigger t where t.tgname='ouro_da_conta' and t.tgrelid='rp_pixel_private.world_accounts'::regclass) then
    lock table rp_pixel_private.world_accounts in share row exclusive mode;
    drop trigger ouro_da_conta on rp_pixel_private.world_accounts;
    for r in select w.user_id,w.active,w.data->'characters' herois from rp_pixel_private.world_accounts w where jsonb_typeof(w.data->'characters')='object' and w.data->'characters'<>'{}'::jsonb loop
      dono:=case when r.herois ? coalesce(r.active,'') then r.active else (select e.key from jsonb_each(r.herois) e order by rp_pixel_private.inteiro(e.value->>'level',1,1000,1) desc,e.key limit 1) end;
      total:=rp_pixel_private.inteiro(r.herois->dono->>'gold',0,1000000000,0);
      update rp_pixel_private.world_accounts w set rev=w.rev+1,data=jsonb_set(w.data,'{characters}',
        (select jsonb_object_agg(e.key,case when jsonb_typeof(e.value)='object' then e.value||jsonb_build_object('gold',case when e.key=dono then total else 0 end) else e.value end) from jsonb_each(r.herois) e)) where w.user_id=r.user_id;
      perform rp_pixel_private.anotar(r.user_id,dono,'ouro_separado',total,total,'{}');
    end loop;
  end if;
  drop function if exists rp_pixel_private.ouro_da_conta();

  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('Ouro da conta: ' in src)>0 then
    antes:=src;src:=replace(src,$a$if not exists(select from rp_pixel_private.livro_razao l where l.user_id=me) then$a$,$b$if not exists(select from rp_pixel_private.livro_razao l where l.user_id=me and l.heroi=ch) then$b$);
    if src=antes then raise exception 'desfazer ouro-da-conta: saldo inicial'; end if;
    antes:=src;src:=replace(src,$a$        where w.dono=me and w.estado='aberta' and w.expira<=t returning w.id,w.ouro,w.boss) -- Ouro da conta: volta com qualquer personagem em jogo$a$,$b$        where w.dono=me and w.heroi=ch and w.estado='aberta' and w.expira<=t returning w.id,w.ouro,w.boss)$b$);
    if src=antes then raise exception 'desfazer ouro-da-conta: ajuda vencida'; end if;
    antes:=src;src:=replace(src,$a$for pend in delete from rp_pixel_private.ouro_pendente o where o.user_id=me returning$a$,$b$for pend in delete from rp_pixel_private.ouro_pendente o where o.user_id=me and o.heroi=ch returning$b$);
    if src=antes then raise exception 'desfazer ouro-da-conta: ouro pendente'; end if;
    antes:=src;src:=replace(src,$a$c:=jsonb_build_object('level',1,'xp',0,'gold',c0->'gold','kills',0,$a$,$b$c:=jsonb_build_object('level',1,'xp',0,'gold',0,'kills',0,$b$);
    if src=antes then raise exception 'desfazer ouro-da-conta: recomecar'; end if;
    antes:=src;src:=replace(src,$a$
      perform rp_pixel_private.anotar(me,ch,op,(c0->>'gold')::bigint,(c0->>'gold')::bigint,detalhe);$a$,'');
    if src=antes then raise exception 'desfazer ouro-da-conta: registro do recomecar'; end if;
    execute src;
  end if;

  src:=pg_get_functiondef('rp_pixel_private.excluir_personagem(uuid,text)'::regprocedure);
  if position('Ouro da conta: ' in src)>0 then
    antes:=src;src:=replace(src,$a$perform rp_pixel_private.anotar(me,ch,'excluido',rp_pixel_private.inteiro(velho->>'gold',0,1000000000,0),rp_pixel_private.inteiro(velho->>'gold',0,1000000000,0),$a$,$b$perform rp_pixel_private.anotar(me,ch,'excluido',rp_pixel_private.inteiro(velho->>'gold',0,1000000000,0),0,$b$);
    if src=antes then raise exception 'desfazer ouro-da-conta: registro da exclusão'; end if;
    antes:=src;src:=replace(src,$a$||jsonb_build_object('level',1,'xp',0,'gold',rp_pixel_private.inteiro(velho->>'gold',0,1000000000,0),'kills',0, -- Ouro da conta: continua com ela
      $a$,$b$||jsonb_build_object('level',1,'xp',0,'gold',0,'kills',0,$b$);
    if src=antes then raise exception 'desfazer ouro-da-conta: ficha da exclusão'; end if;
    execute src;
  end if;
end $migration$;
