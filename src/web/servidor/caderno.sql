-- Caderno de Caça (27/12/2026, pedido do dono: "pode fazer esse caderno de caça, queria algo mais com o bestiario").
-- Cada herói tem uma página por monstro. O servidor conta os abates que ele mesmo acabou de pagar (premiar), no mesmo pedido: nenhum pedido a mais, e
-- o cliente nunca diz quantos matou. Fica numa tabela só dele, uma linha curta por monstro, e não dentro da conta: a conta é lida e regravada inteira
-- a cada abate, e engordá-la custava 0,5 ms por pedido (medido; ferramentas do dia em rupterya/bestiario).
-- Números em cat_config 'caderno', a mesma cópia de caderno.json (servidor/teste/caderno.cjs confere):
--   degraus: abates para cada grau (I, II, III e Dominado), por tipo de monstro (III e Dominado ficaram mais longos em 29/12/2026, pedido do dono); bonus: % de dano a mais contra ele em cada grau.
-- O tipo sai sozinho do catálogo (caderno_tipos): monstro novo entra no caderno sem mexer aqui.
-- O bônus multiplica a força do golpe (forca): imune continua levando zero. Vale em caçada, dungeon, ruptura, sala de chefe e Eco; nunca no PvP.
-- Entra por último. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Nenhuma conta ou item é alterado.
-- Rode de novo se um script recriar jogo_command, forca, fazer_ficha, excluir_personagem, copiar_dia ou devolver_conta.
-- Volta: desfazer-caderno.sql (antes de qualquer outra volta).
begin;
insert into rp_pixel_private.cat_config(chave,valor) values('caderno','{"versao":1,"degraus":{"comum":[1,100,1000,10000],"dungeon":[1,15,200,1000],"chefe":[1,4,10,25]},"bonus":[0,1,3,5]}')
  on conflict(chave) do update set valor=excluded.valor;

create table if not exists rp_pixel_private.caderno(
  user_id uuid not null references auth.users(id) on delete cascade,heroi text not null,criatura text not null,n int not null check(n>0),primary key(user_id,heroi,criatura)) with(fillfactor=80);
alter table rp_pixel_private.caderno enable row level security;
revoke all on rp_pixel_private.caderno from public,anon,authenticated,service_role;
-- Uma linha por herói, para a cópia diária não guardar cem linhas de cada um.
create or replace view rp_pixel_private.caderno_paginas with(security_invoker=true) as
  select user_id,heroi,jsonb_object_agg(criatura,n) paginas from rp_pixel_private.caderno group by 1,2;
revoke all on rp_pixel_private.caderno_paginas from public,anon,authenticated,service_role;

-- chefe: chefe de sala, Premier de dungeon e chefe de ruptura (pagam bem mais XP que o monstro comum do nível, que é 22 + 11 por nível).
-- comum: nasce em alguma caçada. dungeon: o resto (só existe em dungeon ou ruptura, e por isso aparece menos).
create or replace function rp_pixel_private.caderno_tipos() returns table(id text,tipo text) language sql stable set search_path to '' as $f$
  with caca as materialized(select distinct s.kind from rp_pixel_private.olimpo_spawns s where s.i between 0 and 19999)
  select m.id,case when m.chefe or m.xp>2.5*(22+11*m.nivel) then 'chefe' when k.kind is not null then 'comum' else 'dungeon' end from rp_pixel_private.cat_criaturas m left join caca k on k.kind=m.id
$f$;
-- Conta os abates pagos neste pedido. Devolve {"n":{monstro: total}} e, quando um grau abriu, também {"g":{monstro: grau}}. O tipo só é procurado no abate que
-- passa por um degrau de alguma das três listas.
create or replace function rp_pixel_private.caderno_contar(me uuid,ch text,p_premios jsonb) returns jsonb language plpgsql set search_path to '' as $f$
declare d jsonb; r record; total int; n_ jsonb:='{}'; g_ jsonb:='{}'; k int;
begin
  select valor->'degraus' into d from rp_pixel_private.cat_config where chave='caderno';
  if d is null then return null; end if;
  for r in select e.value->>'criatura' id,count(*)::int q from jsonb_array_elements(p_premios) e where e.value ? 'criatura' group by 1 order by 1 loop
    insert into rp_pixel_private.caderno as c(user_id,heroi,criatura,n) values(me,ch,r.id,r.q) on conflict(user_id,heroi,criatura) do update set n=c.n+excluded.n returning c.n into total;
    n_:=n_||jsonb_build_object(r.id,total);
    if exists(select from jsonb_each(d) t,jsonb_array_elements_text(t.value) x where x::int between total-r.q+1 and total) then
      select count(*) filter(where x::int<=total) into k from rp_pixel_private.caderno_tipos() t,jsonb_array_elements_text(d->t.tipo) x where t.id=r.id having bool_or(x::int between total-r.q+1 and total);
      if k is not null then g_:=g_||jsonb_build_object(r.id,k); end if;
    end if;
  end loop;
  return case when g_='{}' then jsonb_build_object('n',n_) else jsonb_build_object('n',n_,'g',g_) end;
