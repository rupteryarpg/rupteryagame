-- "Excluir personagem" no Lobby: o herói escolhido volta a ser como um recém-criado.
-- Fica: o nome e a skin. Volta ao início: nível 1, XP, ouro, abates, 5 poções, kit inicial da classe, pontos, Ecos, bênção, Poeira e marcas.
-- Mercado, casa, guilda e party são da conta e não mudam. As vitórias de chefe desse herói são apagadas, como num herói novo.
-- Antes de zerar, a ficha antiga é copiada para copia_antes_do_reset. O ouro sai no livro-razão como 'excluido', então a conta fecha.
-- Não pode durante combate. Se for o herói em uso, o jogo entra de novo logo depois.
-- Se o trecho de jogo_command não bater, nada é aplicado. Rodar de novo não muda nada.
create table if not exists rp_pixel_private.copia_antes_do_reset(tabela text not null, linha jsonb not null, copiado timestamptz not null default now());
alter table rp_pixel_private.copia_antes_do_reset enable row level security;
revoke all on rp_pixel_private.copia_antes_do_reset from public,anon,authenticated,service_role;

create or replace function rp_pixel_private.excluir_personagem(me uuid,ch text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare conta rp_pixel_private.world_accounts%rowtype; comb rp_pixel_private.combate%rowtype; velho jsonb; novo jsonb; t timestamptz:=clock_timestamp(); st jsonb;
begin
  if ch is null or ch not in ('glad','cent','arch','dwarf','viking','pyro','mage','sam','clerig','monk') then raise exception 'invalid_class'; end if;
  perform pg_advisory_xact_lock(89263452);
  select * into conta from rp_pixel_private.world_accounts where user_id=me for update;
  velho:=conta.data->'characters'->ch;
  if velho is null then raise exception 'sem_personagem'; end if;
  if exists(select from rp_pixel_private.players where user_id=me and greatest(last_hurt,last_hit)>t-interval '10 seconds') then raise exception 'team_locked_in_combat'; end if;
  insert into rp_pixel_private.copia_antes_do_reset(tabela,linha) values('personagem',jsonb_build_object('user_id',me,'heroi',ch,'ficha',velho,
    'poeira',(select to_jsonb(w) from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch)));
  -- Ouro de abates ainda não anotado entra no livro antes de sair.
  select * into comb from rp_pixel_private.combate where user_id=me for update;
  if comb.user_id is not null and comb.heroi=ch then
    st:=comb.estado;
    if st ? 'ganho' then st:=rp_pixel_private.fechar_caca(st,me,ch,rp_pixel_private.inteiro(velho->>'gold',0,1000000000,0)); end if;
  end if;
  if rp_pixel_private.inteiro(velho->>'gold',0,1000000000,0)>0 then
    perform rp_pixel_private.anotar(me,ch,'excluido',rp_pixel_private.inteiro(velho->>'gold',0,1000000000,0),0,jsonb_build_object('nivel',velho->'level')); end if;
  novo:=jsonb_strip_nulls(jsonb_build_object('nick',velho->'nick','outfit',velho->'outfit'))
    ||jsonb_build_object('level',1,'xp',0,'gold',0,'kills',0,'pots',5,'equipment','{}'::jsonb,
      'bag',coalesce((select to_jsonb(inicio) from rp_pixel_private.cat_herois where id=ch),'[]'::jsonb));
  update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',ch],novo),rev=rev+1,saved_at=t where user_id=me returning * into conta;
  delete from rp_pixel_private.star_wallets where owner_id=me and hero=ch;
  delete from rp_pixel_private.boss_wins where player=me and hero=ch;
  if comb.user_id is not null and comb.heroi=ch then
    update rp_pixel_private.combate set ficha=rp_pixel_private.fazer_ficha(me,ch,novo),estado='{}',quando=t where user_id=me;
    update rp_pixel_private.combate set ficha_ate=(ficha->>'ate')::timestamptz where user_id=me;
  end if;
  return jsonb_build_object('state',conta.data,'rev',conta.rev);
end $$;
revoke all on function rp_pixel_private.excluir_personagem(uuid,text) from public,anon,authenticated,service_role;

do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('excluir_personagem' in src)=0 then
    antes:=src;
    src:=replace(src,$a$  if op='load' then return rp_pixel_private.world_command('load'); end if;$a$,
      $b$  if op='load' then return rp_pixel_private.world_command('load'); end if;
  if op='excluir' then return rp_pixel_private.excluir_personagem(me,payload->>'class_id'); end if;$b$);
    if src=antes then raise exception 'excluir: jogo_command mudou'; end if;
    execute src;
  end if;
end $migration$;
