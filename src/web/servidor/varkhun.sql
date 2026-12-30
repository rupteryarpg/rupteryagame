-- GvG CONTRA O VARKHUN (pedido do dono, 30/12/2026): "um boss que todas as guildas no jogo vai precisar derrotar mas vence a guild que deu mais dano nele".
--  · Todas as guildas lutam ao mesmo tempo contra a mesma vida. Cada uma tem a sua cópia da arena e só vê os próprios membros, até 10.
--  · O herói entra preparado: vida, mana, velocidade e força iguais para a classe, sem itens, pets, runas nem graus. Nível e equipamento não contam.
--  · O dano é contado aqui: o jogo só diz quais golpes deu; o servidor confere recarga e mana (registrar_usos e gastar, as mesmas da caçada), decide quem
--    estava na casa de perigo, solta os selos, morde, derruba e soma.
--  · "Bots completam": os lugares vazios até 10 batem sozinhos, com um dano fixo por segundo. Só enquanto a guilda tem alguém de verdade na arena.
--  · Vence a guilda com mais dano quando o Varkhun cai. Se o tempo acabar antes, ninguém vence. Empate: quem chegou primeiro àquele dano.
--  · Prêmio: +10% de dano e +10% das duas defesas por 48 horas, para quem é da guilda na hora da vitória e enquanto ficar nela.
--  · Batalha de teste (menu Dev): só para as contas de conta_dev e só com teste.ligado. Traz os bots de carga, que fazem pedidos de verdade.
-- As regras ficam em varkhun.json e entram em cat_config 'varkhun' por `node servidor/gerar-varkhun.cjs`. Rodar de novo não muda nada e guarda o que já foi
-- acertado no banco: horarios e teste. Nenhuma conta, personagem ou item é alterado. Volta: desfazer-varkhun.sql.
-- Marcar o dia e a hora (0 = domingo … 6 = sábado, horário de Brasília):
--   update rp_pixel_private.cat_config set valor=valor||'{"horarios":[{"dias":[6],"hora":"20:00"}]}' where chave='varkhun';
-- Fechar:  update rp_pixel_private.cat_config set valor=valor||'{"horarios":[]}' where chave='varkhun';
-- Liberar a batalha de teste:  update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{teste,ligado}','true') where chave='varkhun';
-- Se um script recriar fazer_ficha ou gvg_command, rode este de novo, por último.
insert into rp_pixel_private.cat_config(chave,valor) values('varkhun',$cfg${"versao":1,"fuso":"America/Sao_Paulo","horarios":[],"entradaMin":10,"limiteSeg":300,"vagas":10,"vidaPorGuilda":95000,"colunas":17,"linhas":5,"ciclo":{"total":25000,"salva":[3000,5250],"sopro":[6700,8750],"eco":[8750,10250],"onda":[10250,12350],"selos":[13700,19600],"aberto":[19600,25000]},"marcas":3,"ilhas":[[2,5],[11,14]],"ilhaLinhas":[1,3],"selo":{"porIlha":5,"seguraMs":500,"primeiro":0.02,"dobro":2},"heroi":{"golpeArea":34,"caidoMs":4000,"volta":[8,4],"saltoMs":8000,"nivel":100,"mana":600,"manaSeg":30,"sumiuMs":10000},"bicho":{"vida":260,"primeiraMs":1000,"cadaMs":15000,"chegaMs":2600,"mordeMs":1200,"mordida":4,"enfraquece":0.65},"classes":{"glad":{"dano":44,"ritmo":0.72,"longe":false},"cent":{"dano":59,"ritmo":0.82,"longe":false},"viking":{"dano":56,"ritmo":1.02,"longe":false},"sam":{"dano":41,"ritmo":0.61,"longe":false},"dwarf":{"dano":58,"ritmo":0.88,"longe":false},"monk":{"dano":34,"ritmo":0.66,"longe":false},"arch":{"dano":35,"ritmo":0.7,"longe":true},"mage":{"dano":53,"ritmo":0.83,"longe":true},"pyro":{"dano":48,"ritmo":0.92,"longe":true},"clerig":{"dano":55,"ritmo":0.9,"longe":true}},"apoio":{"glad":{"e":{"guarda":3000}},"cent":{"e":{"guarda":3000},"r":{"guarda":5000},"f":{"guarda":3000}},"dwarf":{"r":{"guarda":4000,"cura":12}},"sam":{"e":{"guarda":650}},"clerig":{"q":{"cura":4},"e":{"cura":18,"todos":18,"raio":7},"r":{"cura":15,"todos":15,"raio":3},"f":{"cura":35,"todos":35,"raio":17,"guarda":4000,"guardaTodos":4000}}},"guarda":{"area":0.5,"mordida":0.34},"bots":{"completam":true,"dano":39,"classes":["glad","viking","arch","mage","pyro","clerig","dwarf","monk"]},"ritmoMs":{"base":500,"de":40,"porLutador":6,"maximo":1500,"preparo":1500},"bonus":{"dano":10,"defesa":10,"horas":48},"teste":{"ligado":false,"premia":false,"todos":false,"direto":false,"preparoSeg":10,"robos":30,"comigo":9,"rivais":["Corvos","Aurora","Brasas"]}}$cfg$)
  on conflict(chave) do update set valor=excluded.valor||jsonb_build_object('horarios',coalesce(cat_config.valor->'horarios',excluded.valor->'horarios'),
    'teste',(excluded.valor->'teste')||jsonb_build_object('ligado',coalesce(cat_config.valor->'teste'->'ligado','false'),'premia',coalesce(cat_config.valor->'teste'->'premia','false'),
     'todos',coalesce(cat_config.valor->'teste'->'todos','false'),'direto',coalesce(cat_config.valor->'teste'->'direto','false')));

-- ───────────── Tabelas ─────────────
create table if not exists rp_pixel_private.varkhun_batalhas(
  id uuid primary key default gen_random_uuid(),
  teste boolean not null default false, dono uuid references auth.users(id) on delete cascade,
  abre timestamptz not null, inicio timestamptz not null, limite timestamptz not null,
  semente int not null default floor(random()*1000000)::int,
  vida numeric, fase2 timestamptz, fim timestamptz, resultado text check(resultado in('venceu','tempo','vazia','cancelada')),
  vencedora uuid, nome_vencedora text, placar jsonb, medida jsonb);
create unique index if not exists varkhun_batalhas_marcada on rp_pixel_private.varkhun_batalhas(inicio) where not teste;
create index if not exists varkhun_batalhas_abertas on rp_pixel_private.varkhun_batalhas(limite) where fim is null;
-- Só valem durante a luta: sem registro em disco para cada passo (unlogged). O resultado fica em varkhun_batalhas.
create unlogged table if not exists rp_pixel_private.varkhun_equipes(
  id uuid primary key default gen_random_uuid(),
  batalha_id uuid not null, guilda_id uuid, nome text not null, ordem smallint not null,
  dano numeric not null default 0, dano_em timestamptz not null default clock_timestamp(), dano_bots numeric not null default 0,
  tropa int not null default 1, bots_em timestamptz,
  marcas jsonb not null default '[]', marcas_ciclo int not null default -1,
  selo_ciclo int not null default -1, selo_desde timestamptz) with(fillfactor=50);
