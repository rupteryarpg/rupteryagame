-- Volta de dungeon-raridade.sql: cada herói no próprio nível, com o grau de cada andar (Branco, Azul, Vermelho e o Premier no fundo), sem raridade, sem o a
-- mais da party e com até 5 por party. Rode junto com o site de antes: os dois fazem a mesma conta. Rode antes de desfazer-menos-peso.sql e de
-- desfazer-dev-dungeon.sql. Nenhuma conta, personagem ou item é alterado.
do $migration$
declare src text; nome text; troca text[][]; k int; f regprocedure;
begin
  foreach nome in array array['elite_grade','premiar','jogo_command','dungeon_command','dungeon_teste','dungeon_estado','dungeon_visita','party_command'] loop
    select p.oid::regprocedure into strict f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    src:=pg_get_functiondef(f);
    if position('dungeon-raridade' in src)=0 then continue; end if;
    troca:=case nome
     when 'elite_grade' then array[
      [$t$ when spawn_id%100=75 then 4 else coalesce((select d.raridade from rp_pixel_private.dungeons d where d.vaga=(spawn_id-20000)/100),1) end; end if; -- dungeon-raridade.sql$t$,$t$ when spawn_id%100=75 then 4 else least(3,1+(spawn_id%100)/25) end; end if;$t$]]
     when 'premiar' then array[
      [$t$troca int:=0; gq int:=coalesce((f->>'queda')::int,grau); /* dungeon-raridade.sql: o grau que vale para peça e selo */ joia text;$t$,$t$troca int:=0; joia text;$t$],
      [$t$modo='caca' and area>=21 and gq=4 then 5$t$,$t$modo='caca' and area>=21 and grau=4 then 5$t$],
      [$t$'selo-arcano'])[least(gq,4)]$t$,$t$'selo-arcano'])[least(grau,4)]$t$],
      [$t$(array[.08,.12,.16,.20,.24])[gq+1]$t$,$t$(array[.08,.12,.16,.20,.24])[grau+1]$t$],
      [$t$least(4,coalesce(gq,0))$t$,$t$least(4,coalesce(grau,0))$t$],
      [$t$floor(ganho_ouro::numeric*coalesce((f->>'ouroparty')::numeric,1)/partes)$t$,$t$floor(ganho_ouro::numeric/partes)$t$],
      [$t$round(base_xp*z.xp*taxa*coalesce((f->>'xpparty')::numeric,1))$t$,$t$round(base_xp*z.xp*taxa)$t$],
      [$t$round(ganho_xp*greatest(case when f ? 'queda' then 1 else 0 end,rp_pixel_private.xp_por_nivel(lv,greatest(1,m.nivel))))$t$,$t$round(ganho_xp*rp_pixel_private.xp_por_nivel(lv,greatest(1,m.nivel)))$t$]]
     when 'jogo_command' then array[
      [$t$if rup then total:=round(total*mob.cooldown/100); elsif mob.i between 20000 and 21199 and mob.i%100=75 then total:=round(total*rp_pixel_private.dungeon_vida(mob.i)); /* dungeon-raridade.sql */ end if;$t$,$t$if rup then total:=round(total*mob.cooldown/100); end if;$t$],
      [$t$rp_pixel_private.premiar(c,st,ch,f||rp_pixel_private.dungeon_queda(mob.i,grau) /* dungeon-raridade.sql */,mob.kind,mob.hy/64,grau,$t$,$t$rp_pixel_private.premiar(c,st,ch,f,mob.kind,mob.hy/64,grau,$t$]]
     when 'dungeon_command' then array[
      [$t$jsonb_build_object('nv',rp_pixel_private.dungeon_topo(d.corrida) /* dungeon-raridade.sql */,'np',rp_pixel_private.dungeon_pessoas(d.corrida),$t$,$t$jsonb_build_object('nv',(select w.nivel from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.corrida=d.corrida),$t$]]
     when 'dungeon_teste' then array[
      [$t$    if payload ? 'raridade' then update rp_pixel_private.dungeons z set raridade=(payload->>'raridade')::int where z.vaga=n; end if; -- dungeon-raridade.sql
    perform rp_pixel_private.dungeon_povoar(n,m,t);$t$,$t$    perform rp_pixel_private.dungeon_povoar(n,m,t);$t$],
      [$t$jsonb_build_object('nv',rp_pixel_private.dungeon_topo(d.corrida),'np',rp_pixel_private.dungeon_pessoas(d.corrida),$t$,$t$jsonb_build_object('nv',(select x.nivel from rp_pixel_private.dungeon_visitas x where x.user_id=me and x.heroi=ch and x.corrida=d.corrida),$t$]]
     when 'dungeon_estado' then array[
      [$t$'nv',case when d.mapa<100 then rp_pixel_private.dungeon_topo(d.corrida) /* dungeon-raridade.sql */ else v.nivel end,'np',case when d.mapa<100 then rp_pixel_private.dungeon_pessoas(d.corrida) else 1 end /* saque-e-dungeon.sql */$t$,$t$'nv',v.nivel /* saque-e-dungeon.sql */$t$],
      [$t$'j',e.janela,'rar',rp_pixel_private.dungeon_sorteio(area,e.janela),'f',e.faixa,$t$,$t$'j',e.janela,'f',e.faixa,$t$]]
     when 'dungeon_visita' then array[
      [$t$where d.vaga=p_vaga and d.janela<0 and d.mapa<100),'{}')
    ||coalesce((select jsonb_build_object('rar',d.raridade) from rp_pixel_private.dungeons d where d.vaga=p_vaga and d.raridade is not null),'{}') /* dungeon-raridade.sql */$t$,$t$where d.vaga=p_vaga and d.janela<0 and d.mapa<100),'{}')$t$]]
     when 'party_command' then array[
      [$t$where m.party_id=party)>=3 /* dungeon-raridade.sql */ then$t$,$t$where m.party_id=party)>=5 then$t$],
      [$t$where m.party_id=invitation.party_id)>=3 then$t$,$t$where m.party_id=invitation.party_id)>=5 then$t$]]
    end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'desfazer-dungeon-raridade: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
update rp_pixel_private.cat_config set valor=(valor-'niveis'-'raridades'-'chefeEpico'-'party')||'{"versao":2,"degraus":[-6,-4,-2,-2,2]}' where chave='dungeons';
create or replace function rp_pixel_private.dungeon_nivel(me uuid,ch text,p_i int) returns int language sql stable set search_path='' as $$
  select w.nivel+case when d.evento is null then (c.valor->'degraus'->>case when p_i%100=75 then 4 else (p_i%100)/25 end)::int else 0 end -- rupturas.sql: no nível do herói
    from rp_pixel_private.dungeons d join rp_pixel_private.dungeon_visitas w on w.corrida=d.corrida and w.user_id=me and w.heroi=ch
      join rp_pixel_private.cat_config c on c.chave='dungeons'
    where p_i between 20000 and 21199 and d.vaga=(p_i-20000)/100 and (d.mapa<100 or d.evento is not null)
$$;
drop trigger if exists dungeon_raridade on rp_pixel_private.dungeons;
drop function if exists rp_pixel_private.dungeon_raridade_nova();
drop function if exists rp_pixel_private.dungeon_sorteio(int,bigint);
drop function if exists rp_pixel_private.dungeon_queda(int,int);
drop function if exists rp_pixel_private.dungeon_vida(int);
drop function if exists rp_pixel_private.dungeon_pessoas(uuid);
drop function if exists rp_pixel_private.dungeon_topo(uuid);
alter table rp_pixel_private.dungeons drop column if exists raridade;
