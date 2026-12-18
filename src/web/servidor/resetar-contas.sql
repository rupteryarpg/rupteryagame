-- RESETA TODAS AS CONTAS do jogo em pixel art. O login (e-mail e senha, em auth.users) fica como está.
-- Cada conta volta a zero: sem personagens, sem nick, sem itens, ouro, nível, marcas de Poeira, vitórias de chefe, casa, grupo ou anúncios.
-- Os nicks ficam livres para serem escolhidos de novo.
-- Antes de apagar, tudo é copiado para rp_pixel_private.copia_antes_do_reset (uma linha por registro), para poder desfazer.
-- Não mexe em: auth.users, livro_razao (histórico), catálogos, monstros do mundo e os esquemas de outras versões (rp_srv, rp_alpha_private, pixel_v8, rp_combat_private).
-- As contas ficam com um registro vazio em world_accounts de propósito: sem ele, o servidor reimportaria o save antigo (world_import).
create table if not exists rp_pixel_private.copia_antes_do_reset(tabela text not null, linha jsonb not null, copiado timestamptz not null default now());
alter table rp_pixel_private.copia_antes_do_reset enable row level security;
revoke all on rp_pixel_private.copia_antes_do_reset from public,anon,authenticated,service_role;
do $reset$
declare t text; apagar text[]:=array['rp_pixel_private.players','rp_pixel_private.nomes','rp_pixel_private.combate','rp_pixel_private.star_wallets','rp_pixel_private.mercado',
  'rp_pixel_private.boss_wins','rp_pixel_private.boss_members','rp_pixel_private.party_invites','rp_pixel_private.party_members','rp_pixel_private.parties',
  'rp_pixel_private.olimpo_shares','rp_pixel_private.world_shares','rp_pixel_private.saves','rp_town.houses','public.rp_pvp_ranking'];
begin
 foreach t in array array['rp_pixel_private.world_accounts']||apagar loop
  if to_regclass(t) is not null then execute format('insert into rp_pixel_private.copia_antes_do_reset(tabela,linha) select %L,to_jsonb(x) from %s x',t,t); end if;
 end loop;
 foreach t in array apagar loop
  if to_regclass(t) is not null then execute format('delete from %s',t); end if;
 end loop;
 update rp_pixel_private.world_accounts set data='{"characters":{},"nick":"","last":"glad"}'::jsonb,active=null,lease=null,sid=null,seq=0,last_batch=0,rev=rev+1;
 insert into rp_pixel_private.world_accounts(user_id,data) select u.id,'{"characters":{},"nick":"","last":"glad"}'::jsonb from auth.users u on conflict(user_id) do nothing;
end $reset$;
