-- Hunts calibradas para party e para a diferença de nível (27/12/2026).
-- Pedidos do dono: "devemos começar a calibrar as hunts para pt's , hunt ocm pts devem ficar mais fortes [...] calibrar urgente essas hunt para pt x2 x3
-- dando mais força ou vida"; "eu quero que monstros de level maior seja mais duro quanto pessoas de level mais baixo quanto menos leevel de diferença melhor."
--  1. Party: na hunt, o monstro tem mais vida e bate mais forte conforme quantos da party caçam juntos (sozinho, dupla, trio). A vida está aqui; o dano
--     do monstro é da tela de cada um (calibragem.js), com o mesmo número. Cada um recebe a XP e o ouro por inteiro, em vez de dividir. As chances de
--     queda não mudam.
--  2. Caça junto quem está na mesma cópia, no mesmo andar, vivo, perto (o mesmo retângulo que já dava direito à parte) e atacou ou usou habilidade nos
--     últimos segundos (party.luta). Uma lista só decide as duas coisas: quem endurece o monstro e quem recebe. Por isso ninguém ganha parado, nem fica
--     longe para o monstro não subir.
--  3. Nível: o golpe do herói tira menos vida de monstro muito acima dele, também sozinho. Até a folga nada muda; depois cai pela curva.
--  4. Poção de vida: cura aos poucos ("poção de cura deve curar por tempo nao imediatamente mais por tempo por 15 segundos todas, deve aumentar um pouco a
--     cura"). Aqui ficam só os números, na parte pocao; quem cura é a tela de cada um (pocao-vida.js), como já era: a vida do herói contra monstro é contada
--     lá, e o servidor tira a poção da mochila. Vale em todo lugar do jogo.
-- 1 a 3: só nas hunts (mapa normal e mapa PvP). Dungeon, Ruptura, quest, sala de chefe e Eco já acertam o nível ou a gente de outro jeito e ficam como estavam.
-- Os números ficam em cat_config, chave 'calibragem' (explicados em calibragem.json). Rodar de novo não apaga os que já estiverem lá. Quem já está no jogo
-- vê o número novo na tela quando entrar de novo; o servidor usa na hora. Desligar só uma parte: "ligado": false em party, em nivel ou em pocao.
-- Roda depois de caderno.sql. Se um trecho não bater, nada é aplicado. Volta: desfazer-hunts-party.sql.
begin;
insert into rp_pixel_private.cat_config(chave,valor) values('calibragem','{"party":{"ligado":true,"vida":[100,180,250],"dano":[100,125,140],"xp":[100,100,100],"ouro":[100,100,100],"luta":20},"nivel":{"ligado":true,"folga":5,"folgaPct":10,"curva":[[0,100],[5,85],[10,65],[15,50],[20,40],[30,25],[45,15]],"folgaAbaixo":10,"abaixo":[[0,100],[15,80],[40,50],[80,30],[130,20]]},"imunidade":100,"pocao":{"ligado":true,"segundos":15,"ganho":[300,130,130]}}')
 on conflict(chave) do update set valor=excluded.valor||rp_pixel_private.cat_config.valor; -- o que já foi calibrado fica; só entra a parte que faltava
-- Quanto vale o golpe do herói num monstro acima dele. 1 = inteiro.
create or replace function rp_pixel_private.nivel_golpe(cal jsonb,heroi int,monstro int) returns numeric language plpgsql immutable set search_path='' as $$
declare v jsonb:=cal->'nivel'; x numeric; a jsonb; b jsonb;
begin
  if v is null or not coalesce((v->>'ligado')::boolean,false) then return 1; end if;
  x:=monstro-heroi-greatest((v->>'folga')::numeric,floor(heroi*(v->>'folgaPct')::numeric/100));
  if x<=0 then return 1; end if;
  for b in select e.value from jsonb_array_elements(v->'curva') e loop
    if a is not null and x<=(b->>0)::numeric then return ((a->>1)::numeric+((b->>1)::numeric-(a->>1)::numeric)*(x-(a->>0)::numeric)/((b->>0)::numeric-(a->>0)::numeric))/100; end if;
    a:=b;
  end loop;
  return (a->>1)::numeric/100;
end $$;
-- Os outros da party que caçam com este herói agora. O retângulo é o mesmo de jogo_command na morte do monstro.
create or replace function rp_pixel_private.caca_junto(a rp_pixel_private.players,cal jsonb,t timestamptz) returns uuid[] language plpgsql stable set search_path='' as $$
begin
  if cal is null or not cal ? 'party' then return null; end if;
  return (select array_agg(pl.user_id order by pl.user_id) from rp_pixel_private.party_members m1 join rp_pixel_private.party_members m2 on m2.party_id=m1.party_id and m2.user_id<>a.user_id
      join rp_pixel_private.players pl on pl.user_id=m2.user_id join rp_pixel_private.combate cb on cb.user_id=pl.user_id and cb.heroi=pl.class_id
    where m1.user_id=a.user_id and pl.joined_world and pl.copia=a.copia and floor(pl.y/2048)=floor(a.y/2048) and pl.hp>0 and pl.updated_at>t-interval '5 seconds'
      and abs(pl.x-a.x)<640 and abs(pl.y-a.y)<480
      and coalesce((cb.estado->>'luta')::numeric,0)>extract(epoch from t)-(cal->'party'->>'luta')::numeric
      and (cb.estado->'morte' is null or coalesce((cb.estado->>'vivo_em')::numeric,0)>=(cb.estado->'morte'->>'em')::numeric));
end $$;
-- XP e ouro de cada um pela caçada em party. Vazio fora da hunt.
create or replace function rp_pixel_private.caca_paga(cal jsonb,vaga int,n int) returns jsonb language sql immutable set search_path='' as $$
  select case when vaga<20000 and cal ? 'party' then jsonb_build_object('xpparty',coalesce((cal->'party'->'xp'->>(least(3,n)-1))::numeric,100)/100,'ouroparty',coalesce((cal->'party'->'ouro'->>(least(3,n)-1))::numeric,100)/100) else '{}' end $$;
revoke all on function rp_pixel_private.nivel_golpe(jsonb,int,int),rp_pixel_private.caca_junto(rp_pixel_private.players,jsonb,timestamptz),rp_pixel_private.caca_paga(jsonb,int,int) from public,anon,authenticated;
do $migracao$
declare src text; k int; pares text[][]; f text:='rp_pixel_private.jogo_command(text,jsonb)';
begin
  src:=pg_get_functiondef(f::regprocedure);
  if position('hunts-party' in src)=0 then
    pares:=array[
      [$a$rup boolean; ajudou int:=0; verd numeric;$a$,$b$rup boolean; ajudou int:=0; cal jsonb; junto uuid[]; nj int:=1; vale numeric; /* hunts-party */ verd numeric;$b$],
      [$a$    if payload->>'class_id' is distinct from ch then raise exception 'invalid_class'; end if;
    -- 1. Usos$a$,$b$    if payload->>'class_id' is distinct from ch then raise exception 'invalid_class'; end if;
    -- Quem da party está caçando junto agora: é o que endurece o monstro e quem recebe por ele (hunts-party.sql).
    if a.y>=2048 and a.y<43008 then
      select case when (s.valor->'party'->>'ligado')::boolean then s.valor else s.valor-'party' end into cal from rp_pixel_private.cat_config s where s.chave='calibragem';
      junto:=rp_pixel_private.caca_junto(a,cal,t);nj:=least(3,1+coalesce(cardinality(junto),0));
    end if;
    -- 1. Usos$b$],
      [$a$total:=round(total*rp_pixel_private.dungeon_vida(mob.i)); /* dungeon-raridade.sql */ end if;$a$,$b$total:=round(total*rp_pixel_private.dungeon_vida(mob.i)); /* dungeon-raridade.sql */ end if;vale:=1;
        if mob.i<20000 then total:=round(total*coalesce((cal->'party'->'vida'->>(nj-1))::numeric,100)/100);vale:=rp_pixel_private.nivel_golpe(cal,(c->>'level')::int,m.nivel); end if; -- hunts-party.sql$b$],
      [$a$else dano:=aceito*(unidade->>(mob.kind||m.nivel))::numeric*case$a$,$b$else dano:=aceito*vale*(unidade->>(mob.kind||m.nivel))::numeric*case$b$],
      [$a$        verd:=rp_pixel_private.pet_sangra(f,m,aceito);$a$,$b$        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*vale;$b$],
      [$a$and abs(pl.x-a.x)<640 and abs(pl.y-a.y)<480;
          insert into$a$,$b$and abs(pl.x-a.x)<640 and abs(pl.y-a.y)<480;
          if mob.i<20000 and cal ? 'party' then quem:=junto||me; end if; -- hunts-party.sql: recebe quem endureceu o monstro
          insert into$b$],
      [$a$      select p.c,p.st,p.premio into c,st,premio from rp_pixel_private.premiar(c,st,ch,f||rp_pixel_private.dungeon_queda(mob.i,grau) /* dungeon-raridade.sql */,mob.kind,mob.hy/64,grau,(g->>2)::int,$a$,$b$      select p.c,p.st,p.premio into c,st,premio from rp_pixel_private.premiar(c,st,ch,f||rp_pixel_private.dungeon_queda(mob.i,grau) /* dungeon-raridade.sql */||rp_pixel_private.caca_paga(cal,mob.i,(g->>2)::int),mob.kind,mob.hy/64,grau,case when mob.i<20000 and cal ? 'party' then 1 else (g->>2)::int end /* hunts-party */,$b$],
      [$a$premios:=premios||jsonb_build_array(premio||jsonb_build_object('i',mob.i,'g',g->1));
      if mob.hy>=64$a$,$b$premios:=premios||jsonb_build_array(premio||jsonb_build_object('i',mob.i,'g',g->1)||case when mob.i<20000 and cal ? 'party' and (g->>2)::int>1 then jsonb_build_object('juntos',(g->>2)::int) else '{}' end);
      if mob.hy>=64$b$],
      [$a$'rev',conta.rev,'creditos',recebidos)||$a$,$b$'rev',conta.rev,'creditos',recebidos)||case when nj>1 then jsonb_build_object('cal',nj) else '{}' end /* hunts-party */||$b$],
      [$a$return jsonb_build_object('state',conta.data,'rev',conta.rev,'ficha',f,'premios'$a$,$b$return jsonb_build_object('state',conta.data,'calibragem',(select s.valor from rp_pixel_private.cat_config s where s.chave='calibragem') /* hunts-party */,'rev',conta.rev,'ficha',f,'premios'$b$]];
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'hunts-party: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
end $migracao$;
commit;
