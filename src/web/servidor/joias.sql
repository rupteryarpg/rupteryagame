-- Jóias: encaixes nas peças, pedras de ataque e de defesa, Ferreiro e Mercado.
--  1. cat_config 'joias': as tabelas de joias.json (encaixes por raridade, valores, chances, regiões, custos e teto de resistência).
--  2. Peça vestível que cai (hunt, Eco, chefe, espólio) sorteia 0 a 3 encaixes pela raridade. Com encaixe, ganha marca e entra em
--     c.joias = {marca: {s: encaixes, p: [jóias encaixadas]}} — o mesmo identificador da Poeira Estelar.
--  3. Jóia cai só em hunt: III 0,5%, II 1%, I 2% por abate (× bônus da hunt PvP); o tipo vem da região da hunt.
--  4. Ficha: fazer_ficha = ficha_base + com_joias (físico, impacto, elementos, crítico, velocidade, roubo de vida, resistências).
--  5. jogo_command: `encaixar` e `tirar_joia` no Ferreiro (vila, por ouro, no livro-razão); vender ou jogar fora peça com jóia é recusado;
--     a venda de espólio não leva jóias; o Mercado guarda e devolve as jóias da peça anunciada.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.

create table if not exists rp_pixel_private.cat_config(chave text primary key, valor jsonb not null);
alter table rp_pixel_private.cat_config enable row level security;
revoke all on rp_pixel_private.cat_config from public,anon,authenticated;
insert into rp_pixel_private.cat_config(chave,valor) values('joias',$cfg${"versao":1,"resMax":75,"slotsAtaque":["weapon","offhand"],"slotsDefesa":["helmet","chest","legs","hands","boots","ring","ring2","neck"],"slotsPorRaridade":[[70,20,7,3],[70,20,7,3],[70,20,7,3],[50,30,14,6],[35,35,20,10],[20,35,30,15]],"chance":[2,1,0.5],"tiers":["I","II","III"],"raridadeTier":[1,2,3],"venda":[100,400,1500],"nivelTier":[1,30,60],"encaixar":[500,2000,8000],"remover":[750,3000,12000],"tipos":{"fisico":{"nome":"Poder Físico","lado":"ataque","efeito":"fisico","valores":[2,3.5,5],"cor":"#d8c9a8"},"impacto":{"nome":"Impacto","lado":"ataque","efeito":"impacto","valores":[2,3.5,5],"cor":"#c98f4a"},"fogo":{"nome":"Fogo","lado":"ataque","efeito":"elemento","el":"fire","valores":[2,3.5,5],"cor":"#ff6a2a"},"gelo":{"nome":"Gelo","lado":"ataque","efeito":"elemento","el":"ice","valores":[2,3.5,5],"cor":"#7fd6ff"},"sagrado":{"nome":"Sagrado","lado":"ataque","efeito":"elemento","el":"holy","valores":[2,3.5,5],"cor":"#ffe27a"},"sombrio":{"nome":"Sombrio","lado":"ataque","efeito":"elemento","el":"dark","valores":[2,3.5,5],"cor":"#a46bff"},"critico":{"nome":"Crítico","lado":"ataque","efeito":"critico","valores":[1,2,3],"cor":"#ff4d6d"},"velocidade":{"nome":"Velocidade","lado":"ataque","efeito":"velocidade","valores":[2,3,5],"cor":"#7dffb0"},"roubo":{"nome":"Roubo de Vida","lado":"ataque","efeito":"roubo","valores":[1,1.5,2],"cor":"#c3132f"},"res-fisica":{"nome":"Resistência Física","lado":"defesa","efeito":"resist","el":"physical","valores":[2,3.5,5],"cor":"#b9b2a4"},"res-fogo":{"nome":"Resistência ao Fogo","lado":"defesa","efeito":"resist","el":"fire","valores":[2,3.5,5],"cor":"#ff8a4a"},"res-gelo":{"nome":"Resistência ao Gelo","lado":"defesa","efeito":"resist","el":"ice","valores":[2,3.5,5],"cor":"#9ee4ff"},"res-sagrado":{"nome":"Resistência Sagrada","lado":"defesa","efeito":"resist","el":"holy","valores":[2,3.5,5],"cor":"#fff0a8"},"res-sombrio":{"nome":"Resistência Sombria","lado":"defesa","efeito":"resist","el":"dark","valores":[2,3.5,5],"cor":"#8a5ad8"},"res-veneno":{"nome":"Resistência ao Veneno","lado":"defesa","efeito":"resist","el":"poison","valores":[2,3.5,5],"cor":"#8be04a"},"res-natureza":{"nome":"Resistência à Natureza","lado":"defesa","efeito":"resist","el":"nature","valores":[2,3.5,5],"cor":"#4fc77a"}},"regioes":{"ceus":["res-sombrio","res-fogo","sagrado","gelo"],"descida":["res-sagrado","res-gelo","sombrio","fogo"],"ruinas":["res-veneno","res-natureza","fogo"],"bosque":["res-fisica","fisico","impacto"]},"areas":{"ceu":"ceus","harpias":"ceus","coroa":"ceus","estige":"descida","muralhas":"descida","hades":"descida","atrio":"ruinas","estatuas":"ruinas","templo":"ruinas","labirinto":"ruinas","bosque":"bosque","esgotos":"bosque"},"universal":["critico","velocidade","roubo"],"universalAte":2}$cfg$::jsonb)
  on conflict(chave) do update set valor=excluded.valor;
