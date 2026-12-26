-- Reverte apenas as regras do Monge. Preserva as funções, permissões e outras classes.
do $volta$
declare src text;
begin
 update rp_pixel_private.cat_habilidades set custo=14,recarga=7,por_alvo=1.2 where heroi='monk' and tecla='e';
 update rp_pixel_private.cat_habilidades set custo=30,recarga=16,por_alvo=2.2 where heroi='monk' and tecla='r';
 src:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure);
 if position('monge3' in src)>0 then
  src:=replace(src,$novo$
    if heroi='monk' and k='e' then recusas:=recusas||to_jsonb(k);continue;end if;$novo$,$antes$$antes$);
  src:=replace(src,$novo$
      if heroi='monk' and tc>=coalesce((st->>'chiInicio')::numeric,0) and tc<coalesce((st->>'chiAte')::numeric,0) then
       espera:=espera/1.25;
      end if;$novo$,$antes$$antes$);
  src:=replace(src,$novo$
    if heroi='monk' then
     if k='r' then
      st:=st||jsonb_build_object('chiInicio',tc,'chiAte',tc+8*(1+.06*(least(10,greatest(1,coalesce((f->'graus'->>'r')::int,1)))-1)));
     elsif k='a' and coalesce((f->>'nivel')::int,0)>=5 then
      st:=st||jsonb_build_object('monge3',(coalesce((st->>'monge3')::int,0)+1)%3);
      if (st->>'monge3')::int=0 then
       forca:=forca+2*(1+.06*(least(10,greatest(1,coalesce((f->'graus'->>'e')::int,1)))-1));
      end if;
     end if;
    end if;
    $novo$,$antes$$antes$);
  if position('monge3' in src)>0 then raise exception 'Monge: reversão incompleta'; end if;
  execute src;
 end if;
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('chiAte' in src)>0 then
  src:=replace(src,$novo$random()*100<least(100,coalesce((f->>'crit')::numeric,0)+case when ch='monk' and agora<coalesce((st->>'chiAte')::numeric,0) then 15 else 0 end)$novo$,$antes$random()*100<(f->>'crit')::numeric$antes$);
  src:=replace(src,$novo$'recusas',recusas,'monge3',st->'monge3',$novo$,$antes$'recusas',recusas,$antes$);
  if position('chiAte' in src)>0 then raise exception 'Monge: reversão incompleta'; end if;
  execute src;
 end if;
 src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
 if position('mongePvp' in src)>0 then
  src:=replace(src,$novo$ chi_azul boolean:=false; serie_monge int;$novo$,$antes$$antes$);
  src:=replace(src,$novo$
   if a.class_id='monk' then
     if habil in ('e','r') then raise exception 'invalid_skill';end if;
     chi_azul:=exists(select from rp_pixel_private.combate cb where cb.user_id=me and cb.heroi='monk' and (cb.estado->>'chiAte')::numeric>extract(epoch from t));
     if habil is null then serie_monge:=(coalesce((a.pvp_cd->>'mongePvp')::int,0)+1)%3;end if;
   end if;$novo$,$antes$$antes$);
  src:=replace(src,$novo$t-a.last_hit<(case when chi_azul then interval '680 milliseconds' else interval '850 milliseconds' end)$novo$,$antes$t-a.last_hit<interval '850 milliseconds'$antes$);
  src:=replace(src,$novo$
   if serie_monge is not null then
     update rp_pixel_private.players set pvp_cd=coalesce(pvp_cd,'{}')||jsonb_build_object('mongePvp',serie_monge) where user_id=me;
     if serie_monge=0 then dmg:=3*dmg;end if;
   end if;
   if chi_azul and random()<.15 then dmg:=round(1.5*dmg);end if;$novo$,$antes$$antes$);
  src:=replace(src,$novo$'tecla',habil,'mongePvp',serie_monge);$novo$,$antes$'tecla',habil);$antes$);
  if position('mongePvp' in src)>0 then raise exception 'Monge: reversão incompleta'; end if;
  execute src;
 end if;
end $volta$;