create unique index if not exists varkhun_equipes_guilda on rp_pixel_private.varkhun_equipes(batalha_id,guilda_id);
create unique index if not exists varkhun_equipes_ordem on rp_pixel_private.varkhun_equipes(batalha_id,ordem);
create unlogged table if not exists rp_pixel_private.varkhun_lutadores(
  batalha_id uuid not null, id uuid not null, equipe_id uuid not null, vaga smallint not null,
  dono uuid, bilhete uuid, nick text not null, classe text not null, outfit text,
  x smallint not null default 8, y smallint not null default 4, jeito smallint not null default 0,
  hp numeric not null default 100, caido timestamptz, guarda timestamptz not null default '-infinity', salto timestamptz not null default '-infinity',
  impacto int not null default -1, onda int not null default -1, bicho numeric not null default 0, bicho_ms bigint not null default 0, mordido timestamptz not null default '-infinity',
  estado jsonb not null default '{}', gesto jsonb, gesto_n int not null default 0, dano numeric not null default 0, quedas int not null default 0,
  quando timestamptz not null default clock_timestamp(), visto timestamptz not null default clock_timestamp(),
  ritmo_em timestamptz not null default clock_timestamp(), pedidos int not null default 0,
  primary key(batalha_id,id)) with(fillfactor=50);
create unique index if not exists varkhun_lutadores_vaga on rp_pixel_private.varkhun_lutadores(equipe_id,vaga);
create unlogged table if not exists rp_pixel_private.varkhun_selos(batalha_id uuid not null, ciclo int not null, equipe_id uuid not null, primary key(batalha_id,ciclo));
create table if not exists rp_pixel_private.varkhun_bonus(
  user_id uuid primary key references auth.users(id) on delete cascade,
  guilda_id uuid not null references rp_pixel_private.guildas(id) on delete cascade,
  batalha_id uuid references rp_pixel_private.varkhun_batalhas(id) on delete set null, ate timestamptz not null);
alter table rp_pixel_private.varkhun_batalhas enable row level security;
alter table rp_pixel_private.varkhun_equipes enable row level security;
alter table rp_pixel_private.varkhun_lutadores enable row level security;
alter table rp_pixel_private.varkhun_selos enable row level security;
alter table rp_pixel_private.varkhun_bonus enable row level security;
revoke all on rp_pixel_private.varkhun_batalhas,rp_pixel_private.varkhun_equipes,rp_pixel_private.varkhun_lutadores,rp_pixel_private.varkhun_selos,rp_pixel_private.varkhun_bonus from public,anon,authenticated;

-- ───────────── Regras puras (as mesmas de varkhun/regras.js; servidor/teste/varkhun.cjs compara as duas casa por casa) ─────────────
create or replace function rp_pixel_private.varkhun_ms(a timestamptz,b timestamptz) returns bigint language sql immutable set search_path='' as $$
  select floor(extract(epoch from b-a)*1000)::bigint $$;

-- A casa (x,y) leva o golpe? tipo 0 salva (casas em volta das marcas), 1 sopro, 2 eco (o contrário do sopro), 3 onda (só as duas ilhas escapam).
create or replace function rp_pixel_private.varkhun_perigo(g jsonb,tipo int,ciclo int,x int,y int,marcas jsonb) returns boolean language sql immutable set search_path='' as $$
  select case tipo
    when 0 then exists(select from jsonb_array_elements(coalesce(marcas,'[]')) m where abs(x-(m.value->>0)::int)+abs(y-(m.value->>1)::int)<=2)
    when 1 then (x+2+ciclo*2)%5<3
    when 2 then (x+2+ciclo*2)%5>=3
    else not(y between (g->'ilhaLinhas'->>0)::int and (g->'ilhaLinhas'->>1)::int and exists(select from jsonb_array_elements(g->'ilhas') i where x between (i.value->>0)::int and (i.value->>1)::int)) end $$;

-- A próxima batalha marcada cujo limite ainda não passou.
create or replace function rp_pixel_private.varkhun_proxima(g jsonb,t timestamptz) returns timestamptz language sql stable set search_path='' as $$
  select min(q.em) from (
    select (((t at time zone (g->>'fuso'))::date+d.d)+(h.value->>'hora')::time) at time zone (g->>'fuso') em
    from jsonb_array_elements(coalesce(g->'horarios','[]')) h cross join generate_series(0,7) d(d)
    where (h.value->'dias') @> to_jsonb(extract(dow from (t at time zone (g->>'fuso'))::date+d.d)::int)) q
  where q.em+make_interval(secs=>(g->>'limiteSeg')::int)>t $$;

-- De quanto em quanto tempo cada tela pergunta: cresce com o número de lutadores que fazem pedido.
create or replace function rp_pixel_private.varkhun_ritmo(g jsonb,n int) returns int language sql immutable set search_path='' as $$
  select least((g->'ritmoMs'->>'maximo')::int,(g->'ritmoMs'->>'base')::int+greatest(0,n-(g->'ritmoMs'->>'de')::int)*(g->'ritmoMs'->>'porLutador')::int) $$;

-- ───────────── O prêmio ─────────────
create or replace function rp_pixel_private.varkhun_bonus_ate(conta uuid) returns timestamptz language sql stable set search_path='' as $$
  select b.ate from rp_pixel_private.varkhun_bonus b join rp_pixel_private.guilda_membros m on m.user_id=b.user_id and m.guilda_id=b.guilda_id
  where b.user_id=conta and b.ate>clock_timestamp() $$;
-- Entra por último na ficha do herói (fazer_ficha): vale na caçada, na dungeon, nos chefes e no PvP do mapa. A ficha vence junto com o prêmio.
create or replace function rp_pixel_private.varkhun_ficha(f jsonb,conta uuid) returns jsonb language plpgsql stable set search_path='' as $$
declare a timestamptz; g jsonb;
begin
  if f is null then return f; end if;
  a:=rp_pixel_private.varkhun_bonus_ate(conta); if a is null then return f; end if;
  select valor->'bonus' into g from rp_pixel_private.cat_config where chave='varkhun'; if g is null then return f; end if;
  return f||jsonb_build_object('varkhun',a,'poder',(f->>'poder')::numeric*(1+(g->>'dano')::numeric/100),
    'def',round((f->>'def')::numeric*(1+(g->>'defesa')::numeric/100)),'mdef',round((f->>'mdef')::numeric*(1+(g->>'defesa')::numeric/100)),
    'ate',least(coalesce((f->>'ate')::timestamptz,a),a));
end $$;
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.fazer_ficha(uuid,text,jsonb)'::regprocedure);
  if position('varkhun_ficha' in src)=0 then
    antes:=src;
    src:=regexp_replace(src,'(AS \$function\$)\s*select (.*?);?\s*(\$function\$)','\1 select rp_pixel_private.varkhun_ficha(\2,conta) \3');
    if src=antes then raise exception 'varkhun: fazer_ficha mudou de forma'; end if;
    execute src;
  end if;
  -- GvG 5x5: o prêmio vale também lá, no golpe de quem tem e no de quem apanha.
  src:=pg_get_functiondef('rp_pixel_private.gvg_command(text,jsonb)'::regprocedure);
  if position('varkhun_bonus_ate' in src)=0 then
    antes:=src;
    src:=replace(src,$a$    update rp_pixel_private.gvg_lutadores set hp=greatest(0,hp-dano),$a$,
      $b$    dano:=greatest(1,round(dano*case when rp_pixel_private.varkhun_bonus_ate(me) is null then 1 else 1.1 end/case when rp_pixel_private.varkhun_bonus_ate(v.user_id) is null then 1 else 1.1 end)); -- varkhun
    update rp_pixel_private.gvg_lutadores set hp=greatest(0,hp-dano),$b$);
    if src=antes then raise exception 'varkhun: o golpe da GvG mudou de forma'; end if;
    execute src;
  end if;
