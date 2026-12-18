-- Lotes de 100: itens que não se vestem (poções, espólios, materiais) passam a ocupar um espaço da mochila a cada 100 unidades.
-- A mochila continua guardada com uma entrada por unidade, então o limite de tamanho de cada conta sobe de 64 KB para 1 MB.
-- Não altera contas, personagens nem itens. Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
alter table rp_pixel_private.world_accounts drop constraint world_accounts_data_check;
alter table rp_pixel_private.world_accounts add constraint world_accounts_data_check check (octet_length(data::text) <= 1048576);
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
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
 if position('rp_pixel_private.cheia' in src)=0 then
  antes:=src;src:=replace(src,$a$jsonb_array_length(c->'bag')>=espaco+(case when i.slot is not null then 3 else 0 end)$a$,$b$rp_pixel_private.cheia(c->'bag',i.id,espaco+(case when i.slot is not null then 3 else 0 end))$b$);
  if src=antes then raise exception 'lotes: trecho 1 de premiar mudou'; end if;
  antes:=src;src:=replace(src,$a$jsonb_array_length(c->'bag')>=espaco+3 then perdidos:=perdidos||to_jsonb(i.id);$a$,$b$rp_pixel_private.cheia(c->'bag',i.id,espaco+3) then perdidos:=perdidos||to_jsonb(i.id);$b$);
  if src=antes then raise exception 'lotes: trecho 2 de premiar mudou'; end if;
  antes:=src;src:=replace(src,$a$if jsonb_array_length(c->'bag')>=espaco then ouro:=least(1000000000,ouro+i.venda);$a$,$b$if rp_pixel_private.cheia(c->'bag',i.id,espaco) then ouro:=least(1000000000,ouro+i.venda);$b$);
  if src=antes then raise exception 'lotes: trecho 3 de premiar mudou'; end if;
  antes:=src;src:=replace(src,$a$if jsonb_array_length(c->'bag')>=espaco then perdidos:=perdidos||to_jsonb(achado);$a$,$b$if rp_pixel_private.cheia(c->'bag',achado,espaco) then perdidos:=perdidos||to_jsonb(achado);$b$);
  if src=antes then raise exception 'lotes: trecho 4 de premiar mudou'; end if;
  antes:=src;src:=replace(src,$a$if jsonb_array_length(c->'bag')<espaco and random()<$a$,$b$if rp_pixel_private.ocupa(c->'bag')<espaco and random()<$b$);
  if src=antes then raise exception 'lotes: trecho 5 de premiar mudou'; end if;
  execute src;
 end if;
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('rp_pixel_private.cheia' in src)=0 then
  antes:=src;src:=replace(src,$a$    elsif jsonb_array_length(b->'bolsa')>=(f->>'espacos')::int then erro:='cheia';
    else b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(i.id,null)));$a$,$b$    elsif rp_pixel_private.cheia(rp_pixel_private.ids(b->'bolsa'),i.id,(f->>'espacos')::int) then erro:='cheia';
    else b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(i.id,null)));$b$);
  if src=antes then raise exception 'lotes: trecho 1 de jogo_command mudou'; end if;
  antes:=src;src:=replace(src,$a$      elsif jsonb_array_length(b->'bolsa')>=(f->>'espacos')::int then erro:='cheia';$a$,$b$      elsif rp_pixel_private.cheia(rp_pixel_private.ids(b->'bolsa'),oferta.item,(f->>'espacos')::int) then erro:='cheia';$b$);
  if src=antes then raise exception 'lotes: trecho 2 de jogo_command mudou'; end if;
  antes:=src;src:=replace(src,$a$      n:=jsonb_array_length(c->'bag');
      if n>19+coalesce((select (atributos->>'capacity')::int from rp_pixel_private.cat_itens where id=c->'equipment'->>'bag'),0) and n>=jsonb_array_length(c0->'bag') then erro:='cheia'; end if;$a$,$b$      n:=rp_pixel_private.ocupa(c->'bag');
      if n>19+coalesce((select (atributos->>'capacity')::int from rp_pixel_private.cat_itens where id=c->'equipment'->>'bag'),0) and n>=rp_pixel_private.ocupa(c0->'bag') then erro:='cheia'; end if;$b$);
  if src=antes then raise exception 'lotes: trecho 3 de jogo_command mudou'; end if;
  execute src;
 end if;
end $migration$;
