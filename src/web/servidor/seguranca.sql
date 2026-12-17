-- Nomes únicos, limite de pedidos em todas as entradas e área pública fechada por padrão.
-- Ordem: autoridade.sql → catalogo.sql → seguranca.sql → trancar.sql. Pode rodar de novo sem problema.
begin;

-- ───────────── Limite de pedidos ─────────────
-- Cada conta tem uma contagem por entrada, em janelas de 10 segundos.
alter table rp_pixel_private.ritmo add column if not exists porta text not null default 'jogo';
alter table rp_pixel_private.ritmo drop constraint if exists ritmo_pkey;
alter table rp_pixel_private.ritmo add constraint ritmo_pkey primary key(user_id,porta);

-- A trava da linha também põe em fila os pedidos simultâneos da mesma conta.
create or replace function rp_pixel_private.contar_pedido(p_porta text) returns void
language plpgsql security definer set search_path to '' as $$
declare me uuid:=auth.uid(); t timestamptz:=clock_timestamp(); n int;
  teto int:=case p_porta when 'jogo' then 120 when 'party' then 40 when 'casas' then 20 end;
begin
  if me is null then raise exception 'authentication_required'; end if;
  if teto is null then raise exception 'invalid_operation'; end if;
  insert into rp_pixel_private.ritmo as q(user_id,porta,inicio,pedidos) values(me,p_porta,t,1) on conflict(user_id,porta) do update
    set inicio=case when q.inicio<t-interval '10 seconds' then t else q.inicio end,pedidos=case when q.inicio<t-interval '10 seconds' then 1 else q.pedidos+1 end
    returning pedidos into n;
  if n>teto then raise exception 'rapido_demais'; end if;
end $$;

-- Um erro desfaz tudo o que o pedido gravou, inclusive a contagem. Por isso o erro da regra é devolvido
-- como resposta 400: o jogo recebe a mesma mensagem e o pedido recusado também conta no limite.
create or replace function public.rp_jogo(op text,payload jsonb default '{}') returns jsonb
language plpgsql set search_path to '' as $$
declare texto text; codigo text;
begin
  perform rp_pixel_private.contar_pedido('jogo');
  begin
    return rp_pixel_private.jogo_command(op,payload);
  exception when others then get stacked diagnostics texto=message_text,codigo=returned_sqlstate;
  end;
  perform set_config('response.status','400',true);
  return jsonb_build_object('code',codigo,'message',texto);
end $$;

create or replace function public.rp_pixel_party(op text,payload jsonb default '{}') returns jsonb
language plpgsql set search_path to '' as $$
declare texto text; codigo text;
begin
  perform rp_pixel_private.contar_pedido('party');
  begin
    return rp_pixel_private.party_command(op,payload);
  exception when others then get stacked diagnostics texto=message_text,codigo=returned_sqlstate;
  end;
  perform set_config('response.status','400',true);
  return jsonb_build_object('code',codigo,'message',texto);
end $$;

-- ───────────── Nomes ─────────────
-- Um nome pertence a uma conta. A mesma conta pode repetir o nome nos personagens dela.
create table if not exists rp_pixel_private.nomes(chave text primary key,user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,desde timestamptz not null default now());
create index if not exists nomes_conta on rp_pixel_private.nomes(user_id);
alter table rp_pixel_private.nomes enable row level security;

-- Nomes que parecem iguais têm a mesma chave: ignora maiúsculas, acentos, espaços e hífens, e trata 0 como O e 1 ou L como I.
create or replace function rp_pixel_private.chave_nome(nome text) returns text
language sql immutable set search_path to '' as $$
  select translate(lower(translate(nome,'ÁÀÂÃÄÅÇÉÈÊËÍÌÎÏÑÓÒÔÕÖØÚÙÛÜÝáàâãäåçéèêëíìîïñóòôõöøúùûüýÿ','aaaaaaceeeeiiiinoooooouuuuyaaaaaaceeeeiiiinoooooouuuuyy')),'01l _-','oii')
$$;