alter table rp_pixel_private.mercado add column if not exists joias jsonb;
-- As 45 jóias do catálogo (iguais às de catalogo.sql).
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos) values
('joia-critico-1','joia-critico-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-critico-2','joia-critico-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-fisico-1','joia-fisico-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-fisico-2','joia-fisico-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-fisico-3','joia-fisico-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-fogo-1','joia-fogo-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-fogo-2','joia-fogo-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-fogo-3','joia-fogo-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-gelo-1','joia-gelo-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-gelo-2','joia-gelo-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-gelo-3','joia-gelo-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-impacto-1','joia-impacto-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-impacto-2','joia-impacto-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-impacto-3','joia-impacto-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-res-fisica-1','joia-res-fisica-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-res-fisica-2','joia-res-fisica-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-res-fisica-3','joia-res-fisica-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-res-fogo-1','joia-res-fogo-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-res-fogo-2','joia-res-fogo-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-res-fogo-3','joia-res-fogo-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-res-gelo-1','joia-res-gelo-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-res-gelo-2','joia-res-gelo-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-res-gelo-3','joia-res-gelo-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-res-natureza-1','joia-res-natureza-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-res-natureza-2','joia-res-natureza-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-res-natureza-3','joia-res-natureza-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-res-sagrado-1','joia-res-sagrado-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-res-sagrado-2','joia-res-sagrado-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-res-sagrado-3','joia-res-sagrado-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-res-sombrio-1','joia-res-sombrio-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-res-sombrio-2','joia-res-sombrio-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-res-sombrio-3','joia-res-sombrio-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-res-veneno-1','joia-res-veneno-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-res-veneno-2','joia-res-veneno-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-res-veneno-3','joia-res-veneno-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-roubo-1','joia-roubo-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-roubo-2','joia-roubo-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-sagrado-1','joia-sagrado-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-sagrado-2','joia-sagrado-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-sagrado-3','joia-sagrado-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-sombrio-1','joia-sombrio-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-sombrio-2','joia-sombrio-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb),
('joia-sombrio-3','joia-sombrio-3',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,3,null,null,0,1500,null,null,null,'{}'::jsonb),
('joia-velocidade-1','joia-velocidade-1',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,1,null,null,0,100,null,null,null,'{}'::jsonb),
('joia-velocidade-2','joia-velocidade-2',null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,2,null,null,0,400,null,null,null,'{}'::jsonb)
on conflict(id) do update set nivel=excluded.nivel,classes=excluded.classes,raridade=excluded.raridade,venda=excluded.venda;

-- Encaixes de uma peça que cai, pela raridade (0 a 5).
create or replace function rp_pixel_private.joia_slots(raridade int) returns int
language sql volatile set search_path to '' as $$
  select coalesce((select case when r<(t->>0)::numeric then 0 when r<(t->>0)::numeric+(t->>1)::numeric then 1
      when r<(t->>0)::numeric+(t->>1)::numeric+(t->>2)::numeric then 2 else 3 end
    from (select random()*100 r,c.valor->'slotsPorRaridade'->greatest(0,least(5,coalesce(raridade,0))) t
      from rp_pixel_private.cat_config c where c.chave='joias') x where t is not null),0)
$$;

-- Põe o item na mochila. Peça vestível sorteia encaixes; com encaixe, ganha marca (starKeys.bag) e uma linha em c.joias.
create or replace function rp_pixel_private.guardar(c jsonb,item text) returns jsonb
language plpgsql volatile set search_path to '' as $$
declare i rp_pixel_private.cat_itens%rowtype; n int; s int; marca text;
begin
  n:=jsonb_array_length(c->'bag');
  c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(item));
  select * into i from rp_pixel_private.cat_itens where id=item;
  if i.slot is null or i.premium or i.slot='bag' then return c; end if;
  s:=rp_pixel_private.joia_slots(i.raridade);
  if s<1 then return c; end if;
  marca:=left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24);
  return c||jsonb_build_object(
    'starKeys',coalesce(case when jsonb_typeof(c->'starKeys')='object' then c->'starKeys' end,'{}')
      ||jsonb_build_object('bag',coalesce(case when jsonb_typeof(c->'starKeys'->'bag')='object' then c->'starKeys'->'bag' end,'{}')||jsonb_build_object(n::text,marca)),
    'joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')||jsonb_build_object(marca,jsonb_build_object('s',s,'p','[]'::jsonb)));
