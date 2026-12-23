-- Ofícios da casa: cada morador com o seu serviço (Ferreiro = forja e jóias, Encantadora = encantamento, Alquimista = Poeira).
--  1. Afixos por exemplar: peça que cai sorteia as próprias linhas (70% a 130% do valor do catálogo) em c.joias[marca].a.
--     Peça que já existe não muda: sem `a`, valem as linhas do catálogo. atributos_peca soma as da peça na ficha.
--  2. Encantadora: `reencantar` (sorteia de novo as linhas não seladas; custo dobra a cada vez na peça, até 8×),
--     `selar` (trava ou destrava uma linha; travar gasta 1 Selo Arcano) e `infundir` (arma: o elemento muda para sempre;
--     10 espólios da hunt do elemento). O encantamento de 4 horas sai do jogo; o que estiver ativo acaba sozinho.
--  3. Forja: do +5 ao +7 também 1 Aço Estelar e do +8 ao +10 1 Núcleo de Ruptura. Cada falha guarda 20 de Energia do
--     Ferreiro (c.joias[marca].e); com 100 o grau seguinte não falha. Os graus +3, +6 e +9 abrem um encaixe (teto da raridade).
--  4. Jóias em 9 cores (joias.json versão 4): a mesma jóia dá dano do tipo na arma e na secundária e resistência no resto;
--     a Prismática dá velocidade de ataque. Três ou mais da mesma cor vestidas: +25% (ressonância). Caem do nível 20.
--     As 11 jóias antigas viram a cor equivalente do mesmo tamanho em todas as contas e no Mercado.
--  5. Drops: Aço Estelar (40%) e Selo Arcano (15%) de Elite; Núcleo de Ruptura de chefe (sempre) e de Eco (20%).
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-oficios.sql.

-- Cópia do que vai mudar, para desfazer-oficios.sql (só na primeira vez).
create table if not exists rp_pixel_private.copia_oficios(nome text primary key, def text not null, quando timestamptz not null default clock_timestamp());
alter table rp_pixel_private.copia_oficios enable row level security;
revoke all on rp_pixel_private.copia_oficios from public,anon,authenticated;
insert into rp_pixel_private.copia_oficios(nome,def)
select p.oid::regprocedure::text,pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='rp_pixel_private' and p.proname in('jogo_command','premiar','ficha_base','combate_ficha','guardar','joias_bonus','joia_sorteio')
on conflict(nome) do nothing;
insert into rp_pixel_private.copia_oficios(nome,def) select 'cat_config:joias',valor::text from rp_pixel_private.cat_config where chave='joias'
on conflict(nome) do nothing;

