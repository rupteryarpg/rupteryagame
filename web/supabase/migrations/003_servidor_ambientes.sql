-- Personagens do ambiente de testes da equipe (build web-lobby, saves rupterya_test_account_saves) ficam nos slots
-- 10 a 12 de rp_srv, separados dos personagens do jogo principal (0 a 2). Instalações novas já recebem isso do 002.
alter table rp_srv.personagens drop constraint if exists personagens_slot_check;
alter table rp_srv.personagens add constraint personagens_slot_check check (slot in (0, 1, 2, 10, 11, 12));
alter table rp_srv.caixa drop constraint if exists caixa_slot_check;
alter table rp_srv.caixa add constraint caixa_slot_check check (slot in (0, 1, 2, 10, 11, 12));
-- rp_srv_gravar: a mesma função do 002, aceitando os slots de teste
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
