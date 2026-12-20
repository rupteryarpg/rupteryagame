-- Salas de chefe, fase 2:
--  1. cat_config 'salas' (salas.json): vida ×5 (feita para 5 jogadores), horários fixos 12h, 18h e 21h de Brasília
--     por 1 hora e os limites da recompensa por ajuda.
--  2. sala_janela(t): se as salas estão abertas e quanto falta para abrir ou fechar.
--  3. boss_room_command: a sala nasce com a vida ×5; fora do horário não começa luta nova (a que já começou
--     termina); `status` informa o horário; o golpe que vence paga as recompensas por ajuda.
--  4. Recompensa por ajuda: o dono oferece ouro por um chefe (ajuda_pedir). O ouro sai da mochila e fica
--     guardado em boss_ajuda. Na vitória ele é dividido entre quem venceu junto; sem ajudante, no
--     cancelamento (ajuda_cancelar) ou no prazo (3 h), volta para o dono. Tudo fica em log.
--     O ouro de outra conta entra por ouro_pendente, aplicado no `sync` do próprio dono, com a conta dele
--     travada. Assim nenhuma transação trava duas contas ao mesmo tempo.
--  5. party_command: party de até 5 jogadores (antes 4).
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.

create table if not exists rp_pixel_private.cat_config(chave text primary key, valor jsonb not null);
insert into rp_pixel_private.cat_config(chave,valor) values('salas',
 $cfg${"versao":1,"vidaX":5,"danoX":1.25,"horarios":[12,18,21],"duracaoMin":60,"fuso":"America/Sao_Paulo","sempre":false,"ajuda":{"min":100,"max":5000000,"horas":3}}$cfg$)
 on conflict(chave) do update set valor=excluded.valor;

create table if not exists rp_pixel_private.boss_ajuda(
  id uuid primary key default gen_random_uuid(),
  dono uuid not null, heroi text not null, boss text not null,
  ouro bigint not null check(ouro>0),
  criado timestamptz not null default now(), expira timestamptz not null,
  estado text not null default 'aberta' check(estado in('aberta','paga','devolvida','cancelada')),
  fechado timestamptz, nota jsonb not null default '{}');
create unique index if not exists boss_ajuda_aberta on rp_pixel_private.boss_ajuda(dono,heroi) where estado='aberta';
create index if not exists boss_ajuda_lista on rp_pixel_private.boss_ajuda(boss,expira) where estado='aberta';
create table if not exists rp_pixel_private.ouro_pendente(
  id bigint generated always as identity primary key,
  user_id uuid not null, heroi text not null, ouro bigint not null check(ouro>0),
  motivo text not null, nota jsonb not null default '{}', criado timestamptz not null default now());
create index if not exists ouro_pendente_conta on rp_pixel_private.ouro_pendente(user_id,heroi);
alter table rp_pixel_private.boss_ajuda enable row level security;
alter table rp_pixel_private.ouro_pendente enable row level security;
revoke all on rp_pixel_private.boss_ajuda,rp_pixel_private.ouro_pendente from public,anon,authenticated;

-- Abertas agora? `fecha_em` e `abre_em` em segundos. `sempre` abre o dia todo (testes).
create or replace function rp_pixel_private.sala_janela(t timestamptz default clock_timestamp()) returns jsonb
language plpgsql stable set search_path to '' as $$
declare cfg jsonb; dur interval; lt timestamp; ini timestamp; fim timestamp; prox timestamp; h int; d int; sempre boolean;
begin
  select s.valor into cfg from rp_pixel_private.cat_config s where s.chave='salas';
  if cfg is null then return jsonb_build_object('aberta',true,'sempre',true); end if;
  sempre:=coalesce((cfg->>'sempre')::boolean,false);
  dur:=make_interval(mins=>coalesce((cfg->>'duracaoMin')::int,60));
  lt:=t at time zone coalesce(cfg->>'fuso','America/Sao_Paulo');
  for h in select e.value::int from jsonb_array_elements_text(coalesce(cfg->'horarios','[]')) e loop
    for d in -1..1 loop
      ini:=date_trunc('day',lt)+make_interval(days=>d,hours=>h);
      if lt>=ini and lt<ini+dur then fim:=greatest(fim,ini+dur); end if;
      if ini>lt then prox:=least(prox,ini); end if;
    end loop;
  end loop;
  return jsonb_build_object('aberta',sempre or fim is not null,'sempre',sempre,
    'fecha_em',ceil(extract(epoch from fim-lt)),'abre_em',ceil(extract(epoch from prox-lt)),
    'horarios',cfg->'horarios','duracao',extract(epoch from dur)/60,'fuso',cfg->>'fuso');
