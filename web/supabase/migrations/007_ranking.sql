-- Ranking de Poder e de Nível (Geral ou por classe). Só ACRESCENTA: duas tabelas no esquema privado rp_srv e três
-- funções que só a chave de serviço (Edge Function rp-ranking) chama. Nada do que o jogo já usa muda.
--
-- rp_srv.ranking guarda, por personagem e herói, o nome, o nível, a xp e o poder. Quem calcula o poder é a Edge
-- Function rp-ranking (mesma soma da ficha do jogo, src/ranking/poder-estado.js), a partir do estado do servidor
-- (rp_srv.personagens); rp_srv.ranking_fonte lembra de qual versão do personagem (atualizado) a linha saiu, para só
-- recalcular quem mudou. O navegador nunca lê estas tabelas: recebe só nome, herói, nível, poder e posição.

create table if not exists rp_srv.ranking (
  user_id uuid not null,
  slot smallint not null,
  heroi text not null,
  nome text not null,
  nivel integer not null,
  xp bigint not null default 0,
  poder integer not null,
  atual boolean not null default false,
  primary key (user_id, slot, heroi)
);
create index if not exists ranking_poder on rp_srv.ranking (poder desc, nivel desc);
create index if not exists ranking_nivel on rp_srv.ranking (nivel desc, xp desc);

create table if not exists rp_srv.ranking_fonte (
  user_id uuid not null,
  slot smallint not null,
  fonte timestamptz not null,
  primary key (user_id, slot)
);

alter table rp_srv.ranking enable row level security;
alter table rp_srv.ranking_fonte enable row level security;
revoke all on table rp_srv.ranking, rp_srv.ranking_fonte from public, anon, authenticated;
grant select, insert, update, delete on table rp_srv.ranking, rp_srv.ranking_fonte to service_role;

-- personagens que mudaram desde a última conta (só os campos que o poder usa). Ambiente: principal = slots 0-2,
-- teste = slots 10-12 (o mesmo de rp_srv_gravar).
create or replace function public.rp_srv_ranking_pendentes(p_amb text, p_limite integer)
returns table (user_id uuid, slot smallint, fonte timestamptz, estado jsonb)
language sql stable set search_path = '' as $$
  select p.user_id, p.slot, p.atualizado,
         jsonb_build_object('_s', jsonb_build_object('nome', p.estado->'_s'->'nome'), 'heroi', p.estado->'heroi',
           'nivel', p.estado->'nivel', 'equip', p.estado->'equip', 'durabilidade', p.estado->'durabilidade',
           'pet', p.estado->'pet', 'montaria', p.estado->'montaria')
  from rp_srv.personagens p
  left join rp_srv.ranking_fonte f on f.user_id = p.user_id and f.slot = p.slot
  where (case when p_amb = 'teste' then p.slot between 10 and 12 else p.slot between 0 and 2 end)
    and (f.fonte is null or f.fonte < p.atualizado)
  order by f.fonte nulls first, p.atualizado
  limit greatest(1, least(coalesce(p_limite, 200), 500));
$$;

-- grava as linhas calculadas: [{user_id, slot, fonte, nome, linhas:[{heroi, nivel, xp, poder, atual}]}]. Uma conta mais
-- velha que a já gravada é ignorada (duas atualizações ao mesmo tempo). Tira do ranking quem foi apagado.
create or replace function public.rp_srv_ranking_gravar(p_itens jsonb)
returns integer language plpgsql set search_path = '' as $$
declare
  it jsonb; v_uid uuid; v_slot smallint; v_ok integer; n integer := 0;
