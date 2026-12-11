-- Progresso de antes do servidor: uma FOTO dos saves das contas, tirada no dia em que o servidor entrou (o save antigo
-- continua gravável pelo navegador, então ler dele na hora deixaria alguém forjar um save e importar). Cada personagem
-- importa a foto uma vez só (rp_srv_importar apaga a linha que devolve). Valores conferidos de novo em servidor/motor.js.
create table if not exists rp_srv.importacao (
  user_id uuid not null references auth.users(id) on delete cascade,
  amb text not null check (amb in ('principal', 'teste')),
  slot smallint not null check (slot between 0 and 2),
  save text not null,
  copiado timestamptz not null default now(),
  primary key (user_id, amb, slot)
);
alter table rp_srv.importacao enable row level security;
revoke all on table rp_srv.importacao from public, anon, authenticated;
grant select, insert, update, delete on table rp_srv.importacao to service_role;
insert into rp_srv.importacao (user_id, amb, slot, save)
  select s.user_id, x.amb, (substring(e.key from 'rupterya-personagem-save-([1-3])$'))::smallint - 1, e.value
  from (select user_id, state, 'principal'::text amb from public.rupterya_account_saves
        union all select user_id, state, 'teste'::text from public.rupterya_test_account_saves) x
  join lateral (select x.user_id) s on true
  cross join lateral jsonb_each_text(x.state) e
  where e.key ~ '^rupterya-personagem-save-[1-3]$'
on conflict do nothing;
create or replace function public.rp_srv_importar(p_uid uuid, p_amb text, p_slot integer)
returns jsonb language plpgsql set search_path = '' as $$
declare v text;
begin
  delete from rp_srv.importacao where user_id = p_uid and amb = p_amb and slot = p_slot returning save into v;
  if v is null then return null; end if;
  begin return v::jsonb; exception when others then return null; end;
end $$;
revoke all on function public.rp_srv_importar(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.rp_srv_importar(uuid, text, integer) to service_role;
