-- O servidor passa a ser a verdade do jogo.
-- O navegador envia o que o jogador tentou fazer (usar, acertar, comprar, vender, equipar) e recebe o resultado.
-- Nível, XP, ouro, abates, poções, mochila, equipamento, saque, forja, dano, recarga, mana e Ecos são calculados aqui.
-- Este arquivo só ACRESCENTA. As funções antigas continuam iguais até servidor/trancar.sql.
-- Ordem: autoridade.sql → catalogo.sql → seguranca.sql → publicar o jogo → trancar.sql. Para voltar: desfazer-autoridade.sql.
begin;

-- Cópia de segurança dos personagens antes da mudança.
create table if not exists rp_pixel_private.copia_antes_da_autoridade as
  select user_id,active,data,saved_at,now() copiado from rp_pixel_private.world_accounts;
alter table rp_pixel_private.copia_antes_da_autoridade enable row level security;

-- ───────────── Catálogo: preenchido por catalogo.sql a partir do próprio jogo ─────────────
create table if not exists rp_pixel_private.cat_itens(
  id text primary key, base text not null, slot text, nivel int not null, classes text[], maos int not null default 0,
  kit boolean not null, premium boolean not null, eco boolean not null, eco_de text, fonte text, chance numeric, raridade int not null,
  grupo text, loja text, preco int, venda int not null, forja text, forja_custo int, mana int, atributos jsonb not null);
create index if not exists cat_itens_fonte on rp_pixel_private.cat_itens(fonte) where fonte is not null;
create table if not exists rp_pixel_private.cat_criaturas(
  id text primary key, nivel int not null, xp int not null, ouro int not null, chefe boolean not null,
  unidades int not null, vida int not null, def int not null, mdef int not null, resist jsonb not null, eco boolean not null);
-- Mercado entre jogadores: cada linha é um anúncio. Vendido ou cancelado, a linha fica como histórico.
create table if not exists rp_pixel_private.mercado(id bigint generated always as identity primary key,
  vendedor uuid not null references auth.users(id) on delete cascade, nome text not null, item text not null,
  preco bigint not null check(preco between 1 and 100000000), criado timestamptz not null default now(),
  vendido timestamptz, comprador uuid, recebido boolean not null default false,
  marca text, marca_dados jsonb); -- marca de Poeira Estelar da peça: sai da carteira de quem vende e entra na de quem compra
create index if not exists mercado_ativos on rp_pixel_private.mercado(item,preco) where vendido is null;
alter table rp_pixel_private.mercado enable row level security;
revoke all on rp_pixel_private.mercado from public,anon,authenticated,service_role;
create table if not exists rp_pixel_private.cat_espolio(criatura text not null, item text not null, chance numeric not null, primary key(criatura,item));
alter table rp_pixel_private.cat_espolio enable row level security;
create table if not exists rp_pixel_private.cat_herois(
  id text primary key, hp int not null, mp int not null, dano int not null, ritmo numeric not null, alcance int not null,
  def int not null, mdef int not null, tipo text not null, inicio text[] not null);
create table if not exists rp_pixel_private.cat_habilidades(
  heroi text, tecla text, custo int not null, recarga numeric not null, por_alvo numeric not null, primary key(heroi,tecla));
create table if not exists rp_pixel_private.cat_areas(
  id int primary key, chave text not null, nivel int not null, caca boolean not null, xp numeric not null, ouro numeric not null);

-- Estado de combate do herói em jogo: mana, recargas, série de abates e Eco vivo.
create table if not exists rp_pixel_private.combate(
  user_id uuid primary key references auth.users(id) on delete cascade,
  heroi text not null, ficha jsonb not null, ficha_ate timestamptz, estado jsonb not null default '{}', quando timestamptz not null default now());

-- Livro-razão do ouro: toda entrada e saída com saldo antes e depois. Só aceita linha nova.
-- Abates são somados e anotados juntos (a cada 10 min ou antes da próxima operação), então a conta sempre fecha.
create table if not exists rp_pixel_private.livro_razao(
  id bigint generated always as identity primary key, quando timestamptz not null default clock_timestamp(), user_id uuid not null, heroi text not null,
  tipo text not null, valor bigint not null, antes bigint not null, depois bigint not null, detalhe jsonb not null default '{}', ip text,
  check(antes+valor=depois));
create index if not exists livro_razao_conta on rp_pixel_private.livro_razao(user_id,heroi,id);
create or replace function rp_pixel_private.livro_so_cresce() returns trigger language plpgsql set search_path to '' as $$
begin raise exception 'livro_razao não pode ser alterado'; end $$;
drop trigger if exists livro_so_cresce on rp_pixel_private.livro_razao;
create trigger livro_so_cresce before update or delete or truncate on rp_pixel_private.livro_razao for each statement execute function rp_pixel_private.livro_so_cresce();

-- Pedidos por conta em janelas de 10 segundos. O jogo usa cerca de 50.
create table if not exists rp_pixel_private.ritmo(user_id uuid primary key references auth.users(id) on delete cascade,inicio timestamptz not null,pedidos int not null);

alter table rp_pixel_private.livro_razao enable row level security;
alter table rp_pixel_private.ritmo enable row level security;
alter table rp_pixel_private.cat_itens enable row level security;
alter table rp_pixel_private.cat_criaturas enable row level security;
alter table rp_pixel_private.cat_herois enable row level security;
alter table rp_pixel_private.cat_habilidades enable row level security;
alter table rp_pixel_private.cat_areas enable row level security;
alter table rp_pixel_private.combate enable row level security;
-- Estas três já existiam sem RLS. Ninguém tinha acesso direto, mas a regra fica igual para todas.
alter table rp_pixel_private.world_accounts enable row level security;
alter table rp_pixel_private.world_shares enable row level security;
alter table rp_pixel_private.world_spawns enable row level security;

-- `rev` muda a cada alteração do personagem. O navegador só recebe a ficha de novo quando a dele está velha.
alter table rp_pixel_private.world_accounts add column if not exists rev bigint not null default 0;
alter table rp_pixel_private.boss_wins add column if not exists pago boolean not null default true;
alter table rp_pixel_private.boss_wins alter column pago set default false;

-- ───────────── Personagem ─────────────
create or replace function rp_pixel_private.inteiro(v text,minimo bigint,maximo bigint,padrao bigint) returns bigint
language sql immutable set search_path to '' as $$
  select case when v ~ '^-?[0-9]{1,15}(\.[0-9]+)?$' then greatest(minimo,least(maximo,floor(v::numeric)::bigint)) else padrao end
$$;

create or replace function rp_pixel_private.proximo_nivel(nivel int) returns int
language sql immutable set search_path to '' as $$ select 50*nivel*nivel-150*nivel+200 $$;

-- Mochila e equipamento em pares [item, marca]. A marca é a identidade do exemplar trabalhado com Poeira Estelar.
-- Lotes: itens que não se vestem (poções, espólios, materiais) empilham até 100 por espaço da mochila.
-- A mochila continua guardada com uma entrada por unidade; o que muda é a conta dos espaços ocupados.
create or replace function rp_pixel_private.ocupa(bag jsonb) returns int
language sql stable set search_path to '' as $$
  select coalesce(sum(case when i.id is not null and i.slot is null then ceil(g.n/100.0) else g.n end),0)::int
  from (select v as id,count(*) as n from jsonb_array_elements_text(case when jsonb_typeof(bag)='array' then bag else '[]'::jsonb end) v group by v) g
  left join rp_pixel_private.cat_itens i on i.id=g.id
$$;
-- A mochila fica cheia para este item? (um lote com menos de 100 ainda recebe mais um sem gastar espaço)
create or replace function rp_pixel_private.cheia(bag jsonb,item text,espaco int) returns boolean
language sql stable set search_path to '' as $$
  select rp_pixel_private.ocupa(coalesce(bag,'[]'::jsonb)||to_jsonb(item))>espaco
$$;
-- Só os ids de uma bolsa aberta ([id,marca] por entrada).
create or replace function rp_pixel_private.ids(bolsa jsonb) returns jsonb
language sql immutable set search_path to '' as $$
  select coalesce(jsonb_agg(e.value->0 order by e.o),'[]'::jsonb) from jsonb_array_elements(bolsa) with ordinality e(value,o)
$$;
revoke all on function rp_pixel_private.ocupa(jsonb),rp_pixel_private.cheia(jsonb,text,int),rp_pixel_private.ids(jsonb) from public,anon,authenticated;

