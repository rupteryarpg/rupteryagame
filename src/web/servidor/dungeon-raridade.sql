-- Raridade das dungeons (pedido do dono, 26/12/2026): "quando o bau é raro todos os bichos da hunt vc elite vermelho, quando for epico vão ser premier [...]
-- assim quando o cara entrar ele ja sabe que vai ser dificil mas que a recompensa pode ser grande, outra coisa até o boss no bau epico deve ser premier, então
-- aumenta a vida e o dano base dele, [...] só muda se tiver em party no maximo 3 pessoas por party e 30% de dano + 30 de exp e 20% de gold se for em dois ai
-- diminui 10 se for solo fica normal". E, do mesmo dia: "o level mais alto deve ser o level do bicho da dg pra todos. se eu sou level 50 e tem um level 100 os
-- bichos das dgs vão ser entre 80/100".
--  1. dungeons.raridade: 1 Comum, 2 Incomum, 3 Rara, 4 Épica. Vazia em quest e Ruptura Ativa, que usam a mesma tabela. dungeon_sorteio dá a raridade de uma
--     entrada, sempre a mesma para todos, pelas chances de cat_config 'dungeons' → raridades (em %, somam 100). Quem escreve na linha é um gatilho, a cada
--     corrida nova; o menu Dev troca pela que a pessoa escolheu. O navegador recebe `rar` na entrada e lá dentro (dungeon_visita);
--  2. elite_grade: os quatro andares no grau da raridade (Branco, Azul, Vermelho, Premier), e o chefe do fundo sempre em 4. XP, ouro e Poeira seguem o grau. A
--     chance de peça e o selo de cada andar ficam os de antes (dungeon_queda), e Lendário e Mítico continuam só do chefe e do baú;
--  3. dungeon_vida: na Épica, o chefe tem mais vida (cat_config → chefeEpico). O golpe mais forte dele é conta do jogo de cada um (dungeon.js);
--  4. o mesmo nível para a party toda (dungeon_topo, cat_config → niveis, em % por andar e o chefe). Quem chega depois e é mais forte sobe os monstros para
--     todos; a vida continua a mesma fração. A XP não encolhe por o bicho do primeiro andar estar 20% abaixo do herói mais alto;
--  5. party: quantas contas entraram (dungeon_pessoas; quem sai não diminui) dá o dano, a XP e o ouro a mais (cat_config → party: a lista é por gente, sozinho
--     primeiro). O dano é conta do jogo de cada um. XP e ouro continuam divididos entre os que estão perto, como em toda party: o a mais entra antes;
--  6. party_command: no máximo 3 por party. Quem já está numa maior não sai.
-- Rode por último, depois de dev-dungeon.sql e de menos-peso.sql, junto com o site novo, e de novo sempre que dungeon.sql, saque-e-dungeon.sql, rupturas.sql,
-- rupturas-mundos.sql, dungeons-tres.sql ou dev-dungeon.sql rodarem. Rodar de novo não muda nada. Nenhuma conta, personagem ou item é alterado.
-- Volta: desfazer-dungeon-raridade.sql.
update rp_pixel_private.cat_config set valor=(valor-'degraus'-'danoTodos'-'porPessoa')||'{"versao":4,"niveis":[80,87,94,97,100],"raridades":[60,25,12,3],"chefeEpico":{"vida":2,"dano":1.3},"party":{"max":3,"dano":[0,20,30],"xp":[0,20,30],"ouro":[0,13.2,20]}}' where chave='dungeons';

alter table rp_pixel_private.dungeons add column if not exists raridade int check(raridade between 1 and 4);

-- Em plpgsql, como em menos-peso.sql: o banco guarda o plano. A cada golpe elas só rodam dentro da dungeon.
create or replace function rp_pixel_private.dungeon_sorteio(p_mapa int,p_janela bigint) returns int language plpgsql stable set search_path='' as $$
declare c jsonb; r numeric;
begin
  select g.valor->'raridades' into c from rp_pixel_private.cat_config g where g.chave='dungeons';
  r:=((pg_catalog.hashtextextended(p_mapa::text||'/raridade/'||p_janela::text,51807)&2147483647)%10000)/100.0;
  for n in 1..4 loop r:=r-(c->>(n-1))::numeric; if r<0 then return n; end if; end loop;
  return 1;
end $$;

create or replace function rp_pixel_private.dungeon_raridade_nova() returns trigger language plpgsql set search_path='' as $$
begin
  -- Só o mapa decide: o andar que já serviu a uma ruptura ainda traz o `evento` dela aqui, e quem o limpa (ruptura_vaga) roda depois deste gatilho.
  new.raridade:=case when new.mapa<100 then rp_pixel_private.dungeon_sorteio(new.mapa,new.janela) end;
  return new;
