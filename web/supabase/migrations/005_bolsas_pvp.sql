-- Rupterya: bolsas de saque do PvP. Quem morre numa caçada Perigosa deixa no chão uma bolsa com o saque que perdeu;
-- qualquer caçador da mesma caçada pode revistar e pegar item por item. A bolsa mora aqui (rp_srv.pvp_bolsas) porque
-- vários jogadores disputam o mesmo conteúdo: tirar um item da bolsa e entregar a quem pegou acontecem na mesma
-- transação, então cada item vai para um jogador só. A entrega usa a caixa de recados que já existe (rp_srv.caixa),
-- e o motor do jogo põe o item na mochila no pedido seguinte.
-- Só acrescenta: não muda rp_srv_gravar nem as tabelas que já existiam. Aplicar ANTES de publicar a Edge Function nova.
begin;

create table if not exists rp_srv.pvp_bolsas (
  id bigint generated always as identity primary key,
  inst text not null,                -- a caçada (com o ambiente na frente: 'principal:CODIGO' ou 'teste:CODIGO')
  mapa text not null,
  vitima uuid not null,
  nome text,
  itens jsonb not null check (jsonb_typeof(itens) = 'object'),
  x real not null default 0,
  z real not null default 0,
  criado timestamptz not null default now(),
  expira timestamptz not null
);
create index if not exists pvp_bolsas_inst on rp_srv.pvp_bolsas (inst, expira);
alter table rp_srv.pvp_bolsas enable row level security;
revoke all on table rp_srv.pvp_bolsas from public, anon, authenticated;
grant select, insert, update, delete on table rp_srv.pvp_bolsas to service_role;
grant usage, select on all sequences in schema rp_srv to service_role;

-- cria a bolsa de quem morreu (o motor já tirou esses itens do personagem). Devolve o id.
create or replace function public.rp_srv_bolsa_criar(p_uid uuid, p_inst text, p_mapa text, p_nome text, p_itens jsonb,
  p_x real, p_z real, p_dura integer)
returns bigint language plpgsql set search_path = '' as $$
declare v_id bigint;
begin
  if p_inst is null or length(p_inst) < 3 or jsonb_typeof(p_itens) is distinct from 'object' or p_itens = '{}'::jsonb then return null; end if;
  if random() < 0.05 then delete from rp_srv.pvp_bolsas where expira < now() - interval '10 minutes'; end if;
  insert into rp_srv.pvp_bolsas (inst, mapa, vitima, nome, itens, x, z, expira)
    values (left(p_inst, 48), left(coalesce(p_mapa, ''), 24), p_uid, left(p_nome, 16), p_itens, coalesce(p_x, 0), coalesce(p_z, 0),
            now() + make_interval(secs => least(600, greatest(30, coalesce(p_dura, 180)))))
    returning id into v_id;
  return v_id;
end
$$;

-- as bolsas ainda no chão de uma caçada (com o que resta dentro)
create or replace function public.rp_srv_bolsas(p_inst text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'mapa', b.mapa, 'nome', b.nome, 'itens', b.itens, 'x', b.x, 'z', b.z,
      'resta', greatest(0, floor(extract(epoch from (b.expira - now()))))::integer) order by b.id), '[]'::jsonb)
  from rp_srv.pvp_bolsas b
  where b.inst = p_inst and b.expira > now() and b.itens <> '{}'::jsonb
$$;

-- tira itens de bolsas da caçada e entrega a quem pediu (um recado 'pvp_saque' na caixa por item). Cada pedido é
-- {b: id da bolsa, id: item, n: quantidade}; leva o que ainda houver (outro jogador pode ter pego antes).
create or replace function public.rp_srv_bolsa_pegar(p_uid uuid, p_slot integer, p_inst text, p_pedidos jsonb)
returns jsonb language plpgsql set search_path = '' as $$
declare
  r jsonb; b rp_srv.pvp_bolsas; v_item text; v_tem integer; v_q integer; v_total integer := 0; v_n integer := 0;
begin
  if p_slot not in (0, 1, 2, 10, 11, 12) then raise exception 'slot inválido'; end if;
  if jsonb_typeof(p_pedidos) is distinct from 'array' then return jsonb_build_object('itens', 0); end if;
  for r in select value from jsonb_array_elements(p_pedidos) loop
    v_n := v_n + 1; exit when v_n > 60;
    if jsonb_typeof(r) <> 'object' or (r->>'b') !~ '^[0-9]{1,18}$' or (r->>'n') !~ '^[0-9]{1,5}$' or coalesce(r->>'id', '') = '' then continue; end if;
    select * into b from rp_srv.pvp_bolsas where id = (r->>'b')::bigint and inst = p_inst and expira > now() for update;
    if not found then continue; end if;
    v_item := r->>'id';
    if jsonb_typeof(b.itens->v_item) is distinct from 'number' then continue; end if;
    v_tem := (b.itens->>v_item)::integer;
    v_q := least(v_tem, (r->>'n')::integer);
    if v_q <= 0 then continue; end if;
    if v_tem - v_q > 0 then update rp_srv.pvp_bolsas set itens = jsonb_set(itens, array[v_item], to_jsonb(v_tem - v_q)) where id = b.id;
    else update rp_srv.pvp_bolsas set itens = itens - v_item where id = b.id;
    end if;
    insert into rp_srv.caixa (user_id, slot, item) values (p_uid, p_slot,
      jsonb_build_object('t', 'pvp_saque', 'b', b.id, 'nome', b.nome, 'itens', jsonb_build_object(v_item, v_q)));
    v_total := v_total + v_q;
  end loop;
  return jsonb_build_object('itens', v_total);
end
$$;

revoke all on function public.rp_srv_bolsa_criar(uuid, text, text, text, jsonb, real, real, integer) from public, anon, authenticated;
revoke all on function public.rp_srv_bolsas(text) from public, anon, authenticated;
revoke all on function public.rp_srv_bolsa_pegar(uuid, integer, text, jsonb) from public, anon, authenticated;
grant execute on function public.rp_srv_bolsa_criar(uuid, text, text, text, jsonb, real, real, integer) to service_role;
grant execute on function public.rp_srv_bolsas(text) to service_role;
grant execute on function public.rp_srv_bolsa_pegar(uuid, integer, text, jsonb) to service_role;
commit;
