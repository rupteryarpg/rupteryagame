-- Monta o banco de TESTE (projeto Supabase rupteryagame-teste) com a mesma estrutura da produção, sem dados de ninguém.
-- Nunca rode isto na produção. O banco de teste baixa os arquivos do próprio repositório (público) no commit indicado
-- e roda na mesma ordem de servidor/teste/banco.cjs: retrato da estrutura, vagas de criatura, migrações, catálogo e trancar.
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

-- Vagas de criatura de servidor/teste/criaturas.json. As do Esgoto, dos Céus e das Ruínas (13400–14799) entram depois
-- das migrações, como em banco.cjs.
create or replace function montagem.vagas(ref text,tardias boolean) returns int language plpgsql as $$
declare n int;
begin
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown)
  select (e->>0)::int,e->>1,(e->>2)::int,(e->>3)::int,(e->>4)::int,(e->>5)::int
    from jsonb_array_elements(montagem.baixar('teste/criaturas.json',ref)::jsonb) e
   where ((e->>0)::int between 13400 and 14799)=tardias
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
    'poder-e-inspecao','joias-drop','hunts-niveis','bencao','salas-horarios','respawn-30','relatos'] loop
    perform montagem.rodar(f||'.sql',ref);
  end loop;
  perform montagem.vagas(ref,true);
  perform montagem.rodar('catalogo.sql',ref);
  perform montagem.rodar('trancar.sql',ref);
  return 'montado em '||ref;
end $$;
revoke all on all functions in schema montagem from public,anon,authenticated;