create or replace function rp_pixel_private.abrir_bolsa(c jsonb,heroi text,nivel int) returns jsonb
language plpgsql stable set search_path to '' as $$
declare k text; v text; marca text; usadas text[]:='{}'; eq jsonb:='{}'; solta jsonb:='[]'; bolsa jsonb:='[]'; n int; i rp_pixel_private.cat_itens%rowtype; par jsonb;
begin
  for k,v in select e.key,e.value from jsonb_each_text(case when jsonb_typeof(c->'equipment')='object' then c->'equipment' else '{}' end) e loop
    select * into i from rp_pixel_private.cat_itens where id=v;
    if not found then continue; end if;
    marca:=c->'starKeys'->'equipment'->>k;
    if marca !~ '^[0-9a-f]{24}$' or marca=any(usadas) then marca:=null; end if;
    if marca is not null then usadas:=usadas||marca; end if;
    par:=jsonb_build_array(i.id,marca);
    -- O segundo anel guarda um anel comum na chave ring2.
    if (i.slot is distinct from k and not (k='ring2' and i.slot='ring')) or rp_pixel_private.motivo(i,heroi,nivel,eq) is not null then solta:=solta||jsonb_build_array(par);
    else eq:=eq||jsonb_build_object(k,par); end if;
  end loop;
  n:=0;
  for v in select e.value from jsonb_array_elements_text(case when jsonb_typeof(c->'bag')='array' then c->'bag' else '[]' end) with ordinality e(value,o) order by o loop
    if exists(select from rp_pixel_private.cat_itens where id=v) then
      marca:=c->'starKeys'->'bag'->>(n::text);
      if marca !~ '^[0-9a-f]{24}$' or marca=any(usadas) then marca:=null; end if;
      if marca is not null then usadas:=usadas||marca; end if;
      bolsa:=bolsa||jsonb_build_array(jsonb_build_array(v,marca));
    end if;
    n:=n+1;
  end loop;
  return jsonb_build_object('eq',eq,'bolsa',bolsa||solta);
end $$;

create or replace function rp_pixel_private.fechar_bolsa(c jsonb,b jsonb) returns jsonb
language sql immutable set search_path to '' as $$
  select c||jsonb_build_object(
    'equipment',(select coalesce(jsonb_object_agg(key,value->0),'{}') from jsonb_each(b->'eq')),
    'bag',(select coalesce(jsonb_agg(value->0 order by o),'[]') from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)),
    'starKeys',jsonb_build_object(
      'equipment',(select coalesce(jsonb_object_agg(key,value->1) filter(where value->>1 is not null),'{}') from jsonb_each(b->'eq')),
      'bag',(select coalesce(jsonb_object_agg((o-1)::text,value->1) filter(where value->>1 is not null),'{}') from jsonb_array_elements(b->'bolsa') with ordinality e(value,o))))
$$;

-- Encantamento ativo na arma: soma 10% do golpe como o elemento encantado.
create or replace function rp_pixel_private.encanto_da_arma(e jsonb,c jsonb) returns jsonb
language sql stable set search_path to '' as $$
  select case when (c->'encantos'->'weapon'->>'ate')::numeric>extract(epoch from clock_timestamp())
    then e||jsonb_build_object(c->'encantos'->'weapon'->>'el',coalesce((e->>(c->'encantos'->'weapon'->>'el'))::numeric,0)+10) else e end
$$;
revoke all on function rp_pixel_private.encanto_da_arma(jsonb,jsonb) from public,anon,authenticated;

-- Por que este herói não pode vestir o item. Nulo quando pode.
create or replace function rp_pixel_private.motivo(i rp_pixel_private.cat_itens,heroi text,nivel int,eq jsonb) returns text
language sql stable set search_path to '' as $$
  select case
    when i.slot is null then 'nao_equipavel'
    when i.classes is not null and not heroi=any(i.classes) then 'outra_classe'
    when nivel<i.nivel then 'nivel_baixo'
    when i.premium then 'premium'
    -- aljava, grimório e orbe (maos -1) acompanham arma de duas mãos; os outros itens de mão secundária não
    when i.maos=2 and eq ? 'offhand' and (select maos from rp_pixel_private.cat_itens where id=eq->'offhand'->>0)<>-1 then 'tire_o_escudo'
    when i.slot='offhand' and i.maos<>-1 and (select maos from rp_pixel_private.cat_itens where id=eq->'weapon'->>0)=2 then 'duas_maos'
  end
$$;

-- Atributos finais. Mesmas contas de getStats e stars.apply no jogo.
create or replace function rp_pixel_private.fazer_ficha(conta uuid,heroi text,c jsonb) returns jsonb
language plpgsql stable set search_path to '' as $$
declare h rp_pixel_private.cat_herois%rowtype; w rp_pixel_private.star_wallets%rowtype; n int; s record; desperto text; e record;
  bonus jsonb; elem jsonb; resist jsonb; tipo text; poder int; critico int; vamp int; fonte int; vital int; passo int; crit numeric; haste numeric; ate timestamptz;
begin
  select * into strict h from rp_pixel_private.cat_herois where id=heroi;
  select * into w from rp_pixel_private.star_wallets where owner_id=conta and hero=heroi;
  n:=greatest(0,(c->>'level')::int-1);
  if w.activated+interval '1 hour'>clock_timestamp() then desperto:=w.active_tag; end if;
  with usado as materialized(
    select i.*, c->'starKeys'->'equipment'->>q.key marca,
      case when i.eco_de is not null and c->'starKeys'->'equipment'->>q.key=desperto and w.marks->desperto->>'piece'=i.base
        then (select atributos from rp_pixel_private.cat_itens where id=i.eco_de) else i.atributos end a
    from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value),
  escolhas as (select w.marks->u.marca->>'choice' escolha from usado u
    where u.marca is not null and w.marks->u.marca->>'piece'=u.base and w.marks->u.marca->>'slot'=u.slot)
  select (select sum((a->>'atk')::numeric) from usado) atk,(select sum((a->>'def')::numeric) from usado) def,(select sum((a->>'mdef')::numeric) from usado) mdef,
    (select sum((a->>'hp')::numeric) from usado) hp,(select sum((a->>'mp')::numeric) from usado) mp,(select sum((a->>'haste')::numeric) from usado) haste,
    (select sum((a->>'capacity')::numeric) from usado) cap,(select sum((a->>'crit')::numeric) from usado) crit,
    (select max(a->>'kind') from usado where slot='weapon') kind,
    (select jsonb_object_agg(k,t) from (select x.key k,sum(x.value::numeric) t from usado,jsonb_each_text(a->'bonus') x group by 1) z) bonus,
    (select jsonb_object_agg(k,t) from (select x.key k,sum(x.value::numeric) t from usado,jsonb_each_text(a->'elements') x group by 1) z) elem,
    (select count(*) from escolhas where escolha='power') power,(select count(*) from escolhas where escolha='critical') critical,
    (select count(*) from escolhas where escolha='mana') mana,
    (select bool_or(marca=desperto) from usado) acordado into s;
  return jsonb_build_object('atk',h.dano+3*n+coalesce(s.atk,0),'def',h.def+floor(.25*n)+coalesce(s.def,0),'mdef',h.mdef+floor(.8*n)+coalesce(s.mdef,0),
    'kind',coalesce(s.kind,h.tipo),'hp',h.hp+10*n+coalesce(s.hp,0),'mp',h.mp+12*n+coalesce(s.mp,0),
    'ritmo',greatest(.45,h.ritmo/(1+least(40,coalesce(s.haste,0))/100)),'espacos',19+coalesce(s.cap,0),
    'crit',least(100,coalesce(s.crit,0)+3*s.critical),'poder',1+.03*s.power,'regen',3.4+case s.mana when 0 then 0 when 1 then 4 when 2 then 6 else 7 end,
    'bonus',coalesce(s.bonus,'{}'),'elementos',rp_pixel_private.encanto_da_arma(coalesce(s.elem,'{}'),c),
    'ate',case when s.acordado then w.activated+interval '1 hour' end);
end $$;

-- Dano de um golpe de força 1 contra a criatura, já com defesa e resistência.
create or replace function rp_pixel_private.forca(f jsonb,m rp_pixel_private.cat_criaturas) returns numeric
language sql immutable set search_path to '' as $$
  with b as (select (f->>'atk')::numeric*(f->>'poder')::numeric n),
  partes as (
    select f->>'kind' k,n v from b
    union all select x.key,n*x.value::numeric/100 from b,jsonb_each_text(f->'elementos') x
    union all select x.key,n*x.value::numeric/greatest(1,(f->>'atk')::numeric) from b,jsonb_each_text(f->'bonus') x)
  select sum(v*100/(100+case when k in('slash','pierce','blunt','physical') then m.def else m.mdef end)
    *(1-greatest(-60,least(80,coalesce((m.resist->>k)::numeric,0)))/100)) from partes
$$;

-- ───────────── Recompensa: XP, ouro, nível e saque ─────────────
-- modo: caca, sala (chefe) ou eco. `grau` é o da elite. `partes` é quantos dividem.
create or replace function rp_pixel_private.premiar(inout c jsonb,inout st jsonb,heroi text,f jsonb,criatura text,area int,grau int,partes int,risco boolean,modo text,nivel_eco int,out premio jsonb)
language plpgsql volatile set search_path to '' as $$
declare m rp_pixel_private.cat_criaturas%rowtype; z rp_pixel_private.cat_areas%rowtype; agora numeric:=extract(epoch from clock_timestamp());
  lv int:=(c->>'level')::int; xp bigint:=(c->>'xp')::bigint; ouro bigint:=(c->>'gold')::bigint; abates bigint:=(c->>'kills')::bigint; pocoes int:=(c->>'pots')::int;
  lv0 int:=lv; base_xp numeric; raw int; ganho_xp int; ganho_ouro int; serie int; bonus boolean; limite int; espaco int:=(f->>'espacos')::int; taxa numeric;
  itens jsonb:='[]'; perdidos jsonb:='[]'; i rp_pixel_private.cat_itens%rowtype; achado text; raros boolean; sorte numeric; troca int:=0;
