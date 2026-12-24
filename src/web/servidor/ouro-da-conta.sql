-- Ouro da conta (pedido do dono, 23/12/2026): o ouro é um só para todos os personagens da conta.
-- Cada personagem continua com `gold` na ficha dele, como o resto do servidor espera, e um gatilho em world_accounts mantém o mesmo valor em
-- todos: o que um ganha ou gasta, a conta ganha ou gasta (loja, mercado, guilda, GvG, prêmios e o que vier depois). Personagem novo entra com o
-- ouro da conta; o que estiver escrito na ficha nova não conta, para ninguém ganhar ouro criando personagem.
-- Na primeira vez o ouro de todos é somado (ninguém perde nada) e o livro-razão ganha uma linha por conta, com quanto cada um tinha.
-- Também: recomeçar ou excluir um personagem não gasta o ouro da conta, e o ouro guardado para um personagem (recompensa por ajuda) entra com
-- qualquer um em jogo. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-ouro-da-conta.sql.
create or replace function rp_pixel_private.ouro_da_conta() returns trigger language plpgsql set search_path to '' as $$
declare antes jsonb:='{}'; era bigint; soma bigint:=0; novo bigint; k text; v jsonb;
begin
  if jsonb_typeof(new.data->'characters') is distinct from 'object' then return new; end if;
  if tg_op='UPDATE' then
    if new.data->'characters' is not distinct from old.data->'characters' then return new; end if;
    if jsonb_typeof(old.data->'characters')='object' then antes:=old.data->'characters'; end if;
  end if;
  -- era: o ouro da conta antes desta gravação, o mesmo em todos os personagens. Nulo quando ela ainda não tinha nenhum.
  select max(rp_pixel_private.inteiro(e.value->>'gold',0,1000000000,0)) into era from jsonb_each(antes) e;
  for k,v in select e.key,e.value from jsonb_each(new.data->'characters') e loop
    novo:=rp_pixel_private.inteiro(v->>'gold',0,1000000000,0);
    if antes ? k then soma:=soma+novo-rp_pixel_private.inteiro(antes->k->>'gold',0,1000000000,0);
    elsif era is null then soma:=soma+novo; end if;
  end loop;
  novo:=greatest(0,least(1000000000,coalesce(era,0)+soma));
  if exists(select from jsonb_each(new.data->'characters') e where jsonb_typeof(e.value)='object' and e.value->'gold' is distinct from to_jsonb(novo)) then
    new.data:=jsonb_set(new.data,'{characters}',(select jsonb_object_agg(e.key,case when jsonb_typeof(e.value)='object' then e.value||jsonb_build_object('gold',novo) else e.value end)
      from jsonb_each(new.data->'characters') e));
  end if;
  return new;
end $$;
revoke all on function rp_pixel_private.ouro_da_conta() from public,anon,authenticated;