end $$;

-- Jóia de um abate na hunt `area_chave` (ou nula). Sorteia o grau pela chance; o tipo, entre os da região e os de qualquer hunt.
create or replace function rp_pixel_private.joia_sorteio(area_chave text,taxa numeric) returns text
language plpgsql volatile set search_path to '' as $$
declare cfg jsonb; r numeric:=random()*100; tier int; grupo text[];
begin
  select valor into cfg from rp_pixel_private.cat_config where chave='joias';
  if cfg is null then return null; end if;
  tier:=case when r<(cfg->'chance'->>2)::numeric*taxa then 3
    when r<((cfg->'chance'->>2)::numeric+(cfg->'chance'->>1)::numeric)*taxa then 2
    when r<((cfg->'chance'->>2)::numeric+(cfg->'chance'->>1)::numeric+(cfg->'chance'->>0)::numeric)*taxa then 1 end;
  if tier is null then return null; end if;
  grupo:=array(select jsonb_array_elements_text(coalesce(cfg->'regioes'->(cfg->'areas'->>area_chave),'[]')))
    ||case when tier<=(cfg->>'universalAte')::int then array(select jsonb_array_elements_text(cfg->'universal')) else '{}'::text[] end;
  if cardinality(grupo)=0 then return null; end if;
  return 'joia-'||grupo[1+floor(random()*cardinality(grupo))::int]||'-'||tier;
end $$;

-- Soma das jóias encaixadas nas peças vestidas, por tipo.
create or replace function rp_pixel_private.joias_bonus(c jsonb) returns jsonb
language sql stable set search_path to '' as $$
  select coalesce(jsonb_object_agg(tipo,total),'{}') from (
    select j.tipo,sum((cfg.valor->'tipos'->j.tipo->'valores'->>(j.tier-1))::numeric) total
    from jsonb_each_text(case when jsonb_typeof(c->'equipment')='object' then c->'equipment' else '{}' end) q
    cross join lateral jsonb_array_elements_text(coalesce(c->'joias'->(c->'starKeys'->'equipment'->>q.key)->'p','[]')) p(id)
    cross join lateral (select substring(p.id from '^joia-(.+)-[123]$') tipo,right(p.id,1)::int tier) j
    cross join rp_pixel_private.cat_config cfg
    where cfg.chave='joias' and cfg.valor->'tipos' ? j.tipo
    group by j.tipo) x
$$;

-- Aplica as jóias à ficha: físico só no golpe físico (forca), impacto multiplica o golpe todo, elementos somam % do golpe,
-- crítico soma (até 100), velocidade divide o intervalo do ataque (mínimo 0,45 s), roubo de vida e resistências vão para o jogo.
create or replace function rp_pixel_private.com_joias(f jsonb,c jsonb) returns jsonb
language plpgsql stable set search_path to '' as $$
declare g jsonb:=rp_pixel_private.joias_bonus(c); cfg jsonb; el jsonb:=coalesce(f->'elementos','{}'); res jsonb:='{}'; k text; v numeric; e text;
begin
  if g='{}'::jsonb then return f; end if;
  select valor into cfg from rp_pixel_private.cat_config where chave='joias';
  for k,v in select key,value::numeric from jsonb_each_text(g) loop
    e:=cfg->'tipos'->k->>'el';
    if cfg->'tipos'->k->>'efeito'='elemento' then el:=el||jsonb_build_object(e,coalesce((el->>e)::numeric,0)+v);
    elsif cfg->'tipos'->k->>'efeito'='resist' then res:=res||jsonb_build_object(e,coalesce((res->>e)::numeric,0)+v); end if;
  end loop;
  return f||jsonb_build_object(
    'poder',(f->>'poder')::numeric*(1+coalesce((g->>'impacto')::numeric,0)/100),
    'fisico',coalesce((g->>'fisico')::numeric,0),
    'crit',least(100,(f->>'crit')::numeric+coalesce((g->>'critico')::numeric,0)),
    'ritmo',greatest(.45,(f->>'ritmo')::numeric/(1+coalesce((g->>'velocidade')::numeric,0)/100)),
    'roubo',coalesce((g->>'roubo')::numeric,0),
    'elementos',el,'resist',res,'joias',g);
