-- Duas brechas fechadas no servidor.
-- 1. Morte: a perda de XP vale assim que o jogo avisa a morte (sync com morto), e não só ao clicar em Renascer.
--    Fechar o jogo morto, recarregar a página ou trocar de herói não escapa dela. Uma cobrança por morte: a próxima
--    só conta depois de o herói ser visto vivo (Renascer ou entrar de novo), com 10 s de folga para um pacote antigo
--    que chegue depois do Renascer. Renascer só cobra a morte que o servidor ainda não tinha visto (ex.: GvG).
-- 2. Chegada por portal: 5 s sem PvP para quem chega a uma hunt por portal ou estrada (players.imune_ate), a mesma
--    regra que o jogo mostra ("Imune por 5 s"). Acaba antes se ele atacar um jogador, um monstro ou o Eco.
--    A área de 2 SQMs em volta das chegadas (olimpo_safe) continua como estava.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.

alter table rp_pixel_private.players add column if not exists imune_ate timestamptz;

-- Mesma conta que o Renascer fazia: acima do nível 10, perde 10% do XP do nível atual (2% com bênção, que é gasta).
-- Pode descer de nível, nunca abaixo do 10.
create or replace function rp_pixel_private.custo_morte(c jsonb, out heroi jsonb, out detalhe jsonb)
language plpgsql immutable set search_path to '' as $$
declare grau int:=(c->>'level')::int; golpe int; total numeric; bencao boolean:=coalesce((c->>'bencao')::boolean,false);
begin
  heroi:=c; detalhe:='{}';
  if grau>10 then
    golpe:=ceil(rp_pixel_private.proximo_nivel(grau)*case when bencao then .02 else .10 end);
    total:=(c->>'xp')::numeric-golpe;
    while total<0 and grau>10 loop grau:=grau-1;total:=total+rp_pixel_private.proximo_nivel(grau); end loop;
    detalhe:=jsonb_build_object('perdeu',golpe,'bencao',bencao,'nivel',grau);
    heroi:=(c-'bencao')||jsonb_build_object('level',grau,'xp',greatest(0,total)::bigint);
  end if;