end $migration$;
-- Saiu da guilda (ou entrou em outra): a ficha guardada é refeita no próximo pedido.
create or replace function rp_pixel_private.varkhun_saiu_da_guilda() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if exists(select from rp_pixel_private.varkhun_bonus b where b.user_id=old.user_id and b.ate>clock_timestamp()) then
    update rp_pixel_private.combate set ficha_ate=now()-interval '1 second' where user_id=old.user_id;
  end if;
  return null;
end $$;
drop trigger if exists varkhun_saiu_da_guilda on rp_pixel_private.guilda_membros;
create trigger varkhun_saiu_da_guilda after delete or update of guilda_id on rp_pixel_private.guilda_membros for each row execute function rp_pixel_private.varkhun_saiu_da_guilda();

-- ───────────── Fim da batalha ─────────────
-- Só a primeira chamada encerra: a linha da batalha é a trava. Quem chama já segura a própria equipe, nunca a de outra guilda.
create or replace function rp_pixel_private.varkhun_encerrar(bid uuid,como text,t timestamptz) returns void language plpgsql set search_path='' as $$
declare b rp_pixel_private.varkhun_batalhas%rowtype; v rp_pixel_private.varkhun_equipes%rowtype; g jsonb; lista jsonb;
begin
  select * into b from rp_pixel_private.varkhun_batalhas where id=bid for update;
  if b.id is null or b.fim is not null then return; end if;
  select valor into g from rp_pixel_private.cat_config where chave='varkhun';
  select jsonb_agg(jsonb_build_array(e.nome,round(e.dano),e.id) order by e.dano desc,e.dano_em) into lista from rp_pixel_private.varkhun_equipes e where e.batalha_id=bid;
  if como='venceu' then select * into v from rp_pixel_private.varkhun_equipes e where e.batalha_id=bid order by e.dano desc,e.dano_em limit 1; end if;
  update rp_pixel_private.varkhun_batalhas set fim=t,resultado=como,vencedora=v.id,nome_vencedora=v.nome,placar=lista where id=bid;
  if v.guilda_id is not null and (not b.teste or coalesce((g->'teste'->>'premia')::boolean,false)) then
    insert into rp_pixel_private.varkhun_bonus(user_id,guilda_id,batalha_id,ate)
      select m.user_id,m.guilda_id,bid,t+make_interval(hours=>(g->'bonus'->>'horas')::int) from rp_pixel_private.guilda_membros m where m.guilda_id=v.guilda_id order by m.user_id
      on conflict(user_id) do update set guilda_id=excluded.guilda_id,batalha_id=excluded.batalha_id,ate=excluded.ate;
    update rp_pixel_private.combate c set ficha_ate=now()-interval '1 second' where c.user_id in(select m.user_id from rp_pixel_private.guilda_membros m where m.guilda_id=v.guilda_id);
  end if;
end $$;

-- A batalha que vale para esta conta agora: a marcada para todos ou a de teste dela (ou da guilda dela). Cria a marcada quando a entrada abre.
create or replace function rp_pixel_private.varkhun_atual(g jsonb,conta uuid,guilda uuid,t timestamptz) returns uuid language plpgsql set search_path='' as $$
declare r uuid; em timestamptz;
begin
  select b.id into r from rp_pixel_private.varkhun_batalhas b where b.fim is null and b.limite>t-interval '30 seconds' and b.teste
    and (b.dono=conta or guilda is not null and exists(select from rp_pixel_private.varkhun_equipes e where e.batalha_id=b.id and e.guilda_id=guilda)) order by b.inicio desc limit 1;
  if r is not null then return r; end if;
  em:=rp_pixel_private.varkhun_proxima(g,t);
  if em is null or t<em-make_interval(mins=>(g->>'entradaMin')::int) then return null; end if;
  select b.id into r from rp_pixel_private.varkhun_batalhas b where b.inicio=em and not b.teste;
  if r is null then
    insert into rp_pixel_private.varkhun_batalhas(abre,inicio,limite) values(em-make_interval(mins=>(g->>'entradaMin')::int),em,em+make_interval(secs=>(g->>'limiteSeg')::int))
      on conflict(inicio) where not teste do nothing returning id into r;
    if r is null then select b.id into r from rp_pixel_private.varkhun_batalhas b where b.inicio=em and not b.teste; end if;
    perform rp_pixel_private.varkhun_faxina(t);
  end if;
  return r;
end $$;
create or replace function rp_pixel_private.varkhun_faxina(t timestamptz) returns void language plpgsql set search_path='' as $$
begin
  delete from rp_pixel_private.varkhun_lutadores l where not exists(select from rp_pixel_private.varkhun_batalhas b where b.id=l.batalha_id and b.limite>t-interval '1 hour');
  delete from rp_pixel_private.varkhun_selos s where not exists(select from rp_pixel_private.varkhun_batalhas b where b.id=s.batalha_id and b.limite>t-interval '1 hour');
  delete from rp_pixel_private.varkhun_equipes e where not exists(select from rp_pixel_private.varkhun_batalhas b where b.id=e.batalha_id and b.limite>t-interval '1 hour');
  delete from rp_pixel_private.varkhun_batalhas b where b.teste and b.limite<t-interval '1 day';
end $$;

-- Põe alguém numa equipe. Devolve a vaga, ou nulo se os lugares acabaram. Quem sumiu por mais de `sumiuMs` perde o lugar; bot de carga cede para gente.
create or replace function rp_pixel_private.varkhun_senta(g jsonb,b rp_pixel_private.varkhun_batalhas,eq uuid,quem uuid,p_dono uuid,p_nick text,p_classe text,p_outfit text,t timestamptz) returns smallint language plpgsql set search_path='' as $$
declare v smallint; l rp_pixel_private.varkhun_lutadores%rowtype; ms bigint:=rp_pixel_private.varkhun_ms(b.inicio,t); ch int;
begin
  perform 1 from rp_pixel_private.varkhun_equipes where id=eq for update;
  select * into l from rp_pixel_private.varkhun_lutadores where batalha_id=b.id and id=quem;
  if l.id is not null then
    update rp_pixel_private.varkhun_lutadores set visto=t,quando=t,classe=p_classe,outfit=p_outfit,nick=p_nick,estado=case when classe=p_classe then estado else '{}' end where batalha_id=b.id and id=quem;
    update rp_pixel_private.varkhun_equipes set tropa=tropa+1 where id=eq;
    return l.vaga;
  end if;
  select n.n into v from generate_series(0,(g->>'vagas')::int-1) n(n) left join rp_pixel_private.varkhun_lutadores x on x.equipe_id=eq and x.vaga=n.n
    where x.id is null or x.visto<t-make_interval(secs=>(g->'heroi'->>'sumiuMs')::numeric/1000) or (x.dono is not null and p_dono is null)
    order by x.id is null desc,x.dono is null,x.visto,n.n limit 1;
  if v is null then return null; end if;
  delete from rp_pixel_private.varkhun_lutadores where equipe_id=eq and vaga=v;
  ch:=(g->'ciclo'->>'total')::int;
  insert into rp_pixel_private.varkhun_lutadores(batalha_id,id,equipe_id,vaga,dono,bilhete,nick,classe,outfit,x,y,impacto,onda,quando,visto)
    values(b.id,quem,eq,v,p_dono,case when p_dono is not null then gen_random_uuid() end,p_nick,p_classe,p_outfit,(array[8,4,12,2,14,6,10,0,16,8])[v+1],case when v=9 then 2 else 4 end,
      case when ms<0 then -1 else (ms/ch)::int*4+3 end,case when ms<0 then -1 else floor((ms-(g->'bicho'->>'primeiraMs')::int)::numeric/(g->'bicho'->>'cadaMs')::int)::int end,t,t);
  update rp_pixel_private.varkhun_equipes set tropa=tropa+1 where id=eq;
  return v;