do $migration$
declare src text; antes text; r record; total bigint; tinha jsonb;
begin
  if not exists(select from pg_trigger t where t.tgname='ouro_da_conta' and t.tgrelid='rp_pixel_private.world_accounts'::regclass) then
    lock table rp_pixel_private.world_accounts in share row exclusive mode;
    for r in select w.user_id,w.active,w.data->'characters' herois from rp_pixel_private.world_accounts w where jsonb_typeof(w.data->'characters')='object' and w.data->'characters'<>'{}'::jsonb loop
      select least(1000000000,sum(rp_pixel_private.inteiro(e.value->>'gold',0,1000000000,0))),jsonb_object_agg(e.key,rp_pixel_private.inteiro(e.value->>'gold',0,1000000000,0)) into total,tinha
        from jsonb_each(r.herois) e where jsonb_typeof(e.value)='object';
      if total is null then continue; end if;
      update rp_pixel_private.world_accounts w set rev=w.rev+1,data=jsonb_set(w.data,'{characters}',
        (select jsonb_object_agg(e.key,case when jsonb_typeof(e.value)='object' then e.value||jsonb_build_object('gold',total) else e.value end) from jsonb_each(r.herois) e)) where w.user_id=r.user_id;
      perform rp_pixel_private.anotar(r.user_id,coalesce(r.active,(select min(q) from jsonb_object_keys(r.herois) q)),'ouro_da_conta',total,total,jsonb_build_object('tinha',tinha));
    end loop;
    create trigger ouro_da_conta before insert or update of data on rp_pixel_private.world_accounts for each row execute function rp_pixel_private.ouro_da_conta();
  end if;

  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('Ouro da conta: ' in src)=0 then
    -- O saldo inicial entra no livro uma vez por conta: o personagem novo não traz ouro.
    antes:=src;src:=replace(src,$a$if not exists(select from rp_pixel_private.livro_razao l where l.user_id=me and l.heroi=ch) then$a$,$b$if not exists(select from rp_pixel_private.livro_razao l where l.user_id=me) then$b$);
    if src=antes then raise exception 'ouro-da-conta: saldo inicial mudou'; end if;
    antes:=src;src:=replace(src,$a$        where w.dono=me and w.heroi=ch and w.estado='aberta' and w.expira<=t returning w.id,w.ouro,w.boss)$a$,$b$        where w.dono=me and w.estado='aberta' and w.expira<=t returning w.id,w.ouro,w.boss) -- Ouro da conta: volta com qualquer personagem em jogo$b$);
    if src=antes then raise exception 'ouro-da-conta: ajuda vencida mudou'; end if;
    antes:=src;src:=replace(src,$a$for pend in delete from rp_pixel_private.ouro_pendente o where o.user_id=me and o.heroi=ch returning$a$,$b$for pend in delete from rp_pixel_private.ouro_pendente o where o.user_id=me returning$b$);
    if src=antes then raise exception 'ouro-da-conta: ouro pendente mudou'; end if;
    antes:=src;src:=replace(src,$a$c:=jsonb_build_object('level',1,'xp',0,'gold',0,'kills',0,$a$,$b$c:=jsonb_build_object('level',1,'xp',0,'gold',c0->'gold','kills',0,$b$);
    if src=antes then raise exception 'ouro-da-conta: recomecar mudou'; end if;
    antes:=src;src:=replace(src,$a$      detalhe:=jsonb_build_object('antes',jsonb_build_object('level',c0->'level','gold',c0->'gold'));$a$,$b$      detalhe:=jsonb_build_object('antes',jsonb_build_object('level',c0->'level','gold',c0->'gold'));
      perform rp_pixel_private.anotar(me,ch,op,(c0->>'gold')::bigint,(c0->>'gold')::bigint,detalhe);$b$);
    if src=antes then raise exception 'ouro-da-conta: registro do recomecar mudou'; end if;
    execute src;
  end if;

  src:=pg_get_functiondef('rp_pixel_private.excluir_personagem(uuid,text)'::regprocedure);
  if position('Ouro da conta: ' in src)=0 then
    antes:=src;src:=replace(src,$a$perform rp_pixel_private.anotar(me,ch,'excluido',rp_pixel_private.inteiro(velho->>'gold',0,1000000000,0),0,$a$,$b$perform rp_pixel_private.anotar(me,ch,'excluido',rp_pixel_private.inteiro(velho->>'gold',0,1000000000,0),rp_pixel_private.inteiro(velho->>'gold',0,1000000000,0),$b$);
    if src=antes then raise exception 'ouro-da-conta: registro da exclusão mudou'; end if;
    antes:=src;src:=replace(src,$a$||jsonb_build_object('level',1,'xp',0,'gold',0,'kills',0,$a$,$b$||jsonb_build_object('level',1,'xp',0,'gold',rp_pixel_private.inteiro(velho->>'gold',0,1000000000,0),'kills',0, -- Ouro da conta: continua com ela
      $b$);
    if src=antes then raise exception 'ouro-da-conta: ficha da exclusão mudou'; end if;
    execute src;
  end if;
end $migration$;
