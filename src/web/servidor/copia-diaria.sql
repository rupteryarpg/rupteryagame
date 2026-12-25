-- Cópia diária do que é dos jogadores, dentro do próprio banco e de graça: personagens, Poeira, depot, casa, quests, guildas, Mercado e nomes.
-- Protege de engano (script errado, item apagado, conta estragada). Não protege da perda do projeto inteiro: isso é o backup pago do Supabase.
-- Guarda 7 dias. A primeira cópia sai na hora em que este script roda; as outras, todo dia às 5h de Brasília, pelo pg_cron.
-- Só acrescenta: não muda função nem tabela que o jogo usa. Volta: desfazer-copia-diaria.sql.
--   select rp_pixel_private.copiar_dia(true);                          faz agora, por cima da de hoje
--   select dia,tabela,count(*) from rp_pixel_private.copia_diaria group by 1,2 order by 1,2;
--   select rp_pixel_private.copia_da_conta('2026-12-24','<user_id>');   o que a conta tinha
--   select rp_pixel_private.devolver_conta('2026-12-24','<user_id>');   devolve à conta o que ela tinha naquele dia
create table if not exists rp_pixel_private.copia_diaria(
  dia date not null,tabela text not null,chave text not null,linha jsonb not null,feita timestamptz not null default clock_timestamp(),primary key(dia,tabela,chave));
create index if not exists copia_diaria_conta on rp_pixel_private.copia_diaria((linha->>'user_id'),dia);
alter table rp_pixel_private.copia_diaria enable row level security;
revoke all on rp_pixel_private.copia_diaria from public,anon,authenticated;