end $$;

-- ───────────── Um passo da luta ─────────────
-- Entrada: b batalha, x,y casa, j jeito (1 virado para a esquerda, 2 andando), u usos [[tecla, ms atrás]], h golpes [[alvo, força]] ('c' é o Varkhun; um
-- número é o bicho que persegue aquela vaga), i impactos [[número, x, y]], s salto, e gesto, v versão da tropa que a tela já tem, r {id,b} bot de carga.
create or replace function rp_pixel_private.varkhun_passo(me uuid,p jsonb) returns jsonb language plpgsql set search_path='' as $$
#variable_conflict use_variable
declare t timestamptz:=clock_timestamp(); quem uuid:=me; g jsonb; b rp_pixel_private.varkhun_batalhas%rowtype; e rp_pixel_private.varkhun_equipes%rowtype; l rp_pixel_private.varkhun_lutadores%rowtype;
  ms bigint; ms0 bigint; ch int; ciclo int; fase int; onde int; k int; kt bigint; ult int; tipo int; px int; py int; q jsonb; passou numeric; pg numeric; nx int; ny int; certo boolean:=false;
  dc numeric; rec jsonb:='[]'; ap jsonb; ac numeric; mult numeric; soma numeric:=0; n int; gente int; caidos int; ne int:=0; nd int:=0; fora int:=0; total numeric; novo numeric; primeiro boolean:=false;
  fim2 bigint; ficha jsonb; res jsonb; mord int; robo boolean:=false; equipe uuid; ritmo int; levou int:=0; vagas int; aux int; cura numeric; lst jsonb;