-- Tabela das jóias (a mesma de joias.json, versão 4).
insert into rp_pixel_private.cat_config(chave,valor) values('joias',$cfg${"versao":4,"resMax":75,"slotsAtaque":["weapon","offhand"],"slotsDefesa":["helmet","chest","legs","hands","boots","ring","ring2","neck"],"slotsPorRaridade":[[70,20,7,3],[70,20,7,3],[70,20,7,3],[50,30,14,6],[35,35,20,10],[20,35,30,15]],"chancePor100":[5,2,0.5],"nivelMin":20,"grandeSoEliteEco":true,"tiers":["Pequena","Média","Grande","Perfeita"],"raridadeTier":[1,2,3,4],"venda":[100,400,1500,6000],"encaixar":[300,1200,5000,20000],"remover":[750,3000,12000,48000],"fusao":4,"fundir":[0,0,0],"tipos":{"fisico":{"nome":"Poder Físico","lado":"ataque","efeito":"fisico","valores":[2,3.5,5,7],"cor":"#d8c9a8"},"impacto":{"nome":"Impacto","lado":"ataque","efeito":"impacto","valores":[2,3.5,5,7],"cor":"#c98f4a"},"fogo":{"nome":"Fogo","lado":"ataque","efeito":"elemento","el":"fire","valores":[2,3.5,5,7],"cor":"#ff6a2a"},"gelo":{"nome":"Gelo","lado":"ataque","efeito":"elemento","el":"ice","valores":[2,3.5,5,7],"cor":"#7fd6ff"},"sagrado":{"nome":"Sagrado","lado":"ataque","efeito":"elemento","el":"holy","valores":[2,3.5,5,7],"cor":"#ffe27a"},"sombrio":{"nome":"Sombrio","lado":"ataque","efeito":"elemento","el":"dark","valores":[2,3.5,5,7],"cor":"#a46bff"},"critico":{"nome":"Crítico","lado":"ataque","efeito":"critico","valores":[1,2,3,7],"cor":"#ff4d6d"},"velocidade":{"nome":"Velocidade","lado":"ataque","efeito":"velocidade","valores":[2,3,5,7],"cor":"#7dffb0"},"roubo":{"nome":"Roubo de Vida","lado":"ataque","efeito":"roubo","valores":[1,1.5,2,7],"cor":"#c3132f"},"res-fisica":{"nome":"Resistência Física","lado":"defesa","efeito":"resist","el":"physical","valores":[2,3.5,5,7],"cor":"#b9b2a4"},"res-fogo":{"nome":"Resistência ao Fogo","lado":"defesa","efeito":"resist","el":"fire","valores":[2,3.5,5,7],"cor":"#ff8a4a"},"res-gelo":{"nome":"Resistência ao Gelo","lado":"defesa","efeito":"resist","el":"ice","valores":[2,3.5,5,7],"cor":"#9ee4ff"},"res-sagrado":{"nome":"Resistência Sagrada","lado":"defesa","efeito":"resist","el":"holy","valores":[2,3.5,5,7],"cor":"#fff0a8"},"res-sombrio":{"nome":"Resistência Sombria","lado":"defesa","efeito":"resist","el":"dark","valores":[2,3.5,5,7],"cor":"#8a5ad8"},"res-veneno":{"nome":"Resistência ao Veneno","lado":"defesa","efeito":"resist","el":"poison","valores":[2,3.5,5,7],"cor":"#8be04a"},"res-natureza":{"nome":"Resistência à Natureza","lado":"defesa","efeito":"resist","el":"nature","valores":[2,3.5,5,7],"cor":"#4fc77a"},"magico":{"nome":"Mágico","lado":"ataque","efeito":"elemento","el":"magic","valores":[2,3.5,5,7],"cor":"#b77cff"},"veneno":{"nome":"Veneno","lado":"ataque","efeito":"elemento","el":"poison","valores":[2,3.5,5,7],"cor":"#8ee04f"},"natureza":{"nome":"Natureza","lado":"ataque","efeito":"elemento","el":"nature","valores":[2,3.5,5,7],"cor":"#c9a35b"},"res-magico":{"nome":"Resistência Mágica","lado":"defesa","efeito":"resist","el":"magic","valores":[2,3.5,5,7],"cor":"#b77cff"}},"regioes":{"ceus":["sombrio","fogo","sagrado","gelo"],"descida":["sagrado","gelo","sombrio","fogo"],"ruinas":["veneno","natureza","fogo","magico"],"bosque":["fisico","natureza","veneno"]},"areas":{"ceu":"ceus","harpias":"ceus","coroa":"ceus","estige":"descida","muralhas":"descida","hades":"descida","atrio":"ruinas","estatuas":"ruinas","templo":"ruinas","labirinto":"ruinas","bosque":"bosque","esgotos":"bosque"},"universal":["prisma"],"universalAte":2,"ressonancia":{"minimo":3,"bonus":25},"cores":{"fisico":{"nome":"Física","cor":"#f2ead8","ataque":"fisico","defesa":"res-fisica","valores":[2,3.5,5,7],"arte":0},"magico":{"nome":"Mágica","cor":"#b77cff","ataque":"magico","defesa":"res-magico","valores":[2,3.5,5,7],"arte":5},"fogo":{"nome":"de Fogo","cor":"#ff8a3d","ataque":"fogo","defesa":"res-fogo","valores":[2,3.5,5,7],"arte":2},"gelo":{"nome":"de Gelo","cor":"#7fd8ff","ataque":"gelo","defesa":"res-gelo","valores":[2,3.5,5,7],"arte":3},"sagrado":{"nome":"Sagrada","cor":"#ffd75a","ataque":"sagrado","defesa":"res-sagrado","valores":[2,3.5,5,7],"arte":4},"sombrio":{"nome":"Sombria","cor":"#e0566e","ataque":"sombrio","defesa":"res-sombrio","valores":[2,3.5,5,7],"arte":8},"natureza":{"nome":"da Natureza","cor":"#c9a35b","ataque":"natureza","defesa":"res-natureza","valores":[2,3.5,5,7],"arte":1},"veneno":{"nome":"Venenosa","cor":"#8ee04f","ataque":"veneno","defesa":"res-veneno","valores":[2,3.5,5,7],"arte":14},"prisma":{"nome":"Prismática","cor":"#ffffff","ataque":"velocidade","defesa":"velocidade","valores":[2,3,5,7],"arte":7}},"antigos":{"impacto":"fisico","res-fisica":"fisico","res-fogo":"fogo","res-gelo":"gelo","res-sagrado":"sagrado","res-sombrio":"sombrio","res-veneno":"veneno","res-natureza":"natureza","critico":"prisma","velocidade":"prisma","roubo":"prisma"}}$cfg$::jsonb)
  on conflict(chave) do update set valor=excluded.valor;