end $$;
drop trigger if exists dungeon_raridade on rp_pixel_private.dungeons;
create trigger dungeon_raridade before insert or update of corrida on rp_pixel_private.dungeons for each row execute function rp_pixel_private.dungeon_raridade_nova();
update rp_pixel_private.dungeons d set raridade=rp_pixel_private.dungeon_sorteio(d.mapa,d.janela) where d.raridade is null and d.mapa<100 and d.evento is null;

create or replace function rp_pixel_private.dungeon_topo(p_corrida uuid) returns int language plpgsql stable set search_path='' as $$
begin return (select max(w.nivel) from rp_pixel_private.dungeon_visitas w where w.corrida=p_corrida); end
$$;

create or replace function rp_pixel_private.dungeon_pessoas(p_corrida uuid) returns int language plpgsql stable set search_path='' as $$
begin return (select greatest(1,count(distinct w.user_id))::int from rp_pixel_private.dungeon_visitas w where w.corrida=p_corrida); end
$$;

-- Por quanto a vida deste monstro é multiplicada: só o chefe da Épica passa de 1.
create or replace function rp_pixel_private.dungeon_vida(p_i int) returns numeric language plpgsql stable set search_path='' as $$
begin return coalesce((select (c.valor->'chefeEpico'->>'vida')::numeric from rp_pixel_private.dungeons d join rp_pixel_private.cat_config c on c.chave='dungeons'
    where p_i between 20000 and 21199 and p_i%100=75 and d.vaga=(p_i-20000)/100 and d.raridade=4),1); end
$$;

-- Nível de um monstro da dungeon para este herói, pela vaga dele: na dungeon, o mesmo para todos; na Ruptura Ativa, o do herói. Nulo fora das duas.
create or replace function rp_pixel_private.dungeon_nivel(me uuid,ch text,p_i int) returns int language sql stable set search_path='' as $$
  select case when d.evento is null then round(rp_pixel_private.dungeon_topo(d.corrida)*(c.valor->'niveis'->>case when p_i%100=75 then 4 else (p_i%100)/25 end)::int/100.0)::int
      else w.nivel end -- rupturas.sql: no nível do herói
    from rp_pixel_private.dungeons d join rp_pixel_private.dungeon_visitas w on w.corrida=d.corrida and w.user_id=me and w.heroi=ch
      join rp_pixel_private.cat_config c on c.chave='dungeons'
    where p_i between 20000 and 21199 and d.vaga=(p_i-20000)/100 and (d.mapa<100 or d.evento is not null)
$$;

-- O que muda no prêmio de um monstro da dungeon. `queda`: o grau que vale para a chance de peça e o selo, o que cada andar tinha antes (Branco, Azul, Vermelho
-- e, no fundo, o chefe). `xpparty` e `ouroparty`: por quanto a XP e o ouro são multiplicados. Vazio fora da dungeon.
create or replace function rp_pixel_private.dungeon_queda(p_i int,p_grau int) returns jsonb language plpgsql stable set search_path='' as $$
declare b jsonb; n int;
begin
  if p_grau=0 or p_i not between 20000 and 21199 then return '{}'; end if;
  select c.valor->'party',least((c.valor->'party'->>'max')::int,rp_pixel_private.dungeon_pessoas(d.corrida))-1 into b,n
    from rp_pixel_private.dungeons d join rp_pixel_private.cat_config c on c.chave='dungeons' where d.vaga=(p_i-20000)/100;
  return jsonb_build_object('queda',case when p_i%100=75 then 4 else least(3,1+(p_i%100)/25) end,
    'xpparty',1+(b->'xp'->>n)::numeric/100,'ouroparty',1+(b->'ouro'->>n)::numeric/100);
end $$;
revoke all on function rp_pixel_private.dungeon_sorteio(int,bigint),rp_pixel_private.dungeon_raridade_nova(),rp_pixel_private.dungeon_topo(uuid),rp_pixel_private.dungeon_pessoas(uuid),rp_pixel_private.dungeon_vida(int),rp_pixel_private.dungeon_nivel(uuid,text,int),rp_pixel_private.dungeon_queda(int,int) from public,anon,authenticated;