begin
  if p ? 'r' then quem:=(p->'r'->>'id')::uuid; robo:=true; end if;
  select x.equipe_id into equipe from rp_pixel_private.varkhun_lutadores x where x.batalha_id=(p->>'b')::uuid and x.id=quem;
  if equipe is null then return jsonb_build_object('fora',true); end if;
  -- A trava é da equipe: cada guilda anda sozinha, e nenhuma espera a outra.
  select * into e from rp_pixel_private.varkhun_equipes where id=equipe for update;
  t:=clock_timestamp();
  select * into l from rp_pixel_private.varkhun_lutadores x where x.batalha_id=e.batalha_id and x.id=quem;
  if l.id is null or robo and (l.dono is distinct from me or l.bilhete is distinct from (p->'r'->>'b')::uuid) then return jsonb_build_object('fora',true); end if;
  select * into b from rp_pixel_private.varkhun_batalhas x where x.id=e.batalha_id;
  -- Limite de pedidos de cada lutador: 60 a cada 10 segundos.
  if l.ritmo_em<t-interval '10 seconds' then l.ritmo_em:=t;l.pedidos:=1; else l.pedidos:=l.pedidos+1; if l.pedidos>60 then raise exception 'rapido_demais'; end if; end if;
  select valor into g from rp_pixel_private.cat_config where chave='varkhun';
  vagas:=(g->>'vagas')::int; ch:=(g->'ciclo'->>'total')::int;
  ms:=rp_pixel_private.varkhun_ms(b.inicio,t); ms0:=rp_pixel_private.varkhun_ms(b.inicio,l.quando); passou:=greatest(0,least(10,extract(epoch from t-l.quando)));
  if b.fim is not null then return rp_pixel_private.varkhun_resposta(g,b,e,l,ms,p,'[]',false,false,0); end if;

  if ms>=0 then
    if b.vida is null then
      update rp_pixel_private.varkhun_batalhas x set vida=(g->>'vidaPorGuilda')::numeric*(select count(*) from rp_pixel_private.varkhun_equipes z where z.batalha_id=b.id) where x.id=b.id and x.vida is null;
      select x.vida into b.vida from rp_pixel_private.varkhun_batalhas x where x.id=b.id;
    end if;
    ciclo:=(ms/ch)::int; fase:=(ms%ch)::int;
    -- As marcas da salva: até três da guilda, onde estão agora. Quem está de pé e presente vem primeiro; o resto cai em casas sorteadas.
    if e.marcas_ciclo<ciclo and fase>=(g->'ciclo'->'salva'->>0)::int then
      select coalesce(jsonb_agg(jsonb_build_array(z.x,z.y)),'[]') into e.marcas from (
        select w.x,w.y from (select x.x,x.y,0 o,md5(x.vaga||':'||b.semente||':'||ciclo) s from rp_pixel_private.varkhun_lutadores x where x.equipe_id=e.id and x.caido is null and x.visto>t-interval '5 seconds'
          union all select ('x'||substr(md5(b.semente||':'||ciclo||':'||n.n),1,6))::bit(24)::int%17,('x'||substr(md5(b.semente||':'||ciclo||':'||n.n),7,6))::bit(24)::int%5,1,n.n::text from generate_series(1,3) n(n)) w order by w.o,w.s limit (g->>'marcas')::int) z;
      e.marcas_ciclo:=ciclo;
    end if;
    -- Golpes de área que já caíram. A tela diz em que casa estava na hora de cada um; sem o aviso em 1,2 s, vale a última casa que o servidor viu.
    ult:=ciclo*4+case when fase>=(g->'ciclo'->'onda'->>1)::int then 3 when fase>=(g->'ciclo'->'eco'->>1)::int then 2 when fase>=(g->'ciclo'->'sopro'->>1)::int then 1 when fase>=(g->'ciclo'->'salva'->>1)::int then 0 else -1 end;
    if l.impacto<ult-6 then l.impacto:=ult-6; end if;
    while l.impacto<ult loop
      k:=l.impacto+1; tipo:=k%4; kt:=(k/4)::bigint*ch+(g->'ciclo'->(array['salva','sopro','eco','onda'])[tipo+1]->>1)::int;
      select w.value into q from jsonb_array_elements(case when jsonb_typeof(p->'i')='array' then p->'i' else '[]' end) w where (w.value->>0)::int=k limit 1;
      if q is null and ms<kt+1200 then exit; end if;
      l.impacto:=k;
      px:=coalesce((q->>1)::int,l.x); py:=coalesce((q->>2)::int,l.y);
      -- Uma casa longe demais da última conhecida não vale: ninguém anda mais de 5,5 casas por segundo, fora o salto.
      if greatest(abs(px-l.x),abs(py-l.y))>2+5.5*passou and not coalesce((p->>'s')::boolean,false) then px:=l.x;py:=l.y; end if;
      if l.caido is not null then continue; end if;
      if tipo=2 and (b.fase2 is null or rp_pixel_private.varkhun_ms(b.inicio,b.fase2)>kt-1500) then continue; end if;
      if tipo=0 and e.marcas_ciclo<>k/4 then continue; end if;
      if rp_pixel_private.varkhun_perigo(g,tipo,k/4,px,py,e.marcas) then
        l.hp:=l.hp-(g->'heroi'->>'golpeArea')::numeric*case when l.guarda>b.inicio+make_interval(secs=>kt/1000.0) then (g->'guarda'->>'area')::numeric else 1 end; levou:=levou+1;
        if l.hp<=0 then l.hp:=0;l.quedas:=l.quedas+1;l.caido:=greatest(t-interval '1 second',b.inicio+make_interval(secs=>kt/1000.0))+make_interval(secs=>(g->'heroi'->>'caidoMs')::numeric/1000); end if;
      end if;
    end loop;
  end if;
  if l.caido is not null and l.caido<=t then
    l.caido:=null;l.hp:=100;l.x:=(g->'heroi'->'volta'->>0)::int;l.y:=(g->'heroi'->'volta'->>1)::int;l.estado:=l.estado-'cd';certo:=true;l.quando:=t;
  elsif l.caido is null then
    -- Posição: o jogo diz, o servidor confere o tamanho do passo. O salto vai a qualquer casa, uma vez a cada 8 segundos.
    nx:=(p->>'x')::int; ny:=(p->>'y')::int;
    if nx between 0 and (g->>'colunas')::int-1 and ny between 0 and (g->>'linhas')::int-1 then
      if greatest(abs(nx-l.x),abs(ny-l.y))<=2+5.5*passou then l.x:=nx;l.y:=ny;
      elsif coalesce((p->>'s')::boolean,false) and l.salto<=t then l.x:=nx;l.y:=ny;l.salto:=t+make_interval(secs=>(g->'heroi'->>'saltoMs')::numeric/1000-.6);
      else certo:=true; end if;
    end if;
  end if;
  l.jeito:=coalesce((p->>'j')::int,0)&3;

  if ms>=0 then
    -- O bicho que me persegue: um por onda, repostos os que morreram. Chega em 2,6 s e morde até cair; mordido, o golpe no Varkhun sai mais fraco.
    onde:=floor((ms-(g->'bicho'->>'primeiraMs')::int)::numeric/(g->'bicho'->>'cadaMs')::int)::int;
    if onde>l.onda then
      if l.bicho<=0 then l.bicho:=(g->'bicho'->>'vida')::numeric;l.bicho_ms:=onde::bigint*(g->'bicho'->>'cadaMs')::int+(g->'bicho'->>'primeiraMs')::int; end if;
      l.onda:=onde;
    end if;
    if l.bicho>0 and l.caido is null then
      kt:=l.bicho_ms+(g->'bicho'->>'chegaMs')::int; aux:=(g->'bicho'->>'mordeMs')::int;
      mord:=greatest(0,floor((ms-kt)::numeric/aux)::int+1)-greatest(0,floor((greatest(ms0,ms-10000)-kt)::numeric/aux)::int+1);
      if mord>0 then
        l.hp:=l.hp-mord*(g->'bicho'->>'mordida')::numeric*case when l.guarda>t then (g->'guarda'->>'mordida')::numeric else 1 end;l.mordido:=t+interval '1.2 seconds';
        if l.hp<=0 then l.hp:=0;l.quedas:=l.quedas+1;l.caido:=t+make_interval(secs=>(g->'heroi'->>'caidoMs')::numeric/1000); end if;
      end if;
    end if;
    -- Golpes e habilidades: as contas de recarga e mana são as da caçada, com a ficha preparada da classe.
    dc:=(g->'classes'->l.classe->>'dano')::numeric;
    if l.caido is null and dc is not null then
      ficha:=jsonb_build_object('mp',g->'heroi'->'mana','regen',g->'heroi'->'manaSeg','ritmo',g->'classes'->l.classe->'ritmo','nivel',100);
      select r.st,r.recusas into l.estado,rec from rp_pixel_private.registrar_usos(l.estado,l.classe,ficha,coalesce(p->'u','[]'),passou) r;
      ap:=g->'apoio'->l.classe;
      if ap is not null then
        for q in select ap->(w.value->>0) from jsonb_array_elements(case when jsonb_typeof(p->'u')='array' then p->'u' else '[]' end) w where ap ? (w.value->>0) and not rec ? (w.value->>0) loop
          if q ? 'guarda' then l.guarda:=greatest(l.guarda,t+make_interval(secs=>(q->>'guarda')::numeric/1000)); end if;
          if q ? 'cura' then l.hp:=least(100,l.hp+(q->>'cura')::numeric); end if;
          if q ? 'todos' then
            update rp_pixel_private.varkhun_lutadores x set hp=least(100,x.hp+(q->>'todos')::numeric),guarda=case when q ? 'guardaTodos' then greatest(x.guarda,t+make_interval(secs=>(q->>'guardaTodos')::numeric/1000)) else x.guarda end
              where x.equipe_id=e.id and x.id<>l.id and x.caido is null and x.hp<100 and x.visto>t-interval '5 seconds' and greatest(abs(x.x-l.x),abs(x.y-l.y))<=(q->>'raio')::int;
          end if;
        end loop;
      end if;
      mult:=case when e.selo_ciclo=ciclo and fase>=(g->'ciclo'->'aberto'->>0)::int then (g->'selo'->>'dobro')::numeric else 1 end*case when l.mordido>t then (g->'bicho'->>'enfraquece')::numeric else 1 end;
      for q in select w.value from jsonb_array_elements(case when jsonb_typeof(p->'h')='array' then p->'h' else '[]' end) w limit 14 loop
        select r.st,r.aceito into l.estado,ac from rp_pixel_private.gastar(l.estado,left(q->>0,3),(q->>1)::numeric) r;
        if ac<=0 then continue; end if;
        if q->>0='c' then soma:=soma+ac*dc*mult;
        elsif q->>0 ~ '^[0-9]$' then
          if (q->>0)::int=l.vaga then l.bicho:=greatest(0,l.bicho-ac*dc);
          else update rp_pixel_private.varkhun_lutadores x set bicho=greatest(0,x.bicho-ac*dc) where x.equipe_id=e.id and x.vaga=(q->>0)::int and x.bicho>0; end if;
        end if;
      end loop;
    end if;
  end if;
  if p ? 'e' and jsonb_typeof(p->'e')='array' and octet_length((p->'e')::text)<120 then l.gesto:=p->'e';l.gesto_n:=l.gesto_n+1; end if;

  if ms>=0 then
    -- Quem da guilda está aqui, de pé e em qual ilha. As linhas dos outros são as do último passo deles.
    select count(*),count(*) filter(where x.caido is not null),count(*) filter(where w.ilha=0),count(*) filter(where w.ilha=1) into gente,caidos,ne,nd
      from rp_pixel_private.varkhun_lutadores x cross join lateral (select case when x.id=l.id then rp_pixel_private.varkhun_ilha(g,l.x,l.y) else rp_pixel_private.varkhun_ilha(g,x.x,x.y) end ilha) w
      where x.equipe_id=e.id and (x.id=l.id or x.visto>t-make_interval(secs=>(g->'heroi'->>'sumiuMs')::numeric/1000));
    if l.caido is not null then caidos:=greatest(caidos,1); end if;
    -- Bots que completam: um dano fixo por segundo para cada lugar vazio. Se a guilda ficou sem ninguém, só os últimos 5 segundos contam.
    n:=case when (g->'bots'->>'completam')::boolean then greatest(0,vagas-gente) else 0 end;
    if n>0 then
      pg:=greatest(0,least(5,extract(epoch from t-greatest(coalesce(e.bots_em,b.inicio),b.inicio))));
      ac:=n*pg*(g->'bots'->>'dano')::numeric*case when e.selo_ciclo=ciclo and fase>=(g->'ciclo'->'aberto'->>0)::int then (g->'selo'->>'dobro')::numeric else 1 end;
      e.dano_bots:=e.dano_bots+ac;
    else ac:=0; end if;
    e.bots_em:=t;
    -- Os selos gêmeos: cinco em cada ilha por meio segundo. Os bots completam onde falta, então basta que ninguém de pé esteja fora delas nem sobre numa.
    if e.selo_ciclo<ciclo and fase>=(g->'ciclo'->'selos'->>0)::int and fase<(g->'ciclo'->'selos'->>1)::int then
      aux:=(g->'selo'->>'porIlha')::int;
      if caidos=0 and ne<=aux and nd<=aux and ne+nd+n>=2*aux then
        if e.selo_desde is null then e.selo_desde:=t;
        elsif t>=e.selo_desde+make_interval(secs=>(g->'selo'->>'seguraMs')::numeric/1000) then
          e.selo_ciclo:=ciclo;e.selo_desde:=null;
          insert into rp_pixel_private.varkhun_selos(batalha_id,ciclo,equipe_id) values(b.id,ciclo,e.id) on conflict do nothing;
          get diagnostics aux=row_count; primeiro:=aux>0;
          if primeiro then ac:=ac+(g->>'vidaPorGuilda')::numeric*(g->'selo'->>'primeiro')::numeric; end if;
        end if;
      else e.selo_desde:=null; end if;
    end if;
    if soma+ac>0 then
      -- O dano nunca passa da vida que resta.
      select coalesce(sum(x.dano),0) into total from rp_pixel_private.varkhun_equipes x where x.batalha_id=b.id;
      novo:=least(soma+ac,greatest(0,b.vida-total));
      if novo>0 then l.dano:=l.dano+least(soma,novo);e.dano:=e.dano+novo;e.dano_em:=t; end if;
    end if;
  end if;
  l.quando:=t;l.visto:=t;
  update rp_pixel_private.varkhun_lutadores x set x=l.x,y=l.y,jeito=l.jeito,hp=l.hp,caido=l.caido,guarda=l.guarda,salto=l.salto,impacto=l.impacto,onda=l.onda,bicho=l.bicho,bicho_ms=l.bicho_ms,mordido=l.mordido,
    estado=l.estado,gesto=l.gesto,gesto_n=l.gesto_n,dano=l.dano,quedas=l.quedas,quando=t,visto=t,ritmo_em=l.ritmo_em,pedidos=l.pedidos where x.batalha_id=b.id and x.id=l.id;
  update rp_pixel_private.varkhun_equipes x set dano=e.dano,dano_em=e.dano_em,dano_bots=e.dano_bots,bots_em=e.bots_em,marcas=e.marcas,marcas_ciclo=e.marcas_ciclo,selo_ciclo=e.selo_ciclo,selo_desde=e.selo_desde where x.id=e.id;
  -- Continua contando como online na guilda e na party, e fora do mapa, sem gastar uma escrita a cada passo.
  if not robo then update rp_pixel_private.players set updated_at=t,joined_world=false,moving=false where user_id=me and (joined_world or updated_at<t-interval '5 seconds'); end if;
  if ms>=0 then
    select coalesce(sum(x.dano),0) into total from rp_pixel_private.varkhun_equipes x where x.batalha_id=b.id;
    if b.fase2 is null and total>=b.vida/2 then
      update rp_pixel_private.varkhun_batalhas x set fase2=t where x.id=b.id and x.fase2 is null;
      select x.fase2 into b.fase2 from rp_pixel_private.varkhun_batalhas x where x.id=b.id;
    end if;
    if total>=b.vida-.5 then perform rp_pixel_private.varkhun_encerrar(b.id,'venceu',t);
    elsif t>=b.limite then perform rp_pixel_private.varkhun_encerrar(b.id,'tempo',t); end if;
    if total>=b.vida-.5 or t>=b.limite then select * into b from rp_pixel_private.varkhun_batalhas x where x.id=b.id; end if;
  end if;
  return rp_pixel_private.varkhun_resposta(g,b,e,l,ms,p,rec,certo,primeiro,levou);