end $$;
revoke all on function rp_pixel_private.custo_morte(jsonb) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('custo_morte' in src)=0 then
    antes:=src;src:=replace(src,$a$    if jsonb_typeof(payload->'vida')='number' then st:=st||jsonb_build_object('vida',$a$,$b$    -- Morte avisada pelo jogo (morto): a perda de XP vale na hora. Fechar o jogo morto ou trocar de herói não escapa.
    -- Uma cobrança por morte: a próxima só conta depois de o herói ser visto vivo, com 10 s de folga depois do Renascer.
    if payload->>'morto'='true' then
      if (st->'morte' is null or coalesce((st->>'vivo_em')::numeric,0)>=(st->'morte'->>'em')::numeric) and coalesce((st->>'vivo_em')::numeric,0)<agora-10 then
        select r.heroi,r.detalhe into c,detalhe from rp_pixel_private.custo_morte(c) r;
        st:=st||jsonb_build_object('morte',jsonb_build_object('em',agora,'detalhe',detalhe));
      end if;
    elsif st->'morte' is not null and coalesce((st->>'vivo_em')::numeric,0)<(st->'morte'->>'em')::numeric then
      st:=st||jsonb_build_object('vivo_em',agora);
    end if;
    if jsonb_typeof(payload->'vida')='number' then st:=st||jsonb_build_object('vida',$b$);
    if src=antes then raise exception 'morte-e-portal: trecho da vida mudou'; end if;

    antes:=src;src:=replace(src,$a$    -- Morte custa XP: acima do nível 10, 10% do XP do nível atual (2% com bênção, que é gasta). Pode descer de nível, nunca abaixo do 10.
    grau:=(c->>'level')::int;
    if grau>10 then
      golpe:=ceil(rp_pixel_private.proximo_nivel(grau)*case when coalesce((c->>'bencao')::boolean,false) then .02 else .10 end);
      total:=(c->>'xp')::numeric-golpe;
      while total<0 and grau>10 loop grau:=grau-1;total:=total+rp_pixel_private.proximo_nivel(grau); end loop;
      detalhe:=jsonb_build_object('perdeu',golpe,'bencao',coalesce((c->>'bencao')::boolean,false),'nivel',grau);
      c:=(c-'bencao')||jsonb_build_object('level',grau,'xp',greatest(0,total)::bigint);
      if grau<>(c0->>'level')::int then f:=rp_pixel_private.fazer_ficha(me,ch,c);st:=st||jsonb_build_object('mp',f->'mp'); end if;
    end if;
$a$,$b$    -- Morte custa XP (custo_morte). Em geral já foi cobrada quando o jogo avisou a morte (sync com morto): aqui só
    -- devolve quanto foi. Cobra só a morte que o servidor ainda não tinha visto.
    if st->'morte' is not null and coalesce((st->>'renasceu')::numeric,0)<(st->'morte'->>'em')::numeric then
      detalhe:=st->'morte'->'detalhe';
    else
      select r.heroi,r.detalhe into c,detalhe from rp_pixel_private.custo_morte(c) r;
      st:=st||jsonb_build_object('morte',jsonb_build_object('em',agora,'detalhe',detalhe));
      if (c->>'level')::int<>(c0->>'level')::int then f:=rp_pixel_private.fazer_ficha(me,ch,c);st:=st||jsonb_build_object('mp',f->'mp'); end if;
    end if;
    st:=st||jsonb_build_object('renasceu',agora,'vivo_em',agora);
$b$);
    if src=antes then raise exception 'morte-e-portal: trecho do renascer mudou'; end if;

    antes:=src;src:=replace(src,$a$    select * into a from rp_pixel_private.players where user_id=me;
    area:=floor(a.y/2048);$a$,$b$    select * into a from rp_pixel_private.players where user_id=me;
    -- Atacar um monstro ou o Eco acaba a imunidade de quem chegou por portal, como no jogo.
    if a.imune_ate>t and (acertou or case when jsonb_typeof(x->'eco')='array' then jsonb_array_length(x->'eco') else 0 end>0) then
      update rp_pixel_private.players set imune_ate=null where user_id=me;
    end if;
    area:=floor(a.y/2048);$b$);
    if src=antes then raise exception 'morte-e-portal: trecho da área mudou'; end if;
    execute src;
  end if;

  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('imune_ate' in src)=0 then
    antes:=src;src:=replace(src,$a$flip=coalesce((payload->>'flip')::boolean,false),updated_at=t
     where user_id=me;$a$,$b$flip=coalesce((payload->>'flip')::boolean,false),updated_at=t,
      -- Chegou a uma hunt por portal ou estrada (salto aceito): 5 s sem PvP. Acaba antes se atacar.
      imune_ate=case when (dist>allowed_dist or floor(yy/2048)<>floor(a.y/2048)) and (xx<>a.x or yy<>a.y)
        and yy>=2048 and a.updated_at>t-interval '15 seconds' then t+interval '5 seconds' else imune_ate end
     where user_id=me;$b$);
    if src=antes then raise exception 'morte-e-portal: trecho da posição mudou'; end if;

    antes:=src;src:=replace(src,$a$or rp_pixel_private.olimpo_safe(b.x,b.y) then raise exception 'safe_zone';end if;$a$,$b$or rp_pixel_private.olimpo_safe(b.x,b.y) then raise exception 'safe_zone';end if;
   -- Quem acabou de chegar por portal fica 5 s sem PvP. Atacar acaba com isso (imune_ate=null logo abaixo).
   if b.imune_ate>t then raise exception 'target_immune';end if;$b$);
    if src=antes then raise exception 'morte-e-portal: trecho da zona segura mudou'; end if;

    antes:=src;src:=replace(src,$a$update rp_pixel_private.players set last_hit=t,last_aggressor=$a$,$b$update rp_pixel_private.players set last_hit=t,imune_ate=null,last_aggressor=$b$);
    if src=antes then raise exception 'morte-e-portal: trecho do golpe mudou'; end if;
    execute src;
  end if;
end $migration$;