-- Itens novos: jóias das cores novas e três materiais.
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select 'joia-'||t.key||'-'||n,'joia-'||t.key||'-'||n,null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,
  (c.valor->'raridadeTier'->>(n-1))::int,null,null,0,(c.valor->'venda'->>(n-1))::int,null,null,null,'{}'::jsonb
from rp_pixel_private.cat_config c cross join jsonb_each(c.valor->'cores') t cross join generate_series(1,jsonb_array_length(c.valor->'tiers')) n
where c.chave='joias'
on conflict(id) do update set nivel=excluded.nivel,classes=excluded.classes,raridade=excluded.raridade,venda=excluded.venda;

insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select v.id,v.id,null,1,f.classes,0,true,false,false,null,null,null,v.r,f.grupo,null,0,v.venda,null,null,null,'{}'::jsonb
from rp_pixel_private.cat_itens f,(values('aco-estelar',2,300),('selo-arcano',3,800),('nucleo-de-ruptura',4,1500)) v(id,r,venda)
where f.id='ferro-ritual'
on conflict(id) do update set raridade=excluded.raridade,venda=excluded.venda,grupo=excluded.grupo;

-- Linhas do catálogo com o sinal trocado (para tirar da peça antes de pôr as dela).
create or replace function rp_pixel_private.afixos_negar(x jsonb) returns jsonb
language sql immutable set search_path to '' as $$
  select coalesce(jsonb_object_agg(k,case jsonb_typeof(v) when 'number' then to_jsonb(-(v::text::numeric))
    else (select coalesce(jsonb_object_agg(e,-(n::numeric)),'{}') from jsonb_each_text(v) y(e,n)) end),'{}')
  from jsonb_each(coalesce(x,'{}')) w(k,v)
$$;

-- Linhas de uma peça que cai: as mesmas do catálogo, cada valor sorteado entre 70% e 130% (no mínimo 1).
create or replace function rp_pixel_private.afixos_rolar(i rp_pixel_private.cat_itens) returns jsonb
language sql volatile set search_path to '' as $$
  select jsonb_object_agg(k,case jsonb_typeof(v) when 'number' then to_jsonb(greatest(1,round(v::text::numeric*(.7+random()*.6))))
    else (select jsonb_object_agg(e,greatest(1,round(n::numeric*(.7+random()*.6)))) from jsonb_each_text(v) y(e,n)) end)
  from jsonb_each(rp_pixel_private.afixos_mapa()->coalesce(i.base,i.id)) w(k,v)
  where not coalesce(i.eco,false)
$$;

-- Uma linha nova para a Encantadora: tipo da lista do espaço (afixos.js → POOL) que a peça ainda não tem e valor do nível
-- (afixos.js → valor) entre 70% e 130%. Dano extra fica no elemento da arma; resistência, num elemento sorteado.
create or replace function rp_pixel_private.afixo_novo(espaco text,nivel int,ja text[],el_arma text) returns jsonb
language plpgsql volatile set search_path to '' as $$
declare pool text[]:=case espaco when 'weapon' then '{crit,haste,fisico,roubo,bonus}' when 'offhand' then '{hp,cura,crit,resist}'
    when 'helmet' then '{hp,mp,resist,crit}' when 'chest' then '{hp,resist,mp}' when 'legs' then '{hp,resist,move}'
    when 'hands' then '{crit,haste,hp,resist}' when 'boots' then '{move,hp,resist}' when 'ring' then '{crit,roubo,fisico,hp,mp,resist}'
    when 'ring2' then '{crit,roubo,fisico,hp,mp,resist}' when 'neck' then '{mp,cura,hp,resist,crit}' end;
  els text[]:='{fire,ice,holy,dark,nature,poison,magic}'; k text; l int:=greatest(1,coalesce(nivel,1)); v numeric;
begin
  select x into k from unnest(pool) x where not x=any(coalesce(ja,'{}'::text[])) order by random() limit 1;
  if k is null then return null; end if;
  v:=case k when 'hp' then round(4+l*1.2) when 'mp' then round(3+l*.8) when 'crit' then 1+floor(l/40.0) when 'haste' then 2+floor(l/50.0)
    when 'move' then 2+floor(l/60.0) when 'cura' then round(2+l*.3) when 'fisico' then 3+floor(l/30.0) when 'roubo' then 1+floor(l/60.0)
    when 'resist' then 3+floor(l/25.0) when 'bonus' then round(1+l*.15) end;
  v:=greatest(1,round(v*(.7+random()*.6)));
  if k='bonus' then return jsonb_build_object(k,jsonb_build_object(coalesce(el_arma,els[1+floor(random()*7)::int]),v)); end if;
  if k='resist' then return jsonb_build_object(k,jsonb_build_object(els[1+floor(random()*7)::int],v)); end if;
  return jsonb_build_object(k,v);
