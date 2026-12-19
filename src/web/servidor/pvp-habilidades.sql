-- PvP com habilidades: além do golpe básico, o jogo pode mandar `tecla` (q, e, r, f) no op `hit`.
-- O servidor confere: a habilidade existe para a classe (cat_habilidades), alcance de pelo menos 3 SQMs,
-- recarga própria por jogador (90% da recarga do livro, em players.pvp_cd) e dano = golpe básico × força da habilidade (no máximo 2,5×).
-- O golpe básico continua igual (850 ms entre golpes). Não altera contas, personagens nem itens. Rodar de novo não muda nada.
alter table rp_pixel_private.players add column if not exists pvp_cd jsonb not null default '{}';

do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
 if position('habil text;' in src)=0 then
  antes:=src;
  src:=replace(src,$t$ a rp_pixel_private.players%rowtype; b rp_pixel_private.players%rowtype;$t$,
                   $t$ a rp_pixel_private.players%rowtype; b rp_pixel_private.players%rowtype; habil text; hab_espera numeric; hab_forca numeric;$t$);
  if src=antes then raise exception 'declaração não encontrada em world_command'; end if;
  antes:=src;
  src:=replace(src,$t$   if greatest(abs(floor(a.x/32)-floor(b.x/32)),abs(floor(a.y/32)-floor(b.y/32)))>reach then raise exception 'out_of_range';end if;
   if t-a.last_hit<interval '850 milliseconds' then raise exception 'cooldown';end if;
$t$,$t$   habil:=nullif(payload->>'tecla','');
   if habil is not null then
     if habil not in ('q','e','r','f') then raise exception 'invalid_skill';end if;
     select h.recarga,h.por_alvo into hab_espera,hab_forca from rp_pixel_private.cat_habilidades h where h.heroi=a.class_id and h.tecla=habil;
     if hab_espera is null then raise exception 'invalid_skill';end if;
     reach:=greatest(reach,3);
   end if;
   if greatest(abs(floor(a.x/32)-floor(b.x/32)),abs(floor(a.y/32)-floor(b.y/32)))>reach then raise exception 'out_of_range';end if;
   if habil is null and t-a.last_hit<interval '850 milliseconds' then raise exception 'cooldown';end if;
   if habil is not null and coalesce((a.pvp_cd->>habil)::timestamptz,'-infinity'::timestamptz)>t then raise exception 'cooldown';end if;
$t$);
  if src=antes then raise exception 'alcance e recarga não encontrados em world_command'; end if;
  antes:=src;
  src:=replace(src,$t$   dmg:=greatest(1,dmg-case b.class_id when 'cent' then 4 when 'pal' then 3 else 1 end);
$t$,$t$   if habil is not null then
     dmg:=round(dmg*least(2.5,greatest(1,coalesce(hab_forca,1))));
     update rp_pixel_private.players set pvp_cd=coalesce(pvp_cd,'{}')||jsonb_build_object(habil,t+make_interval(secs=>hab_espera*.9)) where user_id=me;
   end if;
   dmg:=greatest(1,dmg-case b.class_id when 'cent' then 4 when 'pal' then 3 else 1 end);
$t$);
  if src=antes then raise exception 'dano não encontrado em world_command'; end if;
  antes:=src;
  src:=replace(src,$t$   hit_result:=jsonb_build_object('damage',dmg,'target',enemy,'knocked_out',b.hp<=dmg);$t$,
                   $t$   hit_result:=jsonb_build_object('damage',dmg,'target',enemy,'knocked_out',b.hp<=dmg,'tecla',habil);$t$);
  if src=antes then raise exception 'resposta do golpe não encontrada em world_command'; end if;
  execute src;
 end if;
end $migration$;