begin
  select * into strict m from rp_pixel_private.cat_criaturas where id=criatura;
  select * into z from rp_pixel_private.cat_areas where id=area;
  if modo<>'caca' or z.id is null then z.xp:=1;z.ouro:=1;z.nivel:=1; end if;
  bonus:=coalesce(risco,false) and modo<>'sala';
  taxa:=case when bonus then 1.5 else 1 end;
  base_xp:=case modo when 'eco' then round(m.xp*.65+nivel_eco*10) else round(m.xp*(array[1,1.4,1.9,2.7,4])[grau+1]) end;
  raw:=greatest(1,floor(greatest(1,round(base_xp*z.xp))/partes));
  ganho_ouro:=case when modo='eco' then round((round(m.ouro*.7)+floor(random()*7))*case when bonus then 1.2 else 1 end)
    when modo='sala' then m.ouro+floor(random()*7)
    else round((2+greatest(1,m.nivel)*.44+(z.nivel-1)*.23)*(.8+random()*.4)::numeric*(array[1,1.5,2,3,5])[grau+1]*z.ouro*case when bonus then 1.2 else 1 end) end;
  ganho_ouro:=greatest(1,floor(ganho_ouro::numeric/partes));
  -- Série de abates: +4% por abate seguido na mesma região, até 20%.
  serie:=case when coalesce((st->'serie'->>'ate')::numeric,0)>=agora and (st->'serie'->>'area')::int=area then (st->'serie'->>'n')::int+1 else 1 end;
  st:=st||jsonb_build_object('serie',jsonb_build_object('n',serie,'ate',agora+8,'area',area));
  ganho_xp:=round(greatest(1,floor(greatest(1,round(base_xp*z.xp*taxa))/partes))*(1+least(20,(serie-1)*4)/100.0));
  abates:=abates+1;ouro:=least(1000000000,ouro+ganho_ouro);xp:=xp+ganho_xp;
  while lv<1000 and xp>=rp_pixel_private.proximo_nivel(lv) loop
    xp:=xp-rp_pixel_private.proximo_nivel(lv);lv:=lv+1;-- poção não vem mais de subir de nível: só comprando
  end loop;
  if lv>=1000 then xp:=least(xp,rp_pixel_private.proximo_nivel(lv)-1); end if;
  if lv>lv0 then st:=st||jsonb_build_object('mp',(f->>'mp')::numeric+12*(lv-lv0)); end if;

  if modo='eco' then
    sorte:=random();
    achado:='eco-'||substr(criatura,3)||case when sorte<.03*taxa then '-trofeu' when sorte<least(1,.25*taxa) then '-parte' else '-vestigio' end;
    for i in select * from rp_pixel_private.cat_itens t where t.id=achado or (t.fonte='eco-'||substr(criatura,3) and t.slot is not null and t.base=t.id and random()<least(1,t.chance*taxa)) loop
      if rp_pixel_private.cheia(c->'bag',i.id,espaco+(case when i.slot is not null then 3 else 0 end)) then
        ouro:=least(1000000000,ouro+i.venda);troca:=troca+i.venda;perdidos:=perdidos||to_jsonb(i.id);
      else c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(i.id));itens:=itens||to_jsonb(i.id); end if;
    end loop;
  else
    if m.chefe then
      for i in select * from rp_pixel_private.cat_itens t where t.fonte=criatura and t.base=t.id and random()<t.chance loop
        if rp_pixel_private.cheia(c->'bag',i.id,espaco+3) then perdidos:=perdidos||to_jsonb(i.id);
        else c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(i.id));itens:=itens||to_jsonb(i.id); end if;
      end loop;
      limite:=lv;
    else limite:=least(lv+3,greatest(1,m.nivel+3+3*grau)); end if;
    achado:=null;
    if abates%5=0 then achado:='ferro-ritual'; end if;
    -- Espólio próprio do monstro: cada item da lista dele tem a sua chance. Com a mochila cheia, vira ouro pelo preço de venda.
    for i in select t.* from rp_pixel_private.cat_espolio e join rp_pixel_private.cat_itens t on t.id=e.item where e.criatura=premiar.criatura and random()<least(1,e.chance*taxa) loop
      if rp_pixel_private.cheia(c->'bag',i.id,espaco) then ouro:=least(1000000000,ouro+i.venda);troca:=troca+i.venda;perdidos:=perdidos||to_jsonb(i.id);
      else c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(i.id));itens:=itens||to_jsonb(i.id); end if;
    end loop;
    if achado is not null then
      if rp_pixel_private.cheia(c->'bag',achado,espaco) then perdidos:=perdidos||to_jsonb(achado);
      else c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(achado));itens:=itens||to_jsonb(achado); end if;
    end if;
    if rp_pixel_private.ocupa(c->'bag')<espaco and random()<(case when m.chefe then .20 else least(1,(array[.08,.12,.16,.20,.24])[grau+1]*taxa) end) then
      -- Primeiro a raridade (Comum 50%, Incomum 28%, Raro 13%, Épico 6%, Lendário 2,5%, Mítico 0,5%), depois a peça:
      -- a mais rara que houver até a sorteada (até o nível do monstro + 3, de qualquer classe: quem não usa vende ou troca no
      -- Mercado), de preferência perto do nível.
      sorte:=random();
      select t.id into achado from rp_pixel_private.cat_itens t
        where t.kit and t.base=t.id and t.fonte is null and t.slot is not null and not t.premium and t.nivel<=limite
          and t.raridade<=case when sorte<.005 then 5 when sorte<.03 then 4 when sorte<.09 then 3 when sorte<.22 then 2 when sorte<.5 then 1 else 0 end
        order by t.raridade desc,(t.nivel>=limite-30) desc,random() limit 1;
      if found then c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(achado));itens:=itens||to_jsonb(achado); end if;
    end if;
  end if;
  c:=c||jsonb_build_object('level',lv,'xp',xp,'gold',ouro,'kills',abates,'pots',pocoes);
  premio:=jsonb_build_object('criatura',criatura,'modo',modo,'xp',ganho_xp,'raw',raw,'ouro',ganho_ouro,'niveis',lv-lv0,'itens',itens,'perdidos',perdidos,'troca',troca,'serie',serie,'partes',partes);
end $$;

-- ───────────── Golpes: o que foi usado, se podia e quanto vale ─────────────
-- Cada uso aceito soma a força da habilidade a um saldo. Cada alvo só pode receber o saldo dos últimos 8 segundos, uma vez.
create or replace function rp_pixel_private.registrar_usos(inout st jsonb,heroi text,f jsonb,usos jsonb,passou numeric,out recusas jsonb)
language plpgsql volatile set search_path to '' as $$
declare u jsonb; k text; h rp_pixel_private.cat_habilidades%rowtype; agora numeric:=extract(epoch from clock_timestamp()); tc numeric; pronto numeric; espera numeric; forca numeric;
  mp numeric; maximo numeric:=(f->>'mp')::numeric; cd jsonb:=coalesce(st->'cd','{}'); soma numeric:=coalesce((st->>'soma')::numeric,0); piso numeric:=coalesce((st->>'piso')::numeric,0);
  hist jsonb:=coalesce(st->'hist','[]'); x jsonb; novo jsonb:='[]'; custo numeric;
begin
  recusas:='[]';
  mp:=least(maximo,coalesce((st->>'mp')::numeric,maximo)+greatest(0,least(30,passou))*(f->>'regen')::numeric);
  for u in select e.value from jsonb_array_elements(case when jsonb_typeof(usos)='array' then usos else '[]' end) e limit 40 loop
    k:=u->>0;
    select * into h from rp_pixel_private.cat_habilidades a where a.heroi=registrar_usos.heroi and a.tecla=k;
    if not found then continue; end if;
    tc:=agora-least(4,greatest(0,coalesce((u->>1)::numeric,0)/1000));
    pronto:=coalesce((cd->>k)::numeric,0);espera:=h.recarga;forca:=h.por_alvo;
    -- Custo de mana: o da ficha mais uma parte da mana máxima (Q 2%, E 3%, R 4%, F 5%). Mesma conta de custoMana() em arts.js.
    custo:=h.custo+case when h.custo>0 then round(maximo*case k when 'q' then .02 when 'e' then .03 when 'r' then .04 when 'f' then .05 else 0 end) else 0 end;
    if k='a' then
      espera:=(f->>'ritmo')::numeric;
      if heroi='viking' then
        espera:=greatest(.3,espera/(case when tc<coalesce((st->>'frenesi')::numeric,0) then 1.45 else 1 end*case when tc<coalesce((st->>'furia')::numeric,0) then 1.35 else 1 end));
        forca:=case when tc<coalesce((st->>'runa')::numeric,0) then 1.3 else 1 end+case when tc<coalesce((st->>'furia')::numeric,0) then .25 else 0 end;
      end if;
      espera:=espera*.95;
    end if;
    -- Folga para a variação da rede. O próximo uso conta do horário certo, então a folga não acumula.
    if tc<pronto-(case when k='a' then .6 else .4 end) or mp+6+maximo*.08<custo then recusas:=recusas||to_jsonb(k);continue; end if;
    mp:=greatest(0,mp-custo);
    cd:=cd||jsonb_build_object(k,round(greatest(tc,pronto)+espera,3));
    if heroi='viking' then
      if k='q' then st:=st||jsonb_build_object('runa',tc+30.5); elsif k='e' then st:=st||jsonb_build_object('frenesi',tc+6.5); elsif k='f' then st:=st||jsonb_build_object('furia',tc+30.5); end if;
    end if;
    if forca>0 then soma:=soma+forca+.02;hist:=hist||jsonb_build_array(jsonb_build_array(round(agora,2),soma)); end if;
    st:=st||jsonb_build_object('luta',round(agora,2));
  end loop;
  for x in select e.value from jsonb_array_elements(hist) e loop
    if (x->>0)::numeric<agora-8 then piso:=greatest(piso,(x->>1)::numeric); else novo:=novo||jsonb_build_array(x); end if;
  end loop;
  st:=st||jsonb_build_object('mp',round(mp,2),'cd',cd,'soma',soma,'piso',piso,'hist',novo,
    'alvos',(select coalesce(jsonb_object_agg(key,value),'{}') from jsonb_each(coalesce(st->'alvos','{}')) where value::numeric>piso));
