-- Loja da conta (pedido do dono, 29/12/2026: "deixa a loja toda 'grátis' a pessoa entra e resgata o vip atualmente tudo de graça para testes").
-- Não é a loja do Ferreiro, que vende por ouro (jogo_command, op 'comprar'). Aqui entra o que é da conta: hoje só o VIP; o founders pack vem depois.
-- Nada se paga: não há preço, cobrança nem serviço de fora. Quem dá o VIP é o servidor (vip_dar, de vip.sql); a tela só pede.
--  · abrir {} → como está a loja e a conta · resgatar {produto:'vip'} → dá o VIP. Enquanto o VIP estiver valendo, não se resgata outro.
--  · Cada resgate fica em loja_resgates com a origem: 'teste' agora, 'compra' quando houver venda. No `vip`, a origem do teste é 'resgate-teste'.
--  · Entrada própria (rp_loja), sem nada nos pedidos do jogo: só há pedido quando alguém abre a loja ou resgata.
-- Mudar sem publicar o site, sempre em cat_config 'loja':
--   fechar o resgate grátis:  update rp_pixel_private.cat_config set valor=valor||'{"gratis":false}' where chave='loja';   (abrir: true)
--   dias de cada resgate:     update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{produtos,vip,dias}','30') where chave='loja';
--   o que o VIP dá:           `vip` é a lista que a loja mostra. "offline" e "filtro" valem pelos scripts deles; "deposito" (60 espaços) e "bolsa"
--                             (tirar da bolsa trancada de graça) valem por aqui, e só se estiverem na lista. Tirar as duas:
--                             update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{vip}','["offline","filtro"]') where chave='loja';
--   acabar com os VIPs de teste: update rp_pixel_private.vip set ate=greatest(desde,clock_timestamp()),mudou=clock_timestamp() where origem='resgate-teste' and ate>clock_timestamp();
-- Entra depois de vip.sql. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-vitrine.sql.
begin;
do $$ begin if to_regprocedure('rp_pixel_private.vip_dar(uuid,numeric,text)') is null then raise exception 'vitrine: rode vip.sql antes'; end if; end $$;
create table if not exists rp_pixel_private.loja_resgates(
  id bigint generated always as identity primary key,user_id uuid not null references auth.users(id) on delete cascade,
  produto text not null check(char_length(produto) between 1 and 40),origem text not null check(origem in('teste','compra')),
  dias numeric not null check(dias>0),ate timestamptz not null,em timestamptz not null default clock_timestamp());
create index if not exists loja_resgates_conta on rp_pixel_private.loja_resgates(user_id,id);
alter table rp_pixel_private.loja_resgates enable row level security;
revoke all on rp_pixel_private.loja_resgates from public,anon,authenticated,service_role;
insert into rp_pixel_private.cat_config(chave,valor) values('loja','{"gratis":true,"produtos":{"vip":{"dias":30}},"vip":["offline","filtro","deposito","bolsa"]}') on conflict(chave) do nothing;

-- A conta é VIP e o VIP de hoje dá isto?
create or replace function rp_pixel_private.vip_da(conta uuid,que text) returns boolean language sql stable set search_path to '' as $$
  select rp_pixel_private.eh_vip(conta) and coalesce((select c.valor->'vip' ? que from rp_pixel_private.cat_config c where c.chave='loja'),false) $$;

create or replace function rp_pixel_private.loja_ver(conta uuid) returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object('gratis',coalesce(c.valor->'gratis'='true',false),'produtos',c.valor->'produtos','da',c.valor->'vip','vip',rp_pixel_private.vip_ver(conta))
  from rp_pixel_private.cat_config c where c.chave='loja' $$;

create or replace function rp_pixel_private.loja_command(op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare me uuid:=auth.uid(); cfg jsonb; produto text; dias numeric; fim timestamptz;
begin
  if me is null then raise exception 'authentication_required'; end if;
  if op='abrir' then return rp_pixel_private.loja_ver(me); end if;
  if op is distinct from 'resgatar' then return '{"erro":"invalido"}'; end if;
  -- Dois toques ou duas abas ao mesmo tempo: um espera o outro, e o segundo já encontra a conta com VIP.
  perform pg_advisory_xact_lock(hashtextextended('loja:'||me::text,0));
  select c.valor into cfg from rp_pixel_private.cat_config c where c.chave='loja';
  produto:=payload->>'produto'; dias:=(cfg->'produtos'->produto->>'dias')::numeric;
  if produto is distinct from 'vip' or dias is null then return '{"erro":"invalido"}'; end if;
  if cfg->'gratis' is distinct from 'true' then return rp_pixel_private.loja_ver(me)||'{"erro":"fechada"}'; end if;
  if rp_pixel_private.eh_vip(me) then return rp_pixel_private.loja_ver(me)||'{"erro":"ja_tem"}'; end if;
  fim:=rp_pixel_private.vip_dar(me,dias,'resgate-teste');
  insert into rp_pixel_private.loja_resgates(user_id,produto,origem,dias,ate) values(me,produto,'teste',dias,fim);
  return rp_pixel_private.loja_ver(me)||'{"ok":true}';
end $$;
create or replace function public.rp_loja(op text,payload jsonb default '{}') returns jsonb
language sql set search_path to '' as $$ select rp_pixel_private.loja_command(op,payload) $$;
revoke all on function rp_pixel_private.vip_da(uuid,text),rp_pixel_private.loja_ver(uuid),rp_pixel_private.loja_command(text,jsonb),public.rp_loja(text,jsonb) from public,anon,authenticated;
grant execute on function rp_pixel_private.loja_command(text,jsonb),public.rp_loja(text,jsonb) to authenticated;

-- Depot de 60 e bolsa trancada de graça: o dono pediu para o "Premium" em 23 e 24/12, antes de existir VIP, e em 29/12 escolheu "Publicar com depot".
-- Valem para quem é VIP enquanto "deposito" e "bolsa" estiverem na lista `vip`. Fora dela, tudo fica como para quem não é.
do $migration$
declare v text[]; src text; velho text:='coalesce(d.premium_ate>clock_timestamp(),false)';
begin
  -- sobra_no_depot (o que não cabe na mochila) conta os espaços por conta própria: tem de dizer o mesmo que a janela do depot.
  foreach v slice 1 in array array[['rp_pixel_private.deposito_mexe(uuid,text,text,jsonb,jsonb,jsonb,int)','deposito'],['rp_pixel_private.sobra_no_depot(text)','deposito'],
    ['rp_pixel_private.trancada_mexe(uuid,text,jsonb,jsonb,jsonb,int)','bolsa']] loop
    src:=pg_get_functiondef(v[1]::regprocedure);
    if position('vip_da(' in src)>0 then continue; end if;
    if array_length(string_to_array(src,velho),1) is distinct from 2 then raise exception 'vitrine: trecho mudou em %',v[1]; end if;
    execute replace(src,velho,'('||velho||' or rp_pixel_private.vip_da(me,'''||v[2]||'''))');
  end loop;
end $migration$;
commit;
