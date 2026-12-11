-- Rupterya: servidor autoritativo (pedido do dono: "só aceita informação vinda do nosso backend").
-- O estado que tem valor (ouro, XP, itens, equipamento, guilda, andares, PvP) mora em rp_srv.personagens e só é escrito
-- pela Edge Function rp-jogo (chave de serviço). Navegador nenhum lê ou grava essas tabelas: não há política de RLS
-- para anon/authenticated e os privilégios são revogados. O ranking PvP (public.rp_pvp_ranking) é só leitura para todos.
-- Não altera nada do que já existia (rupterya_account_saves, rupterya_test_account_saves, rp_combat_private).
begin;
create schema if not exists rp_srv;
revoke all on schema rp_srv from public, anon, authenticated;
grant usage on schema rp_srv to service_role;

create table if not exists rp_srv.personagens (
  user_id uuid not null references auth.users(id) on delete cascade,
  slot smallint not null check (slot in (0, 1, 2, 10, 11, 12)),  -- 10 a 12: ambiente de testes da equipe
  rev integer not null default 1 check (rev >= 1),
  estado jsonb not null check (jsonb_typeof(estado) = 'object' and octet_length(estado::text) <= 524288),
  criado timestamptz not null default now(),
  atualizado timestamptz not null default now(),
  primary key (user_id, slot)
);
-- recados para um personagem (crédito de PvP), aplicados pelo servidor no próximo pedido dele
create table if not exists rp_srv.caixa (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  slot smallint not null check (slot in (0, 1, 2, 10, 11, 12)),
  item jsonb not null,
  criado timestamptz not null default now()
);
create index if not exists caixa_dono on rp_srv.caixa (user_id, slot);
-- cada lado de um abate de PvP conta a sua versão; só vale quando os dois lados casam na mesma caçada
create table if not exists rp_srv.pvp_relatos (
  id bigint generated always as identity primary key,
  inst text not null,
  lado char(1) not null check (lado in ('k', 'v')),
  killer uuid not null, kslot smallint,
  vitima uuid not null, vslot smallint,
  tipo text not null check (tipo in ('pk', 'hero')),
  itens jsonb not null default '{}'::jsonb,
  caveira boolean not null default false,
  nome text, ip text,
  casado boolean not null default false,
  criado timestamptz not null default now()
);
create index if not exists pvp_relatos_abertos on rp_srv.pvp_relatos (inst, killer, vitima) where not casado;
create table if not exists rp_srv.pvp_abates (
  id bigint generated always as identity primary key,
  inst text not null, killer uuid not null, vitima uuid not null, tipo text not null,
  contou boolean not null, motivo text,
  dia date not null default (now() at time zone 'utc')::date,
  temporada text not null default to_char(now() at time zone 'utc', 'YYYY-MM'),
  criado timestamptz not null default now()
);
create index if not exists pvp_abates_par on rp_srv.pvp_abates (killer, vitima, dia);
create index if not exists pvp_abates_inst on rp_srv.pvp_abates (killer, inst);

alter table rp_srv.personagens enable row level security;
alter table rp_srv.caixa enable row level security;
alter table rp_srv.pvp_relatos enable row level security;
alter table rp_srv.pvp_abates enable row level security;
revoke all on all tables in schema rp_srv from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema rp_srv to service_role;
grant usage, select on all sequences in schema rp_srv to service_role;