end $$;

-- Quanto deste golpe cabe no saldo do alvo.
create or replace function rp_pixel_private.gastar(inout st jsonb,alvo text,pedido numeric,out aceito numeric)
language plpgsql immutable set search_path to '' as $$
declare usado numeric:=greatest((st->>'piso')::numeric,coalesce((st->'alvos'->>alvo)::numeric,0));
begin
  aceito:=greatest(0,least(coalesce(pedido,0),(st->>'soma')::numeric-usado));
  if aceito<.005 then aceito:=0; return; end if;
  st:=jsonb_set(st,array['alvos',alvo],to_jsonb(usado+aceito));
end $$;

create or replace function rp_pixel_private.anotar(conta uuid,heroi text,tipo text,antes bigint,depois bigint,detalhe jsonb) returns void
language sql volatile set search_path to '' as $$
  insert into rp_pixel_private.livro_razao(user_id,heroi,tipo,valor,antes,depois,detalhe,ip)
  select conta,heroi,tipo,depois-antes,antes,depois,coalesce(detalhe,'{}'),left(split_part(coalesce(nullif(current_setting('request.headers',true),''),'{}')::jsonb->>'x-forwarded-for',',',1),45)
$$;

create or replace function rp_pixel_private.somar_ganho(st jsonb,antes jsonb,depois jsonb) returns jsonb
language sql stable set search_path to '' as $$
  select st||jsonb_build_object('ganho',jsonb_build_object('ouro',coalesce((st->'ganho'->>'ouro')::bigint,0)+(depois->>'gold')::bigint-(antes->>'gold')::bigint,
    'abates',coalesce((st->'ganho'->>'abates')::int,0)+(depois->>'kills')::int-(antes->>'kills')::int,
    'desde',coalesce(st->'ganho'->'desde',to_jsonb(round(extract(epoch from clock_timestamp()))))))
$$;

-- Passa para o livro o ouro de abates acumulado em `estado`.
create or replace function rp_pixel_private.fechar_caca(inout st jsonb,conta uuid,heroi text,saldo bigint)
language plpgsql volatile set search_path to '' as $$
declare g bigint:=(st->'ganho'->>'ouro')::bigint;
begin
  if g is null then return; end if;
  perform rp_pixel_private.anotar(conta,heroi,'caca',saldo-g,saldo,jsonb_build_object('abates',st->'ganho'->'abates'));
  st:=st-'ganho';
end $$;

