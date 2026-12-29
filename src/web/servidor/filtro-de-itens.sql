-- Filtro item por item na caçada, só para VIP (pedido do dono, 29/12/2026): "filtro de itens para as hunts o cara selecionar o que ele nao quer pegar
-- especificamente ao invés de só 'comum incomum' pq tem pedras entao o cara pode selecionar o que ele quer pegar e o que nao, porém eu quero que isso seja só
-- para vips também".
-- A lista guarda o que o herói DEIXA, nunca o que ele pega: item novo, ou que o jogador nunca viu, entra na mochila até ele marcar.
--  · Vale para monstro comum e Elite, na hunt, no mapa PvP e na dungeon (`premiar`, modo 'caca'). Chefe, Eco, baú, prêmio de quest e pet não passam por aqui.
--  · Nunca pode ser deixado, mesmo se a página pedir: Lendário, Mítico, peça de chefe, de Eco ou de quest, pet, poção e Núcleo de Ruptura (`filtro_pode`).
--  · O deixado não entra, não vira ouro e não vai para o depot. O sorteio é o mesmo: nada cai a mais no lugar. Quest de juntar conta o que caiu, pego ou não.
--  · Quem deixa de ser VIP volta a pegar tudo; a lista fica guardada para quando voltar.
-- O que o herói vende sozinho na caçada (venda-na-caca.sql) vem depois e só mexe no que entrou.
-- Farm offline e qualquer outro saque de monstro: tirar do sorteio o que estiver em rp_pixel_private.filtro_deixa(conta, heroi).
-- `filtro_vip` é o único lugar que pergunta se a conta é VIP. A marca é de rp_pixel_private.eh_vip (vip.sql); sem ela, ninguém é.
-- Nenhuma conta, item ou herói muda. Entra por último, e de novo se um script recriar premiar, jogo_command, quest_contar ou excluir_personagem. Rodar de novo
-- não muda nada. Se um trecho não bater, nada é aplicado. Volta: desfazer-filtro-de-itens.sql.
begin;
create table if not exists rp_pixel_private.filtros(
  user_id uuid not null references auth.users(id) on delete cascade,heroi text not null,deixa text[] not null default '{}',mudou timestamptz not null default now(),
  primary key(user_id,heroi));
alter table rp_pixel_private.filtros enable row level security;
revoke all on rp_pixel_private.filtros from public,anon,authenticated;

create or replace function rp_pixel_private.filtro_vip(conta uuid) returns boolean language plpgsql stable set search_path to '' as $f$
begin
  if to_regprocedure('rp_pixel_private.eh_vip(uuid,timestamptz)') is null then return false; end if;
  return coalesce(rp_pixel_private.eh_vip(conta),false);
end $f$;
-- Os itens de `ids` que podem ser deixados, uma vez cada, em ordem.
create or replace function rp_pixel_private.filtro_pode(ids text[]) returns text[] language sql stable set search_path to '' as $f$
  select coalesce(array_agg(t.id order by t.id),'{}') from rp_pixel_private.cat_itens t
  where t.id=any(ids) and t.kit and t.base=t.id and t.raridade<=3 and t.fonte is null and not t.premium and not t.eco and t.eco_de is null
    and t.id not like 'pet-%' and t.grupo is distinct from 'Consumíveis'
$f$;
-- O que este herói deixa no chão agora. Vazio para quem não é VIP. A conta VIP só é olhada quando há lista.
create or replace function rp_pixel_private.filtro_deixa(conta uuid,p_heroi text) returns text[] language sql stable set search_path to '' as $f$
  select coalesce((select f.deixa from rp_pixel_private.filtros f where f.user_id=conta and f.heroi=p_heroi and f.deixa<>'{}' and rp_pixel_private.filtro_vip(conta)),'{}')
$f$;
-- {acao: ver | gravar, deixa: [itens]}. Guarda a lista inteira de uma vez; o que não pode ser deixado sai dela.
create or replace function rp_pixel_private.filtro_mexe(me uuid,ch text,payload jsonb) returns jsonb language plpgsql set search_path to '' as $f$
declare vip boolean:=rp_pixel_private.filtro_vip(me); lista text[];
begin
  if payload->>'acao'='gravar' then
    if not vip then return jsonb_build_object('erro','so_vip','vip',false); end if;
    if jsonb_typeof(payload->'deixa') is distinct from 'array' or jsonb_array_length(payload->'deixa')>2000 then return '{"erro":"mudou"}'; end if;
    lista:=rp_pixel_private.filtro_pode(array(select jsonb_array_elements_text(payload->'deixa')));
    insert into rp_pixel_private.filtros as f(user_id,heroi,deixa) values(me,ch,lista)
      on conflict(user_id,heroi) do update set deixa=excluded.deixa,mudou=now() where f.deixa is distinct from excluded.deixa;
  elsif payload->>'acao' is distinct from 'ver' then return '{"erro":"mudou"}'; end if;
  return jsonb_build_object('ok',true,'vip',vip,'deixa',coalesce((select to_jsonb(f.deixa) from rp_pixel_private.filtros f where f.user_id=me and f.heroi=ch),'[]'));