end $f$;
-- O caderno inteiro, para quem entra: {"tudo":{monstro: total}}.
create or replace function rp_pixel_private.caderno_ver(me uuid,ch text) returns jsonb language sql stable set search_path to '' as $f$
  select jsonb_build_object('tudo',coalesce(jsonb_object_agg(c.criatura,c.n),'{}')) from rp_pixel_private.caderno c where c.user_id=me and c.heroi=ch
$f$;
-- Na ficha de combate, só os monstros com bônus: "cad": {"w_rat": 3}. É refeita quando um grau abre, junto com o resto da ficha.
create or replace function rp_pixel_private.caderno_ficha(f jsonb,me uuid,ch text) returns jsonb language plpgsql stable set search_path to '' as $f$
declare g jsonb; b jsonb;
begin
  if f is null or not exists(select from rp_pixel_private.caderno c where c.user_id=me and c.heroi=ch) then return f; end if;
  select valor into g from rp_pixel_private.cat_config where chave='caderno';
  if g is null then return f; end if;
  select jsonb_object_agg(q.criatura,q.v) into b from (
    select c.criatura,(g->'bonus'->>((select count(*)::int from jsonb_array_elements_text(g->'degraus'->t.tipo) x where x::int<=c.n)-1))::numeric v
    from rp_pixel_private.caderno c join rp_pixel_private.caderno_tipos() t on t.id=c.criatura where c.user_id=me and c.heroi=ch) q where q.v>0;
  return case when b is null then f else f||jsonb_build_object('cad',b) end;
end $f$;
revoke all on function rp_pixel_private.caderno_tipos(),rp_pixel_private.caderno_contar(uuid,text,jsonb),rp_pixel_private.caderno_ver(uuid,text),rp_pixel_private.caderno_ficha(jsonb,uuid,text) from public,anon,authenticated;