-- Ligações com o que já existe. Cada troca confere que o trecho aparece uma vez só. `dungeon-raridade` no texto da função diz que ela já foi trocada.
do $migration$
declare src text; nome text; troca text[][]; k int; f regprocedure;
begin
  foreach nome in array array['elite_grade','premiar','jogo_command','dungeon_command','dungeon_teste','dungeon_estado','dungeon_visita','party_command'] loop
    select p.oid::regprocedure into strict f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    src:=pg_get_functiondef(f);
    if position('dungeon-raridade' in src)>0 then continue; end if;
    troca:=case nome
     when 'elite_grade' then array[
      [$t$ when spawn_id%100=75 then 4 else least(3,1+(spawn_id%100)/25) end; end if;$t$,$t$ when spawn_id%100=75 then 4 else coalesce((select d.raridade from rp_pixel_private.dungeons d where d.vaga=(spawn_id-20000)/100),1) end; end if; -- dungeon-raridade.sql$t$]]
     when 'premiar' then array[
      [$t$troca int:=0; joia text;$t$,$t$troca int:=0; gq int:=coalesce((f->>'queda')::int,grau); /* dungeon-raridade.sql: o grau que vale para peça e selo */ joia text;$t$],
      [$t$modo='caca' and area>=21 and grau=4 then 5$t$,$t$modo='caca' and area>=21 and gq=4 then 5$t$],
      [$t$'selo-arcano'])[least(grau,4)]$t$,$t$'selo-arcano'])[least(gq,4)]$t$],
      [$t$(array[.08,.12,.16,.20,.24])[grau+1]$t$,$t$(array[.08,.12,.16,.20,.24])[gq+1]$t$],
      [$t$least(4,coalesce(grau,0))$t$,$t$least(4,coalesce(gq,0))$t$],
      [$t$floor(ganho_ouro::numeric/partes)$t$,$t$floor(ganho_ouro::numeric*coalesce((f->>'ouroparty')::numeric,1)/partes)$t$],
      [$t$round(base_xp*z.xp*taxa)$t$,$t$round(base_xp*z.xp*taxa*coalesce((f->>'xpparty')::numeric,1))$t$],
      [$t$round(ganho_xp*rp_pixel_private.xp_por_nivel(lv,greatest(1,m.nivel)))$t$,$t$round(ganho_xp*greatest(case when f ? 'queda' then 1 else 0 end,rp_pixel_private.xp_por_nivel(lv,greatest(1,m.nivel))))$t$]]
     when 'jogo_command' then array[
      [$t$if rup then total:=round(total*mob.cooldown/100); end if;$t$,$t$if rup then total:=round(total*mob.cooldown/100); elsif mob.i between 20000 and 21199 and mob.i%100=75 then total:=round(total*rp_pixel_private.dungeon_vida(mob.i)); /* dungeon-raridade.sql */ end if;$t$],
      [$t$rp_pixel_private.premiar(c,st,ch,f,mob.kind,mob.hy/64,grau,$t$,$t$rp_pixel_private.premiar(c,st,ch,f||rp_pixel_private.dungeon_queda(mob.i,grau) /* dungeon-raridade.sql */,mob.kind,mob.hy/64,grau,$t$]]
     when 'dungeon_command' then array[
      [$t$jsonb_build_object('nv',(select w.nivel from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.corrida=d.corrida),$t$,$t$jsonb_build_object('nv',rp_pixel_private.dungeon_topo(d.corrida) /* dungeon-raridade.sql */,'np',rp_pixel_private.dungeon_pessoas(d.corrida),$t$]]
     when 'dungeon_teste' then array[
      [$t$    perform rp_pixel_private.dungeon_povoar(n,m,t);$t$,$t$    if payload ? 'raridade' then update rp_pixel_private.dungeons z set raridade=(payload->>'raridade')::int where z.vaga=n; end if; -- dungeon-raridade.sql
    perform rp_pixel_private.dungeon_povoar(n,m,t);$t$],
      [$t$jsonb_build_object('nv',(select x.nivel from rp_pixel_private.dungeon_visitas x where x.user_id=me and x.heroi=ch and x.corrida=d.corrida),$t$,$t$jsonb_build_object('nv',rp_pixel_private.dungeon_topo(d.corrida),'np',rp_pixel_private.dungeon_pessoas(d.corrida),$t$]]
     when 'dungeon_estado' then array[
      [$t$'nv',v.nivel /* saque-e-dungeon.sql */$t$,$t$'nv',case when d.mapa<100 then rp_pixel_private.dungeon_topo(d.corrida) /* dungeon-raridade.sql */ else v.nivel end,'np',case when d.mapa<100 then rp_pixel_private.dungeon_pessoas(d.corrida) else 1 end /* saque-e-dungeon.sql */$t$],
      [$t$'j',e.janela,'f',e.faixa,$t$,$t$'j',e.janela,'rar',rp_pixel_private.dungeon_sorteio(area,e.janela),'f',e.faixa,$t$]]
     when 'dungeon_visita' then array[
      [$t$where d.vaga=p_vaga and d.janela<0 and d.mapa<100),'{}')$t$,$t$where d.vaga=p_vaga and d.janela<0 and d.mapa<100),'{}')
    ||coalesce((select jsonb_build_object('rar',d.raridade) from rp_pixel_private.dungeons d where d.vaga=p_vaga and d.raridade is not null),'{}') /* dungeon-raridade.sql */$t$]]
     when 'party_command' then array[
      [$t$where m.party_id=party)>=5 then$t$,$t$where m.party_id=party)>=3 /* dungeon-raridade.sql */ then$t$],
      [$t$where m.party_id=invitation.party_id)>=5 then$t$,$t$where m.party_id=invitation.party_id)>=3 then$t$]]
    end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'dungeon-raridade: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