create or replace function rp_pixel_private.copiar_dia(de_novo boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare hoje date:=(now() at time zone 'America/Sao_Paulo')::date; t text; k text; n int; total jsonb:='{}';
begin
  perform pg_advisory_xact_lock(892636);
  if not de_novo and exists(select from rp_pixel_private.copia_diaria c where c.dia=hoje) then return jsonb_build_object('dia',hoje,'ja_feita',true); end if;
  delete from rp_pixel_private.copia_diaria c where c.dia=hoje or c.dia<=hoje-7;
  -- tabela e as colunas que identificam cada linha
  for t,k in values ('world_accounts','user_id'),('star_wallets','owner_id,hero'),('deposito','user_id'),('casas','user_id'),('quests','user_id,heroi,quest'),('mercado','id'),('ouro_pendente','id'),('boss_ajuda','id'),('guildas','id'),('guilda_membros','user_id'),('nomes','chave') loop
    if to_regclass('rp_pixel_private.'||t) is null then continue; end if;
    execute format('insert into rp_pixel_private.copia_diaria(dia,tabela,chave,linha) select $1,%L,concat_ws(''/'',%s),to_jsonb(x) from rp_pixel_private.%I x',t,(select string_agg('x.'||quote_ident(c),',') from unnest(string_to_array(k,',')) c),t) using hoje;
    get diagnostics n=row_count; total:=total||jsonb_build_object(t,n);
  end loop;
  return jsonb_build_object('dia',hoje,'linhas',total);
end $$;

create or replace function rp_pixel_private.copia_da_conta(quando date,quem uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_object_agg(tabela,linhas),'{}') from (select c.tabela,jsonb_agg(c.linha order by c.chave) linhas from rp_pixel_private.copia_diaria c
    where c.dia=quando and quem::text in (c.linha->>'user_id',c.linha->>'owner_id',c.linha->>'vendedor',c.linha->>'dono') group by 1) x
$$;

-- Devolve personagens, Poeira, depot, casa e quests. O que a conta pôs no Mercado depois da cópia sai de lá: a peça volta na mochila e não pode existir duas vezes.
-- O que já foi vendido a outro jogador fica com ele e aparece em "vendidas", para o dono decidir.
create or replace function rp_pixel_private.devolver_conta(quando date,quem uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare antiga jsonb; atual rp_pixel_private.world_accounts%rowtype; fora int:=0; vendidas jsonb; feita_ timestamptz; h text;
begin
  perform pg_advisory_xact_lock(89263452);
  select c.linha,c.feita into antiga,feita_ from rp_pixel_private.copia_diaria c where c.dia=quando and c.tabela='world_accounts' and c.chave=quem::text;
  if antiga is null then return '{"erro":"sem_copia"}'; end if;
  select * into atual from rp_pixel_private.world_accounts w where w.user_id=quem for update;
  if atual.user_id is null then return '{"erro":"sem_conta"}'; end if;
  if exists(select from rp_pixel_private.players p where p.user_id=quem and p.updated_at>now()-interval '1 minute') then return '{"erro":"em_jogo"}'; end if;
  delete from rp_pixel_private.mercado m where m.vendedor=quem and m.vendido is null and m.criado>feita_; get diagnostics fora=row_count;
  select coalesce(jsonb_agg(jsonb_build_object('item',m.item,'preco',m.preco,'comprador',m.comprador) order by m.vendido),'[]') into vendidas from rp_pixel_private.mercado m where m.vendedor=quem and m.criado>feita_ and m.vendido is not null;
  update rp_pixel_private.world_accounts w set data=antiga->'data',active=antiga->>'active',lease=null,sid=null,rev=w.rev+1,saved_at=now() where w.user_id=quem;
  delete from rp_pixel_private.star_wallets s where s.owner_id=quem;
  insert into rp_pixel_private.star_wallets select (jsonb_populate_record(null::rp_pixel_private.star_wallets,c.linha)).* from rp_pixel_private.copia_diaria c where c.dia=quando and c.tabela='star_wallets' and c.linha->>'owner_id'=quem::text;
  if to_regclass('rp_pixel_private.deposito') is not null then
    delete from rp_pixel_private.deposito d where d.user_id=quem;
    insert into rp_pixel_private.deposito select (jsonb_populate_record(null::rp_pixel_private.deposito,c.linha)).* from rp_pixel_private.copia_diaria c where c.dia=quando and c.tabela='deposito' and c.chave=quem::text;
  end if;
  if to_regclass('rp_pixel_private.quests') is not null then
    delete from rp_pixel_private.quests q where q.user_id=quem;
    insert into rp_pixel_private.quests select (jsonb_populate_record(null::rp_pixel_private.quests,c.linha)).* from rp_pixel_private.copia_diaria c where c.dia=quando and c.tabela='quests' and c.linha->>'user_id'=quem::text;
  end if;
  if to_regclass('rp_pixel_private.casas') is not null then
    delete from rp_pixel_private.casas x where x.user_id=quem;
    insert into rp_pixel_private.casas select (jsonb_populate_record(null::rp_pixel_private.casas,c.linha)).* from rp_pixel_private.copia_diaria c where c.dia=quando and c.tabela='casas' and c.chave=quem::text;
  end if;
  update rp_pixel_private.combate b set ficha_ate=now()-interval '1 day' where b.user_id=quem; -- a ficha guardada é refeita na próxima entrada
  h:=antiga->>'active';
  insert into rp_pixel_private.livro_razao(user_id,heroi,tipo,valor,antes,depois,detalhe)
    values(quem,h,'copia_devolvida',coalesce((antiga#>>array['data','characters',h,'gold'])::bigint,0)-coalesce((atual.data#>>array['characters',h,'gold'])::bigint,0),
      coalesce((atual.data#>>array['characters',h,'gold'])::bigint,0),coalesce((antiga#>>array['data','characters',h,'gold'])::bigint,0),jsonb_build_object('dia',quando,'mercado_retirado',fora,'vendidas',vendidas));
  return jsonb_build_object('ok',true,'dia',quando,'mercado_retirado',fora,'vendidas',vendidas);
end $$;
revoke all on function rp_pixel_private.copiar_dia(boolean),rp_pixel_private.copia_da_conta(date,uuid),rp_pixel_private.devolver_conta(date,uuid) from public,anon,authenticated;

select rp_pixel_private.copiar_dia();

-- Todo dia, 8h UTC (5h em Brasília). Sem o pg_cron, o script continua valendo e a cópia é feita à mão.
do $cron$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule(jobid) from cron.job where jobname='rupterya-copia-diaria';
  perform cron.schedule('rupterya-copia-diaria','0 8 * * *','select rp_pixel_private.copiar_dia()');
exception when others then raise notice 'pg_cron indisponível: %',sqlerrm;
end $cron$;
