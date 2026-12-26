-- Monge: executar após classes-itens. Campos de combate por herói, sem tabelas novas.
-- Só usos aceitos do básico contam. Os dois extras gastam o saldo do terceiro.
do $mig$
declare src text; velho text; novo text;
begin
 update rp_pixel_private.cat_habilidades set custo=0,recarga=0,por_alvo=0 where heroi='monk' and tecla='e';
 update rp_pixel_private.cat_habilidades set custo=30,recarga=16,por_alvo=0 where heroi='monk' and tecla='r';
 src:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure);
 if position('monge3' in src)=0 then
   velho:=$a$k:=u->>0;$a$;
   if position(velho in src)=0 then raise exception 'monge: tecla'; end if;
   src:=replace(src,velho,velho||$b$
    if heroi='monk' and k='e' then recusas:=recusas||to_jsonb(k);continue;end if;$b$);
   velho:=$a$espera:=(f->>'ritmo')::numeric;$a$;
   if position(velho in src)=0 then raise exception 'monge: ritmo';end if;
   src:=replace(src,velho,velho||$b$
      if heroi='monk' and tc>=coalesce((st->>'chiInicio')::numeric,0) and tc<coalesce((st->>'chiAte')::numeric,0) then
       espera:=espera/1.25;
      end if;$b$);
   velho:='if forca>0 then soma:=soma+forca+.02;';
   if position(velho in src)=0 then raise exception 'monge: saldo';end if;
   src:=replace(src,velho,$b$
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
    $b$||velho);
   execute src;
 end if;
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('chiAte' in src)=0 then
   velho:=$a$random()*100<(f->>'crit')::numeric$a$;
   novo:=$b$random()*100<least(100,coalesce((f->>'crit')::numeric,0)+case when ch='monk' and agora<coalesce((st->>'chiAte')::numeric,0) then 15 else 0 end)$b$;
   if (length(src)-length(replace(src,velho,'')))/length(velho)<3 then raise exception 'monge: criticos';end if;
   src:=replace(src,velho,novo);
   src:=replace(src,$a
 end if;

 -- PvP normal usa uma operação própria. Cada acerto confirmado avança o contador.
 -- A resposta agrupa o dano dos dois extras. E e R nunca são ataques diretos.
 src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
 if position('mongePvp' in src)=0 then
   velho:='habil text;';
   if position(velho in src)=0 then raise exception 'monge: variáveis PvP';end if;
   src:=replace(src,velho,velho||' chi_azul boolean:=false; serie_monge int;');
   velho:=$a$habil:=nullif(payload->>'tecla','');$a$;
   if position(velho in src)=0 then raise exception 'monge: ataque PvP';end if;
   src:=replace(src,velho,velho||$b$
   if a.class_id='monk' then
     if habil in ('e','r') then raise exception 'invalid_skill';end if;
     chi_azul:=exists(select from rp_pixel_private.combate cb where cb.user_id=me and cb.heroi='monk' and (cb.estado->>'chiAte')::numeric>extract(epoch from t));
     if habil is null then serie_monge:=(coalesce((a.pvp_cd->>'mongePvp')::int,0)+1)%3;end if;
   end if;$b$);
   velho:=$a$t-a.last_hit<interval '850 milliseconds'$a$;
   if position(velho in src)=0 then raise exception 'monge: recarga PvP';end if;
   src:=replace(src,velho,$b$t-a.last_hit<(case when chi_azul then interval '680 milliseconds' else interval '850 milliseconds' end)$b$);
   velho:=$a$dmg:=greatest(1,dmg-case rp_pixel_private.papel_de(b.class_id) when 'tanque' then 4 when 'suporte' then 2 when 'magico' then 0 else 1 end);$a$;
   if position(velho in src)=0 then raise exception 'monge: defesa PvP';end if;
   src:=replace(src,velho,velho||$b$
   if serie_monge is not null then
     update rp_pixel_private.players set pvp_cd=coalesce(pvp_cd,'{}')||jsonb_build_object('mongePvp',serie_monge) where user_id=me;
     if serie_monge=0 then dmg:=3*dmg;end if;
   end if;
   if chi_azul and random()<.15 then dmg:=round(1.5*dmg);end if;$b$);
   velho:=$a
recusas',recusas,$a$,$b
 end if;
end $mig$;
recusas',recusas,'monge3',st->'monge3',$b$);
   execute src;
 end if;
end $mig$;
tecla',habil);$a$;
   if position(velho in src)=0 then raise exception 'monge: resposta PvP';end if;
   execute replace(src,velho,$b
recusas',recusas,$a$,$b
 end if;
end $mig$;
recusas',recusas,'monge3',st->'monge3',$b$);
   execute src;
 end if;
end $mig$;
tecla',habil,'mongePvp',serie_monge);$b$);
 end if;
end $mig$;
recusas',recusas,$a$,$b
 end if;
end $mig$;
recusas',recusas,'monge3',st->'monge3',$b$);
   execute src;
 end if;
end $mig$;