create or replace function rp_pixel_private.reservar_nome(conta uuid,p_nome text) returns void
language plpgsql set search_path to '' as $$
declare k text:=rp_pixel_private.chave_nome(p_nome); dono uuid;
begin
  select user_id into dono from rp_pixel_private.nomes where chave=k;
  if dono=conta then return; end if;
  if dono is not null then raise exception 'nome_em_uso'; end if;
  -- Só letras latinas e números: letras de outros alfabetos e caracteres invisíveis imitam nomes existentes.
  if k is null or length(k)<3 or p_nome !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 _-]{3,18}$' then raise exception 'invalid_nickname'; end if;
  insert into rp_pixel_private.nomes(chave,user_id,nome) values(k,conta,p_nome) on conflict(chave) do nothing;
  if not found then raise exception 'nome_em_uso'; end if;
end $$;

-- Quem já joga fica com os nomes que tem. Em caso de repetição, vale a conta mais antiga.
insert into rp_pixel_private.nomes(chave,user_id,nome)
  select distinct on (rp_pixel_private.chave_nome(v.nome)) rp_pixel_private.chave_nome(v.nome),u.id,v.nome
  from auth.users u left join rp_pixel_private.world_accounts a on a.user_id=u.id
  cross join lateral (select coalesce(a.data,rp_pixel_private.world_import(u.id)) d) p
  cross join lateral (select e.value->>'nick' nome from jsonb_each(coalesce(p.d->'characters','{}')) e union select p.d->>'nick') v
  where length(rp_pixel_private.chave_nome(v.nome))>=3 order by rp_pixel_private.chave_nome(v.nome),u.created_at,u.id
  on conflict(chave) do nothing;

-- ───────────── Casas ─────────────
-- A placa da casa mostra o nome do personagem guardado no servidor, não o texto que o navegador mandou.
create or replace function rp_pixel_private.placa_da_casa() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  select data->>'nick' into new.nick from rp_pixel_private.world_accounts where user_id=new.occupant;
  if new.nick is null then raise exception 'enter_online_first'; end if;
  return new;
end $$;
drop trigger if exists placa_da_casa on rp_town.houses;
create trigger placa_da_casa before insert on rp_town.houses for each row execute function rp_pixel_private.placa_da_casa();

create or replace function public.rp_town_houses(op text default 'list',house integer default null,nickname text default null) returns jsonb
language plpgsql set search_path to '' as $$
declare
  account uuid := auth.uid();
  outcome text := 'list';
  homes jsonb;
begin
  if account is null then raise exception 'authentication_required'; end if;
  perform rp_pixel_private.contar_pedido('casas');
  if op is null or op not in ('list','claim','release') then raise exception 'invalid_operation'; end if;
  if op <> 'list' and (house is null or house not between 1 and 8) then raise exception 'invalid_house'; end if;
  if op='claim' then
    insert into rp_town.houses(lot,nick) values(house,'') on conflict do nothing;
    if found then outcome:='claimed';
    elsif exists (select 1 from rp_town.houses where occupant=account) then outcome:='already_owned';
    else outcome:='occupied'; end if;
  elsif op='release' then
    delete from rp_town.houses where occupant=account and lot=house;
    outcome:=case when found then 'released' else 'not_owner' end;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',lot,'nick',nick,'mine',occupant=account) order by lot),'[]'::jsonb)
  into homes from rp_town.houses;
  return jsonb_build_object('result',outcome,'homes',homes);
end $$;

-- ───────────── Permissões ─────────────
-- Tabela, sequência e função novas nascem fechadas. Quem precisar de acesso recebe um `grant` na própria migração.
alter default privileges in schema public revoke all on tables from anon,authenticated;
alter default privileges in schema public revoke all on sequences from anon,authenticated;
alter default privileges in schema public revoke all on functions from anon,authenticated;
alter default privileges revoke execute on functions from public;

revoke all on rp_pixel_private.nomes,rp_pixel_private.ritmo from public,anon,authenticated,service_role;
revoke all on function rp_pixel_private.contar_pedido(text),rp_pixel_private.chave_nome(text),rp_pixel_private.reservar_nome(uuid,text),rp_pixel_private.placa_da_casa(),
  public.rp_jogo(text,jsonb),public.rp_pixel_party(text,jsonb),public.rp_town_houses(text,integer,text) from public,anon,authenticated,service_role;
grant execute on function rp_pixel_private.contar_pedido(text),public.rp_jogo(text,jsonb),public.rp_pixel_party(text,jsonb),public.rp_town_houses(text,integer,text) to authenticated;
commit;
