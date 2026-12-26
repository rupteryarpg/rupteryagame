-- Ninguém depende do jogo do outro (pedido do dono, 26/12/2026: "quando voce ta em party o seu amigo é o host se ele sai ou faz alguma coisa o host fica ruim").
--  1. Cada monstro é movido pela tela de um jogador. Agora a tela que não está dando conta avisa (`fraco`: 1, aba escondida, internet ou
--     computador lento; 2, parada numa janela) e quem está bem assume no pedido seguinte. Quem some de repente perde os monstros em 0,9 s para quem está em dia (eram 1,6 s).
--     Com os dois iguais, nada troca de mão, para não ficar indo e voltando. O chefe de sala segue a mesma regra (boss_members.fraco; sumiço, 1,2 s).
--  2. O líder saía e a party era apagada: quem ficou perdia a party, trocava de cópia do mapa e era expulso da sala do chefe. Agora outro vira líder.
--     Com o líder fora do jogo, qualquer um da party convida e remove, e assume.
--  3. O líder que fechou o jogo e voltou aparece na cidade: isso não puxa mais a party para lá (segue-lider.sql).
-- Depois de golpes-que-contam.sql e segue-lider.sql. Não mexe em contas, itens nem prêmios. Se um trecho não bater, nada é aplicado. Rodar de novo não
-- muda nada. Volta: desfazer-sem-host.sql. O jogo antigo não manda `fraco` e continua como estava.
alter table rp_pixel_private.players add column if not exists fraco smallint not null default 0,add column if not exists entrou_em timestamptz;
alter table rp_pixel_private.boss_members add column if not exists fraco smallint not null default 0;
do $migration$
declare f record; src text; nome text:=''; n int:=0;
begin
  for f in select * from (values
   (1,'rp_pixel_private.world_command(text,jsonb)',$x$      and (u.owner_id=me or u.seen is null or u.seen<t-interval '1.6 seconds'
       or exists(select from rp_pixel_private.players prev where prev.user_id=u.owner_id and
         (prev.updated_at<t-interval '2 seconds' or prev.hp=0 or
           greatest($x$,$x$      and (u.owner_id=me or u.seen is null or u.seen<t-interval '1.6 seconds' or a.fraco=0 and b.updated_at>t-interval '450 milliseconds' and u.seen<t-interval '0.9 seconds' /* sem-host */
       or exists(select from rp_pixel_private.players prev where prev.user_id=u.owner_id and
         (prev.updated_at<t-interval '2 seconds' or prev.hp=0 or prev.fraco>a.fraco or prev.fraco=a.fraco and
           greatest($x$),
   (2,'rp_pixel_private.world_command(text,jsonb)',$x$moving=coalesce((payload->>'moving')::boolean,false),flip=coalesce((payload->>'flip')::boolean,false),updated_at=t,$x$,$x$moving=coalesce((payload->>'moving')::boolean,false),flip=coalesce((payload->>'flip')::boolean,false),updated_at=t,fraco=case when payload->>'fraco' in('1','2') then (payload->>'fraco')::int else 0 end,$x$),
   (3,'rp_pixel_private.world_command(text,jsonb)',$x$     last_aggressor=null where user_id=me;
   return jsonb_build_object('state',stored);$x$,$x$     last_aggressor=null,entrou_em=t where user_id=me;
   return jsonb_build_object('state',stored);$x$),
   (4,'rp_pixel_private.lugar_de(uuid,timestamptz)',$x$(c.estado->'morte'->>'em')::numeric>extract(epoch from t)-60));$x$,$x$(c.estado->'morte'->>'em')::numeric>extract(epoch from t)-60) or coalesce(a.entrou_em>t-interval '20 seconds',false) /* sem-host */);$x$),
   (5,'rp_pixel_private.boss_room_command(text,jsonb)',$x$      update rp_pixel_private.boss_members set seen=t,seq=n,
$x$,$x$      -- sem-host: 0 esta tela está bem, 1 lenta ou escondida, 2 parada numa janela
      mine:=a.seen>t-interval '450 milliseconds';
      update rp_pixel_private.boss_members set seen=t,seq=n,fraco=case when payload->>'pausa'='true' then 2 when payload->>'fraco'='1' then 1 else 0 end,
$x$),
   (6,'rp_pixel_private.boss_room_command(text,jsonb)',$x$if me=r.driver and payload->>'pausa'='true' then$x$,$x$if me=r.driver and a.fraco>0 then$x$),
   (7,'rp_pixel_private.boss_room_command(text,jsonb)',$x$where o.run=rid and o.player<>me and o.seen>t-interval '2 seconds' order by$x$,$x$where o.run=rid and o.player<>me and o.fraco<a.fraco and o.seen>t-interval '2 seconds' order by$x$),
   (8,'rp_pixel_private.boss_room_command(text,jsonb)',$x$where run=rid and player=r.driver and seen>t-interval '2 seconds') then r.driver:=me; end if;$x$,$x$where run=rid and player=r.driver and seen>t-case when mine and a.fraco=0 then interval '1.2 seconds' else interval '2 seconds' end and fraco<=a.fraco) then r.driver:=me; end if;$x$),
   (9,'rp_pixel_private.party_command(text,jsonb)',$x$ if op='invite' then
$x$,$x$ -- sem-host: o líder saiu do jogo. Quem ficou convida e remove, e passa a ser o líder.
 if op in('invite','kick') and party is not null and leader<>me and not exists(select from rp_pixel_private.players p where p.user_id=leader and p.updated_at>t-interval '10 seconds')
   and not exists(select from rp_pixel_private.boss_members b where b.player=leader and b.seen>t-interval '10 seconds') then
  update rp_pixel_private.parties set leader_id=me where id=party;leader:=me;
 end if;
 if op='invite' then
$x$),
   (10,'rp_pixel_private.party_command(text,jsonb)',$x$   if leader=me then delete from rp_pixel_private.parties where id=party;
   else delete from rp_pixel_private.party_members where user_id=me;end if;
$x$,$x$   -- sem-host: o líder sai e a party continua com quem ficou, sem trocar de mapa nem de sala. Assume quem está jogando e entrou primeiro.
   if leader=me then
    select m.user_id into other from rp_pixel_private.party_members m left join rp_pixel_private.players p on p.user_id=m.user_id left join rp_pixel_private.boss_members b on b.player=m.user_id
     where m.party_id=party and m.user_id<>me order by greatest(p.updated_at,b.seen)>t-interval '10 seconds' desc nulls last,m.joined_at,m.user_id limit 1;
    if other is null then delete from rp_pixel_private.parties where id=party;
    else update rp_pixel_private.parties set leader_id=other where id=party;update rp_pixel_private.party_invites set inviter_id=other where party_id=party and inviter_id=me;end if;
   end if;
   delete from rp_pixel_private.party_members where user_id=me;
$x$)
  ) q(ordem,fn,de,para) order by ordem loop
    src:=pg_get_functiondef(f.fn::regprocedure);
    if strpos(src,f.para)>0 and strpos(replace(src,f.para,''),f.de)=0 then continue; end if;
    if array_length(string_to_array(src,f.de),1)<>2 then raise exception 'sem-host: o trecho % de % mudou',f.ordem,f.fn; end if;
    execute replace(src,f.de,f.para);
  end loop;
end $migration$;
