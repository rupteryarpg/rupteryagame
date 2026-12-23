-- Volta de luta-junta.sql: os pedidos param de levar e trazer os lances, e a posição e a porta voltam aos limites de antes.
-- Não mexe em contas, personagens, itens nem monstros. Rodar de novo não muda nada. O jogo novo continua funcionando sem ela, só que cada
-- monstro volta a atacar apenas na tela de quem o controla.
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('public.rp_jogo(text,jsonb)'::regprocedure);
  if position('luta_troca' in src)>0 then
    antes:=src;src:=replace(src,$b$    if op='luta' then return rp_pixel_private.luta_so(payload); end if;
    if op='sync' or (op='sala' and payload->>'op'='fight') then
      return rp_pixel_private.luta_troca(payload,rp_pixel_private.jogo_command(op,payload-array['lances','ouvi','vp']::text[]));
    end if;
$b$,'');
    if src=antes then raise exception 'desfazer-luta-junta: rp_jogo mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('public.rp_gvg(text,jsonb)'::regprocedure);
  if position('luta_troca' in src)>0 then
    antes:=src;src:=replace(src,$b$    if op='sync' then return rp_pixel_private.luta_troca(payload,rp_pixel_private.gvg_command(op,payload-array['lances','ouvi','vp']::text[])); end if;
$b$,'');
    if src=antes then raise exception 'desfazer-luta-junta: rp_gvg mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.contar_pedido(text)'::regprocedure);
  if position($q$when 'jogo' then 200$q$ in src)>0 then execute replace(src,$q$when 'jogo' then 200$q$,$q$when 'jogo' then 120$q$); end if;
  src:=pg_get_functiondef('rp_pixel_private.boss_room_command(text,jsonb)'::regprocedure);
  if position('Quem parou numa janela' in src)>0 then
    antes:=src;src:=replace(src,$b$      -- Quem parou numa janela (mapa) passa o chefe para outro: ele não congela na tela de quem está lutando.
      if me=r.driver and payload->>'pausa'='true' then
        r.driver:=coalesce((select o.player from rp_pixel_private.boss_members o where o.run=rid and o.player<>me and o.seen>t-interval '2 seconds' order by o.seen desc limit 1),me);
      elsif not exists(select from rp_pixel_private.boss_members where run=rid and player=r.driver and seen>t-interval '2 seconds') then r.driver:=me; end if;$b$,$a$      if not exists(select from rp_pixel_private.boss_members where run=rid and player=r.driver and seen>t-interval '2 seconds') then r.driver:=me; end if;$a$);
    if src=antes then raise exception 'desfazer-luta-junta: boss_room_command mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('Passo curto entra a cada 40 ms' in src)>0 then
    antes:=src;src:=replace(src,$b$   -- Passo curto entra a cada 40 ms: o aliado anda liso na tela dos outros. O limite de velocidade é o mesmo (200 px por segundo).
   elsif a.updated_at<=t-interval '110 milliseconds' or abs(yy-a.y)>480 or (a.updated_at<=t-interval '40 milliseconds'
     and sqrt(power(xx-a.x,2)+power(yy-a.y,2))<=200*extract(epoch from t-a.updated_at)+16) then$b$,$a$   elsif a.updated_at<=t-interval '110 milliseconds' or abs(yy-a.y)>480 then$a$);
    if src=antes then raise exception 'desfazer-luta-junta: world_command mudou'; end if;
    execute src;
  end if;
end $migration$;
drop function if exists rp_pixel_private.luta_troca(jsonb,jsonb);
drop function if exists rp_pixel_private.luta_so(jsonb);
drop function if exists rp_pixel_private.luta_passa(jsonb,uuid[],boolean,boolean);
drop table if exists rp_pixel_private.luta;