-- ───────────── Entrada única ─────────────
create or replace function rp_pixel_private.jogo_command(op text,payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path to '' as $$
declare
  me uuid:=auth.uid(); sid_in text:=auth.jwt()->>'session_id'; tab uuid; t timestamptz:=clock_timestamp(); agora numeric:=extract(epoch from clock_timestamp());
  conta rp_pixel_private.world_accounts%rowtype; comb rp_pixel_private.combate%rowtype; a rp_pixel_private.players%rowtype;
  ch text; c jsonb; c0 jsonb; st jsonb; f jsonb; b jsonb; res jsonb:='{}'; premios jsonb:='[]'; premio jsonb; criticos jsonb:='[]'; recusas jsonb; g jsonb; x jsonb;
  mob rp_pixel_private.olimpo_spawns%rowtype; m rp_pixel_private.cat_criaturas%rowtype; i rp_pixel_private.cat_itens%rowtype;
  aceito numeric; dano numeric; total numeric; golpe int; grau int; unidade jsonb:='{}'; quem uuid[]; acertou boolean:=false; falhou boolean:=false; material text; oferta rp_pixel_private.mercado%rowtype; risco boolean; area int; passou numeric; vivo jsonb; seg numeric; perigo numeric;
  n int; k text; marca text; erro text; detalhe jsonb:='{}'; na_vila boolean; poeira int:=0; ids int[]; carteira rp_pixel_private.star_wallets%rowtype;
begin
  if me is null or sid_in is null or coalesce(auth.jwt()->>'is_anonymous','false')='true'
     or not exists(select from auth.sessions s where s.id::text=sid_in and s.user_id=me) then raise exception 'authentication_required'; end if;
  if op is null or payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>65536 then raise exception 'invalid_payload'; end if;
  -- O limite de pedidos fica em public.rp_jogo (seguranca.sql).
  if op='load' then return rp_pixel_private.world_command('load'); end if;
  tab:=(payload->>'lease')::uuid;
  -- Mesma ordem de travas de world_command. Evita que dois jogadores esperem um pelo outro.
  if op in('join','sync','leave','team','hit','respawn') then perform pg_advisory_xact_lock(89263452); end if;

  if op='join' then
    res:=rp_pixel_private.world_command('join',payload);
    select * into conta from rp_pixel_private.world_accounts where user_id=me for update;
    perform rp_pixel_private.reservar_nome(me,conta.data->>'nick');
    ch:=conta.active; c:=conta.data->'characters'->ch;
    c:=c||jsonb_build_object('level',rp_pixel_private.inteiro(c->>'level',1,1000,1));
    c:=c||jsonb_build_object('xp',rp_pixel_private.inteiro(c->>'xp',0,rp_pixel_private.proximo_nivel((c->>'level')::int)-1,0),
      'gold',rp_pixel_private.inteiro(c->>'gold',0,1000000000,0),'kills',rp_pixel_private.inteiro(c->>'kills',0,1000000000,0),'pots',rp_pixel_private.inteiro(c->>'pots',0,1000000,5));
    if jsonb_typeof(c->'bag') is distinct from 'array' then
      c:=c||jsonb_build_object('equipment','{}'::jsonb,'bag',(select to_jsonb(inicio) from rp_pixel_private.cat_herois where id=ch)); end if;
    c:=rp_pixel_private.fechar_bolsa(c,rp_pixel_private.abrir_bolsa(c,ch,(c->>'level')::int));
    f:=rp_pixel_private.fazer_ficha(me,ch,c);
    select * into comb from rp_pixel_private.combate where user_id=me for update;
    st:=case when comb.heroi=ch then comb.estado-'eco' else '{}' end;
    if comb.user_id is not null and comb.heroi<>ch and comb.estado ? 'ganho' then
      perform rp_pixel_private.fechar_caca(comb.estado,me,comb.heroi,(conta.data->'characters'->comb.heroi->>'gold')::bigint); end if;
    if st ? 'vida' then c:=c||jsonb_build_object('hp',st->'vida','mp',floor((st->>'mp')::numeric)); end if;
    if not exists(select from rp_pixel_private.livro_razao l where l.user_id=me and l.heroi=ch) then
      perform rp_pixel_private.anotar(me,ch,'saldo_inicial',0,(c->>'gold')::bigint,jsonb_build_object('nivel',c->'level')); end if;
    c0:=c;
    -- Vitória em sala de chefe que ainda não foi paga (a conexão caiu antes do prêmio).
    for k in update rp_pixel_private.boss_wins set pago=true where player=me and hero=ch and not pago returning boss loop
      select p.c,p.st,p.premio into c,st,premio from rp_pixel_private.premiar(c,st,ch,f,k,-1,0,1,false,'sala',null) p;
      premios:=premios||jsonb_build_array(premio);
      st:=rp_pixel_private.somar_ganho(st,c0,c);c0:=c;
    end loop;
    if premios<>'[]' then f:=rp_pixel_private.fazer_ficha(me,ch,c); end if;
    update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',ch],c),rev=rev+1,saved_at=t where user_id=me returning * into conta;
    insert into rp_pixel_private.combate(user_id,heroi,ficha,ficha_ate,estado,quando) values(me,ch,f,(f->>'ate')::timestamptz,st,t)
      on conflict(user_id) do update set heroi=ch,ficha=f,ficha_ate=excluded.ficha_ate,estado=st,quando=t;
    return jsonb_build_object('state',conta.data,'rev',conta.rev,'ficha',f,'premios',premios,'mp',st->'mp');
  end if;

  if tab is null then raise exception 'invalid_lease'; end if;
  select * into conta from rp_pixel_private.world_accounts where user_id=me for update;
  if conta.lease is distinct from tab or conta.sid is distinct from sid_in then raise exception 'session_replaced'; end if;
  ch:=conta.active; c:=conta.data->'characters'->ch; c0:=c;
  if op='leave' then
    select estado into st from rp_pixel_private.combate where user_id=me for update;
    if st ? 'ganho' then st:=rp_pixel_private.fechar_caca(st,me,ch,(c->>'gold')::bigint);update rp_pixel_private.combate set estado=st where user_id=me; end if;
    if st ? 'vida' then update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',ch],c||jsonb_build_object('hp',st->'vida','mp',floor((st->>'mp')::numeric))),saved_at=t where user_id=me; end if;
    return rp_pixel_private.world_command('leave',payload);
  elsif op in('team','hit','respawn') then return rp_pixel_private.world_command(op,payload);
  end if;
  select * into comb from rp_pixel_private.combate where user_id=me and heroi=ch for update;
  if not found then raise exception 'session_replaced'; end if;
  st:=comb.estado; f:=comb.ficha;
  if comb.ficha_ate<=t then f:=rp_pixel_private.fazer_ficha(me,ch,c); end if;
  passou:=extract(epoch from t-comb.quando);
  select * into a from rp_pixel_private.players where user_id=me;

  if op='sync' then
    if payload->>'class_id' is distinct from ch then raise exception 'invalid_class'; end if;
    -- 1. Usos e golpes. `batch` garante que um pacote reenviado não conte duas vezes.
    x:=case when (payload->>'batch')::int>conta.last_batch then payload else '{}' end;
    select r.st,r.recusas into st,recusas from rp_pixel_private.registrar_usos(st,ch,f,x->'usos',passou) r;
    if x<>'{}' and a.user_id is not null then
      update rp_pixel_private.world_accounts set last_batch=(payload->>'batch')::int where user_id=me;
      select array_agg((e.value->>0)::int) into ids from (select value from jsonb_array_elements(coalesce(x->'hits','[]')) limit 32) e;
      perform 1 from rp_pixel_private.olimpo_spawns s where s.i=any(ids) order by s.i for update;
      for g in select value from jsonb_array_elements(coalesce(x->'hits','[]')) limit 32 loop
        select * into mob from rp_pixel_private.olimpo_spawns where olimpo_spawns.i=(g->>0)::int;
        if not found or mob.generation is distinct from (g->>1)::int or mob.wakes>t or a.hp<=0 or a.y<1536 or floor(a.y/2048)<>mob.hy/64
          or greatest(abs(a.x-coalesce(mob.x,mob.hx*32+16)),abs(a.y-coalesce(mob.y,mob.hy*32+16)))>32*(case when (select alcance from rp_pixel_private.cat_herois where id=ch)>1 then 7 else 5 end+5) then continue; end if;
        select r.st,r.aceito into st,aceito from rp_pixel_private.gastar(st,mob.i::text,(g->>2)::numeric) r;
        if aceito<=0 then continue; end if;
        acertou:=true;
        select * into strict m from rp_pixel_private.cat_criaturas where id=mob.kind;
        if not unidade ? mob.kind then unidade:=unidade||jsonb_build_object(mob.kind,rp_pixel_private.forca(f,m)); end if;
        dano:=aceito*(unidade->>mob.kind)::numeric;
        grau:=rp_pixel_private.elite_grade(mob.i,mob.generation);
        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);
        if random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array(mob.i,round(dano*.5)));dano:=dano*1.5; end if;
        -- A vida no banco usa as unidades do mapa. A fração vira sorteio, então a média fica exata.
        golpe:=floor(greatest(1,round(dano))*mob.maxhp/total+random()::numeric);
        if golpe<=0 then continue; end if;
        if coalesce(mob.hp,mob.maxhp)>golpe then
          update rp_pixel_private.olimpo_spawns s set hp=coalesce(s.hp,s.maxhp)-golpe where s.i=mob.i;
        else
          update rp_pixel_private.olimpo_spawns s set hp=null,wakes=t+make_interval(secs=>mob.cooldown),generation=generation+1,x=null,y=null,owner_id=null,seen=null,act=null where s.i=mob.i;
          select array_agg(pl.user_id) into quem from rp_pixel_private.players pl
            where (pl.user_id=me or pl.user_id in (select m2.user_id from rp_pixel_private.party_members m1 join rp_pixel_private.party_members m2 using(party_id) where m1.user_id=me))
              and pl.joined_world and floor(pl.y/2048)=floor(a.y/2048) and pl.hp>0 and (pl.user_id=me or pl.updated_at>t-interval '5 seconds') and abs(pl.x-a.x)<640 and abs(pl.y-a.y)<480;
          insert into rp_pixel_private.olimpo_shares(owner_id,hero,spawn,generation,fraction,ts,risk)
            select pl.user_id,pl.class_id,mob.i,mob.generation+1,cardinality(quem),t,pl.hunt_pvp and pl.level>150 and pl.y>=2048 and not rp_pixel_private.olimpo_safe(pl.x,pl.y)
            from rp_pixel_private.players pl where pl.user_id=any(quem) on conflict do nothing;
        end if;
      end loop;
    end if;
    -- 2. Presença, posição e criaturas continuam na função original, sem golpes e com o nível do servidor.
    res:=rp_pixel_private.world_command('sync',(payload-'hits'-'usos'-'batch')||jsonb_build_object('level',c->'level'));
    select * into a from rp_pixel_private.players where user_id=me;
    area:=floor(a.y/2048); risco:=coalesce((res->'self'->>'risk')::boolean,false);
    res:=jsonb_set(res,'{mobs}',(select coalesce(jsonb_agg(v||jsonb_build_array(rp_pixel_private.elite_grade((v->>0)::int,(v->>1)::int))),'[]') from jsonb_array_elements(coalesce(res->'mobs','[]')) v));
    -- Horário de cada posição. É o que deixa o movimento dos outros contínuo na tela.
    res:=res||jsonb_build_object('agora',round(extract(epoch from clock_timestamp())*1000),'players',(select coalesce(jsonb_agg(v||jsonb_build_object('t',
      (select round(extract(epoch from pl.updated_at)*1000) from rp_pixel_private.players pl where pl.user_id=(v->>'id')::uuid))),'[]') from jsonb_array_elements(res->'players') v));
    -- 3. Recompensas. A geração que chega é a da PRÓXIMA criatura.
    for g in select value from jsonb_array_elements(coalesce(res->'shares','[]')) loop
      select * into mob from rp_pixel_private.olimpo_spawns where olimpo_spawns.i=(g->>0)::int;
      if not found then continue; end if;
      grau:=rp_pixel_private.elite_grade(mob.i,(g->>1)::int-1);
      select p.c,p.st,p.premio into c,st,premio from rp_pixel_private.premiar(c,st,ch,f,mob.kind,mob.hy/64,grau,(g->>2)::int,(g->>3)::boolean,'caca',null) p;
      premios:=premios||jsonb_build_array(premio||jsonb_build_object('i',mob.i,'g',g->1));
      if mob.hy>=64 then poeira:=poeira+(array[0,1,3,6,12])[grau+1]; end if;
    end loop;
    if poeira>0 then
      insert into rp_pixel_private.star_wallets(owner_id,hero,dust,revision) values(me,ch,poeira,1)
        on conflict(owner_id,hero) do update set dust=star_wallets.dust+poeira,revision=star_wallets.revision+1;
    end if;
    -- 4. Eco pessoal: 1% por minuto de combate (até 1,5% em risco), do nível 150 em diante.
    vivo:=st->'eco';
    if vivo is not null and ((vivo->>'area')::int<>area or (vivo->>'ate')::numeric<agora or coalesce((payload->>'morto')::boolean,false)) then vivo:=null; end if;
    if vivo is not null and x<>'{}' then
      for g in select value from jsonb_array_elements(coalesce(x->'eco','[]')) limit 4 loop
        if g->>0 is distinct from vivo->>'id' or (vivo->>'hp')::numeric<=0 then continue; end if;
        select r.st,r.aceito into st,aceito from rp_pixel_private.gastar(st,'eco',(g->>1)::numeric) r;
        if aceito<=0 then continue; end if;
        select * into strict m from rp_pixel_private.cat_criaturas where id=vivo->>'tipo';
        dano:=aceito*rp_pixel_private.forca(f,m);
        if random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array('eco',round(dano*.5)));dano:=dano*1.5; end if;
        vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-greatest(1,round(dano)))));
      end loop;
      if (vivo->>'hp')::numeric<=0 then
        select p.c,p.st,p.premio into c,st,premio from rp_pixel_private.premiar(c,st,ch,f,vivo->>'tipo',area,0,1,risco,'eco',(vivo->>'nivel')::int) p;
        premios:=premios||jsonb_build_array(premio||jsonb_build_object('i','eco','g',vivo->'id'));vivo:=null;
      end if;
    end if;
    if acertou then st:=st||jsonb_build_object('caca_ate',agora+8); end if;
    if vivo is null and coalesce((st->>'caca_ate')::numeric,0)>=agora and exists(select from rp_pixel_private.cat_areas where id=area and caca)
       and not rp_pixel_private.olimpo_safe(a.x,a.y) and ((c->>'level')::int>400 or ((c->>'level')::int>=150 and coalesce((c->'ecos'->>'on')::boolean,false))) then
      seg:=coalesce((st->>'eco_seg')::numeric,0); perigo:=coalesce((st->>'eco_risco')::numeric,0); dano:=least(1,greatest(0,passou));
      if risco then perigo:=perigo+least(dano,60-seg); end if;
      seg:=seg+dano;
      if seg>=60 then
        if random()<.01+.005*least(1,perigo/60) then
          select * into m from rp_pixel_private.cat_criaturas cr where cr.eco order by random() limit 1;
          n:=(c->>'level')::int; total:=round(42*n+m.unidades*.6);
          vivo:=jsonb_build_object('id',gen_random_uuid(),'tipo',m.id,'nivel',n,'hp',total,'max',total,'area',area,'ate',round(agora+720,1));
        end if;
        seg:=seg-60; perigo:=case when risco then seg else 0 end;
      end if;
      st:=st||jsonb_build_object('eco_seg',round(seg,2),'eco_risco',round(perigo,2));
    end if;
    st:=st-'eco'; if vivo is not null then st:=st||jsonb_build_object('eco',vivo); end if;
    if jsonb_typeof(payload->'vida')='number' then st:=st||jsonb_build_object('vida',greatest(1,least((f->>'hp')::numeric,floor((payload->>'vida')::numeric)))); end if;
    if (payload->>'outfit') ~ '^[a-z0-9_]{1,24}$' and a.outfit=payload->>'outfit' and c->>'outfit' is distinct from a.outfit then c:=c||jsonb_build_object('outfit',a.outfit); end if;
    if (c->>'level')::int<>(c0->>'level')::int or comb.ficha_ate<=t then f:=rp_pixel_private.fazer_ficha(me,ch,c); end if;
    if c is distinct from c0 then
      update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',ch],c||jsonb_build_object('hp',coalesce(st->'vida',c->'hp',to_jsonb(1)),'mp',floor((st->>'mp')::numeric))),
        rev=rev+1,saved_at=t where user_id=me returning * into conta;
    end if;
    if premios<>'[]' then st:=rp_pixel_private.somar_ganho(st,c0,c); end if;
    if (st->'ganho'->>'desde')::numeric<agora-600 then st:=rp_pixel_private.fechar_caca(st,me,ch,(c->>'gold')::bigint); end if;
    update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st,quando=t where user_id=me;
    res:=(res-'shares')||jsonb_build_object('premios',premios,'criticos',criticos,'recusas',recusas,'mp',st->'mp','eco',vivo,'rev',conta.rev);
    if coalesce((payload->>'rev')::bigint,-1)<>conta.rev then res:=res||jsonb_build_object('heroi',conta.data->'characters'->ch,'ficha',f); end if;
    if poeira>0 or payload->>'stellar'='true' then
      select * into carteira from rp_pixel_private.star_wallets where owner_id=me and hero=ch;
      res:=res||jsonb_build_object('stellar',jsonb_build_object('dust',coalesce(carteira.dust,0),'marks',coalesce(carteira.marks,'{}'),'tag',carteira.active_tag,
        'start',coalesce(floor(extract(epoch from carteira.activated)*1000),0),'now',floor(extract(epoch from t)*1000),'revision',coalesce(carteira.revision,0),'earned',poeira));
    end if;
    return res;
  end if;

  if op='sala' then
    if payload->>'op' is distinct from 'fight' then return rp_pixel_private.boss_room_command(payload->>'op',payload-'op'); end if;
    select r.st,r.recusas into st,recusas from rp_pixel_private.registrar_usos(st,ch,f,
      case when (payload->>'seq')::int>coalesce((select bm.seq from rp_pixel_private.boss_members bm where bm.player=me and bm.run=(payload->>'run')::uuid),2147483647) then payload->'usos' end,passou) r;
    select cr.* into m from rp_pixel_private.boss_rooms br join rp_pixel_private.cat_criaturas cr on cr.id=br.boss where br.run=(payload->>'run')::uuid;
    dano:=coalesce((st->>'sobra')::numeric,0);
    if m.id is not null and (payload->>'seq')::int>coalesce((select bm.seq from rp_pixel_private.boss_members bm where bm.player=me and bm.run=(payload->>'run')::uuid),2147483647) then
      select r.st,r.aceito into st,aceito from rp_pixel_private.gastar(st,'sala',(payload->>'golpe')::numeric) r;
      if aceito>0 then
        total:=aceito*rp_pixel_private.forca(f,m);
        if random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array('sala',round(total*.5)));total:=total*1.5; end if;
        dano:=dano+greatest(1,round(total));
      end if;
    end if;
    golpe:=least(5000,dano);
    res:=rp_pixel_private.boss_room_command('fight',(payload-'op'-'usos'-'golpe')||jsonb_build_object('damage',golpe));
    st:=st||jsonb_build_object('sobra',dano-golpe);
    if (res->>'won')::boolean then
      update rp_pixel_private.boss_wins w set pago=true where w.player=me and w.hero=ch and w.run=(payload->>'run')::uuid and not w.pago returning w.boss into k;
      if found then
        select p.c,p.st,p.premio into c,st,premio from rp_pixel_private.premiar(c,st,ch,f,k,-1,0,1,false,'sala',null) p;
        premios:=jsonb_build_array(premio||jsonb_build_object('i','sala'));st:=rp_pixel_private.somar_ganho(st,c0,c);
        f:=rp_pixel_private.fazer_ficha(me,ch,c);
        update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',ch],c),rev=rev+1,saved_at=t where user_id=me returning * into conta;
      end if;
    end if;
    update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st,quando=t where user_id=me;
    res:=res||jsonb_build_object('premios',premios,'criticos',criticos,'recusas',recusas,'mp',st->'mp','rev',conta.rev);
    if coalesce((payload->>'rev')::bigint,-1)<>conta.rev then res:=res||jsonb_build_object('heroi',conta.data->'characters'->ch,'ficha',f); end if;
    return res;
  end if;

  -- ───────────── Mochila, loja, forja e descanso ─────────────
  na_vila:=a.user_id is not null and a.y<1536;
  b:=rp_pixel_private.abrir_bolsa(c,ch,(c->>'level')::int);
  n:=(payload->>'posicao')::int;
  if op in('equipar','vender','usar','descartar') then
    x:=b->'bolsa'->n;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    if n is null or n<0 or i.id is null or i.id is distinct from payload->>'item' then erro:='mudou'; end if;
  end if;
  if erro is null and op in('equipar','retirar','auto_equipar','forjar') and agora-coalesce((st->>'luta')::numeric,0)<2 then erro:='em_combate'; end if;
  if erro is null and op in('vender','vender_espolio','comprar','comprar_pocao','forjar','recomecar','encantar','abencoar','mercado_listar','mercado_anunciar','mercado_comprar','mercado_cancelar','mercado_receber') and not na_vila then erro:='longe_da_vila'; end if;
  if erro is not null then null;
  elsif op='equipar' then
    erro:=rp_pixel_private.motivo(i,ch,(c->>'level')::int,b->'eq');
    -- Anel vai para o segundo espaço quando o jogo pede ring2.
    k:=case when i.slot='ring' and payload->>'slot'='ring2' then 'ring2' else i.slot end;
    if erro is null then
      if b->'eq' ? k then b:=jsonb_set(b,array['bolsa',n::text],b->'eq'->k); else b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n); end if;
      b:=jsonb_set(b,array['eq',k],x);detalhe:=jsonb_build_object('item',i.id);
    end if;
  elsif op='retirar' then
    k:=payload->>'slot';
    if not b->'eq' ? coalesce(k,'') then erro:='mudou'; else
      b:=jsonb_build_object('eq',(b->'eq')-k,'bolsa',(b->'bolsa')||jsonb_build_array(b->'eq'->k));
    end if;
  elsif op='auto_equipar' then
    n:=0; golpe:=0;
    while n<jsonb_array_length(b->'bolsa') loop
      x:=b->'bolsa'->n; select * into i from rp_pixel_private.cat_itens where id=x->>0;
      if i.slot is null or b->'eq' ? i.slot or rp_pixel_private.motivo(i,ch,(c->>'level')::int,b->'eq') is not null then n:=n+1;continue; end if;
      b:=jsonb_set(jsonb_set(b,'{bolsa}',(b->'bolsa')-n),array['eq',i.slot],x);golpe:=golpe+1;
    end loop;
    if golpe=0 then erro:='nada_serve'; end if; detalhe:=jsonb_build_object('pecas',golpe);
  elsif op='forjar' then
    -- Forja em dez graus. grau = o que a peça vai ganhar; ferros: 1 até o +3, 2 até o +6, 3 depois; do +5 em diante pode falhar
    -- (85% no +5, menos 10 por grau): o ouro e os ferros são gastos e a peça fica como está.
    k:=payload->>'slot'; x:=b->'eq'->k;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    grau:=coalesce(nullif(split_part(i.id,'~',2),'')::int,0)+1;
    n:=case when grau<=3 then 1 when grau<=6 then 2 else 3 end;
    if i.forja is null then erro:='forja_maxima';
    elsif (select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0='ferro-ritual')<n then erro:='sem_ferro';
    elsif (c->>'gold')::bigint<i.forja_custo then erro:='sem_ouro';
    else
      b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0='ferro-ritual' order by e.o) r
        from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0='ferro-ritual' and v.r<=n)));
      falhou:=grau>=5 and random()>=(85-10*(grau-5))/100.0;
      if not falhou then b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.forja,x->1)); end if;
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-i.forja_custo);detalhe:=jsonb_build_object('item',i.forja,'custo',i.forja_custo,'falhou',falhou);
    end if;
  elsif op='comprar' then
    select * into i from rp_pixel_private.cat_itens where id=payload->>'item' and loja is not null;
    -- Consumível sai em quantidade (até 100 de uma vez); o resto, um por compra.
    n:=case when i.grupo='Consumíveis' then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;
    if i.id is null then erro:='nao_vende';
    elsif (i.loja='encantadora' or i.grupo='Consumíveis') and (c->>'level')::int<i.nivel then erro:='nivel_baixo';
    elsif (c->>'gold')::bigint<i.preco*n then erro:='sem_ouro';
    elsif rp_pixel_private.ocupa(rp_pixel_private.ids(b->'bolsa')||(select jsonb_agg(to_jsonb(i.id)) from generate_series(1,n)))>(f->>'espacos')::int then erro:='cheia';
    else b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||(select jsonb_agg(jsonb_build_array(i.id,null)) from generate_series(1,n)));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-i.preco*n);detalhe:=jsonb_build_object('item',i.id,'custo',i.preco*n,'quantas',n);
    end if;
  elsif op='vender' then
    b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n);
    c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+i.venda));detalhe:=jsonb_build_object('item',i.id,'ganho',i.venda);
  elsif op='descartar' then
    -- Jogar fora: some da mochila sem render ouro. Peça vestível sai uma por vez; num lote, até `quantas` unidades iguais.
    golpe:=case when i.slot is null then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;
    detalhe:=jsonb_build_object('item',i.id,'quantas',least(golpe,(select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0=i.id)));
    b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=i.id order by e.o-1=n desc,e.o) r
      from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=i.id and v.r<=golpe)));
  elsif op='vender_espolio' then
    -- Casa de Caça: compra de uma vez todo o espólio da mochila (o que não se veste, não é consumível nem Ferro Ritual).
    select coalesce(sum(t.venda),0),count(*) into golpe,n from jsonb_array_elements(b->'bolsa') e join rp_pixel_private.cat_itens t on t.id=e.value->>0
      where t.slot is null and t.grupo is distinct from 'Consumíveis' and t.id<>'ferro-ritual';
    if n=0 then erro:='sem_espolio'; else
      b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(e.value order by e.o),'[]') from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)
        where not exists(select from rp_pixel_private.cat_itens t where t.id=e.value->>0 and t.slot is null and t.grupo is distinct from 'Consumíveis' and t.id<>'ferro-ritual')));
      c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+golpe));detalhe:=jsonb_build_object('itens',n,'ganho',golpe);
    end if;
  elsif op='usar' then
    if i.grupo is distinct from 'Consumíveis' then erro:='nao_consumivel';
    elsif (c->>'level')::int<i.nivel then erro:='nivel_baixo'; else
      b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n);detalhe:=jsonb_build_object('item',i.id);
      if i.mana>0 then st:=st||jsonb_build_object('mp',least((f->>'mp')::numeric,(st->>'mp')::numeric+i.mana)); end if;
    end if;
  elsif op='comprar_pocao' then
    n:=case when payload->>'quantas'='5' then 5 else 1 end; golpe:=case n when 5 then 22 else 5 end;
    if (c->>'gold')::bigint<golpe then erro:='sem_ouro'; else
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe,'pots',least(1000000,(c->>'pots')::int+n));detalhe:=jsonb_build_object('quantas',n,'custo',golpe); end if;
  elsif op='pocao' then
    if (c->>'pots')::int<1 then erro:='sem_pocao'; else c:=c||jsonb_build_object('pots',(c->>'pots')::int-1); end if;
  elsif op='descansar' then
    if not na_vila or not exists(select from rp_town.houses where occupant=me) then erro:='sem_casa'; else st:=st||jsonb_build_object('mp',f->'mp'); end if;
  elsif op in('mercado_listar','mercado_anunciar','mercado_comprar','mercado_cancelar','mercado_receber') then
    -- Mercado entre jogadores (só na vila). Anunciar custa 2% do preço, pago na hora e sem devolução. Quem vende recebe o ouro em `mercado_receber`.
    if op='mercado_anunciar' then
      x:=b->'bolsa'->n; select * into i from rp_pixel_private.cat_itens where id=x->>0;
      total:=floor((payload->>'preco')::numeric); golpe:=greatest(1,ceil(coalesce(total,0)*.02));
      if n is null or n<0 or i.id is null or i.id is distinct from payload->>'item' then erro:='mudou';
      elsif total is null or total<1 or total>100000000 then erro:='preco_invalido';
      elsif (select count(*) from rp_pixel_private.mercado o where o.vendedor=me and o.vendido is null)>=20 then erro:='limite_de_anuncios';
      elsif (c->>'gold')::bigint<golpe then erro:='sem_ouro';
      else
        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n);c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe);
        -- a marca de Poeira acompanha a peça: sai da carteira deste herói e fica guardada no anúncio
        insert into rp_pixel_private.mercado(vendedor,nome,item,preco,marca,marca_dados) values(me,left(coalesce(nullif(conta.data->>'nick',''),'Aventureiro'),24),i.id,total::bigint,
          x->>1,(select w.marks->(x->>1) from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch));
        if x->>1 is not null then
          update rp_pixel_private.star_wallets w set marks=w.marks-(x->>1),active_tag=nullif(w.active_tag,x->>1),revision=w.revision+1 where w.owner_id=me and w.hero=ch and w.marks ? (x->>1);
        end if;
        detalhe:=jsonb_build_object('anunciou',i.id,'preco',total,'taxa',golpe);
      end if;
    elsif op='mercado_comprar' then
      select * into oferta from rp_pixel_private.mercado o where o.id=(payload->>'id')::bigint and o.vendido is null for update;
      if oferta.id is null then erro:='oferta_acabou';
      elsif oferta.vendedor=me then erro:='oferta_propria';
      elsif (c->>'gold')::bigint<oferta.preco then erro:='sem_ouro';
      elsif rp_pixel_private.cheia(rp_pixel_private.ids(b->'bolsa'),oferta.item,(f->>'espacos')::int) then erro:='cheia';
      else
        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(oferta.item,case when oferta.marca_dados is not null then oferta.marca end)));
        if oferta.marca_dados is not null then
          insert into rp_pixel_private.star_wallets(owner_id,hero,marks,revision) values(me,ch,jsonb_build_object(oferta.marca,oferta.marca_dados),1)
            on conflict (owner_id,hero) do update set marks=rp_pixel_private.star_wallets.marks||excluded.marks,revision=rp_pixel_private.star_wallets.revision+1;
        end if;
        c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-oferta.preco);
        update rp_pixel_private.mercado o set vendido=clock_timestamp(),comprador=me where o.id=oferta.id;
        detalhe:=jsonb_build_object('comprou',oferta.item,'preco',oferta.preco,'oferta',oferta.id);
      end if;
    elsif op='mercado_cancelar' then
      -- Cancelar devolve o item; a linha fica no histórico, marcada como retirada pelo próprio vendedor.
      select * into oferta from rp_pixel_private.mercado o where o.id=(payload->>'id')::bigint and o.vendedor=me and o.vendido is null for update;
      if oferta.id is null then erro:='oferta_acabou';
      elsif rp_pixel_private.cheia(rp_pixel_private.ids(b->'bolsa'),oferta.item,(f->>'espacos')::int) then erro:='cheia';
      else
        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(oferta.item,case when oferta.marca_dados is not null then oferta.marca end)));
        if oferta.marca_dados is not null then
          insert into rp_pixel_private.star_wallets(owner_id,hero,marks,revision) values(me,ch,jsonb_build_object(oferta.marca,oferta.marca_dados),1)
            on conflict (owner_id,hero) do update set marks=rp_pixel_private.star_wallets.marks||excluded.marks,revision=rp_pixel_private.star_wallets.revision+1;
        end if;
        update rp_pixel_private.mercado o set vendido=clock_timestamp(),comprador=me,recebido=true where o.id=oferta.id;
        detalhe:=jsonb_build_object('cancelou',oferta.item,'oferta',oferta.id);
      end if;
    elsif op='mercado_receber' then
      select coalesce(sum(o.preco),0) into total from rp_pixel_private.mercado o where o.vendedor=me and o.vendido is not null and not o.recebido;
      if total<=0 then erro:='nada_a_receber'; else
        update rp_pixel_private.mercado o set recebido=true where o.vendedor=me and o.vendido is not null and not o.recebido;
        c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+total::bigint));detalhe:=jsonb_build_object('recebeu',total);
      end if;
    end if;
    if erro is null then
      detalhe:=coalesce(detalhe,'{}')||jsonb_build_object(
        'ofertas',(select coalesce(jsonb_agg(jsonb_build_array(o.id,o.item,o.preco,o.nome,o.vendedor=me,o.marca_dados->>'choice') order by o.item,o.preco,o.id),'[]')
          from (select * from rp_pixel_private.mercado q where q.vendido is null order by q.criado desc limit 300) o),
        'receber',(select coalesce(sum(o.preco),0) from rp_pixel_private.mercado o where o.vendedor=me and o.vendido is not null and not o.recebido));
    end if;
  elsif op='encantar' then
    -- Encantamento temporário: por 4 horas o espaço ganha um elemento. Na arma, +10% do golpe como esse elemento; em escudo, capacete, armadura
    -- e calça, +5% de proteção a ele (a proteção é aplicada no jogo). Custa 10 espólios da hunt do elemento e 100 + 30 × nível da peça em ouro.
    k:=payload->>'slot'; x:=b->'eq'->k;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    material:=case payload->>'elemento' when 'poison' then 'gosma-de-ossyr' when 'magic' then 'chifre-de-satiro' when 'holy' then 'pena-de-harpia'
      when 'dark' then 'osso-de-nerethis' when 'ice' then 'lasca-de-golem' when 'fire' then 'escama-de-dragao' end;
    golpe:=100+30*coalesce(i.nivel,1);
    if i.id is null or k not in('weapon','offhand','helmet','chest','legs') then erro:='nao_encanta';
    elsif material is null then erro:='elemento_invalido';
    elsif (select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0=material)<10 then erro:='sem_material';
    elsif (c->>'gold')::bigint<golpe then erro:='sem_ouro';
    else
      b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=material order by e.o) r
        from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=material and v.r<=10)));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe,'encantos',coalesce(case when jsonb_typeof(c->'encantos')='object' then c->'encantos' end,'{}')
        ||jsonb_build_object(k,jsonb_build_object('el',payload->>'elemento','ate',floor(agora)+14400)));
      detalhe:=jsonb_build_object('slot',k,'elemento',payload->>'elemento','custo',golpe);
    end if;
  elsif op='dev_nivel' then
    -- Menu DEV: põe o herói ativo em um nível de teste. Só a conta do dono (comparada pelo SHA-256 do id, como no dev-menu.js).
    grau:=(payload->>'nivel')::int;
    if encode(sha256(convert_to(me::text,'UTF8')),'hex') not in('5c33d93426a070b14293d00b2475142da758e54f5dc69c53f603bfb2c70cd7d7','51c7230e42e839556c553b91dc32ed91a1605d490dcc4c0613680c47c6930c93') then erro:='sem_permissao';
    elsif grau is null or grau not in(1,10,50,100,150,200) then erro:='nivel_invalido';
    else c:=c||jsonb_build_object('level',grau,'xp',0);f:=rp_pixel_private.fazer_ficha(me,ch,c);st:=st||jsonb_build_object('mp',f->'mp');detalhe:=jsonb_build_object('nivel',grau);
    end if;
  elsif op='recomecar' then
    -- Resetar personagem: este herói volta ao nível 1, sem ouro, sem equipamento e com a mochila vazia. Só na vila e com a palavra de confirmação.
    if payload->>'confirma' is distinct from 'RESETAR' then erro:='sem_confirmacao'; else
      c:=jsonb_build_object('level',1,'xp',0,'gold',0,'kills',0,'pots',5,'equipment','{}'::jsonb,'bag','[]'::jsonb);
      b:=rp_pixel_private.abrir_bolsa(c,ch,1);f:=rp_pixel_private.fazer_ficha(me,ch,c);st:=(st-'eco')||jsonb_build_object('mp',f->'mp');
      detalhe:=jsonb_build_object('antes',jsonb_build_object('level',c0->'level','gold',c0->'gold'));
    end if;
  elsif op='renascer' then
    -- Volta à cidade com mana cheia. A próxima posição aceita é a da praça.
    st:=(st-'eco')||jsonb_build_object('mp',f->'mp');
    -- Morte custa XP: acima do nível 10, 10% do XP do nível atual (2% com bênção, que é gasta). Pode descer de nível, nunca abaixo do 10.
    grau:=(c->>'level')::int;
    if grau>10 then
      golpe:=ceil(rp_pixel_private.proximo_nivel(grau)*case when coalesce((c->>'bencao')::boolean,false) then .02 else .10 end);
      total:=(c->>'xp')::numeric-golpe;
      while total<0 and grau>10 loop grau:=grau-1;total:=total+rp_pixel_private.proximo_nivel(grau); end loop;
      detalhe:=jsonb_build_object('perdeu',golpe,'bencao',coalesce((c->>'bencao')::boolean,false),'nivel',grau);
      c:=(c-'bencao')||jsonb_build_object('level',grau,'xp',greatest(0,total)::bigint);
      if grau<>(c0->>'level')::int then f:=rp_pixel_private.fazer_ficha(me,ch,c);st:=st||jsonb_build_object('mp',f->'mp'); end if;
    end if;
  elsif op='abencoar' then
    -- Bênção (Casa de Caça): 20 de ouro por nível. Reduz a perda da próxima morte de 10% para 2% e some ao morrer.
    golpe:=20*(c->>'level')::int;
    if coalesce((c->>'bencao')::boolean,false) then erro:='ja_abencoado';
    elsif (c->>'gold')::bigint<golpe then erro:='sem_ouro';
    else c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe,'bencao',true);detalhe:=jsonb_build_object('custo',golpe);
    end if;
  elsif op='ecos' then
    if (c->>'level')::int not between 150 and 400 then erro:='nivel_baixo'; else
      c:=jsonb_set(c,'{ecos}',coalesce(case when jsonb_typeof(c->'ecos')='object' then c->'ecos' end,'{}')||jsonb_build_object('on',coalesce((payload->>'ligar')::boolean,false))); end if;
  elsif op='estrelas' then
    return rp_pixel_private.stellar_command('status',jsonb_build_object('lease',tab,'class_id',ch));
  elsif op in('inscrever','despertar') then
    k:=payload->>'slot'; x:=b->'eq'->k; select * into i from rp_pixel_private.cat_itens where id=x->>0;
    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou'; else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
    end if;
  else raise exception 'invalid_operation';
  end if;
  if erro is null then c:=rp_pixel_private.fechar_bolsa(c,b);
    -- Só sobra peça acima do limite se ela já estava sobrando antes.
    if op in('equipar','retirar','auto_equipar') then
      n:=rp_pixel_private.ocupa(c->'bag');
      if n>19+coalesce((select sum((t.atributos->>'capacity')::int) from jsonb_each_text(c->'equipment') e join rp_pixel_private.cat_itens t on t.id=e.value),0) and n>=rp_pixel_private.ocupa(c0->'bag') then erro:='cheia'; end if;
    end if;
  end if;
  if erro is not null then return jsonb_build_object('erro',erro,'rev',conta.rev,'heroi',c0,'ficha',f,'mp',st->'mp'); end if;
  if c->'gold' is distinct from c0->'gold' then
    st:=rp_pixel_private.fechar_caca(st,me,ch,(c0->>'gold')::bigint);
    perform rp_pixel_private.anotar(me,ch,op,(c0->>'gold')::bigint,(c->>'gold')::bigint,detalhe);
  end if;
  update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',ch],c),rev=rev+case when c is distinct from c0 then 1 else 0 end,saved_at=t where user_id=me returning * into conta;
  if op in('inscrever','despertar') then
    res:=rp_pixel_private.stellar_command(case op when 'inscrever' then 'inscribe' else 'awaken' end,
      jsonb_build_object('lease',tab,'class_id',ch,'slot',payload->>'slot','tag',marca,'piece',i.base,'choice',payload->>'escolha'));
  end if;
  if c->'equipment' is distinct from c0->'equipment' or op in('inscrever','despertar','encantar') then
    f:=rp_pixel_private.fazer_ficha(me,ch,c); st:=st||jsonb_build_object('mp',least((st->>'mp')::numeric,(f->>'mp')::numeric));
  end if;
  update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st where user_id=me;
  return res||jsonb_build_object('ok',true,'detalhe',detalhe,'rev',conta.rev,'heroi',c,'ficha',f,'mp',st->'mp');