end $$;

-- Atributos de uma peça vestida: os do catálogo, com as linhas da própria peça no lugar das do catálogo e o elemento infundido.
create or replace function rp_pixel_private.atributos_peca(i rp_pixel_private.cat_itens,jo jsonb) returns jsonb
language plpgsql stable set search_path to '' as $$
declare a jsonb:=i.atributos; base jsonb; f numeric; e text; tot numeric;
begin
  if a is null or jo is null or jsonb_typeof(jo)<>'object' then return a; end if;
  if jsonb_typeof(jo->'a')='object' and not coalesce(i.eco,false) then
    base:=rp_pixel_private.afixos_mapa()->coalesce(i.base,i.id);
    if base is not null then
      f:=coalesce((a->>'afixos')::numeric,1);
      a:=rp_pixel_private.somar_afixos(rp_pixel_private.somar_afixos(a,rp_pixel_private.afixos_negar(base),f),jo->'a',f);
    end if;
  end if;
  e:=jo->>'el';
  if e is not null and i.slot='weapon' then
    tot:=coalesce((select sum(v::numeric) from jsonb_each_text(case when jsonb_typeof(a->'elements')='object' then a->'elements' else '{}' end) x(k,v)),0);
    a:=a||jsonb_build_object('elements',jsonb_build_object(e,greatest(tot,10)));
    tot:=coalesce((select sum(v::numeric) from jsonb_each_text(case when jsonb_typeof(a->'bonus')='object' then a->'bonus' else '{}' end) x(k,v)),0);
    if tot>0 then a:=a||jsonb_build_object('bonus',jsonb_build_object(e,tot)); end if;
  end if;
  return a;
end $$;
revoke all on function rp_pixel_private.afixos_negar(jsonb),rp_pixel_private.afixos_rolar(rp_pixel_private.cat_itens),
  rp_pixel_private.afixo_novo(text,int,text[],text),rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb) from public,anon,authenticated;

-- Peça que cai: encaixes pela raridade e, se tiver afixos, as próprias linhas. Ganha marca se tiver um ou outro.
create or replace function rp_pixel_private.guardar(c jsonb, item text) returns jsonb
language plpgsql set search_path to '' as $function$
declare i rp_pixel_private.cat_itens%rowtype; n int; s int; marca text; afx jsonb;
begin
  n:=jsonb_array_length(c->'bag');
  c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(item));
  select * into i from rp_pixel_private.cat_itens where id=item;
  if i.slot is null or i.premium or i.slot='bag' then return c; end if;
  s:=rp_pixel_private.joia_slots(i.raridade);
  afx:=rp_pixel_private.afixos_rolar(i);
  if s<1 and afx is null then return c; end if;
  marca:=left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24);
  return c||jsonb_build_object(
    'starKeys',coalesce(case when jsonb_typeof(c->'starKeys')='object' then c->'starKeys' end,'{}')
      ||jsonb_build_object('bag',coalesce(case when jsonb_typeof(c->'starKeys'->'bag')='object' then c->'starKeys'->'bag' end,'{}')||jsonb_build_object(n::text,marca)),
    'joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')
      ||jsonb_build_object(marca,jsonb_build_object('s',s,'p','[]'::jsonb)||case when afx is not null then jsonb_build_object('a',afx) else '{}' end));
end $function$;