end $$;

-- Golpe contra a criatura: o golpe físico do herói ganha o Poder Físico das jóias.
create or replace function rp_pixel_private.forca(f jsonb,m rp_pixel_private.cat_criaturas) returns numeric
language sql immutable set search_path to '' as $$
  with b as (select (f->>'atk')::numeric*(f->>'poder')::numeric n),
  partes as (
    select f->>'kind' k,n*case when f->>'kind' in('slash','pierce','blunt','physical') then 1+coalesce((f->>'fisico')::numeric,0)/100 else 1 end v from b
    union all select x.key,n*x.value::numeric/100 from b,jsonb_each_text(f->'elementos') x
    union all select x.key,n*x.value::numeric/greatest(1,(f->>'atk')::numeric) from b,jsonb_each_text(f->'bonus') x)
  select sum(v*100/(100+case when k in('slash','pierce','blunt','physical') then m.def else m.mdef end)
    *(1-greatest(-100,least(100,coalesce((m.resist->>k)::numeric,0)))/100)) from partes
$$;

-- Devolve a mochila ao personagem. c.joias fica só com as marcas que continuam com ele.
create or replace function rp_pixel_private.fechar_bolsa(c jsonb,b jsonb) returns jsonb
language sql immutable set search_path to '' as $$
  select c||jsonb_build_object(
    'equipment',(select coalesce(jsonb_object_agg(key,value->0),'{}') from jsonb_each(b->'eq')),
    'bag',(select coalesce(jsonb_agg(value->0 order by o),'[]') from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)),
    'starKeys',jsonb_build_object(
      'equipment',(select coalesce(jsonb_object_agg(key,value->1) filter(where value->>1 is not null),'{}') from jsonb_each(b->'eq')),
      'bag',(select coalesce(jsonb_object_agg((o-1)::text,value->1) filter(where value->>1 is not null),'{}') from jsonb_array_elements(b->'bolsa') with ordinality e(value,o))),
    'joias',(select coalesce(jsonb_object_agg(j.key,j.value),'{}') from jsonb_each(case when jsonb_typeof(c->'joias')='object' then c->'joias' else '{}' end) j
      where exists(select from jsonb_each(b->'eq') e where e.value->>1=j.key) or exists(select from jsonb_array_elements(b->'bolsa') e where e.value->>1=j.key)))
$$;

