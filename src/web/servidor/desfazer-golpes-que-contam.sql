-- Volta de golpes-que-contam.sql: as regras de antes, uma por uma. Rodar de novo não muda nada.
do $migration$
declare src text;
begin
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('golpes-que-contam' in src)>0 then
    src:=replace(src,$t$     ) then -- golpes-que-contam.sql: salto curto no mesmo andar alcança aos poucos, no limite de sempre
       if dist<=384 and floor(yy/2048)=floor(a.y/2048) then xx:=a.x+(xx-a.x)*allowed_dist/dist; yy:=a.y+(yy-a.y)*allowed_dist/dist; else xx:=a.x; yy:=a.y; end if;
     end if;$t$,$t$     ) then xx:=a.x; yy:=a.y; end if;$t$);
    src:=replace(src,$t$moving=false,hp=case when hp<=0 and last_hurt<=t-interval '8 seconds' then 100 else hp end,
     team=$t$,$t$moving=false,
     team=$t$);
    if position('golpes-que-contam' in src)>0 then raise exception 'desfazer-golpes-que-contam: world_command mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure);
  execute replace(src,'least(12,greatest(0,coalesce((u->>1)','least(4,greatest(0,coalesce((u->>1)');
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  src:=replace(src,$t$greatest(0,rp_pixel_private.longe_do_golpe(a,(payload->>'x')::double precision,(payload->>'y')::double precision,t,coalesce(mob.x,mob.hx*32+16),coalesce(mob.y,mob.hy*32+16)))>32*(case$t$,
    'greatest(abs(a.x-coalesce(mob.x,mob.hx*32+16)),abs(a.y-coalesce(mob.y,mob.hy*32+16)))>32*(case');
  if position('longe_do_golpe' in src)>0 then raise exception 'desfazer-golpes-que-contam: jogo_command mudou'; end if;
  execute src;
end $migration$;
drop function if exists rp_pixel_private.longe_do_golpe(rp_pixel_private.players,double precision,double precision,timestamptz,double precision,double precision);
