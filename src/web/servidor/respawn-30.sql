-- Hunts: respawn de 30 s e monstro sem coleira.
--  1. Todo monstro de hunt volta 30 s depois de morrer (antes cerca de 1 minuto, sorteado entre 45 e 75 s). Acabou o
--     tempo, ele nasce, mesmo com gente perto (antes esperava mais 4 a 8 s se houvesse alguém a até 10 × 8 casas).
--  2. Sem coleira: o servidor aceita a posição do monstro em qualquer ponto do mesmo andar, desde que perto de quem a
--     envia. Antes só até 10 casas do ponto de nascimento, e no kite o monstro largava o jogador.
-- Não altera contas, personagens nem itens de ninguém. Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; f text; de text:='wakes=t+make_interval(secs=>greatest(60,mob.cooldown)*(.75+random()*.5))'; par text[];
begin
 foreach f in array array['rp_pixel_private.jogo_command(text,jsonb)','rp_pixel_private.world_command(text,jsonb)'] loop
  src:=pg_get_functiondef(f::regprocedure);
  if position('wakes=t+make_interval(secs=>30)' in src)=0 then
   if (length(src)-length(replace(src,de,'')))/length(de)<>1 then raise exception 'respawn-30: % mudou', f; end if;
   src:=replace(src,de,'wakes=t+make_interval(secs=>30)');
   if f like '%world_command%' then
    par:=array[$t$and u.hy/64=floor(a.y/2048) and floor((f->>2)::double precision/2048)=floor(a.y/2048) and abs(u.hx*32+16-a.x)<880 and abs(u.hy*32+16-a.y)<700
      and abs((f->>1)::int-(u.hx*32+16))<=320 and abs((f->>2)::int-(u.hy*32+16))<=320;$t$,
     $t$and u.hy/64=floor(a.y/2048) and floor((f->>2)::double precision/2048)=floor(a.y/2048)
      -- Sem coleira: a posição vale em qualquer ponto do andar, perto de quem a envia.
      and abs((f->>1)::int-a.x)<880 and abs((f->>2)::int-a.y)<700;$t$];
    if (length(src)-length(replace(src,par[1],'')))/length(par[1])<>1 then raise exception 'respawn-30: posição dos monstros em world_command mudou'; end if;
    src:=replace(src,par[1],par[2]);
    par:=array[$t$   -- Como no Tibia: o monstro não nasce na frente de quem está perto (até 10 × 8 casas); fica para 4 a 8 s depois.
   update rp_pixel_private.olimpo_spawns set wakes=t+make_interval(secs=>4+random()*4)
    where wakes<=t and wakes>t-interval '3 seconds' and hy/64=floor(a.y/2048) and abs(hx*32+16-a.x)<=320 and abs(hy*32+16-a.y)<=256;
$t$,''];
    if (length(src)-length(replace(src,par[1],'')))/length(par[1])<>1 then raise exception 'respawn-30: regra de nascer longe em world_command mudou'; end if;
    src:=replace(src,par[1],par[2]);
   end if;
   execute src;
  end if;
 end loop;
end $migration$;