revoke all on function rp_pixel_private.joia_slots(int),rp_pixel_private.guardar(jsonb,text),rp_pixel_private.joia_sorteio(text,numeric),
  rp_pixel_private.joias_bonus(jsonb),rp_pixel_private.com_joias(jsonb,jsonb),rp_pixel_private.forca(jsonb,rp_pixel_private.cat_criaturas),
  rp_pixel_private.fechar_bolsa(jsonb,jsonb) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
 -- Ficha: a antiga vira ficha_base; fazer_ficha passa a somar as jóias.
 if to_regprocedure('rp_pixel_private.ficha_base(uuid,text,jsonb)') is null then
  alter function rp_pixel_private.fazer_ficha(uuid,text,jsonb) rename to ficha_base;
 end if;
 execute $f$create or replace function rp_pixel_private.fazer_ficha(conta uuid,heroi text,c jsonb) returns jsonb
  language sql stable set search_path to '' as $b$ select rp_pixel_private.com_joias(rp_pixel_private.ficha_base(conta,heroi,c),c) $b$$f$;
 revoke all on function rp_pixel_private.fazer_ficha(uuid,text,jsonb),rp_pixel_private.ficha_base(uuid,text,jsonb) from public,anon,authenticated;

 src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
 if position('joia_sorteio' in src)=0 then
  antes:=src;src:=replace(src,$a$troca int:=0;$a$,$b$troca int:=0; joia text;$b$);
  if src=antes then raise exception 'joias: declaração de premiar mudou'; end if;
  antes:=src;src:=replace(src,$a$jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(i.id))$a$,$b$rp_pixel_private.guardar(c,i.id)$b$);
  if src=antes then raise exception 'joias: saque de premiar mudou'; end if;
  antes:=src;src:=replace(src,$a$jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(achado))$a$,$b$rp_pixel_private.guardar(c,achado)$b$);
  if src=antes then raise exception 'joias: peça sorteada de premiar mudou'; end if;
  antes:=src;src:=replace(src,$a$  c:=c||jsonb_build_object('level',lv,'xp',xp,'gold',ouro,'kills',abates,'pots',pocoes);$a$,$b$  -- Jóias: só nas hunts. III 0,5%, II 1%, I 2% por abate (× bônus da hunt PvP); o tipo vem da região (cat_config 'joias').
  if modo='caca' and z.id is not null then
    joia:=rp_pixel_private.joia_sorteio(z.chave,taxa);
    if joia is not null then
      if rp_pixel_private.cheia(c->'bag',joia,espaco) then perdidos:=perdidos||to_jsonb(joia);
      else c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(joia));itens:=itens||to_jsonb(joia); end if;
    end if;
  end if;
  c:=c||jsonb_build_object('level',lv,'xp',xp,'gold',ouro,'kills',abates,'pots',pocoes);$b$);
  if src=antes then raise exception 'joias: fim de premiar mudou'; end if;
  execute src;
 end if;

 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('tirar_joia' in src)=0 then
  antes:=src;src:=replace(src,$a$falhou boolean:=false; material text;$a$,$b$falhou boolean:=false; material text; jo jsonb;$b$);
  if src=antes then raise exception 'joias: declaração mudou'; end if;
  antes:=src;src:=replace(src,$a$'mercado_receber') and not na_vila$a$,$b$'mercado_receber','encaixar','tirar_joia') and not na_vila$b$);
  if src=antes then raise exception 'joias: lista da vila mudou'; end if;
  antes:=src;src:=replace(src,$a$or op in('inscrever','despertar','encantar') then$a$,$b$or op in('inscrever','despertar','encantar','encaixar','tirar_joia') then$b$);
  if src=antes then raise exception 'joias: recálculo da ficha mudou'; end if;
  antes:=src;src:=replace(src,$a$  elsif op='vender' then
$a$,$b$  elsif op in('vender','descartar') and jsonb_array_length(coalesce(c->'joias'->(x->>1)->'p','[]'))>0 then erro:='tem_joias';
  elsif op='vender' then
$b$);
  if src=antes then raise exception 'joias: venda mudou'; end if;
  antes:=src;src:=replace(src,$a$and t.id<>'ferro-ritual'$a$,$b$and t.id<>'ferro-ritual' and t.id not like 'joia-%'$b$);
  if src=antes then raise exception 'joias: venda de espólio mudou'; end if;
  -- Mercado: as jóias da peça ficam no anúncio e voltam com ela (compra ou cancelamento).
  antes:=src;src:=replace(src,$a$insert into rp_pixel_private.mercado(vendedor,nome,item,preco,marca,marca_dados) values(me,$a$,$b$insert into rp_pixel_private.mercado(vendedor,nome,item,preco,marca,marca_dados,joias) values(me,$b$);
  if src=antes then raise exception 'joias: anúncio mudou'; end if;
  antes:=src;src:=replace(src,$a$x->>1,(select w.marks->(x->>1) from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch));$a$,$b$x->>1,(select w.marks->(x->>1) from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch),c->'joias'->(x->>1));$b$);
  if src=antes then raise exception 'joias: valores do anúncio mudaram'; end if;
  antes:=src;src:=replace(src,$a$detalhe:=jsonb_build_object('anunciou',i.id,'preco',total,'taxa',golpe);$a$,$b$detalhe:=jsonb_build_object('anunciou',i.id,'preco',total,'taxa',golpe,'joias',c->'joias'->(x->>1));$b$);
  if src=antes then raise exception 'joias: registro do anúncio mudou'; end if;
  antes:=src;src:=replace(src,$a$b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(oferta.item,case when oferta.marca_dados is not null then oferta.marca end)));$a$,$b$b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(oferta.item,case when oferta.marca_dados is not null or oferta.joias is not null then oferta.marca end)));
        if oferta.joias is not null then c:=c||jsonb_build_object('joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')||jsonb_build_object(oferta.marca,oferta.joias)); end if;$b$);
  if src=antes then raise exception 'joias: compra no mercado mudou'; end if;
  antes:=src;src:=replace(src,$a$detalhe:=jsonb_build_object('comprou',oferta.item,'preco',oferta.preco,'oferta',oferta.id);$a$,$b$detalhe:=jsonb_build_object('comprou',oferta.item,'preco',oferta.preco,'oferta',oferta.id,'joias',oferta.joias);$b$);
  if src=antes then raise exception 'joias: registro da compra mudou'; end if;
  antes:=src;src:=replace(src,$a$jsonb_build_array(o.id,o.item,o.preco,o.nome,o.vendedor=me,o.marca_dados->>'choice')$a$,$b$jsonb_build_array(o.id,o.item,o.preco,o.nome,o.vendedor=me,o.marca_dados->>'choice',o.joias)$b$);
  if src=antes then raise exception 'joias: lista do mercado mudou'; end if;
  antes:=src;src:=replace(src,$a$  elsif op='dev_nivel' then$a$,$b$  elsif op in('encaixar','tirar_joia') then
    -- Ferreiro (vila): encaixa uma jóia da mochila num encaixe livre da peça, ou tira a do encaixe `indice` e devolve inteira à mochila.
    -- A peça vem por `slot` (vestida) ou `posicao` (mochila) e precisa bater com `item` e `marca`. Custos em cat_config 'joias'.
    -- O ouro muda, então fica no livro-razão (anotar) com peça, marca, jóia e custo.
    if payload ? 'slot' then x:=b->'eq'->(payload->>'slot'); else x:=b->'bolsa'->n; end if;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    marca:=x->>1; jo:=c->'joias'->marca;
    select valor into g from rp_pixel_private.cat_config where chave='joias';
    if i.id is null or i.id is distinct from payload->>'item' or marca is null or marca is distinct from payload->>'marca' then erro:='mudou';
    elsif jo is null or coalesce((jo->>'s')::int,0)<1 then erro:='sem_encaixes';
    elsif op='encaixar' then
      material:=payload->>'joia'; k:=substring(material from '^joia-(.+)-[123]$'); grau:=case when k is not null then right(material,1)::int end;
      if k is null or g->'tipos'->k is null or not exists(select from rp_pixel_private.cat_itens t where t.id=material) then erro:='joia_invalida';
      elsif not ((g->'tipos'->k->>'lado'='ataque' and g->'slotsAtaque' ? i.slot) or (g->'tipos'->k->>'lado'='defesa' and g->'slotsDefesa' ? i.slot)) then erro:='joia_errada';
      elsif jsonb_array_length(coalesce(jo->'p','[]'))>=(jo->>'s')::int then erro:='sem_encaixe';
      elsif not exists(select from jsonb_array_elements(b->'bolsa') e where e.value->>0=material) then erro:='sem_joia';
      elsif (c->>'gold')::bigint<(g->'encaixar'->>(grau-1))::int then erro:='sem_ouro';
      else
        golpe:=(g->'encaixar'->>(grau-1))::int;
        b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=material order by e.o desc) r
          from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=material and v.r=1)));
        c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe,'joias',c->'joias'||jsonb_build_object(marca,jo||jsonb_build_object('p',coalesce(jo->'p','[]')||to_jsonb(material))));
        detalhe:=jsonb_build_object('item',i.id,'marca',marca,'joia',material,'custo',golpe);
      end if;
    else
      golpe:=rp_pixel_private.inteiro(payload->>'indice',0,2,-1); material:=jo->'p'->>golpe;
      if material is null then erro:='mudou';
      elsif (c->>'gold')::bigint<(g->'remover'->>(right(material,1)::int-1))::int then erro:='sem_ouro';
      elsif rp_pixel_private.cheia(rp_pixel_private.ids(b->'bolsa'),material,(f->>'espacos')::int) then erro:='cheia';
      else
        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(material,null)));
        c:=c||jsonb_build_object('joias',c->'joias'||jsonb_build_object(marca,jo||jsonb_build_object('p',(jo->'p')-golpe)));
        golpe:=(g->'remover'->>(right(material,1)::int-1))::int;
        c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe);
        detalhe:=jsonb_build_object('item',i.id,'marca',marca,'joia',material,'custo',golpe);
      end if;
    end if;
  elsif op='dev_nivel' then$b$);
  if src=antes then raise exception 'joias: operações mudaram'; end if;
  execute src;
 end if;
end $migration$;