end $$;

create or replace function rp_pixel_private.varkhun_ilha(g jsonb,px int,py int) returns int language sql immutable set search_path='' as $$
  select case when py not between (g->'ilhaLinhas'->>0)::int and (g->'ilhaLinhas'->>1)::int then null
    when px between (g->'ilhas'->0->>0)::int and (g->'ilhas'->0->>1)::int then 0 when px between (g->'ilhas'->1->>0)::int and (g->'ilhas'->1->>1)::int then 1 end $$;

-- A resposta, com nomes de uma letra: ela vai duas vezes por segundo para cada lutador. Nomes, classes e roupas só quando a tropa muda.
create or replace function rp_pixel_private.varkhun_resposta(g jsonb,b rp_pixel_private.varkhun_batalhas,e rp_pixel_private.varkhun_equipes,l rp_pixel_private.varkhun_lutadores,ms bigint,p jsonb,rec jsonb,certo boolean,primeiro boolean,levou int) returns jsonb language plpgsql stable set search_path='' as $$
declare t timestamptz:=clock_timestamp(); r jsonb; outros jsonb; placar jsonb; soma numeric; n int; selou uuid; cc int;
begin
  select jsonb_agg(round(x.dano) order by x.ordem),sum(x.dano),jsonb_agg(x.selo_ciclo order by x.ordem) into placar,soma,r from rp_pixel_private.varkhun_equipes x where x.batalha_id=b.id;
  cc:=case when ms>=0 then (ms/(g->'ciclo'->>'total')::int)::int else -1 end;
  r:=jsonb_build_object('t',ms,'g',placar,'s',r);
  if b.vida is not null then r:=r||jsonb_build_object('c',round(greatest(0,b.vida-coalesce(soma,0)))); end if;
  if b.fase2 is not null then r:=r||jsonb_build_object('f',rp_pixel_private.varkhun_ms(b.inicio,b.fase2)); end if;
  if e.marcas_ciclo=cc and cc>=0 then r:=r||jsonb_build_object('m',e.marcas); end if;
  select o.equipe_id into selou from rp_pixel_private.varkhun_selos o where o.batalha_id=b.id and o.ciclo=cc and cc>=0;
  if selou is not null then r:=r||jsonb_build_object('q',(select x.ordem from rp_pixel_private.varkhun_equipes x where x.id=selou)); end if;
  select jsonb_agg(jsonb_build_array(x.vaga,x.x,x.y,x.jeito,case when x.caido is null then ceil(x.hp) else 0 end,round(x.bicho),x.bicho_ms,x.gesto_n,x.gesto) order by x.vaga) into outros
    from rp_pixel_private.varkhun_lutadores x where x.equipe_id=e.id and x.id<>l.id and x.visto>t-make_interval(secs=>(g->'heroi'->>'sumiuMs')::numeric/1000);
  if outros is not null then r:=r||jsonb_build_object('p',outros); end if;
  r:=r||jsonb_build_object('e',jsonb_build_array(ceil(l.hp),case when l.caido is null then 0 else greatest(1,rp_pixel_private.varkhun_ms(t,l.caido)) end,round(l.bicho),l.bicho_ms,round(l.dano),round(coalesce((l.estado->>'mp')::numeric,(g->'heroi'->>'mana')::numeric)),l.quedas,levou));
  if certo then r:=r||jsonb_build_object('o',jsonb_build_array(l.x,l.y)); end if;
  if rec<>'[]' then r:=r||jsonb_build_object('n',rec); end if;
  if primeiro then r:=r||jsonb_build_object('1',true); end if;
  if coalesce((p->>'v')::int,-1)<>e.tropa then
    r:=r||jsonb_build_object('v',e.tropa,'eu',l.vaga,'time',e.ordem,'vida',b.vida,'guildas',(select jsonb_agg(x.nome order by x.ordem) from rp_pixel_private.varkhun_equipes x where x.batalha_id=b.id),
      'tropa',(select jsonb_agg(jsonb_build_array(x.vaga,x.id,x.nick,x.classe,x.outfit,(x.dono is not null)::int) order by x.vaga) from rp_pixel_private.varkhun_lutadores x where x.equipe_id=e.id));
  end if;
  if ms<0 or ms%8000<700 or p ? 'k' then
    select count(*) filter(where x.visto>t-interval '10 seconds') into n from rp_pixel_private.varkhun_lutadores x where x.batalha_id=b.id;
    r:=r||jsonb_build_object('k',case when ms<-3000 then (g->'ritmoMs'->>'preparo')::int else rp_pixel_private.varkhun_ritmo(g,n) end,'w',n,'vida',b.vida);
    if ms<0 then r:=r||jsonb_build_object('guildas',(select jsonb_agg(x.nome order by x.ordem) from rp_pixel_private.varkhun_equipes x where x.batalha_id=b.id)); end if;
  end if;
  if b.fim is not null then
    r:=r||jsonb_build_object('fim',jsonb_build_object('como',b.resultado,'quem',b.nome_vencedora,'nossa',b.vencedora is not distinct from e.id and b.vencedora is not null,'placar',(select jsonb_agg(jsonb_build_array(w.value->0,w.value->1,(w.value->>2)::uuid=e.id) order by w.ordinality) from jsonb_array_elements(b.placar) with ordinality w),
      'premio',b.vencedora=e.id and e.guilda_id is not null and (not b.teste or coalesce((g->'teste'->>'premia')::boolean,false)),'teste',b.teste));
  end if;
  return r;