do $migracao$
declare src text; k int; pares text[][]; f text; alvo record;
begin
  for alvo in select * from (values
    -- A ficha ganha o caderno por fora de tudo o que já entra nela.
    ('rp_pixel_private.fazer_ficha(uuid,text,jsonb)',array[[$a$select rp_pixel_private.passiva_ficha(rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c),c)$a$,
      $b$select rp_pixel_private.caderno_ficha(rp_pixel_private.passiva_ficha(rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c),c),conta,heroi)$b$]]),
    -- Todo golpe em monstro passa por aqui. Multiplica: 0 (imune) continua 0.
    ('rp_pixel_private.forca(jsonb,rp_pixel_private.cat_criaturas)',array[[$a$  select sum(v*100/$a$,$b$  select (1+coalesce((f->'cad'->>m.id)::numeric,0)/100) /* caderno */*(sum(v*100/$b$],
      [$a$*coalesce((f->>'verdadeiro')::numeric,0) from partes$a$,$b$*coalesce((f->>'verdadeiro')::numeric,0)) from partes$b$]]),
    -- Os quatro lugares que pagam abate: chefe de sala que ficou sem prêmio (entrada), caçada e Eco (sync), Ruptura Ativa e sala de chefe.
    ('rp_pixel_private.jogo_command(text,jsonb)',array[
      [$a$  missoes jsonb; pend record;$a$,$b$  missoes jsonb; cad jsonb; /* caderno */ pend record;$b$],
      [$a$    if premios<>'[]' then f:=rp_pixel_private.fazer_ficha(me,ch,c);perform$a$,$b$    if premios<>'[]' then perform rp_pixel_private.caderno_contar(me,ch,premios);f:=rp_pixel_private.fazer_ficha(me,ch,c);perform$b$],
      [$a$'premios',premios,'mp',st->'mp');
  end if;$a$,$b$'premios',premios,'mp',st->'mp','caderno',rp_pixel_private.caderno_ver(me,ch));
  end if;$b$],
      [$a$    if acertou then st:=st||jsonb_build_object('caca_ate',agora+8); end if;$a$,$b$    if premios<>'[]' then cad:=rp_pixel_private.caderno_contar(me,ch,premios); end if;
    if acertou then st:=st||jsonb_build_object('caca_ate',agora+8); end if;$b$],
      [$a$    if (c->>'level')::int<>(c0->>'level')::int or comb.ficha_ate<=t then f:=$a$,$b$    if (c->>'level')::int<>(c0->>'level')::int or comb.ficha_ate<=t or cad ? 'g' then f:=$b$],
      [$a$||rp_pixel_private.dungeon_estado(me,ch,area,t)||case when missoes is null$a$,$b$||rp_pixel_private.dungeon_estado(me,ch,area,t)||case when cad is null then '{}' else jsonb_build_object('caderno',cad) end||case when missoes is null$b$],
      [$a$    if coalesce((payload->>'rev')::bigint,-1)<>conta.rev then res:=res||jsonb_build_object('heroi',conta.data->'characters'->ch,'ficha',f); end if;
    if acabou$a$,$b$    if coalesce((payload->>'rev')::bigint,-1)<>conta.rev then res:=res||jsonb_build_object('heroi',conta.data->'characters'->ch,'ficha',f-'cad'); end if;
    if acabou$b$],
      [$a$      perform rp_pixel_private.anotar(me,ch,'ruptura',$a$,$b$      cad:=rp_pixel_private.caderno_contar(me,ch,premios);
      perform rp_pixel_private.anotar(me,ch,'ruptura',$b$],
      [$a$'heroi',conta.data->'characters'->ch,'ficha',f)||case when missoes is null$a$,$b$'heroi',conta.data->'characters'->ch,'ficha',f,'caderno',cad)||case when missoes is null$b$],
      [$a$premio||jsonb_build_object('i','sala'));missoes:=$a$,$b$premio||jsonb_build_object('i','sala'));cad:=rp_pixel_private.caderno_contar(me,ch,premios);missoes:=$b$],
      [$a$'mp',st->'mp','rev',conta.rev)||case when missoes is null$a$,$b$'mp',st->'mp','rev',conta.rev)||case when cad is null then '{}' else jsonb_build_object('caderno',cad) end||case when missoes is null$b$],
      [$a$      c:=jsonb_build_object('level',1,'xp',0,'gold',c0->'gold'$a$,$b$      delete from rp_pixel_private.caderno q where q.user_id=me and q.heroi=ch;
      c:=jsonb_build_object('level',1,'xp',0,'gold',c0->'gold'$b$]]),
    -- Personagem excluído começa outro caderno. A cópia diária guarda as páginas e devolve com o resto da conta.
    ('rp_pixel_private.excluir_personagem(uuid,text)',array[[$a$  delete from rp_pixel_private.quests where user_id=me and heroi=ch;$a$,$b$  delete from rp_pixel_private.quests where user_id=me and heroi=ch;
  delete from rp_pixel_private.caderno where user_id=me and heroi=ch;$b$]]),
    ('rp_pixel_private.copiar_dia(boolean)',array[[$a$('quests','user_id,heroi,quest'),$a$,$b$('quests','user_id,heroi,quest'),('caderno_paginas','user_id,heroi'),$b$]]),
    ('rp_pixel_private.devolver_conta(date,uuid)',array[[$a$  update rp_pixel_private.combate b set ficha_ate=$a$,$b$  if exists(select from rp_pixel_private.copia_diaria c where c.dia=quando and c.tabela='caderno_paginas') then
    delete from rp_pixel_private.caderno q where q.user_id=quem;
    insert into rp_pixel_private.caderno select quem,c.linha->>'heroi',e.key,e.value::int from rp_pixel_private.copia_diaria c,jsonb_each_text(c.linha->'paginas') e where c.dia=quando and c.tabela='caderno_paginas' and c.linha->>'user_id'=quem::text;
  end if;
  update rp_pixel_private.combate b set ficha_ate=$b$]])) v(nome,trocas) loop
    f:=alvo.nome; if to_regprocedure(f) is null then continue; end if; -- a cópia diária não existe em todo banco de teste
    src:=pg_get_functiondef(f::regprocedure); pares:=alvo.trocas;
    if position('caderno' in src)>0 then continue; end if;
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'caderno: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end loop;
end $migracao$;
commit;