end $$;

-- Paga, uma vez, os pedidos de ajuda de quem venceu a sala `rid`. Chamada pelo golpe que vence.
-- Divide o ouro igualmente entre os outros vencedores; a sobra da divisão volta para o dono.
create or replace function rp_pixel_private.pagar_ajuda(rid uuid,chefe text,t timestamptz) returns void
language plpgsql volatile set search_path to '' as $$
declare w rp_pixel_private.boss_ajuda%rowtype; ajudantes jsonb; n int; cada bigint; sobra bigint; saldo bigint; quem text;
begin
  for w in update rp_pixel_private.boss_ajuda q set estado='paga',fechado=t
      where q.estado='aberta' and q.boss=chefe and q.expira>t
        and exists(select from rp_pixel_private.boss_wins v where v.run=rid and v.player=q.dono and v.hero=q.heroi)
      returning q.* loop
    select coalesce(jsonb_agg(jsonb_build_array(v.player,v.hero) order by v.player),'[]'),count(*) into ajudantes,n
      from rp_pixel_private.boss_wins v where v.run=rid and v.player<>w.dono;
    select wa.data->>'nick',(wa.data->'characters'->w.heroi->>'gold')::bigint into quem,saldo from rp_pixel_private.world_accounts wa where wa.user_id=w.dono;
    if n=0 then
      insert into rp_pixel_private.ouro_pendente(user_id,heroi,ouro,motivo,nota)
        values(w.dono,w.heroi,w.ouro,'ajuda_devolvida',jsonb_build_object('boss',chefe,'pedido',w.id,'motivo','sem_ajudantes'));
      update rp_pixel_private.boss_ajuda q set estado='devolvida',nota=jsonb_build_object('run',rid,'motivo','sem_ajudantes') where q.id=w.id;
      continue;
    end if;
    cada:=w.ouro/n; sobra:=w.ouro-cada*n;
    insert into rp_pixel_private.ouro_pendente(user_id,heroi,ouro,motivo,nota)
      select v.player,v.hero,cada,'ajuda_recebida',jsonb_build_object('boss',chefe,'pedido',w.id,'de',w.dono,'nick',quem)
      from rp_pixel_private.boss_wins v where v.run=rid and v.player<>w.dono and cada>0;
    if sobra>0 then
      insert into rp_pixel_private.ouro_pendente(user_id,heroi,ouro,motivo,nota)
        values(w.dono,w.heroi,sobra,'ajuda_devolvida',jsonb_build_object('boss',chefe,'pedido',w.id,'motivo','sobra'));
    end if;
    update rp_pixel_private.boss_ajuda q set nota=jsonb_build_object('run',rid,'ajudantes',ajudantes,'cada',cada,'sobra',sobra) where q.id=w.id;
    perform rp_pixel_private.anotar(w.dono,w.heroi,'ajuda_paga',coalesce(saldo,0),coalesce(saldo,0),
      jsonb_build_object('boss',chefe,'pedido',w.id,'ouro',w.ouro,'run',rid,'ajudantes',ajudantes,'cada',cada));
  end loop;
end $$;
revoke all on function rp_pixel_private.sala_janela(timestamptz),rp_pixel_private.pagar_ajuda(uuid,text,timestamptz) from public,anon,authenticated;

