-- A casa que evolui (proposta aprovada pelo dono em 24/12/2026: "Eu aprovo o MD também, sobre a proposta da casa").
--  1. A casa é da CONTA, não do personagem: nível, móveis feitos, móveis postos, troféus e quem descansa ficam em `casas`.
--  2. Primeira etapa: níveis 1 e 2, quatro lugares de móvel (tapete e luminária no nível 1; mesa e janela no 2), três lugares na parede
--     para troféu e uma vaga de descanso (nível 2).
--  3. Obra e móvel gastam espólio de regiões diferentes, que se troca no Mercado, mais ouro. Preços, lugares e a parte da XP ficam em
--     cat_config 'casa'; a mesma tabela é o casa.json do jogo, para a tela mostrar sem perguntar.
--  4. Troféu de chefe não se compra nem se vende: entra sozinho na primeira vitória (gatilho em boss_wins) e fica para sempre, mesmo que
--     o personagem que venceu seja apagado.
--  5. Descanso: o personagem escolhido recebe 20% da XP que o personagem em jogo ganhar. É um gatilho em world_accounts: vale para caça,
--     sala, dungeon e missão, sem mexer em cada função. Morte não tira nada de quem descansa.
-- Entrada no jogo: rp_jogo('casa',{acao:'estado'|'obra'|'fazer'|'por'|'trofeu'|'descansar',...}) → casa_command.
-- Rodar de novo não muda nada. Volta: desfazer-casa-do-jogador.sql.
begin;
create table if not exists rp_pixel_private.casas(
  user_id uuid primary key references auth.users(id) on delete cascade,
  nivel int not null default 1 check(nivel between 1 and 5),
  feitos text[] not null default '{}',            -- 'tapete:bosque': móvel feito é da conta para sempre
  postos jsonb not null default '{}',             -- {"tapete":"bosque"}
  trofeus jsonb not null default '{}',            -- {"w_dragon":1798127079}: hora da primeira vitória
  parede jsonb not null default '[null,null,null]',
  descanso text, desde timestamptz, xp_dado bigint not null default 0 check(xp_dado>=0),
  criado timestamptz not null default clock_timestamp());
alter table rp_pixel_private.casas enable row level security;
revoke all on rp_pixel_private.casas from public,anon,authenticated;

insert into rp_pixel_private.cat_config(chave,valor) values('casa',$cfg${"versao":1,"descanso":20,"parede":3,"chefes":["w_gryphon","w_rider","w_minotaur","w_medusa","w_dragon","w_demon"],"vagas":{"1":0,"2":1},"lugares":{"1":["tapete","luminaria"],"2":["tapete","luminaria","mesa","janela"]},"niveis":{"2":{"ouro":3000,"itens":{"couro-de-lagarto":30,"chifre-de-satiro":20,"osso-de-nerethis":15}}},"moveis":{"tapete":{"bosque":{"ouro":400,"itens":{"couro-de-lagarto":20,"rolo-de-couro":6}},"cnossos":{"ouro":1200,"itens":{"chifre-de-satiro":10,"pena-de-harpia":10}},"nerethis":{"ouro":3000,"itens":{"seda-da-penumbra":14,"osso-de-nerethis":6}},"vorgath":{"ouro":9000,"itens":{"escama-de-dragao":8,"seda-da-penumbra":8}}},"luminaria":{"bosque":{"ouro":400,"itens":{"dente-de-kobold":12,"barra-de-cobre":3}},"cnossos":{"ouro":1200,"itens":{"chifre-de-satiro":10,"barra-de-cobre":5}},"nerethis":{"ouro":3000,"itens":{"cranio-de-nerethis":8,"barra-de-prata":2}},"vorgath":{"ouro":9000,"itens":{"enxofre-de-vorgath":10,"barra-de-prata":3}}},"mesa":{"bosque":{"ouro":600,"itens":{"dente-de-kobold":15,"rolo-de-couro":5}},"cnossos":{"ouro":1800,"itens":{"chifre-de-satiro":12,"perola-da-enseada":2}},"nerethis":{"ouro":4500,"itens":{"osso-de-nerethis":14,"barra-de-prata":2}},"vorgath":{"ouro":13000,"itens":{"chifre-de-demonio":10,"rocha-de-brasa":2}}},"janela":{"bosque":{"ouro":600,"itens":{"couro-de-lagarto":12,"escama-rubra":3}},"cnossos":{"ouro":1800,"itens":{"pena-de-harpia":12,"perola-da-enseada":2}},"nerethis":{"ouro":4500,"itens":{"seda-da-penumbra":12,"perola-da-enseada":3}},"vorgath":{"ouro":13000,"itens":{"escama-de-dragao":8,"lasca-de-gargula":6}}}}}$cfg$::jsonb)
on conflict(chave) do update set valor=excluded.valor;