end $$;

-- ───────────── Entrada única: status, entrar, passo, sair, teste ─────────────
create or replace function rp_pixel_private.varkhun_command(op text,payload jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); t timestamptz:=clock_timestamp(); g jsonb; b rp_pixel_private.varkhun_batalhas%rowtype; guilda uuid; nome text; bid uuid; eq uuid; v smallint; pl rp_pixel_private.players%rowtype;
  em timestamptz; ult rp_pixel_private.varkhun_batalhas%rowtype; dev boolean; r jsonb; n int; i int; j int; robos jsonb:='[]'; cls text[]; nid uuid; ate timestamptz; quantos int;
begin
  if me is null then raise exception 'authentication_required'; end if;
  if payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>4096 then raise exception 'invalid_payload'; end if;
  if op='passo' then return rp_pixel_private.varkhun_passo(me,payload); end if;
  if op is null or op not in('status','entrar','sair','teste','parar','medida') then raise exception 'invalid_operation'; end if;
  select valor into g from rp_pixel_private.cat_config where chave='varkhun';
  -- `todos` é só para o banco de teste: lá qualquer conta abre a batalha com bots.
  dev:=coalesce((g->'teste'->>'ligado')::boolean,false) and (coalesce((g->'teste'->>'todos')::boolean,false) or rp_pixel_private.conta_dev(me));
  select m.guilda_id,gg.nome into guilda,nome from rp_pixel_private.guilda_membros m join rp_pixel_private.guildas gg on gg.id=m.guilda_id where m.user_id=me;
  if op='sair' then
    -- O lugar volta para um bot (ou para outro da guilda). O dano já feito fica com a guilda.
    delete from rp_pixel_private.varkhun_lutadores l using rp_pixel_private.varkhun_batalhas x where l.id=me and x.id=l.batalha_id and x.fim is null returning l.equipe_id into eq;
    update rp_pixel_private.varkhun_equipes set tropa=tropa+1 where id=eq;
    return jsonb_build_object('saiu',true);
  end if;
  -- Fim da batalha de teste: quanto o jogo aguentou, visto pela tela de quem abriu (pedidos, espera, erros). Só números, guardados na linha da batalha.
  if op='medida' then
    if not dev then raise exception 'so_dev'; end if;
    update rp_pixel_private.varkhun_batalhas x set medida=(select jsonb_object_agg(left(m.key,12),round(m.value::text::numeric)) from jsonb_each(payload->'m') m where jsonb_typeof(m.value)='number') where x.id=(payload->>'b')::uuid and x.teste and x.dono=me and x.medida is null;
    return jsonb_build_object('ok',true);
  end if;
  if op='parar' then
    if not dev then raise exception 'so_dev'; end if;
    update rp_pixel_private.varkhun_batalhas x set fim=t,resultado='cancelada',placar='[]' where x.teste and x.dono=me and x.fim is null;
    return jsonb_build_object('parou',true);
  end if;
  if op in('entrar','teste') then
    select * into pl from rp_pixel_private.players where user_id=me;
    if pl.user_id is null then raise exception 'enter_online_first'; end if;
    if not g->'classes' ? pl.class_id then raise exception 'classe_invalida'; end if;
  end if;
  if op='teste' then
    if not dev then raise exception 'so_dev'; end if;
    perform pg_advisory_xact_lock(89263453);
    update rp_pixel_private.varkhun_batalhas x set fim=t,resultado='cancelada',placar='[]' where x.teste and x.dono=me and x.fim is null;
    perform rp_pixel_private.varkhun_faxina(t);
    em:=t+make_interval(secs=>greatest(3,least(120,coalesce((payload->>'preparo')::int,(g->'teste'->>'preparoSeg')::int))));
    insert into rp_pixel_private.varkhun_batalhas(teste,dono,abre,inicio,limite) values(true,me,t,em,em+make_interval(secs=>(g->>'limiteSeg')::int)) returning * into b;
    insert into rp_pixel_private.varkhun_equipes(batalha_id,guilda_id,nome,ordem) values(b.id,guilda,coalesce(nome,'Sua guilda'),0) returning id into eq;
    v:=rp_pixel_private.varkhun_senta(g,b,eq,me,null,pl.nick,pl.class_id,pl.outfit,t);
    -- Os bots de carga: uma parte fica com quem abriu, o resto se divide entre as guildas rivais. Cada um recebe um bilhete, e a tela faz os pedidos deles.
    n:=greatest(0,least((g->'teste'->>'robos')::int,coalesce((payload->>'robos')::int,(g->'teste'->>'robos')::int)));
    select array_agg(x.value order by md5(x.value||b.semente)) into cls from jsonb_array_elements_text(g->'bots'->'classes') x; -- só as classes que se pode escolher hoje
    quantos:=least((g->'teste'->>'comigo')::int,n); i:=0;
    for j in 0..jsonb_array_length(g->'teste'->'rivais') loop
      if j>0 then
        insert into rp_pixel_private.varkhun_equipes(batalha_id,nome,ordem) values(b.id,g->'teste'->'rivais'->>(j-1),j) returning id into eq;
        quantos:=ceil((n-i)::numeric/(jsonb_array_length(g->'teste'->'rivais')-j+1))::int;
      end if;
      for v in 1..least(quantos,(g->>'vagas')::int-case when j=0 then 1 else 0 end) loop
        i:=i+1; nid:=gen_random_uuid();
        perform rp_pixel_private.varkhun_senta(g,b,eq,nid,me,'Bot '||i,cls[(i-1)%array_length(cls,1)+1],null,t);
      end loop;
    end loop;
    select jsonb_agg(jsonb_build_object('id',l.id,'b',l.bilhete,'c',l.classe,'n',l.nick,'v',l.vaga,'g',e2.ordem) order by e2.ordem,l.vaga) into robos
      from rp_pixel_private.varkhun_lutadores l join rp_pixel_private.varkhun_equipes e2 on e2.id=l.equipe_id where l.batalha_id=b.id and l.dono=me;
    return jsonb_build_object('batalha',b.id,'semente',b.semente,'t',rp_pixel_private.varkhun_ms(b.inicio,clock_timestamp()),'limite',(g->>'limiteSeg')::int*1000,'teste',true,'robos',coalesce(robos,'[]'));
  end if;
  bid:=rp_pixel_private.varkhun_atual(g,me,guilda,t);
  if bid is not null then select * into b from rp_pixel_private.varkhun_batalhas where id=bid; end if;
  if op='entrar' then
    if b.id is null or b.fim is not null then raise exception 'varkhun_fechado'; end if;
    if guilda is null and not b.teste then raise exception 'sem_guilda'; end if;
    select x.id into eq from rp_pixel_private.varkhun_equipes x where x.batalha_id=b.id and (x.guilda_id=guilda or b.teste and b.dono=me and x.ordem=0) limit 1;
    if eq is null then
      if t>=b.inicio then raise exception 'ja_comecou'; end if;
      perform 1 from rp_pixel_private.varkhun_batalhas where id=b.id for update;
      insert into rp_pixel_private.varkhun_equipes(batalha_id,guilda_id,nome,ordem) values(b.id,guilda,nome,(select count(*) from rp_pixel_private.varkhun_equipes x where x.batalha_id=b.id)) on conflict(batalha_id,guilda_id) do nothing returning id into eq;
      if eq is null then select x.id into eq from rp_pixel_private.varkhun_equipes x where x.batalha_id=b.id and x.guilda_id=guilda; end if;
    end if;
    v:=rp_pixel_private.varkhun_senta(g,b,eq,me,null,pl.nick,pl.class_id,pl.outfit,t);
    if v is null then raise exception 'guilda_cheia'; end if;
    return jsonb_build_object('batalha',b.id,'semente',b.semente,'t',rp_pixel_private.varkhun_ms(b.inicio,clock_timestamp()),'limite',(g->>'limiteSeg')::int*1000,'teste',b.teste);
  end if;
  -- status
  select * into ult from rp_pixel_private.varkhun_batalhas x where x.fim is not null and not x.teste and x.resultado<>'cancelada' order by x.inicio desc limit 1;
  em:=coalesce(b.inicio,rp_pixel_private.varkhun_proxima(g,t));
  ate:=rp_pixel_private.varkhun_bonus_ate(me);
  return jsonb_build_object('horarios',g->'horarios','inicio',case when em is not null then rp_pixel_private.varkhun_ms(t,em) end,'entradaMin',g->'entradaMin','guilda',guilda,'nome',nome,
    'batalha',case when b.id is not null and b.fim is null then jsonb_build_object('id',b.id,'teste',b.teste,'guildas',(select jsonb_agg(jsonb_build_array(x.nome,(select count(*) from rp_pixel_private.varkhun_lutadores l where l.equipe_id=x.id and l.visto>t-interval '10 seconds')) order by x.ordem) from rp_pixel_private.varkhun_equipes x where x.batalha_id=b.id),
      'dentro',exists(select from rp_pixel_private.varkhun_lutadores l where l.batalha_id=b.id and l.id=me)) end,
    'bonus',case when ate is not null then rp_pixel_private.varkhun_ms(t,ate) end,'premio',g->'bonus','dev',dev,'direto',dev and coalesce((g->'teste'->>'direto')::boolean,false),
    'ultima',case when ult.id is not null then jsonb_build_object('quem',ult.nome_vencedora,'como',ult.resultado,'em',ult.inicio,'placar',(select jsonb_agg(jsonb_build_array(w.value->0,w.value->1) order by w.ordinality) from jsonb_array_elements(ult.placar) with ordinality w)) end);
