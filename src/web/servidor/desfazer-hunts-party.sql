-- Volta de hunts-party.sql: jogo_command fica palavra por palavra como estava. Nenhuma conta, item ou tabela é alterada.
-- O jogo novo convive com o banco assim: sem o número da party na resposta e sem a calibragem ao entrar, ele mostra e cobra como antes (calibragem.js).
begin;
do $migracao$
declare src text; k int; pares text[][]; f text:='rp_pixel_private.jogo_command(text,jsonb)';
begin
  src:=pg_get_functiondef(f::regprocedure);
  -- O golpe das runas usa o peso do nível que sai daqui: elas voltam primeiro.
  if position('runa_golpe' in src)>0 then raise exception 'rode desfazer-runas.sql antes'; end if;
  if position('hunts-party' in src)>0 then
    pares:=array[
      [$a$return jsonb_build_object('state',conta.data,'calibragem',(select s.valor from rp_pixel_private.cat_config s where s.chave='calibragem') /* hunts-party */,'rev',conta.rev,'ficha',f,'premios'$a$,$b$return jsonb_build_object('state',conta.data,'rev',conta.rev,'ficha',f,'premios'$b$],
      [$a$'rev',conta.rev,'creditos',recebidos)||case when nj>1 then jsonb_build_object('cal',nj) else '{}' end /* hunts-party */||$a$,$b$'rev',conta.rev,'creditos',recebidos)||$b$],
      [$a$premios:=premios||jsonb_build_array(premio||jsonb_build_object('i',mob.i,'g',g->1)||case when mob.i<20000 and cal ? 'party' and (g->>2)::int>1 then jsonb_build_object('juntos',(g->>2)::int) else '{}' end);
      if mob.hy>=64$a$,$b$premios:=premios||jsonb_build_array(premio||jsonb_build_object('i',mob.i,'g',g->1));
      if mob.hy>=64$b$],
      [$a$      select p.c,p.st,p.premio into c,st,premio from rp_pixel_private.premiar(c,st,ch,f||rp_pixel_private.dungeon_queda(mob.i,grau) /* dungeon-raridade.sql */||rp_pixel_private.caca_paga(cal,mob.i,(g->>2)::int),mob.kind,mob.hy/64,grau,case when mob.i<20000 and cal ? 'party' then 1 else (g->>2)::int end /* hunts-party */,$a$,$b$      select p.c,p.st,p.premio into c,st,premio from rp_pixel_private.premiar(c,st,ch,f||rp_pixel_private.dungeon_queda(mob.i,grau) /* dungeon-raridade.sql */,mob.kind,mob.hy/64,grau,(g->>2)::int,$b$],
      [$a$and abs(pl.x-a.x)<640 and abs(pl.y-a.y)<480;
          if mob.i<20000 and cal ? 'party' then quem:=junto||me; end if; -- hunts-party.sql: recebe quem endureceu o monstro
          insert into$a$,$b$and abs(pl.x-a.x)<640 and abs(pl.y-a.y)<480;
          insert into$b$],
      [$a$        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*vale;$a$,$b$        verd:=rp_pixel_private.pet_sangra(f,m,aceito);$b$],
      [$a$else dano:=aceito*vale*(unidade->>(mob.kind||m.nivel))::numeric*case$a$,$b$else dano:=aceito*(unidade->>(mob.kind||m.nivel))::numeric*case$b$],
      [$a$total:=round(total*rp_pixel_private.dungeon_vida(mob.i)); /* dungeon-raridade.sql */ end if;vale:=1;
        if mob.i<20000 then total:=round(total*coalesce((cal->'party'->'vida'->>(nj-1))::numeric,100)/100);vale:=rp_pixel_private.nivel_golpe(cal,(c->>'level')::int,m.nivel); end if; -- hunts-party.sql$a$,$b$total:=round(total*rp_pixel_private.dungeon_vida(mob.i)); /* dungeon-raridade.sql */ end if;$b$],
      [$a$    if payload->>'class_id' is distinct from ch then raise exception 'invalid_class'; end if;
    -- Quem da party está caçando junto agora: é o que endurece o monstro e quem recebe por ele (hunts-party.sql).
    if a.y>=2048 and a.y<43008 then
      select case when (s.valor->'party'->>'ligado')::boolean then s.valor else s.valor-'party' end into cal from rp_pixel_private.cat_config s where s.chave='calibragem';
      junto:=rp_pixel_private.caca_junto(a,cal,t);nj:=least(3,1+coalesce(cardinality(junto),0));
    end if;
    -- 1. Usos$a$,$b$    if payload->>'class_id' is distinct from ch then raise exception 'invalid_class'; end if;
    -- 1. Usos$b$],
      [$a$rup boolean; ajudou int:=0; cal jsonb; junto uuid[]; nj int:=1; vale numeric; /* hunts-party */ verd numeric;$a$,$b$rup boolean; ajudou int:=0; verd numeric;$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'desfazer hunts-party: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
end $migracao$;
drop function if exists rp_pixel_private.nivel_golpe(jsonb,int,int),rp_pixel_private.caca_junto(rp_pixel_private.players,jsonb,timestamptz),rp_pixel_private.caca_paga(jsonb,int,int);
delete from rp_pixel_private.cat_config where chave='calibragem';
commit;