-- ranking da temporada (mês): qualquer um lê, só o servidor escreve (sem política de escrita e sem privilégio)
create table if not exists public.rp_pvp_ranking (
  temporada text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null default 'Aventureiro',
  pk integer not null default 0, hero integer not null default 0, mortes integer not null default 0,
  atualizado timestamptz not null default now(),
  primary key (temporada, user_id)
);
alter table public.rp_pvp_ranking enable row level security;
revoke all on table public.rp_pvp_ranking from public, anon, authenticated;
grant select (temporada, nome, pk, hero, mortes, atualizado) on table public.rp_pvp_ranking to anon, authenticated;
grant all on table public.rp_pvp_ranking to service_role;
drop policy if exists rp_pvp_ranking_ler on public.rp_pvp_ranking;
create policy rp_pvp_ranking_ler on public.rp_pvp_ranking for select to anon, authenticated using (true);
create index if not exists rp_pvp_ranking_pk on public.rp_pvp_ranking (temporada, pk desc);
create index if not exists rp_pvp_ranking_hero on public.rp_pvp_ranking (temporada, hero desc);

-- ---- funções usadas SÓ pela Edge Function (execução revogada de todos os outros papéis)
create or replace function public.rp_srv_ler(p_uid uuid, p_slot integer)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('rev', p.rev, 'estado', p.estado,
    'caixa', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'item', c.item) order by c.id)
                       from rp_srv.caixa c where c.user_id = p_uid and c.slot = p_slot), '[]'::jsonb))
  from rp_srv.personagens p where p.user_id = p_uid and p.slot = p_slot
$$;

create or replace function public.rp_srv_apagar(p_uid uuid, p_slot integer)
returns void language sql set search_path = '' as $$
  delete from rp_srv.caixa where user_id = p_uid and slot = p_slot;
  delete from rp_srv.personagens where user_id = p_uid and slot = p_slot;
$$;

-- grava o estado novo SÓ se ninguém gravou antes (rev), apaga os recados aplicados e casa os relatos de PvP
create or replace function public.rp_srv_gravar(p_uid uuid, p_slot integer, p_rev integer, p_estado jsonb,
  p_caixa bigint[], p_relatos jsonb, p_ip text)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_rev integer; r jsonb; o rp_srv.pvp_relatos; x rp_srv.pvp_relatos; k rp_srv.pvp_relatos; v rp_srv.pvp_relatos;
  v_tipo text; v_contou boolean; v_motivo text; v_inj integer; ev jsonb := '[]'::jsonb;
  v_temp text := to_char(now() at time zone 'utc', 'YYYY-MM'); v_dia date := (now() at time zone 'utc')::date;
