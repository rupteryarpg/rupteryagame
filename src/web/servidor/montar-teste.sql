-- Monta o banco de TESTE (projeto Supabase rupteryagame-teste) com a mesma estrutura da produção, sem dados de ninguém.
-- Nunca rode isto na produção. O banco de teste baixa os arquivos do próprio repositório (público) no commit indicado
-- e roda na mesma ordem de servidor/teste/banco.cjs: retrato da estrutura, vagas de criatura, migrações, catálogo,
-- combate v2, afixos, graus de forja com afixo, dev_item, relatos e trancar.
--   1. Rode este arquivo inteiro uma vez (cria o esquema `montagem`, só do dono).
--   2. select montagem.montar('<commit>');            -- banco novo, do zero
--      select montagem.rodar('<arquivo>.sql','<commit>');  -- depois, para aplicar só uma migração nova
create extension if not exists http with schema extensions;
create schema if not exists montagem;
revoke all on schema montagem from public,anon,authenticated;

create or replace function montagem.baixar(arq text,ref text) returns text language plpgsql as $$
declare r extensions.http_response;
begin
  select * into r from extensions.http_get('https://raw.githubusercontent.com/rupteryarpg/rupteryagame/'||ref||'/src/web/servidor/'||arq);
  if r.status<>200 then raise exception 'baixar %: HTTP %',arq,r.status; end if;
  return r.content;
end $$;

-- Roda um arquivo .sql do repositório. Tira as linhas `begin;` e `commit;` (aqui tudo já roda numa transação só) e,
-- no retrato da estrutura, o começo que cria papéis e um `auth` de mentira (o Supabase já tem os de verdade).
create or replace function montagem.rodar(arq text,ref text) returns text language plpgsql as $$
declare c text:=montagem.baixar(arq,ref);
begin
  c:=regexp_replace(c,'^[ \t]*(begin|commit);[ \t]*$','','gim');
  if arq='teste/base.sql' then c:=substr(c,position('create schema pixel_v8;' in c)); end if;
  execute c;
  return arq;
end $$;

-- Vagas de criatura de servidor/teste/criaturas.json (mapas de hoje) e criaturas-antigas.json (mapas vistos de cima: as migrações da
-- época precisam delas, e sem-mapas-antigos.sql tira todas no fim). As do Esgoto, dos Céus, das Ruínas (13400–14799) e dos mapas de lado (15000 em diante)
-- entram depois das migrações, como em banco.cjs.
create or replace function montagem.vagas(ref text,tardias boolean) returns int language plpgsql as $$
declare n int;
begin
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown)
  select (e->>0)::int,e->>1,(e->>2)::int,(e->>3)::int,(e->>4)::int,(e->>5)::int
    from jsonb_array_elements(montagem.baixar('teste/criaturas.json',ref)::jsonb||montagem.baixar('teste/criaturas-antigas.json',ref)::jsonb) e
   where ((e->>0)::int between 13400 and 14799 or (e->>0)::int>=15000 or e->>1 like 'inf\_%')=tardias   -- igual a banco.cjs
  on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown;
  get diagnostics n=row_count;return n;
end $$;

-- 35 vagas antigas de chefes de campo (índices 1 a 230) que a produção ainda guarda. O jogo atual não as conhece
-- (worldState em world-online.js ignora índice fora de `lookup`); ficam aqui para o banco de teste sair igual.
create or replace function montagem.vagas_antigas() returns int language plpgsql as $$
declare n int;
begin
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values (1,'liz',14,75,314,6),(60,'w_minotaur',51,152,92600,65),
   (61,'w_minotaur',54,134,92600,65),(68,'w_gryphon',11,169,81600,65),(75,'w_minotaur',51,172,92600,65),(80,'w_minotaur',13,201,92600,65),
   (82,'w_minotaur',15,198,92600,65),(83,'w_minotaur',19,201,92600,65),(87,'w_minotaur',13,218,92600,65),(90,'w_minotaur',14,226,92600,65),
   (91,'w_minotaur',32,216,92600,65),(94,'w_minotaur',52,218,92600,65),(95,'w_minotaur',49,218,92600,65),(98,'w_minotaur',53,208,92600,65),
   (100,'w_minotaur',47,201,92600,65),(101,'w_minotaur',47,204,92600,65),(104,'w_minotaur',45,233,92600,65),(105,'w_minotaur',27,197,92600,65),
   (106,'w_minotaur',37,196,92600,65),(109,'w_minotaur',55,223,92600,65),(112,'w_minotaur',28,213,92600,65),(115,'w_minotaur',11,224,92600,65),
   (125,'w_rider',11,269,87100,65),(129,'w_rider',19,260,87100,65),(142,'w_rider',54,277,87100,65),(161,'w_minotaur',21,327,92600,65),
   (168,'w_minotaur',33,342,92600,65),(178,'w_medusa',40,329,98100,65),(180,'w_medusa',53,337,98100,65),(189,'w_medusa',55,356,98100,65),
   (197,'w_dragon',13,399,103600,65),(208,'w_dragon',52,398,103600,65),(218,'w_dragon',15,421,103600,65),(222,'w_demon',37,424,109100,65),
   (230,'w_dragon',50,415,103600,65)
  on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown;
  get diagnostics n=row_count;return n;