-- XP total desde o nível 1, em conta fechada (a soma de proximo_nivel).
create or replace function rp_pixel_private.casa_xp_total(p_nivel int,p_xp bigint) returns bigint language sql immutable set search_path to '' as $$
  select (50*(n*(n+1)*(2*n+1)/6)-150*(n*(n+1)/2)+200*n+coalesce(p_xp,0))::bigint from (select greatest(0,coalesce(p_nivel,1)-1)::bigint n) q $$;

-- Tira os espólios da mochila aberta. Devolve null quando falta algum.
create or replace function rp_pixel_private.casa_pagar(b jsonb,itens jsonb) returns jsonb language plpgsql immutable set search_path to '' as $$
declare k text; q int;
begin
  for k,q in select e.key,e.value::int from jsonb_each_text(itens) e loop
    if (select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0=k)<q then return null; end if;
    b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=k order by e.o) r
      from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=k and v.r<=q)));
  end loop;
  return b;
end $$;

-- O que a tela da casa mostra.
create or replace function rp_pixel_private.casa_ver(me uuid) returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object('nivel',coalesce(h.nivel,1),'feitos',to_jsonb(coalesce(h.feitos,'{}')),'postos',coalesce(h.postos,'{}'),'trofeus',coalesce(h.trofeus,'{}'),
    'parede',coalesce(h.parede,'[null,null,null]'),'descanso',h.descanso,'xp',coalesce(h.xp_dado,0),
    'herois',(select coalesce(jsonb_object_agg(e.key,jsonb_build_array(coalesce((e.value->>'level')::int,1),coalesce((e.value->>'xp')::bigint,0))),'{}')
      from jsonb_each(w.data->'characters') e where jsonb_typeof(e.value)='object'))
  from rp_pixel_private.world_accounts w left join rp_pixel_private.casas h on h.user_id=w.user_id where w.user_id=me $$;

