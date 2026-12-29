-- Volta os preços das runas a 20, 100 e 400 (eram 100, 500 e 1000 desde 29/12/2026) e as duas funções que mudaram com eles. Ninguém perde runa: quem comprou
-- no preço novo passa a contar pelo de antes, e o que pagou continua anotado na conta para o caso de o preço novo voltar. Site junto (runas.json).
begin;
insert into rp_pixel_private.cat_config(chave,valor) values('runas','{"versao":1,"pontos":[1,5,15,30],"peso":{"chefe":3,"dungeon":2,"comum":[[1,1],[30,2],[100,3]]},"vagas":[0,150,600],"custo":[20,100,400],"volta":10,"runas":{"fogo":{"fam":"ataque","el":"fire","v":[30,45,60]},"gelo":{"fam":"ataque","el":"ice","v":[30,45,60]},"sagrada":{"fam":"ataque","el":"holy","v":[30,45,60]},"sombra":{"fam":"ataque","el":"dark","v":[30,45,60]},"veneno":{"fam":"ataque","el":"poison","v":[30,45,60]},"terra":{"fam":"ataque","el":"nature","v":[30,45,60]},"impacto":{"fam":"ataque","el":"blunt","v":[30,45,60]},"guarda":{"fam":"defesa","ef":"guarda","v":[2,3,4]},"vento":{"fam":"defesa","ef":"esquiva","v":[2,3,4]},"vida":{"fam":"defesa","ef":"abate","v":[1,1.5,2]},"mana":{"fam":"caca","ef":"mana","v":[1,2,3]},"mira":{"fam":"caca","ef":"crit","v":[1,2,3]},"ouro":{"fam":"caca","ef":"ouro","v":[2,3,5]},"saber":{"fam":"caca","ef":"xp","v":[2,3,5]}}}')
  on conflict(chave) do update set valor=excluded.valor;
-- O que as runas já custaram.
create or replace function rp_pixel_private.runa_gasto(r jsonb,g jsonb) returns int language sql immutable set search_path to '' as $f$
  select coalesce(sum((select sum(x.v::int) from jsonb_array_elements_text(g->'custo') with ordinality x(v,o) where x.o<=e.value::int)),0)::int
  from jsonb_each_text(case when jsonb_typeof(r->'tem')='object' then r->'tem' else '{}' end) e where g->'runas' ? e.key
$f$;
-- {acao: comprar | usar | tirar, runa, custo (o preço que a tela mostrou), sai (a runa que cede o lugar)}. Comprar a primeira vez já põe em uso, se houver vaga.
create or replace function rp_pixel_private.runa_mexe(me uuid,ch text,inout c jsonb,payload jsonb,out erro text,out detalhe jsonb) returns record language plpgsql stable set search_path to '' as $f$
declare g jsonb; r jsonb; k text:=payload->>'runa'; nv int; preco int; pontos int; vagas int; usa jsonb;
begin
  detalhe:='{}'; select s.valor into g from rp_pixel_private.cat_config s where s.chave='runas';
  if g is null or k is null or not g->'runas' ? k then erro:='mudou'; return; end if;
  r:=case when jsonb_typeof(c->'runas')='object' then c->'runas' else '{"tem":{},"usa":[]}' end; usa:=coalesce(r->'usa','[]'); nv:=coalesce((r->'tem'->>k)::int,0);
  if payload->>'acao'='tirar' then usa:=usa-k;
  elsif payload->>'acao' in('usar','comprar') then
    pontos:=rp_pixel_private.caderno_pontos(me,ch); select count(*) into vagas from jsonb_array_elements_text(g->'vagas') x where x.value::int<=pontos;
    if payload->>'acao'='comprar' then
      preco:=(g->'custo'->>nv)::int;
      if preco is null or payload->>'custo' is distinct from preco::text then erro:='mudou'; return; end if;
      if pontos-rp_pixel_private.runa_gasto(r,g)<preco then erro:='sem_pontos'; return; end if;
      nv:=nv+1; r:=r||jsonb_build_object('tem',coalesce(r->'tem','{}')||jsonb_build_object(k,nv)); detalhe:=jsonb_build_object('runa',k,'nivel',nv,'pontos',preco);
      if nv=1 and jsonb_array_length(usa)<vagas then usa:=usa||to_jsonb(k); end if;
    else
      if nv<1 then erro:='mudou'; return; end if;
      if not usa ? k then
        if payload->>'sai' is not null then usa:=usa-(payload->>'sai'); end if;
        if jsonb_array_length(usa)>=vagas then erro:='runa_cheia'; return; end if;
        usa:=usa||to_jsonb(k);
      end if;
    end if;
  else erro:='mudou'; return; end if;
  c:=c||jsonb_build_object('runas',r||jsonb_build_object('usa',usa));
end $f$;
commit;
