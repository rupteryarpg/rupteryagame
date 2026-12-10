
-- Rupterya: snapshot beta por conta autenticada.
-- Este modelo salva progresso, mas nao torna o combate/loot autoritativo.
begin;
create table if not exists public.rupterya_account_saves (
 user_id uuid primary key references auth.users(id) on delete cascade,
 state jsonb not null default '{}'::jsonb check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 262144),
 revision integer not null default 0 check (revision >= 0),
 updated_at timestamptz not null default now()
);
alter table public.rupterya_account_saves enable row level security;
alter table public.rupterya_account_saves force row level security;
revoke all on table public.rupterya_account_saves from anon, public, authenticated;
grant select, insert, update on table public.rupterya_account_saves to authenticated;
drop policy if exists rp_save_select_own on public.rupterya_account_saves;
create policy rp_save_select_own on public.rupterya_account_saves for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists rp_save_insert_own on public.rupterya_account_saves;
create policy rp_save_insert_own on public.rupterya_account_saves for insert to authenticated with check ((select auth.uid()) = user_id and revision = 0);
drop policy if exists rp_save_update_own on public.rupterya_account_saves;
create policy rp_save_update_own on public.rupterya_account_saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