end $$;

create or replace function public.rp_jogo(op text,payload jsonb default '{}') returns jsonb
language sql set search_path to '' as $$ select rp_pixel_private.jogo_command(op,payload) $$; -- seguranca.sql acrescenta o limite de pedidos

-- Só a entrada única é chamável, e só por quem está logado.
revoke all on function rp_pixel_private.inteiro(text,bigint,bigint,bigint),rp_pixel_private.proximo_nivel(int),rp_pixel_private.abrir_bolsa(jsonb,text,int),
  rp_pixel_private.fechar_bolsa(jsonb,jsonb),rp_pixel_private.motivo(rp_pixel_private.cat_itens,text,int,jsonb),rp_pixel_private.fazer_ficha(uuid,text,jsonb),
  rp_pixel_private.forca(jsonb,rp_pixel_private.cat_criaturas),rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,int,int,int,boolean,text,int),
  rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric),rp_pixel_private.gastar(jsonb,text,numeric),
  rp_pixel_private.anotar(uuid,text,text,bigint,bigint,jsonb),rp_pixel_private.somar_ganho(jsonb,jsonb,jsonb),rp_pixel_private.fechar_caca(jsonb,uuid,text,bigint),rp_pixel_private.livro_so_cresce(),
  rp_pixel_private.jogo_command(text,jsonb),public.rp_jogo(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function rp_pixel_private.jogo_command(text,jsonb),public.rp_jogo(text,jsonb) to authenticated;
revoke all on rp_pixel_private.copia_antes_da_autoridade,rp_pixel_private.cat_itens,rp_pixel_private.cat_criaturas,rp_pixel_private.cat_herois,
  rp_pixel_private.cat_habilidades,rp_pixel_private.cat_areas,rp_pixel_private.cat_espolio,rp_pixel_private.mercado,rp_pixel_private.combate,rp_pixel_private.livro_razao,rp_pixel_private.ritmo from public,anon,authenticated,service_role;
commit;