-- Jóias vestidas: a cor vira efeito pelo lugar (arma e secundária = ataque; o resto = defesa). Ressonância: com
-- `ressonancia.minimo` ou mais jóias da mesma cor, a cor rende `ressonancia.bonus`% a mais. Devolve {efeito: total}.
create or replace function rp_pixel_private.joias_bonus(c jsonb) returns jsonb
language sql stable set search_path to '' as $$
  with cfg as (select valor v from rp_pixel_private.cat_config where chave='joias'),
  j as (
    select substring(p.id from '^joia-(.+)-[1-4]$') cor,right(p.id,1)::int tier,q.key espaco
    from jsonb_each_text(case when jsonb_typeof(c->'equipment')='object' then c->'equipment' else '{}' end) q
    cross join lateral jsonb_array_elements_text(coalesce(c->'joias'->(c->'starKeys'->'equipment'->>q.key)->'p','[]')) p(id)),
  r as (select cor,count(*) n from j group by cor),
  e as (
    select case when cfg.v->'slotsAtaque' ? j.espaco then cfg.v->'cores'->j.cor->>'ataque' else cfg.v->'cores'->j.cor->>'defesa' end tipo,
      (cfg.v->'cores'->j.cor->'valores'->>(j.tier-1))::numeric
        *case when r.n>=coalesce((cfg.v->'ressonancia'->>'minimo')::int,99) then 1+coalesce((cfg.v->'ressonancia'->>'bonus')::numeric,0)/100 else 1 end val
    from j join r using(cor) cross join cfg where cfg.v->'cores' ? j.cor)
  select coalesce(jsonb_object_agg(tipo,total),'{}') from (select tipo,round(sum(val),2) total from e where tipo is not null group by tipo) x
$$;
revoke all on function rp_pixel_private.joias_bonus(jsonb) from public,anon,authenticated;

-- Jóia de um abate: nível mínimo `nivelMin`; tamanho pela chance; a cor entre as da região (área sem região: todas) e,
-- nos tamanhos até `universalAte`, também as universais.
create or replace function rp_pixel_private.joia_sorteio(area_chave text,taxa numeric,nivel int,especial boolean) returns text
language plpgsql volatile set search_path to '' as $$
declare cfg jsonb; r numeric:=random()*100; c1 numeric; c2 numeric; c3 numeric; tier int; grupo text[];
begin
  select valor into cfg from rp_pixel_private.cat_config where chave='joias';
  if cfg is null or coalesce(nivel,0)<coalesce((cfg->>'nivelMin')::int,0) then return null; end if;
  c1:=(cfg->'chancePor100'->>0)::numeric/100*taxa; c2:=(cfg->'chancePor100'->>1)::numeric/100*taxa;
  c3:=case when especial or not coalesce((cfg->>'grandeSoEliteEco')::boolean,false) then (cfg->'chancePor100'->>2)::numeric/100*taxa else 0 end;
  tier:=case when r<c3 then 3 when r<c3+c2 then 2 when r<c3+c2+c1 then 1 end;
  if tier is null then return null; end if;
  grupo:=array(select jsonb_array_elements_text(coalesce(cfg->'regioes'->(cfg->'areas'->>area_chave),'[]')));
  if cardinality(grupo)=0 then grupo:=array(select jsonb_object_keys(cfg->'cores')); end if;
  if tier<=coalesce((cfg->>'universalAte')::int,0) then grupo:=grupo||array(select jsonb_array_elements_text(coalesce(cfg->'universal','[]'))); end if;
  return 'joia-'||grupo[1+floor(random()*cardinality(grupo))::int]||'-'||tier;
end $$;
revoke all on function rp_pixel_private.joia_sorteio(text,numeric,int,boolean) from public,anon,authenticated;