end $$;

create or replace function montagem.montar(ref text) returns text language plpgsql as $$
declare f text;
begin
  if exists(select from pg_namespace where nspname='rp_pixel_private') then raise exception 'O banco já foi montado.'; end if;
  perform montagem.rodar('teste/base.sql',ref);
  perform montagem.vagas(ref,false);
  foreach f in array array['autoridade','catalogo','seguranca','grupo','niveis','elementos','faixas','pvp-habilidades','graus','guildas',
    'respawn-tibia','party-dev-e-alvo','excluir-personagem','morte-e-portal','esgotos','ceus','ruinas','nivel-200','joias','joias-fusao',
    'poder-e-inspecao','joias-drop','hunts-niveis','bencao','salas-horarios','respawn-30'] loop
    perform montagem.rodar(f||'.sql',ref);
  end loop;
  perform montagem.vagas(ref,true);
  perform montagem.vagas_antigas();
  perform montagem.rodar('catalogo.sql',ref);   -- as migrações antigas regravam dados; o catálogo é a palavra final
  foreach f in array array['combate-v2','afixos','catalogo-forja-afixos','dev-item','relatos','visao-lateral','visao-lateral-hunts','dungeon','visao-lateral-mapas','pvp-batalha','salas-lateral','chefes-fortes','oficios','sem-mapas-antigos','bicho-longe','venda-cadeados','luta-junta','bigorna','pets','encantos','chefes-mecanicas','fila-por-andar','mapas-copias','vigia','monstros-repetidos','copia-diaria','chefes-teste','ouro-da-conta','depot','revisao-geral','quests','bolsas-loja','saque-e-dungeon','casa-do-jogador','bolsa-trancada','venda-de-tudo','pets-missao','premios','rupturas','lobisomem','forca-itens','chefes-dificeis','pets-sem-nivel','rupturas-mundos','sempre-para-a-direita','inferno-e-praga','primitivos','classes-itens','segue-lider','dev-nivel-livre','chefes-justos','golpes-que-contam','mais-um-dev','dungeons-tres','dev-dungeon','menos-peso','monge-chi','passiva-do-set','dungeon-raridade','bau-premier','sem-host','hunts-novas','xp-55-a-100','rupturas-pesadelos','set-completo','caderno','carta-e-ranking','hunts-party','ajuste-sets-e-hunts','runas','hunts-60-a-100','mecanicas-pesadelos','quests-em-ordem','quests-ganhos','xp-do-55','defesas','venda-na-caca','epico-mais-raro','eco-nivel','vip','filtro-de-itens','farm-offline','vitrine','pets-trinta','recompra-vip','recompra-offline','bau-cores','dev-poeira','ritmo-cais','forja-12','imbuimento-custo','equilibrio-imbuimentos','saque-unificado','rupnicas','progressao-armas','pets-lendarios','dg-tentativa','pets-hunt-cinco','saque-camadas','pets-ecos-faixas','pets-hunts-chefes','pets-epicos-hunts','fenix-bau-dg','fendas','evolucao-pets','dev-teste','equilibrio-pt'] loop perform montagem.rodar(f||'.sql',ref); end loop;
  perform montagem.rodar('trancar.sql',ref);
  return 'montado em '||ref;
end $$;
revoke all on all functions in schema montagem from public,anon,authenticated;