begin
  if p_slot not in (0, 1, 2, 10, 11, 12) then raise exception 'slot inválido'; end if;
  if p_rev < 1 then
    insert into rp_srv.personagens (user_id, slot, rev, estado) values (p_uid, p_slot, 1, p_estado)
      on conflict (user_id, slot) do nothing returning rev into v_rev;
  else
    update rp_srv.personagens set estado = p_estado, rev = rev + 1, atualizado = now()
      where user_id = p_uid and slot = p_slot and rev = p_rev returning rev into v_rev;
  end if;
  if v_rev is null then return jsonb_build_object('conflito', true); end if;
  if coalesce(array_length(p_caixa, 1), 0) > 0 then
    delete from rp_srv.caixa where user_id = p_uid and slot = p_slot and id = any (p_caixa);
  end if;
  for r in select value from jsonb_array_elements(coalesce(p_relatos, '[]'::jsonb)) loop
    -- quem relata só pode falar do próprio lado
    if r->>'lado' = 'k' and (r->>'killer')::uuid is distinct from p_uid then continue; end if;
    if r->>'lado' = 'v' and (r->>'vitima')::uuid is distinct from p_uid then continue; end if;
    if (r->>'killer')::uuid = (r->>'vitima')::uuid then continue; end if;
    perform pg_advisory_xact_lock(hashtext('rp_pvp:' || (r->>'inst')));   -- os dois lados chegam quase juntos
    insert into rp_srv.pvp_relatos (inst, lado, killer, kslot, vitima, vslot, tipo, itens, caveira, nome, ip)
      values (left(r->>'inst', 32), r->>'lado', (r->>'killer')::uuid, case when r->>'lado' = 'k' then p_slot end,
              (r->>'vitima')::uuid, case when r->>'lado' = 'v' then p_slot end,
              case when r->>'tipo' = 'hero' then 'hero' else 'pk' end,
              case when jsonb_typeof(r->'itens') = 'object' then r->'itens' else '{}'::jsonb end,
              coalesce((r->>'caveira')::boolean, false), left(r->>'nome', 16), p_ip)
      returning * into o;
    select * into x from rp_srv.pvp_relatos
      where not casado and id <> o.id and inst = o.inst and killer = o.killer and vitima = o.vitima and lado <> o.lado
        and criado > now() - interval '3 minutes'
      order by id limit 1 for update;
    if not found then continue; end if;
    update rp_srv.pvp_relatos set casado = true where id in (o.id, x.id);
    if o.lado = 'k' then k := o; v := x; else k := x; v := o; end if;
    -- os dois concordam: vale; discordam: Hero só se a vítima tinha caveira, senão PK
    v_tipo := case when k.tipo = v.tipo then v.tipo when v.caveira then 'hero' else 'pk' end;
    v_contou := true; v_motivo := null;
    if k.ip is not null and k.ip = v.ip then v_contou := false; v_motivo := 'aparelho';
    elsif exists (select 1 from rp_srv.pvp_abates a where a.killer = k.killer and a.vitima = k.vitima and a.tipo = v_tipo
                  and a.dia = v_dia and a.contou) then v_contou := false; v_motivo := 'repetida';
    end if;
    insert into rp_srv.pvp_abates (inst, killer, vitima, tipo, contou, motivo) values (k.inst, k.killer, k.vitima, v_tipo, v_contou, v_motivo);
    select count(*) into v_inj from rp_srv.pvp_abates a where a.killer = k.killer and a.inst = k.inst and a.tipo = 'pk' and a.contou;
    insert into rp_srv.caixa (user_id, slot, item) values (k.killer, coalesce(k.kslot, 0),
      jsonb_build_object('t', 'pvp_credito', 'tipo', v_tipo, 'contou', v_contou, 'motivo', v_motivo, 'injustos', v_inj,
                         'itens', v.itens, 'nome', v.nome));
    insert into public.rp_pvp_ranking as rk (temporada, user_id, nome, pk, hero)
      values (v_temp, k.killer, coalesce(k.nome, 'Aventureiro'), (v_contou and v_tipo = 'pk')::int, (v_contou and v_tipo = 'hero')::int)
      on conflict (temporada, user_id) do update set pk = rk.pk + excluded.pk, hero = rk.hero + excluded.hero, nome = excluded.nome, atualizado = now();
    insert into public.rp_pvp_ranking as rk (temporada, user_id, nome, mortes)
      values (v_temp, v.vitima, coalesce(v.nome, 'Aventureiro'), 1)
      on conflict (temporada, user_id) do update set mortes = rk.mortes + 1, nome = excluded.nome, atualizado = now();
    ev := ev || jsonb_build_array(jsonb_build_object('t', 'pvp_casado', 'lado', o.lado, 'tipo', v_tipo, 'contou', v_contou, 'motivo', v_motivo));
  end loop;
  if random() < 0.02 then delete from rp_srv.pvp_relatos where criado < now() - interval '2 days'; end if;
  return jsonb_build_object('rev', v_rev, 'eventos', ev);
end
$$;

revoke all on function public.rp_srv_ler(uuid, integer) from public, anon, authenticated;
revoke all on function public.rp_srv_apagar(uuid, integer) from public, anon, authenticated;
revoke all on function public.rp_srv_gravar(uuid, integer, integer, jsonb, bigint[], jsonb, text) from public, anon, authenticated;
grant execute on function public.rp_srv_ler(uuid, integer) to service_role;
grant execute on function public.rp_srv_apagar(uuid, integer) to service_role;
grant execute on function public.rp_srv_gravar(uuid, integer, integer, jsonb, bigint[], jsonb, text) to service_role;
commit;
