-- Marca de VIP na conta (pedido do dono, 29/12/2026: "se for vip vão ser 12 horas"; "eu quero que isso seja só para vips também").
-- Só a marca: até quando a conta é VIP. Ainda não se compra em lugar nenhum; quem liga é o banco (vip_dar) ou o menu DEV, na própria conta.
-- O VIP é da conta, vale para todos os heróis e quem decide é sempre o servidor. A tela recebe a data (`vip`, em ms) no primeiro sync e só mostra.
--   select rp_pixel_private.eh_vip(conta);              -- é VIP agora?
--   select rp_pixel_private.eh_vip(conta,quando);       -- era VIP naquela hora?
--   select rp_pixel_private.vip_dar(conta,30,'motivo'); -- soma 30 dias (a partir de hoje, ou do fim do VIP que já houver)
--   select rp_pixel_private.vip_tirar(conta);
-- `deposito.premium_ate` (depot.sql) é de antes, só do tamanho do depot, e ninguém usa: continua separado até a loja existir.
-- Entra por último. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-vip.sql.
create table if not exists rp_pixel_private.vip(
  user_id uuid primary key references auth.users(id) on delete cascade,
  desde timestamptz not null default clock_timestamp(),ate timestamptz not null,origem text not null default 'manual' check(char_length(origem) between 1 and 40),
  mudou timestamptz not null default clock_timestamp(),check(ate>=desde));
alter table rp_pixel_private.vip enable row level security;
revoke all on rp_pixel_private.vip from public,anon,authenticated;

create or replace function rp_pixel_private.eh_vip(conta uuid,quando timestamptz default clock_timestamp()) returns boolean language sql stable set search_path to '' as $$
  select exists(select from rp_pixel_private.vip v where v.user_id=conta and v.desde<=quando and v.ate>quando) $$;
-- Até quando, em ms, para a tela; nulo sem VIP.
create or replace function rp_pixel_private.vip_ver(conta uuid) returns bigint language sql stable set search_path to '' as $$
  select round(extract(epoch from v.ate)*1000)::bigint from rp_pixel_private.vip v where v.user_id=conta and v.ate>clock_timestamp() $$;
create or replace function rp_pixel_private.vip_dar(conta uuid,dias numeric,motivo text default 'manual') returns timestamptz language plpgsql set search_path to '' as $$
declare t timestamptz:=clock_timestamp(); r timestamptz;
begin
  if conta is null or dias is null or dias<=0 or dias>3660 then raise exception 'vip_dar: de 1 minuto a 10 anos'; end if;
  insert into rp_pixel_private.vip as v(user_id,desde,ate,origem,mudou) values(conta,t,t+make_interval(secs=>(dias*86400)::float8),coalesce(motivo,'manual'),t)
    on conflict(user_id) do update set desde=case when v.ate>t then v.desde else t end,ate=greatest(v.ate,t)+make_interval(secs=>(dias*86400)::float8),origem=excluded.origem,mudou=t
    returning v.ate into r;
  return r;
end $$;
create or replace function rp_pixel_private.vip_tirar(conta uuid) returns boolean language plpgsql set search_path to '' as $$
begin
  update rp_pixel_private.vip v set ate=greatest(v.desde,clock_timestamp()),mudou=clock_timestamp() where v.user_id=conta and v.ate>clock_timestamp();
  return found;
end $$;
revoke all on function rp_pixel_private.eh_vip(uuid,timestamptz),rp_pixel_private.vip_ver(uuid),rp_pixel_private.vip_dar(uuid,numeric,text),rp_pixel_private.vip_tirar(uuid) from public,anon,authenticated;

do $migration$
declare src text; v text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('vip.sql' in src)>0 then return; end if;
  foreach v slice 1 in array array[
    -- Só no primeiro pedido de quem entra (`stellar`): a data não viaja nos outros.
    [$a$    if poeira>0 or acabou or payload->>'stellar'='true' then$a$,$b$    if payload->>'stellar'='true' then res:=res||jsonb_build_object('vip',rp_pixel_private.vip_ver(me)); end if; -- vip.sql
    if poeira>0 or acabou or payload->>'stellar'='true' then$b$],
    -- Menu DEV: liga e desliga o VIP da própria conta, para testar. As contas são as de conta_dev.
    [$a$  elsif op='recomecar' then$a$,$b$  elsif op='dev_vip' then -- vip.sql
    if not rp_pixel_private.conta_dev(me) then erro:='sem_permissao';
    elsif jsonb_typeof(payload->'ligar') is distinct from 'boolean' then erro:='mudou';
    else
      if (payload->>'ligar')::boolean then if not rp_pixel_private.eh_vip(me) then perform rp_pixel_private.vip_dar(me,30,'dev'); end if;
      else perform rp_pixel_private.vip_tirar(me); end if;
      detalhe:=jsonb_build_object('vip',rp_pixel_private.vip_ver(me));
    end if;
  elsif op='recomecar' then$b$]] loop
    if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'vip: trecho mudou: %',left(v[1],70); end if;
    src:=replace(src,v[1],v[2]);
  end loop;
  execute src;
end $migration$;
