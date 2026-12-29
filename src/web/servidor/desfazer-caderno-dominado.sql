-- Volta o Dominado do Caderno ao que era das 11h18 de 29/12/2026 (4000 mortes no bicho comum, 600 em dungeon e ruptura, 20 no chefe; 120 e 150 pontos).
-- Nenhuma morte contada se perde. Site junto (caderno.json, runas.json). Vem antes de desfazer-caderno-pontos.sql. Quem comprou runa com pontos do
-- Dominado novo pode ficar devendo: rodar depois o trecho "Ninguém fica devendo" de runas.sql.
begin;
insert into rp_pixel_private.cat_config(chave,valor) values('caderno','{"versao":1,"degraus":{"comum":[1,100,1000,4000],"dungeon":[1,15,200,600],"chefe":[1,4,10,20]},"bonus":[0,1,3,5]}')
  on conflict(chave) do update set valor=excluded.valor;
insert into rp_pixel_private.cat_config(chave,valor) values('runas','{"versao":1,"pontos":{"comum":[0,2,15,40],"dungeon":[0,5,40,120],"chefe":[3,20,60,150]},"peso":[[1,1],[30,2],[100,3]],"vagas":[0,150,600],"custo":[100,500,1000],"antes":[20,100,400],"volta":10,"runas":{"fogo":{"fam":"ataque","el":"fire","v":[30,45,60]},"gelo":{"fam":"ataque","el":"ice","v":[30,45,60]},"sagrada":{"fam":"ataque","el":"holy","v":[30,45,60]},"sombra":{"fam":"ataque","el":"dark","v":[30,45,60]},"veneno":{"fam":"ataque","el":"poison","v":[30,45,60]},"terra":{"fam":"ataque","el":"nature","v":[30,45,60]},"impacto":{"fam":"ataque","el":"blunt","v":[30,45,60]},"guarda":{"fam":"defesa","ef":"guarda","v":[2,3,4]},"vento":{"fam":"defesa","ef":"esquiva","v":[2,3,4]},"vida":{"fam":"defesa","ef":"abate","v":[1,1.5,2]},"mana":{"fam":"caca","ef":"mana","v":[1,2,3]},"mira":{"fam":"caca","ef":"crit","v":[1,2,3]},"ouro":{"fam":"caca","ef":"ouro","v":[2,3,5]},"saber":{"fam":"caca","ef":"xp","v":[2,3,5]}}}')
  on conflict(chave) do update set valor=excluded.valor;
commit;