begin
  for it in select value from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) loop
    v_uid := (it->>'user_id')::uuid; v_slot := (it->>'slot')::smallint; v_ok := null;
    insert into rp_srv.ranking_fonte as f (user_id, slot, fonte) values (v_uid, v_slot, (it->>'fonte')::timestamptz)
      on conflict (user_id, slot) do update set fonte = excluded.fonte where f.fonte < excluded.fonte
      returning 1 into v_ok;
    if v_ok is null then continue; end if;
    delete from rp_srv.ranking r where r.user_id = v_uid and r.slot = v_slot;
    insert into rp_srv.ranking (user_id, slot, heroi, nome, nivel, xp, poder, atual)
      select v_uid, v_slot, left(l->>'heroi', 24), left(coalesce(nullif(it->>'nome', ''), 'Aventureiro'), 16),
             greatest(1, (l->>'nivel')::integer), greatest(0, coalesce((l->>'xp')::bigint, 0)),
             greatest(0, (l->>'poder')::integer), coalesce((l->>'atual')::boolean, false)
      from jsonb_array_elements(coalesce(it->'linhas', '[]'::jsonb)) l
      where coalesce(l->>'heroi', '') <> ''
      on conflict do nothing;
    n := n + 1;
  end loop;
  delete from rp_srv.ranking r where not exists (select 1 from rp_srv.personagens p where p.user_id = r.user_id and p.slot = r.slot);
  delete from rp_srv.ranking_fonte f where not exists (select 1 from rp_srv.personagens p where p.user_id = f.user_id and p.slot = f.slot);
  return n;
end $$;

-- a lista: cada personagem uma vez, com o melhor herói (todos ou só os da classe), na ordem do ranking pedido.
-- Devolve {total, lista:[{pos, nome, heroi, nivel, poder}], eu:{...} | null}. Sem user_id para fora.
create or replace function public.rp_srv_ranking_top(p_amb text, p_tipo text, p_herois text[], p_limite integer, p_uid uuid, p_slot integer)
returns jsonb language sql stable set search_path = '' as $$
  with base as (
    select r.user_id, r.slot, r.heroi, r.nome, r.nivel, r.xp, r.poder,
           case when p_tipo = 'nivel' then r.nivel::bigint else r.poder::bigint end as k1,
           case when p_tipo = 'nivel' then r.xp else r.nivel::bigint end as k2,
           case when p_tipo = 'nivel' then r.poder::bigint else r.xp end as k3
    from rp_srv.ranking r
    join rp_srv.personagens p on p.user_id = r.user_id and p.slot = r.slot
    where (case when p_amb = 'teste' then r.slot between 10 and 12 else r.slot between 0 and 2 end)
      and (p_herois is null or r.heroi = any (p_herois))
  ), melhor as (
    select distinct on (user_id, slot) * from base order by user_id, slot, k1 desc, k2 desc, k3 desc, heroi
  ), ord as (
    select *, row_number() over (order by k1 desc, k2 desc, k3 desc, nome, user_id, slot) as pos from melhor
  )
  select jsonb_build_object(
    'total', (select count(*) from ord),
    'lista', coalesce((select jsonb_agg(jsonb_build_object('pos', pos, 'nome', nome, 'heroi', heroi, 'nivel', nivel, 'poder', poder) order by pos)
                       from ord where pos <= greatest(1, least(coalesce(p_limite, 100), 100))), '[]'::jsonb),
    'eu', (select jsonb_build_object('pos', pos, 'nome', nome, 'heroi', heroi, 'nivel', nivel, 'poder', poder)
           from ord where user_id = p_uid and slot = p_slot limit 1));
$$;

revoke all on function public.rp_srv_ranking_pendentes(text, integer) from public, anon, authenticated;
revoke all on function public.rp_srv_ranking_gravar(jsonb) from public, anon, authenticated;
revoke all on function public.rp_srv_ranking_top(text, text, text[], integer, uuid, integer) from public, anon, authenticated;
grant execute on function public.rp_srv_ranking_pendentes(text, integer) to service_role;
grant execute on function public.rp_srv_ranking_gravar(jsonb) to service_role;
grant execute on function public.rp_srv_ranking_top(text, text, text[], integer, uuid, integer) to service_role;