do $migration$
declare src text; antes text; p1 int; p2 int; m record;
begin
 -- Ficha: cada peça vestida conta com as próprias linhas.
 src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
 if position('atributos_peca' in src)=0 then
  antes:=src;src:=replace(src,$a$then (select atributos from rp_pixel_private.cat_itens where id=i.eco_de) else i.atributos end a$a$,
    $b$then (select atributos from rp_pixel_private.cat_itens where id=i.eco_de) else rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) end a$b$);
  if src=antes then raise exception 'oficios: ficha_base mudou'; end if;
  execute src;
 end if;
 src:=pg_get_functiondef('rp_pixel_private.combate_ficha(jsonb,text,jsonb)'::regprocedure);
 if position('atributos_peca' in src)=0 then
  antes:=src;src:=replace(src,$a$from (select i.atributos a from jsonb_each_text$a$,
    $b$from (select rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) a from jsonb_each_text$b$);
  if src=antes then raise exception 'oficios: combate_ficha mudou'; end if;
  execute src;
 end if;

 -- Drops dos materiais.
 src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
 if position('aco-estelar' in src)=0 then
  antes:=src;src:=replace(src,$a$    if achado is not null then
      if rp_pixel_private.cheia(c->'bag',achado,espaco) then perdidos:=perdidos||to_jsonb(achado);
      else c:=rp_pixel_private.guardar(c,achado);itens:=itens||to_jsonb(achado); end if;
    end if;$a$,$b$    -- Materiais dos ofícios: Aço Estelar e Selo Arcano de Elite, Núcleo de Ruptura de chefe.
    foreach achado in array array_remove(array[achado,case when grau>0 and random()<least(1,.4*taxa) then 'aco-estelar' end,
        case when grau>0 and random()<least(1,.15*taxa) then 'selo-arcano' end,case when m.chefe then 'nucleo-de-ruptura' end],null) loop
      if rp_pixel_private.cheia(c->'bag',achado,espaco) then perdidos:=perdidos||to_jsonb(achado);
      else c:=rp_pixel_private.guardar(c,achado);itens:=itens||to_jsonb(achado); end if;
    end loop;$b$);
  if src=antes then raise exception 'oficios: saque de premiar mudou'; end if;
  antes:=src;src:=replace(src,$a$      else c:=rp_pixel_private.guardar(c,i.id);itens:=itens||to_jsonb(i.id); end if;
    end loop;
  else
    if m.chefe then$a$,$b$      else c:=rp_pixel_private.guardar(c,i.id);itens:=itens||to_jsonb(i.id); end if;
    end loop;
    if random()<least(1,.2*taxa) and not rp_pixel_private.cheia(c->'bag','nucleo-de-ruptura',espaco) then
      c:=rp_pixel_private.guardar(c,'nucleo-de-ruptura');itens:=itens||to_jsonb('nucleo-de-ruptura'::text); end if;
  else
    if m.chefe then$b$);
  if src=antes then raise exception 'oficios: saque de Eco mudou'; end if;
  execute src;
 end if;

 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('reencantar' in src)=0 then
  antes:=src;src:=replace(src,$a$'encaixar','tirar_joia','fundir_joia') and not na_vila$a$,$b$'encaixar','tirar_joia','fundir_joia','reencantar','selar','infundir') and not na_vila$b$);
  if src=antes then raise exception 'oficios: lista da vila mudou'; end if;
  antes:=src;src:=replace(src,$a$or op in('inscrever','despertar','encantar','encaixar','tirar_joia') then$a$,$b$or op in('inscrever','despertar','encantar','encaixar','tirar_joia','forjar','reencantar','selar','infundir') then$b$);
  if src=antes then raise exception 'oficios: recálculo da ficha mudou'; end if;
  -- Os materiais novos não entram na venda de espólio da Casa de Caça.
  antes:=src;src:=replace(src,$a$t.id<>'ferro-ritual' and t.id not like 'joia-%'$a$,$b$t.id not in('ferro-ritual','aco-estelar','selo-arcano','nucleo-de-ruptura') and t.id not like 'joia-%'$b$);
  if src=antes then raise exception 'oficios: venda de espólio mudou'; end if;
  -- Jóia de qualquer cor encaixa em qualquer peça; o lado só decide o efeito.
  antes:=src;src:=replace(src,$a$      if k is null or g->'tipos'->k is null or not exists(select from rp_pixel_private.cat_itens t where t.id=material) then erro:='joia_invalida';
      elsif not ((g->'tipos'->k->>'lado'='ataque' and g->'slotsAtaque' ? i.slot) or (g->'tipos'->k->>'lado'='defesa' and g->'slotsDefesa' ? i.slot)) then erro:='joia_errada';$a$,
    $b$      if k is null or g->'cores'->k is null or not exists(select from rp_pixel_private.cat_itens t where t.id=material) then erro:='joia_invalida';$b$);
  if src=antes then raise exception 'oficios: encaixe mudou'; end if;
  antes:=src;src:=replace(src,$a$    if k is null or g->'tipos'->k is null or not exists(select from rp_pixel_private.cat_itens t where t.id=material) then erro:='joia_invalida';$a$,
    $b$    if k is null or g->'cores'->k is null or not exists(select from rp_pixel_private.cat_itens t where t.id=material) then erro:='joia_invalida';$b$);
  if src=antes then raise exception 'oficios: fusão mudou'; end if;

  -- Forja nova (troca o trecho inteiro, do elsif op='forjar' até o próximo elsif).
  p1:=position($a$  elsif op='forjar' then$a$ in src);
  p2:=p1+position($a$  elsif op='comprar' then$a$ in substr(src,p1))-1;
  if p1=0 or p2<=p1 or position('falhou:=grau>=5 and random()' in substr(src,p1,p2-p1))=0 then raise exception 'oficios: forja mudou'; end if;
  src:=substr(src,1,p1-1)||$b$  elsif op='forjar' then
    -- Forja (Ferreiro da casa). Dez graus; ferros: 1 até o +3, 2 até o +6, 3 depois; do +5 ao +7 também 1 Aço Estelar e do +8
    -- ao +10 1 Núcleo de Ruptura. Do +5 em diante pode falhar (85% no +5, menos 10 por grau): gasta ouro e materiais, a peça
    -- fica como está e guarda 20 de Energia do Ferreiro (c.joias[marca].e); com 100 o grau seguinte não falha. Nos graus +3,
    -- +6 e +9 a peça ganha um encaixe de jóia, até 1 + raridade/2 (no máximo 3). A peça ganha marca se ainda não tiver.
    k:=payload->>'slot'; x:=b->'eq'->k;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    grau:=coalesce(nullif(split_part(i.id,'~',2),'')::int,0)+1;
    n:=case when grau<=3 then 1 when grau<=6 then 2 else 3 end;
    material:=case when grau between 5 and 7 then 'aco-estelar' when grau>=8 then 'nucleo-de-ruptura' end;
    marca:=x->>1;
    jo:=case when marca is not null and jsonb_typeof(c->'joias'->marca)='object' then c->'joias'->marca end;
    if i.forja is null then erro:='forja_maxima';
    elsif (select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0='ferro-ritual')<n then erro:='sem_ferro';
    elsif material is not null and not exists(select from jsonb_array_elements(b->'bolsa') e where e.value->>0=material) then
      erro:=case material when 'aco-estelar' then 'sem_aco' else 'sem_nucleo' end;
    elsif (c->>'gold')::bigint<i.forja_custo then erro:='sem_ouro';
    else
      b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0='ferro-ritual' order by e.o) r
        from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0='ferro-ritual' and v.r<=n)));
      if material is not null then
        b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=material order by e.o) r
          from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=material and v.r=1)));
      end if;
      falhou:=grau>=5 and coalesce((jo->>'e')::int,0)<100 and random()>=(85-10*(grau-5))/100.0;
      marca:=coalesce(marca,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      jo:=coalesce(jo,jsonb_build_object('s',0,'p','[]'::jsonb));
      golpe:=coalesce((jo->>'s')::int,0);
      if falhou then
        jo:=jo||jsonb_build_object('e',least(100,coalesce((jo->>'e')::int,0)+20));
        b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
      else
        jo:=jo-'e';
        if grau in(3,6,9) and golpe<least(3,1+coalesce(i.raridade,0)/2) then jo:=jo||jsonb_build_object('s',golpe+1); end if;
        b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.forja,marca));
      end if;
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-i.forja_custo,
        'joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')||jsonb_build_object(marca,jo));
      detalhe:=jsonb_build_object('item',i.forja,'custo',i.forja_custo,'falhou',falhou,'grau',grau,'material',material,
        'energia',coalesce((jo->>'e')::int,0),'encaixe',coalesce((jo->>'s')::int,0)>golpe);
    end if;