end $f$;
revoke all on function rp_pixel_private.filtro_vip(uuid),rp_pixel_private.filtro_pode(text[]),rp_pixel_private.filtro_deixa(uuid,text),rp_pixel_private.filtro_mexe(uuid,text,jsonb) from public,anon,authenticated;

do $migration$
declare src text; v text[]; alvo record;
begin
  for alvo in select * from (values
    ('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',array[
      [$a$ joia text; fora text[]; teto int;
begin
  select * into strict m from rp_pixel_private.cat_criaturas where id=criatura;$a$,
       $b$ joia text; fora text[]; teto int; deixa text[]:='{}'; deixados jsonb:='[]'; /* filtro-de-itens */
begin
  select * into strict m from rp_pixel_private.cat_criaturas where id=criatura;
  if modo='caca' and not m.chefe then deixa:=rp_pixel_private.filtro_deixa(auth.uid(),heroi); end if; -- filtro-de-itens.sql$b$],
      [$a$and random()<least(1,e.chance*taxa) loop
$a$,$b$and random()<least(1,e.chance*taxa) loop
      if i.id=any(deixa) then deixados:=deixados||to_jsonb(i.id);continue; end if; -- filtro-de-itens.sql
$b$],
      [$a$then 'pedra-da-guarda' end],null) loop
$a$,$b$then 'pedra-da-guarda' end],null) loop
      if achado=any(deixa) then deixados:=deixados||to_jsonb(achado);continue; end if; -- filtro-de-itens.sql
$b$],
      [$a$      if found and rp_pixel_private.ocupa(c->'bag')<espaco then$a$,$b$      if found and achado=any(deixa) then deixados:=deixados||to_jsonb(achado); -- filtro-de-itens.sql
      elsif found and rp_pixel_private.ocupa(c->'bag')<espaco then$b$],
      [$a$    if joia is not null then
$a$,$b$    if joia=any(deixa) then deixados:=deixados||to_jsonb(joia);joia:=null; end if; -- filtro-de-itens.sql
    if joia is not null then
$b$],
      [$a$'serie',serie,'partes',partes);
end$a$,$b$'serie',serie,'partes',partes)||case when deixados='[]' then '{}' else jsonb_build_object('deixados',deixados) end;
end$b$]]),
    ('rp_pixel_private.jogo_command(text,jsonb)',array[
      [$a$ -- segue-lider.sql
  if op='quest' then$a$,$b$ -- segue-lider.sql
  if op='filtro' then return rp_pixel_private.filtro_mexe(me,ch,payload); end if; -- filtro-de-itens.sql
  if op='quest' then$b$],
      [$a$      delete from rp_pixel_private.caderno q where q.user_id=me and q.heroi=ch;
$a$,$b$      delete from rp_pixel_private.caderno q where q.user_id=me and q.heroi=ch;
      delete from rp_pixel_private.filtros q where q.user_id=me and q.heroi=ch; -- filtro-de-itens.sql
$b$]]),
    ('rp_pixel_private.quest_contar(uuid,text,jsonb)',array[
      [$a$coalesce(p->'itens','[]')||coalesce(p->'perdidos','[]')) i$a$,$b$coalesce(p->'itens','[]')||coalesce(p->'perdidos','[]')||coalesce(p->'deixados','[]') /* filtro-de-itens */) i$b$]]),
    ('rp_pixel_private.excluir_personagem(uuid,text)',array[
      [$a$  delete from rp_pixel_private.caderno where user_id=me and heroi=ch;
$a$,$b$  delete from rp_pixel_private.caderno where user_id=me and heroi=ch;
  delete from rp_pixel_private.filtros where user_id=me and heroi=ch; -- filtro-de-itens.sql
$b$]])) t(nome,trocas) loop
    src:=pg_get_functiondef(alvo.nome::regprocedure);
    if position('filtro-de-itens' in src)>0 then continue; end if;
    foreach v slice 1 in array alvo.trocas loop
      if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'filtro-de-itens: % mudou: %',alvo.nome,left(v[1],80); end if;
      src:=replace(src,v[1],v[2]);
    end loop;
    execute src;
  end loop;
end $migration$;
commit;