create or replace function rp_pixel_private.casa_command(payload jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  me uuid:=auth.uid(); sid_in text:=auth.jwt()->>'session_id'; tab uuid:=(payload->>'lease')::uuid; t timestamptz:=clock_timestamp(); acao text:=payload->>'acao';
  conta rp_pixel_private.world_accounts%rowtype; comb rp_pixel_private.combate%rowtype; casa rp_pixel_private.casas%rowtype;
  ch text; c jsonb; c0 jsonb; b jsonb; st jsonb; g jsonb; preco jsonb; lugar text:=payload->>'lugar'; regiao text:=payload->>'regiao'; quem text; n int; erro text; detalhe jsonb:='{}'; y numeric;
begin
  if me is null or sid_in is null or coalesce(auth.jwt()->>'is_anonymous','false')='true'
     or not exists(select from auth.sessions s where s.id::text=sid_in and s.user_id=me) then raise exception 'authentication_required'; end if;
  if tab is null then raise exception 'invalid_lease'; end if;
  -- Mesma ordem de travas de jogo_command: conta, combate e só então a casa.
  select * into conta from rp_pixel_private.world_accounts where user_id=me for update;
  if conta.lease is distinct from tab or conta.sid is distinct from sid_in then raise exception 'session_replaced'; end if;
  if acao='estado' then return jsonb_build_object('casa',rp_pixel_private.casa_ver(me)); end if;
  if acao is null or acao not in('obra','fazer','por','trofeu','descansar') then raise exception 'invalid_operation'; end if;
  ch:=conta.active; c:=conta.data->'characters'->ch; c0:=c;
  select * into comb from rp_pixel_private.combate where user_id=me and heroi=ch for update;
  if not found then raise exception 'session_replaced'; end if;
  st:=comb.estado;
  insert into rp_pixel_private.casas(user_id) values(me) on conflict do nothing;
  select * into casa from rp_pixel_private.casas where user_id=me for update;
  g:=(select valor from rp_pixel_private.cat_config where chave='casa');
  select p.y into y from rp_pixel_private.players p where p.user_id=me;
  if y>=1536 then erro:='longe_da_vila';
  elsif acao in('obra','fazer') then
    if acao='obra' then
      preco:=g->'niveis'->((casa.nivel+1)::text);
      if preco is null then erro:='casa_no_maximo'; end if;
    else
      preco:=g->'moveis'->lugar->regiao;
      if preco is null then raise exception 'invalid_operation';
      elsif not (g->'lugares'->(casa.nivel::text) ? lugar) then erro:='casa_pequena';
      elsif (lugar||':'||regiao)=any(casa.feitos) then erro:='movel_feito'; end if;
    end if;
    if erro is null then
      b:=rp_pixel_private.casa_pagar(rp_pixel_private.abrir_bolsa(c,ch,(c->>'level')::int),preco->'itens');
      if b is null then erro:='sem_material';
      elsif (c->>'gold')::bigint<(preco->>'ouro')::bigint then erro:='sem_ouro';
      else
        c:=rp_pixel_private.fechar_bolsa(c,b)||jsonb_build_object('gold',(c->>'gold')::bigint-(preco->>'ouro')::bigint);
        if acao='obra' then casa.nivel:=casa.nivel+1;detalhe:=jsonb_build_object('nivel',casa.nivel);
        else casa.feitos:=casa.feitos||(lugar||':'||regiao);casa.postos:=casa.postos||jsonb_build_object(lugar,regiao);detalhe:=jsonb_build_object('movel',lugar||':'||regiao); end if;
        detalhe:=detalhe||jsonb_build_object('custo',preco->'ouro','itens',preco->'itens');
      end if;
    end if;
  elsif acao='por' then
    if lugar is null or g->'moveis'->lugar is null then raise exception 'invalid_operation';
    elsif regiao is null then casa.postos:=casa.postos-lugar;
    elsif not coalesce((lugar||':'||regiao)=any(casa.feitos),false) then erro:='movel_falta';
    else casa.postos:=casa.postos||jsonb_build_object(lugar,regiao); end if;
  elsif acao='trofeu' then
    n:=case when jsonb_typeof(payload->'posicao')='number' then (payload->>'posicao')::numeric::int end;quem:=payload->>'chefe';
    if n is null or n<0 or n>=(g->>'parede')::int then raise exception 'invalid_operation';
    elsif quem is not null and not (casa.trofeus ? quem) then erro:='trofeu_falta';
    else
      -- O mesmo troféu não fica em dois lugares: quem estava lá troca de posição com ele.
      casa.parede:=(select jsonb_agg(case when i=n then to_jsonb(quem) when quem is not null and casa.parede->>i=quem then casa.parede->n else casa.parede->i end order by i) from generate_series(0,(g->>'parede')::int-1) i);
    end if;
  elsif acao='descansar' then
    quem:=payload->>'heroi';
    if quem is null then casa.descanso:=null;casa.desde:=null;casa.xp_dado:=0;
    elsif coalesce((g->'vagas'->>(casa.nivel::text))::int,0)<1 then erro:='casa_pequena';
    elsif quem=ch then erro:='heroi_em_jogo';
    elsif jsonb_typeof(conta.data->'characters'->quem) is distinct from 'object' then erro:='heroi_falta';
    elsif casa.descanso is distinct from quem then casa.descanso:=quem;casa.desde:=t;casa.xp_dado:=0; end if;
  end if;
  if erro is not null then return jsonb_build_object('erro',erro,'rev',conta.rev,'heroi',c0,'ficha',comb.ficha,'mp',st->'mp','casa',rp_pixel_private.casa_ver(me)); end if;
  update rp_pixel_private.casas set nivel=casa.nivel,feitos=casa.feitos,postos=casa.postos,parede=coalesce(casa.parede,parede),descanso=casa.descanso,desde=casa.desde,xp_dado=casa.xp_dado where user_id=me;
  if c is distinct from c0 then
    st:=rp_pixel_private.fechar_caca(st,me,ch,(c0->>'gold')::bigint);
    perform rp_pixel_private.anotar(me,ch,'casa',(c0->>'gold')::bigint,(c->>'gold')::bigint,detalhe);
    update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',ch],c),rev=rev+1,saved_at=t where user_id=me returning * into conta;
    update rp_pixel_private.combate set estado=st where user_id=me;
  end if;
  return jsonb_build_object('ok',true,'detalhe',detalhe,'rev',conta.rev,'heroi',c,'ficha',comb.ficha,'mp',st->'mp','casa',rp_pixel_private.casa_ver(me));
end $$;

-- 20% da XP do personagem em jogo vai para quem descansa. Só soma: morte, reset e troca de personagem não passam por aqui.
create or replace function rp_pixel_private.casa_descanso() returns trigger language plpgsql security definer set search_path to '' as $$
declare ch text:=new.active; a jsonb:=old.data->'characters'->ch; n jsonb:=new.data->'characters'->ch; r jsonb; quem text; ganho bigint; parte bigint; lv int; xp bigint;
begin
  if old.active is distinct from ch or jsonb_typeof(a) is distinct from 'object' or jsonb_typeof(n) is distinct from 'object'
     or (a->'xp' is not distinct from n->'xp' and a->'level' is not distinct from n->'level') then return new; end if;
  -- Sem lease não há ninguém jogando: é a cópia diária devolvendo a conta (devolver_conta).
  if new.lease is null then return new; end if;
  -- Salto de mais de 10 níveis numa gravação não é caçada (ferramenta de teste).
  if coalesce((n->>'level')::int,1)-coalesce((a->>'level')::int,1) not between 0 and 10 then return new; end if;
  select h.descanso into quem from rp_pixel_private.casas h where h.user_id=new.user_id;
  r:=new.data->'characters'->quem;
  if quem is null or quem=ch or jsonb_typeof(r) is distinct from 'object' then return new; end if;
  ganho:=rp_pixel_private.casa_xp_total((n->>'level')::int,(n->>'xp')::bigint)-rp_pixel_private.casa_xp_total((a->>'level')::int,(a->>'xp')::bigint);
  if ganho<=0 then return new; end if;
  -- A fração vira sorteio, como no pet: a média fica exata até nos ganhos pequenos.
  parte:=floor(ganho*(select (valor->>'descanso')::numeric from rp_pixel_private.cat_config where chave='casa')/100+random()::numeric);
  if parte<=0 then return new; end if;
  lv:=greatest(1,coalesce((r->>'level')::int,1));xp:=greatest(0,coalesce((r->>'xp')::bigint,0))+parte;
  while lv<200 and xp>=rp_pixel_private.proximo_nivel(lv) loop xp:=xp-rp_pixel_private.proximo_nivel(lv);lv:=lv+1; end loop;
  if lv>=200 then xp:=least(xp,rp_pixel_private.proximo_nivel(lv)-1); end if;
  new.data:=jsonb_set(new.data,array['characters',quem],r||jsonb_build_object('level',lv,'xp',xp));
  update rp_pixel_private.casas set xp_dado=xp_dado+parte where user_id=new.user_id;
  return new;
end $$;
drop trigger if exists casa_descanso on rp_pixel_private.world_accounts;
create trigger casa_descanso before update of data on rp_pixel_private.world_accounts for each row execute function rp_pixel_private.casa_descanso();

-- Troféu: a primeira vitória em cada chefe entra na casa e vai para o primeiro lugar vago da parede.
create or replace function rp_pixel_private.casa_trofeu() returns trigger language plpgsql security definer set search_path to '' as $$
declare i int;
begin
  if not (select valor->'chefes' ? new.boss from rp_pixel_private.cat_config where chave='casa') then return null; end if;
  insert into rp_pixel_private.casas(user_id) values(new.player) on conflict do nothing;
  if exists(select from rp_pixel_private.casas where user_id=new.player and trofeus ? new.boss) then return null; end if;
  select o-1 into i from rp_pixel_private.casas h,jsonb_array_elements(h.parede) with ordinality e(v,o) where h.user_id=new.player and jsonb_typeof(e.v)='null' order by o limit 1;
  update rp_pixel_private.casas set trofeus=trofeus||jsonb_build_object(new.boss,floor(extract(epoch from coalesce(new.won_at,clock_timestamp())))),
    parede=case when i is null then parede else jsonb_set(parede,array[i::text],to_jsonb(new.boss)) end where user_id=new.player;
  return null;
end $$;
drop trigger if exists casa_trofeu on rp_pixel_private.boss_wins;
create trigger casa_trofeu after insert or update of run on rp_pixel_private.boss_wins for each row execute function rp_pixel_private.casa_trofeu();
-- Quem já venceu um chefe antes desta versão recebe o troféu agora.
insert into rp_pixel_private.casas(user_id,trofeus,parede)
select q.player,jsonb_object_agg(q.boss,q.h),(select jsonb_agg(case when i<=cardinality(array_agg(q.boss order by q.h)) then to_jsonb((array_agg(q.boss order by q.h))[i]) else 'null'::jsonb end order by i) from generate_series(1,3) i)
from (select w.player,w.boss,floor(extract(epoch from min(w.won_at))) h from rp_pixel_private.boss_wins w
  where (select valor->'chefes' ? w.boss from rp_pixel_private.cat_config where chave='casa') and exists(select from auth.users u where u.id=w.player) group by 1,2) q group by q.player
on conflict(user_id) do nothing;

revoke all on function rp_pixel_private.casa_xp_total(int,bigint),rp_pixel_private.casa_pagar(jsonb,jsonb),rp_pixel_private.casa_ver(uuid),rp_pixel_private.casa_command(jsonb),
  rp_pixel_private.casa_descanso(),rp_pixel_private.casa_trofeu() from public,anon,authenticated;
grant execute on function rp_pixel_private.casa_command(jsonb) to authenticated;

-- A porta: rp_jogo('casa',...).
do $migration$
declare src text:=pg_get_functiondef('public.rp_jogo(text,jsonb)'::regprocedure); antes text:=src;
begin
  if position('casa_command' in src)>0 then return; end if;
  src:=replace(src,$a$    if op='luta' then return rp_pixel_private.luta_so(payload); end if;$a$,$b$    if op='luta' then return rp_pixel_private.luta_so(payload); end if;
    if op='casa' then return rp_pixel_private.casa_command(payload); end if;$b$);
  if src=antes then raise exception 'casa: rp_jogo mudou'; end if;
  execute src;
end $migration$;

-- A cópia diária (copia-diaria.sql) passa a guardar e a devolver a casa também.
do $migration$
declare src text; antes text;
begin
  if to_regprocedure('rp_pixel_private.copiar_dia(boolean)') is null then return; end if;
  src:=pg_get_functiondef('rp_pixel_private.copiar_dia(boolean)'::regprocedure);antes:=src;
  if position($a$('casas','user_id')$a$ in src)=0 then
    src:=replace(src,$a$('deposito','user_id'),$a$,$b$('deposito','user_id'),('casas','user_id'),$b$);
    if src=antes then raise exception 'casa: copiar_dia mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.devolver_conta(date,uuid)'::regprocedure);antes:=src;
  if position('rp_pixel_private.casas' in src)=0 then
    src:=replace(src,$a$  update rp_pixel_private.combate b set ficha_ate=now()-interval '1 day' where b.user_id=quem;$a$,$b$  if to_regclass('rp_pixel_private.casas') is not null then
    delete from rp_pixel_private.casas x where x.user_id=quem;
    insert into rp_pixel_private.casas select (jsonb_populate_record(null::rp_pixel_private.casas,c.linha)).* from rp_pixel_private.copia_diaria c where c.dia=quando and c.tabela='casas' and c.chave=quem::text;
  end if;
  update rp_pixel_private.combate b set ficha_ate=now()-interval '1 day' where b.user_id=quem;$b$);
    if src=antes then raise exception 'casa: devolver_conta mudou'; end if;
    execute src;
  end if;
end $migration$;
commit;
