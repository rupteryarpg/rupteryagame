-- Volta os graus e os pontos do Caderno ao que eram antes de 29/12/2026 à tarde (500 e 2000 mortes no bicho comum, 60 e 200 em dungeon, 3, 7 e 15 no chefe).
-- Nenhuma morte contada se perde. Site junto (caderno.json, runas.json, runas.js). Vem antes de desfazer-runas-precos.sql.
begin;
insert into rp_pixel_private.cat_config(chave,valor) values('caderno','{"versao":1,"degraus":{"comum":[1,100,500,2000],"dungeon":[1,15,60,200],"chefe":[1,3,7,15]},"bonus":[0,1,3,5]}')
  on conflict(chave) do update set valor=excluded.valor;
insert into rp_pixel_private.cat_config(chave,valor) values('runas','{"versao":1,"pontos":[1,5,15,30],"peso":{"chefe":3,"dungeon":2,"comum":[[1,1],[30,2],[100,3]]},"vagas":[0,150,600],"custo":[100,500,1000],"antes":[20,100,400],"volta":10,"runas":{"fogo":{"fam":"ataque","el":"fire","v":[30,45,60]},"gelo":{"fam":"ataque","el":"ice","v":[30,45,60]},"sagrada":{"fam":"ataque","el":"holy","v":[30,45,60]},"sombra":{"fam":"ataque","el":"dark","v":[30,45,60]},"veneno":{"fam":"ataque","el":"poison","v":[30,45,60]},"terra":{"fam":"ataque","el":"nature","v":[30,45,60]},"impacto":{"fam":"ataque","el":"blunt","v":[30,45,60]},"guarda":{"fam":"defesa","ef":"guarda","v":[2,3,4]},"vento":{"fam":"defesa","ef":"esquiva","v":[2,3,4]},"vida":{"fam":"defesa","ef":"abate","v":[1,1.5,2]},"mana":{"fam":"caca","ef":"mana","v":[1,2,3]},"mira":{"fam":"caca","ef":"crit","v":[1,2,3]},"ouro":{"fam":"caca","ef":"ouro","v":[2,3,5]},"saber":{"fam":"caca","ef":"xp","v":[2,3,5]}}}')
  on conflict(chave) do update set valor=excluded.valor;

-- Pontos que o herói já ganhou, pelas páginas que abriu.
create or replace function rp_pixel_private.caderno_pontos(me uuid,ch text) returns int language sql stable set search_path to '' as $f$
  select coalesce(sum(case t.tipo when 'comum' then (select (x.value->>1)::int from jsonb_array_elements(g.valor->'peso'->'comum') x where (x.value->>0)::int<=m.nivel order by (x.value->>0)::int desc limit 1)
      else (g.valor->'peso'->>t.tipo)::int end
    *(select coalesce(sum(p.v::int),0) from jsonb_array_elements_text(g.valor->'pontos') with ordinality p(v,o) where p.o<=(select count(*) from jsonb_array_elements_text(d.valor->'degraus'->t.tipo) x where x.value::int<=c.n))),0)::int
  from rp_pixel_private.caderno c join rp_pixel_private.caderno_tipos() t on t.id=c.criatura join rp_pixel_private.cat_criaturas m on m.id=c.criatura
    join rp_pixel_private.cat_config g on g.chave='runas' join rp_pixel_private.cat_config d on d.chave='caderno' where c.user_id=me and c.heroi=ch
$f$;
delete from rp_pixel_private.caderno where criatura='_credito';
commit;