end $$;

create or replace function public.rp_varkhun(op text,payload jsonb default '{}') returns jsonb
language plpgsql set search_path to '' as $$
declare texto text; codigo text;
begin
  -- O passo tem o limite dele, por lutador; as outras portas usam o da guilda.
  if op is distinct from 'passo' then perform rp_pixel_private.contar_pedido('guilda'); end if;
  begin
    return rp_pixel_private.varkhun_command(op,payload);
  exception when others then get stacked diagnostics texto=message_text,codigo=returned_sqlstate;
  end;
  perform set_config('response.status','400',true);
  return jsonb_build_object('code',codigo,'message',texto);
end $$;
revoke all on function rp_pixel_private.varkhun_ms(timestamptz,timestamptz),rp_pixel_private.varkhun_perigo(jsonb,int,int,int,int,jsonb),rp_pixel_private.varkhun_proxima(jsonb,timestamptz),rp_pixel_private.varkhun_ritmo(jsonb,int),
  rp_pixel_private.varkhun_bonus_ate(uuid),rp_pixel_private.varkhun_ficha(jsonb,uuid),rp_pixel_private.varkhun_saiu_da_guilda(),rp_pixel_private.varkhun_encerrar(uuid,text,timestamptz),rp_pixel_private.varkhun_atual(jsonb,uuid,uuid,timestamptz),
  rp_pixel_private.varkhun_faxina(timestamptz),rp_pixel_private.varkhun_senta(jsonb,rp_pixel_private.varkhun_batalhas,uuid,uuid,uuid,text,text,text,timestamptz),rp_pixel_private.varkhun_passo(uuid,jsonb),rp_pixel_private.varkhun_ilha(jsonb,int,int),
  rp_pixel_private.varkhun_resposta(jsonb,rp_pixel_private.varkhun_batalhas,rp_pixel_private.varkhun_equipes,rp_pixel_private.varkhun_lutadores,bigint,jsonb,jsonb,boolean,boolean,int),
  rp_pixel_private.varkhun_command(text,jsonb),public.rp_varkhun(text,jsonb) from public,anon,authenticated;
grant execute on function rp_pixel_private.varkhun_command(text,jsonb),public.rp_varkhun(text,jsonb) to authenticated;
