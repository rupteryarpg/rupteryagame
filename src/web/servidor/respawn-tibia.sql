-- Respawn no ritmo do Tibia: monstro comum volta em cerca de 1 minuto (60 s base, sorteado entre 75% e 125%; quem já tinha
-- tempo maior, como os chefes de 65 s, mantém o dele) e não nasce na frente de quem está perto: se um jogador estiver a até
-- 10 × 8 casas do ponto de nascimento quando o tempo acaba, o nascimento fica para 4 a 8 segundos depois (de novo, se ainda
-- houver alguém). A ideia é andar pelo mapa caçando, não parar num quadrado.
-- Não altera contas, personagens nem itens de ninguém. Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; antes text; f text;
begin
 foreach f in array array['rp_pixel_private.jogo_command(text,jsonb)','rp_pixel_private.world_command(text,jsonb)'] loop
  src:=pg_get_functiondef(f::regprocedure);
  if position('greatest(60,mob.cooldown)' in src)=0 then
   antes:=src;
   src:=replace(src,'wakes=t+make_interval(secs=>mob.cooldown)','wakes=t+make_interval(secs=>greatest(60,mob.cooldown)*(.75+random()*.5))');
   if src=antes then raise exception 'respawn: % mudou', f; end if;
   if f like '%world_command%' then
    antes:=src;
    src:=replace(src,$a$   select coalesce(jsonb_agg(jsonb_build_array(i,generation,coalesce(hp,maxhp),greatest(0,extract(epoch from wakes-t)*1000)::int,$a$,
     $b$   -- Como no Tibia: o monstro não nasce na frente de quem está perto (até 10 × 8 casas); fica para 4 a 8 s depois.
   update rp_pixel_private.olimpo_spawns set wakes=t+make_interval(secs=>4+random()*4)
    where wakes<=t and wakes>t-interval '3 seconds' and hy/64=floor(a.y/2048) and abs(hx*32+16-a.x)<=320 and abs(hy*32+16-a.y)<=256;
   select coalesce(jsonb_agg(jsonb_build_array(i,generation,coalesce(hp,maxhp),greatest(0,extract(epoch from wakes-t)*1000)::int,$b$);
    if src=antes then raise exception 'respawn: lista de monstros de world_command mudou'; end if;
   end if;
   execute src;
  end if;
 end loop;
end $migration$;