do $migration$
declare src text; par text[];
begin
 -- Sala de chefe: vida ×5, horário, `max` na entrada, horário no `status` e pagamento da ajuda na vitória.
 src:=pg_get_functiondef('rp_pixel_private.boss_room_command(text,jsonb)'::regprocedure);
 if position('sala_janela' in src)=0 then
  foreach par slice 1 in array array[
   [$t$if mx is null then raise exception 'invalid_boss';end if;$t$,
    $t$if mx is null then raise exception 'invalid_boss';end if;
    -- Vida para 5 jogadores (salas.json, vidaX). Os Ecos usam cat_criaturas.vida sem mudança.
    mx:=round(mx*coalesce((select (s.valor->>'vidaX')::numeric from rp_pixel_private.cat_config s where s.chave='salas'),1));$t$],
   [$t$select * into r from rp_pixel_private.boss_rooms where room_key=k for update;$t$,
    $t$select * into r from rp_pixel_private.boss_rooms where room_key=k for update;
    -- Horários fixos (salas.json). Fora deles não começa luta nova; a que já começou pode terminar.
    if r.run is null and not (rp_pixel_private.sala_janela(t)->>'aberta')::boolean then
      return jsonb_build_object('error','fechada','janela',rp_pixel_private.sala_janela(t)); end if;$t$],
   [$t$return jsonb_build_object('run',r.run,'hp',r.health,'seq',a.seq);$t$,
    $t$return jsonb_build_object('run',r.run,'hp',r.health,'max',mx,'seq',a.seq);$t$],
   [$t$return jsonb_build_object('remaining',cds);$t$,
    $t$return jsonb_build_object('remaining',cds,'janela',rp_pixel_private.sala_janela(t));$t$],
   [$t$where boss_wins.won_at<=t-interval '24 hours';$t$,
    $t$where boss_wins.won_at<=t-interval '24 hours';
        -- Recompensa por ajuda: paga uma vez, no golpe que vence, para quem venceu junto.
        perform rp_pixel_private.pagar_ajuda(rid,r.boss,t);$t$]
  ] loop
   if (length(src)-length(replace(src,par[1],'')))/length(par[1])<>1 then raise exception 'salas: boss_room_command mudou (%)',left(par[1],50); end if;
   src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
 end if;

 -- Party de até 5.
 src:=pg_get_functiondef('rp_pixel_private.party_command(text,jsonb)'::regprocedure);
 if position($t$>=5 then raise exception 'party_full'$t$ in src)=0 then
  if (length(src)-length(replace(src,$t$>=4 then raise exception 'party_full'$t$,'')))/length($t$>=4 then raise exception 'party_full'$t$)<>2 then
   raise exception 'salas: party_command mudou'; end if;
  src:=replace(src,$t$>=4 then raise exception 'party_full'$t$,$t$>=5 then raise exception 'party_full'$t$);
  execute src;
 end if;

 -- jogo_command: créditos no sync e as operações da recompensa por ajuda.
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('ajuda_pedir' in src)=0 then
  foreach par slice 1 in array array[
   [$t$n int; k text; marca text;$t$,
    $t$pend record; recebidos jsonb:='[]'; credito bigint:=0; n int; k text; marca text;$t$],
   [$t$    if (c->>'level')::int<>(c0->>'level')::int or comb.ficha_ate<=t then f:=rp_pixel_private.fazer_ficha(me,ch,c); end if;$t$,
    $t$    -- Recompensa por ajuda: o pedido vencido volta para o dono; depois entra o ouro deixado por outras contas.
    with v as (update rp_pixel_private.boss_ajuda w set estado='devolvida',fechado=t,nota=w.nota||'{"motivo":"prazo"}'
        where w.dono=me and w.heroi=ch and w.estado='aberta' and w.expira<=t returning w.id,w.ouro,w.boss)
      insert into rp_pixel_private.ouro_pendente(user_id,heroi,ouro,motivo,nota)
      select me,ch,v.ouro,'ajuda_devolvida',jsonb_build_object('boss',v.boss,'pedido',v.id,'motivo','prazo') from v;
    for pend in delete from rp_pixel_private.ouro_pendente o where o.user_id=me and o.heroi=ch returning o.ouro,o.motivo,o.nota loop
      perform rp_pixel_private.anotar(me,ch,pend.motivo,(c->>'gold')::bigint,(c->>'gold')::bigint+pend.ouro,pend.nota);
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint+pend.ouro); credito:=credito+pend.ouro;
      recebidos:=recebidos||jsonb_build_array(jsonb_build_object('ouro',pend.ouro,'motivo',pend.motivo,'nota',pend.nota));
    end loop;
    if (c->>'level')::int<>(c0->>'level')::int or comb.ficha_ate<=t then f:=rp_pixel_private.fazer_ficha(me,ch,c); end if;$t$],
   [$t$if premios<>'[]' then st:=rp_pixel_private.somar_ganho(st,c0,c); end if;$t$,
    $t$if premios<>'[]' then st:=rp_pixel_private.somar_ganho(st,c0,c||jsonb_build_object('gold',(c->>'gold')::bigint-credito)); end if;$t$],
   [$t$'eco',vivo,'rev',conta.rev);$t$,
    $t$'eco',vivo,'rev',conta.rev,'creditos',recebidos);$t$],
   [$t$  elsif op='aprender' then$t$,
    $t$  elsif op='ajuda_pedir' then
    -- Recompensa por ajuda (salas de chefe): o ouro sai agora e fica guardado até a vitória (dividido entre
    -- quem venceu junto), o cancelamento ou o prazo. Um pedido aberto por personagem.
    select s.valor->'ajuda' into jo from rp_pixel_private.cat_config s where s.chave='salas';
    k:=payload->>'boss';
    total:=case when payload->>'ouro' ~ '^[0-9]{1,10}$' then (payload->>'ouro')::numeric end;
    select coalesce(sum(w.ouro),0) into dano from rp_pixel_private.boss_ajuda w where w.dono=me and w.heroi=ch and w.estado='aberta';
    if not exists(select from rp_pixel_private.cat_criaturas cc where cc.id=k and cc.chefe) then erro:='chefe_invalido';
    elsif total is null or total<(jo->>'min')::numeric or total>(jo->>'max')::numeric then erro:='valor_invalido';
    elsif exists(select from rp_pixel_private.boss_ajuda w where w.dono=me and w.heroi=ch and w.estado='aberta' and w.expira>t) then erro:='ja_pediu';
    elsif exists(select from rp_pixel_private.boss_wins w where w.player=me and w.hero=ch and w.boss=k and w.won_at>t-interval '24 hours') then erro:='cooldown';
    elsif (c->>'gold')::bigint+dano<total then erro:='sem_ouro';
    else
      update rp_pixel_private.boss_ajuda w set estado='devolvida',fechado=t,nota=w.nota||'{"motivo":"prazo"}' where w.dono=me and w.heroi=ch and w.estado='aberta';
      insert into rp_pixel_private.boss_ajuda(dono,heroi,boss,ouro,expira) values(me,ch,k,total,t+make_interval(hours=>coalesce((jo->>'horas')::int,3))) returning id into marca;
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint+dano-total);
      detalhe:=jsonb_build_object('boss',k,'ouro',total,'pedido',marca)||case when dano>0 then jsonb_build_object('devolvido',dano) else '{}' end;
    end if;
  elsif op='ajuda_cancelar' then
    for pend in update rp_pixel_private.boss_ajuda w set estado='cancelada',fechado=t where w.dono=me and w.heroi=ch and w.estado='aberta' returning w.id,w.ouro,w.boss loop
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint+pend.ouro); detalhe:=jsonb_build_object('boss',pend.boss,'ouro',pend.ouro,'pedido',pend.id);
    end loop;
    if detalhe='{}' then erro:='sem_pedido'; end if;
  elsif op='ajuda_lista' then
    return jsonb_build_object('janela',rp_pixel_private.sala_janela(t),'ajuda',(select s.valor->'ajuda' from rp_pixel_private.cat_config s where s.chave='salas'),
      'pedidos',coalesce((select jsonb_agg(y.pd order by y.meu desc,y.ouro desc) from (
        select jsonb_build_object('nick',wa.data->>'nick','nivel',(wa.data->'characters'->w.heroi->>'level')::int,'heroi',w.heroi,'boss',w.boss,
          'ouro',w.ouro,'expira',ceil(extract(epoch from w.expira-t)),'meu',w.dono=me and w.heroi=ch) pd,w.dono=me and w.heroi=ch meu,w.ouro
        from rp_pixel_private.boss_ajuda w join rp_pixel_private.world_accounts wa on wa.user_id=w.dono
        where w.estado='aberta' and w.expira>t order by w.dono=me and w.heroi=ch desc,w.ouro desc limit 40) y),'[]'));
  elsif op='aprender' then$t$]
  ] loop
   if (length(src)-length(replace(src,par[1],'')))/length(par[1])<>1 then raise exception 'salas: jogo_command mudou (%)',left(par[1],50); end if;
   src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
 end if;
end $migration$;