$b$||substr(src,p2);

  -- Encantadora.
  antes:=src;src:=replace(src,$a$  elsif op in('encaixar','tirar_joia') then$a$,$b$  elsif op in('reencantar','selar','infundir') then
    -- Encantadora (casa), na peça vestida em `slot` (precisa bater com `item`). As linhas da peça ficam em c.joias[marca].a
    -- (até o primeiro encanto, valem as do catálogo), as seladas em .sel, quantos reencantes em .r e o elemento infundido em .el.
    -- reencantar: sorteia de novo as linhas não seladas; custa (100 + 30 × nível) × 2^vezes (no máximo 8×).
    -- selar: trava (gasta 1 Selo Arcano; sobra pelo menos uma linha solta) ou destrava (grátis) a linha `linha`.
    -- infundir: só arma; `elemento` vira o elemento da arma para sempre; 10 espólios da hunt do elemento e 100 + 30 × nível.
    k:=payload->>'slot'; x:=b->'eq'->k;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    g:=rp_pixel_private.afixos_mapa()->coalesce(i.base,i.id);
    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou';
    elsif op='infundir' and k is distinct from 'weapon' then erro:='nao_encanta';
    elsif op<>'infundir' and (g is null or coalesce(i.eco,false)) then erro:='nao_encanta';
    else
      marca:=x->>1;
      if marca is null then
        marca:=left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24);
        b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
      end if;
      jo:=coalesce(case when jsonb_typeof(c->'joias'->marca)='object' then c->'joias'->marca end,jsonb_build_object('s',0,'p','[]'::jsonb));
      if jsonb_typeof(jo->'a') is distinct from 'object' and g is not null then jo:=jo||jsonb_build_object('a',g); end if;
      golpe:=100+30*coalesce(i.nivel,1);
      if op='reencantar' then
        golpe:=golpe*(2^least(3,coalesce((jo->>'r')::int,0)))::int;
        if (c->>'gold')::bigint<golpe then erro:='sem_ouro';
        elsif (select count(*) from jsonb_object_keys(jo->'a'))<=jsonb_array_length(coalesce(jo->'sel','[]')) then erro:='tudo_selado';
        else
          x:=(select coalesce(jsonb_object_agg(key,value),'{}') from jsonb_each(jo->'a') where coalesce(jo->'sel','[]') ? key);
          for n in 1..((select count(*) from jsonb_object_keys(jo->'a'))-(select count(*) from jsonb_object_keys(x)))::int loop
            x:=x||coalesce(rp_pixel_private.afixo_novo(k,i.nivel,array(select jsonb_object_keys(x)),
              (select key from jsonb_each(case when jsonb_typeof(i.atributos->'bonus')='object' then i.atributos->'bonus' else '{}' end) limit 1)),'{}');
          end loop;
          detalhe:=jsonb_build_object('item',i.id,'marca',marca,'custo',golpe,'antes',jo->'a','depois',x);
          jo:=jo||jsonb_build_object('a',x,'r',coalesce((jo->>'r')::int,0)+1);
          c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe);
        end if;
      elsif op='selar' then
        material:=payload->>'linha';
        if material is null or not jo->'a' ? material then erro:='mudou';
        elsif coalesce(jo->'sel','[]') ? material then
          jo:=jo||jsonb_build_object('sel',(jo->'sel')-material);detalhe:=jsonb_build_object('item',i.id,'marca',marca,'linha',material,'selada',false);
        elsif jsonb_array_length(coalesce(jo->'sel','[]'))+1>=(select count(*) from jsonb_object_keys(jo->'a')) then erro:='selo_maximo';
        elsif not exists(select from jsonb_array_elements(b->'bolsa') e where e.value->>0='selo-arcano') then erro:='sem_selo';
        else
          b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0='selo-arcano' order by e.o) r
            from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0='selo-arcano' and v.r=1)));
          jo:=jo||jsonb_build_object('sel',coalesce(jo->'sel','[]')||to_jsonb(material));
          detalhe:=jsonb_build_object('item',i.id,'marca',marca,'linha',material,'selada',true);
        end if;
      else
        material:=case payload->>'elemento' when 'poison' then 'gosma-de-ossyr' when 'magic' then 'chifre-de-satiro' when 'holy' then 'pena-de-harpia'
          when 'dark' then 'osso-de-nerethis' when 'ice' then 'lasca-de-golem' when 'fire' then 'escama-de-dragao' end;
        if material is null then erro:='elemento_invalido';
        elsif jo->>'el'=payload->>'elemento' then erro:='ja_infundida';
        elsif (select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0=material)<10 then erro:='sem_material';
        elsif (c->>'gold')::bigint<golpe then erro:='sem_ouro';
        else
          b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=material order by e.o) r
            from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=material and v.r<=10)));
          jo:=jo||jsonb_build_object('el',payload->>'elemento');
          c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe);
          detalhe:=jsonb_build_object('item',i.id,'marca',marca,'elemento',payload->>'elemento','custo',golpe);
        end if;
      end if;
      if erro is null then
        c:=c||jsonb_build_object('joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')||jsonb_build_object(marca,jo));
        if c->'gold' is not distinct from c0->'gold' then perform rp_pixel_private.anotar(me,ch,op,(c->>'gold')::bigint,(c->>'gold')::bigint,detalhe); end if;
      end if;
    end if;
  elsif op in('encaixar','tirar_joia') then$b$);
  if src=antes then raise exception 'oficios: trecho das jóias mudou'; end if;
  execute src;
 end if;

 -- Jóias antigas viram a cor equivalente, do mesmo tamanho, em todas as contas, combates e no Mercado.
 for m in select key,value from jsonb_each_text((select valor->'antigos' from rp_pixel_private.cat_config where chave='joias')) loop
  update rp_pixel_private.world_accounts set data=replace(data::text,'"joia-'||m.key||'-','"joia-'||m.value||'-')::jsonb
   where strpos(data::text,'"joia-'||m.key||'-')>0;
  update rp_pixel_private.combate set estado=replace(estado::text,'"joia-'||m.key||'-','"joia-'||m.value||'-')::jsonb
   where strpos(estado::text,'"joia-'||m.key||'-')>0;
  update rp_pixel_private.mercado set item=regexp_replace(item,'^joia-'||m.key||'-','joia-'||m.value||'-'),
    joias=case when joias is null then null else replace(joias::text,'"joia-'||m.key||'-','"joia-'||m.value||'-')::jsonb end
   where item like 'joia-'||m.key||'-%' or strpos(coalesce(joias::text,''),'"joia-'||m.key||'-')>0;
 end loop;
end $migration$;
