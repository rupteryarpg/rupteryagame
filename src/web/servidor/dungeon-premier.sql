-- Dungeons: os mesmos monstros para a party toda, no nível do mais alto, todos Premier e batendo 20% a mais (pedido do dono, 26/12/2026): "o level mais
-- alto deve ser o level do bicho da dg pra todos. se eu sou level 50 e tem um level 100 os bichos das dgs vão ser entre 80/100"; "os bichos nas dg's
-- devem ser 20% mais dano, todos devem ser elites premier dentro da DG's. alem de ser premier mais 20% de dano".
--  1. cat_config 'dungeons' (dungeon.json): `niveis` no lugar de `degraus`, a parte do nível mais alto em cada andar, em % (80, 87, 94, 97 e o chefe 100), e
--     `danoTodos`. O dano no herói é conta do jogo de cada um: aqui só fica a cópia do arquivo;
--  2. dungeon_topo: o nível mais alto entre os que entraram nesta dungeon. Quem chega depois e é mais forte sobe os monstros para todos; a vida continua a
--     mesma fração. Quem entra continua guardado em dungeon_visitas.nivel, no próprio nível;
--  3. dungeon_nivel, dungeon_estado, dungeon_command e dungeon_teste usam esse nível. Rupturas (a Ativa e as das quests) continuam como estavam;
--  4. elite_grade: Premier nos quatro andares. XP, ouro e Poeira pagam como Premier, porque a vida também é a de um, e a XP não encolhe
--     por o bicho do primeiro andar estar 20% abaixo do herói mais alto. A chance de peça e o selo de cada andar
--     ficam os de antes (dungeon_queda), e Lendário e Mítico continuam só do chefe e do baú.
-- Rode por último, depois de dev-dungeon.sql, junto com o site novo, e de novo sempre que dungeon.sql, saque-e-dungeon.sql, rupturas.sql, rupturas-mundos.sql,
-- dungeons-tres.sql ou dev-dungeon.sql rodarem. Rodar de novo não muda nada. Nenhuma conta, personagem ou item é alterado. Volta: desfazer-dungeon-premier.sql.
update rp_pixel_private.cat_config set valor=(valor-'degraus')||'{"versao":3,"niveis":[80,87,94,97,100],"danoTodos":1.2}' where chave='dungeons';

create or replace function rp_pixel_private.dungeon_topo(p_corrida uuid) returns int language sql stable set search_path='' as $$
  select max(w.nivel) from rp_pixel_private.dungeon_visitas w where w.corrida=p_corrida
$$;

-- Nível de um monstro da dungeon para este herói, pela vaga dele: na dungeon, o mesmo para todos; na Ruptura Ativa, o do herói. Nulo fora das duas.
create or replace function rp_pixel_private.dungeon_nivel(me uuid,ch text,p_i int) returns int language sql stable set search_path='' as $$
  select case when d.evento is null then round(rp_pixel_private.dungeon_topo(d.corrida)*(c.valor->'niveis'->>case when p_i%100=75 then 4 else (p_i%100)/25 end)::int/100.0)::int
      else w.nivel end -- rupturas.sql: no nível do herói
    from rp_pixel_private.dungeons d join rp_pixel_private.dungeon_visitas w on w.corrida=d.corrida and w.user_id=me and w.heroi=ch
      join rp_pixel_private.cat_config c on c.chave='dungeons'
    where p_i between 20000 and 21199 and d.vaga=(p_i-20000)/100 and (d.mapa<100 or d.evento is not null)
$$;

-- O grau que vale para a chance de peça e o selo: o que cada andar tinha antes (Branco, Azul, Vermelho e, no fundo, o chefe). Vazio fora da dungeon.
create or replace function rp_pixel_private.dungeon_queda(p_i int,p_grau int) returns jsonb language sql immutable set search_path='' as $$
  select case when p_grau=4 and p_i between 20000 and 21199 then jsonb_build_object('queda',case when p_i%100=75 then 4 else least(3,1+(p_i%100)/25) end) else '{}' end
$$;
revoke all on function rp_pixel_private.dungeon_topo(uuid),rp_pixel_private.dungeon_nivel(uuid,text,int),rp_pixel_private.dungeon_queda(int,int) from public,anon,authenticated;

-- Ligações com o que já existe. Cada troca confere que o trecho aparece uma vez só. `dungeon-premier` no texto da função diz que ela já foi trocada.
do $migration$
declare src text; nome text; troca text[][]; k int; f regprocedure;
begin
  foreach nome in array array['elite_grade','premiar','jogo_command','dungeon_command','dungeon_teste','dungeon_estado'] loop
    select p.oid::regprocedure into strict f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    src:=pg_get_functiondef(f);
    if position('dungeon-premier' in src)>0 then continue; end if;
    troca:=case nome
     when 'elite_grade' then array[
      [$t$ when spawn_id%100=75 then 4 else least(3,1+(spawn_id%100)/25) end; end if;$t$,$t$ else 4 end; end if; -- dungeon-premier.sql: todos são Premier$t$]]
     when 'premiar' then array[
      [$t$troca int:=0; joia text;$t$,$t$troca int:=0; gq int:=coalesce((f->>'queda')::int,grau); /* dungeon-premier.sql: o grau que vale para peça e selo */ joia text;$t$],
      [$t$modo='caca' and area>=21 and grau=4 then 5$t$,$t$modo='caca' and area>=21 and gq=4 then 5$t$],
      [$t$'selo-arcano'])[least(grau,4)]$t$,$t$'selo-arcano'])[least(gq,4)]$t$],
      [$t$(array[.08,.12,.16,.20,.24])[grau+1]$t$,$t$(array[.08,.12,.16,.20,.24])[gq+1]$t$],
      [$t$least(4,coalesce(grau,0))$t$,$t$least(4,coalesce(gq,0))$t$],
      [$t$round(ganho_xp*rp_pixel_private.xp_por_nivel(lv,greatest(1,m.nivel)))$t$,$t$round(ganho_xp*greatest(case when f ? 'queda' then 1 else 0 end,rp_pixel_private.xp_por_nivel(lv,greatest(1,m.nivel))))$t$]]
     when 'jogo_command' then array[
      [$t$rp_pixel_private.premiar(c,st,ch,f,mob.kind,mob.hy/64,grau,$t$,$t$rp_pixel_private.premiar(c,st,ch,f||rp_pixel_private.dungeon_queda(mob.i,grau) /* dungeon-premier.sql */,mob.kind,mob.hy/64,grau,$t$]]
     when 'dungeon_command' then array[
      [$t$jsonb_build_object('nv',(select w.nivel from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.corrida=d.corrida),$t$,$t$jsonb_build_object('nv',rp_pixel_private.dungeon_topo(d.corrida) /* dungeon-premier.sql */,$t$]]
     when 'dungeon_teste' then array[
      [$t$jsonb_build_object('nv',(select x.nivel from rp_pixel_private.dungeon_visitas x where x.user_id=me and x.heroi=ch and x.corrida=d.corrida),$t$,$t$jsonb_build_object('nv',rp_pixel_private.dungeon_topo(d.corrida) /* dungeon-premier.sql */,$t$]]
     when 'dungeon_estado' then array[
      [$t$'nv',v.nivel /* saque-e-dungeon.sql */$t$,$t$'nv',case when d.mapa<100 then rp_pixel_private.dungeon_topo(d.corrida) /* dungeon-premier.sql */ else v.nivel end /* saque-e-dungeon.sql */$t$]]
    end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'dungeon-premier: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
