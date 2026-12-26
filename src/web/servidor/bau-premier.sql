-- BAÚ DO PREMIER EM QUATRO RARIDADES (pedidos do dono, 26/12/2026): "esse é o bau do premier com a nova logica de como deve ser. Baú / Chance de aparecer /
-- Item de 0,25%: Comum 60% 0,25%; Incomum 25% 0,50%; Raro 12% 1,00%; Épico 3% 1,50%. devem ser postos drops nesses baus tanto de ouro quanto de itens,
-- obvio que os itens lendarios devem ser o mais raros seguindo a logica que já temos atualmente."; e, depois: "quando o bau é raro todos os bichos da hunt
-- vc elite vermelho, quando for epico vão ser premier [...] assim quando o cara entrar ele ja sabe que vai ser dificil mas que a recompensa pode ser grande".
--  1. a raridade é a da dungeon (`dungeons.raridade`, 1 Comum a 4 Épico, de dungeon-raridade.sql), a mesma para todos que entraram. O que sai é de cada um;
--  2. cada sorteio dá uma coisa, pelas chances de ../bau-premier.json (igual a `cat_config` 'bau'; somam 100): peça de qualquer classe, Rara 30, Épica 15,
--     Lendária 6, Mítica 3 e Incomum 16, ou material da oficina, Aço Estelar 14, selo da raridade do baú 12 e Núcleo de Ruptura 4. Palavras dele: "nao tem que
--     dar uma peça sempre da classe pode ser de qualquer classe [...] pode tirr essas chances ai de raro epico lendario o mitico pode ficar, mas pode descer
--     ai e colocar mais itens para cobrir isso ai o raro para mim tinha que ser 30%";
--  3. cada raridade de baú repete esse sorteio 1, 2, 4 ou 6 vezes (`sorteios`), e o da joia da região (do 35 em diante) e o do pet também. É a tabela dele: o
--     que tinha 0,25% passa a 0,50%, 1% e 1,5%. Como tudo cresce na mesma medida, a ordem Raro, Épico, Lendário, Mítico vale em qualquer baú (somar os mesmos
--     pontos a cada item, como no pacote, daria mais Míticos do que Raros). No mesmo baú, nenhuma peça e nenhuma joia vem repetida;
--  4. o ouro é o de antes vezes `ouro` da raridade (1, 1,5, 2 e 3), porque a luta é mais difícil, e vezes o da party. Poeira Estelar, e o Ferro Ritual de
--     quem está abaixo do 35, continuam os de antes.
-- dungeon_command diz a raridade e o ouro da party em `dungeon`, jogo_command passa isso na ficha (`f`) e dungeon_bau usa. Sem raridade (dungeon-raridade.sql
-- ainda não rodou), o baú é o Comum, igual ao de antes. O prêmio leva `grauBau` (0 a 3) para a tela e para o livro de contas.
-- Para antes de mudar qualquer coisa se dungeon_bau não for a que se conhece. Rode depois de saque-e-dungeon.sql, bolsa-trancada.sql, pets.sql,
-- dev-dungeon.sql e dungeon-raridade.sql. Rodar de novo não muda nada. Nenhuma conta, personagem ou item é alterado. Volta: desfazer-bau-premier.sql. Teste: teste/bau-premier.cjs.
do $migration$
declare src text; nome text; troca text[]; f regprocedure;
begin
  src:=pg_get_functiondef('rp_pixel_private.dungeon_bau(jsonb,text,jsonb,integer,integer)'::regprocedure);
  if position('bau-premier.sql' in src)=0 and md5(src)<>'9897b51881654ad73c4925348aa66efc' then
    raise exception 'dungeon_bau mudou desde 26/12/2026: junte a mudança em bau-premier.sql antes de rodar';
  end if;
  foreach nome in array array['dungeon_command','jogo_command'] loop
    select p.oid::regprocedure into strict f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    src:=pg_get_functiondef(f);
    if position('bau-premier' in src)>0 then continue; end if;
    troca:=case nome
-- [trocas]
     when 'dungeon_command' then array[
      $t$where s.i=premier)),'mapa',d.mapa);$t$,
      $t$where s.i=premier)),'mapa',d.mapa,'dungeon',jsonb_build_object('raridade',to_jsonb(d)->'raridade','ouro',rp_pixel_private.bau_ouro(d.corrida))) /* bau-premier */;$t$]
     else array[
      $t$rp_pixel_private.dungeon_bau(c,ch,f,(res->>'pagar')::int,$t$,
      $t$rp_pixel_private.dungeon_bau(c,ch,f||jsonb_build_object('dungeon',res->'dungeon') /* bau-premier */,(res->>'pagar')::int,$t$]
-- [fim das trocas]
    end;
    if array_length(string_to_array(src,troca[1]),1) is distinct from 2 then raise exception 'bau-premier: trecho de % mudou',nome; end if;
    execute replace(src,troca[1],troca[2]);
  end loop;
end $migration$;

insert into rp_pixel_private.cat_config(chave,valor) values('bau',
 '{"versao":3,"peca":[0,16,30,15,6,3],"outros":[{"item":["aco-estelar"],"quantos":3,"chance":14},{"item":["selo-comum","selo-incomum","selo-raro","selo-arcano"],"quantos":2,"chance":12},{"item":["nucleo-de-ruptura"],"quantos":1,"chance":4}],"graus":[{"nome":"Comum","sorteios":1,"ouro":1},{"nome":"Incomum","sorteios":2,"ouro":1.5},{"nome":"Raro","sorteios":4,"ouro":2},{"nome":"Épico","sorteios":6,"ouro":3}]}')
 on conflict(chave) do update set valor=excluded.valor;

-- Quanto o ouro do baú é multiplicado por quantos entraram nesta dungeon: a mesma conta dos monstros dela (cat_config 'dungeons' → party → ouro, de
-- dungeon-raridade.sql): sozinho 1, em dois 1,132 e em três 1,2.
create or replace function rp_pixel_private.bau_ouro(p_corrida uuid) returns numeric language sql stable set search_path='' as $$
  select 1+coalesce((select (g.valor->'party'->'ouro'->>(least(jsonb_array_length(g.valor->'party'->'ouro'),(select count(distinct w.user_id) from rp_pixel_private.dungeon_visitas w where w.corrida=p_corrida))::int-1))::numeric
    from rp_pixel_private.cat_config g where g.chave='dungeons'),0)/100
$$;

create or replace function rp_pixel_private.dungeon_bau(inout c jsonb,ch text,f jsonb,p_nivel int,p_mapa int,out premio jsonb) language plpgsql set search_path='' as $$
-- bau-premier.sql
declare lv int:=(c->>'level')::int; espaco int:=(f->>'espacos')::int; limite int:=least(lv+3,p_nivel+15); grau int:=least(4,greatest(1,coalesce((f->'dungeon'->>'raridade')::int,1)))-1;
  itens jsonb:='[]'; perdidos jsonb:='[]'; no_depot jsonb:='[]'; ids text[]:='{}'; achado text; q text; r numeric; bau jsonb; vezes int; ouro int; cfg jsonb; regiao text[]; tamanho int;
  mesa jsonb; o jsonb; teto int;
begin
  select s.valor,s.valor->'graus'->grau into strict mesa,bau from rp_pixel_private.cat_config s where s.chave='bau';
  vezes:=(bau->>'sorteios')::int;
  ouro:=round((60+p_nivel*14)*(.85+random()*.3)::numeric*(bau->>'ouro')::numeric*coalesce((f->'dungeon'->>'ouro')::numeric,1));
  for k in 1..vezes loop
    r:=random()*100; teto:=null;
    for x in reverse 5..0 loop
      if r<(mesa->'peca'->>x)::numeric then teto:=x; exit; end if;
      r:=r-(mesa->'peca'->>x)::numeric;
    end loop;
    if teto is null then
      for o in select v from jsonb_array_elements(mesa->'outros') v loop
        if r<(o->>'chance')::numeric then ids:=ids||array_fill(o->'item'->>least(grau,jsonb_array_length(o->'item')-1),array[(o->>'quantos')::int]); exit; end if;
        r:=r-(o->>'chance')::numeric;
      end loop;
      continue;
    end if;
    -- A peça, como em premiar: a mais rara que houver até a raridade sorteada, de preferência a até 30 níveis do limite.
    select t.id into achado from rp_pixel_private.cat_itens t
      where t.kit and t.base=t.id and t.fonte is null and t.slot<>all(array(select jsonb_array_elements_text(s.valor->'fora') from rp_pixel_private.cat_config s where s.chave='saque')) and not t.premium
        and t.nivel<=limite and t.raridade<=teto
      order by t.raridade desc,(t.nivel>=limite-30) desc,t.id=any(ids),random() limit 1;
    if achado is not null and achado<>all(ids) then ids:=ids||achado; end if;
  end loop;
  -- A joia: a cor vem da região do mapa; a Prismática entra nos dois primeiros tamanhos.
  if p_nivel>=35 then
    select valor into cfg from rp_pixel_private.cat_config where chave='joias';
    regiao:=array(select jsonb_array_elements_text(coalesce(cfg->'regioes'->(cfg->'areas'->>(select z.chave from rp_pixel_private.cat_areas z where z.id=p_mapa)),'[]')));
    for k in 1..vezes loop
      r:=random(); tamanho:=case when r<.04 then 3 when r<.25 then 2 else 1 end;
      select 'joia-'||x||'-'||tamanho into achado
        from unnest(regiao||case when tamanho=1 or tamanho=2 and (cfg->>'universalAte')::int>=2 then array(select jsonb_array_elements_text(cfg->'universal')) else '{}' end) x
        order by 'joia-'||x||'-'||tamanho=any(ids),random() limit 1;
      if achado is not null and achado<>all(ids) then ids:=ids||achado; end if;
    end loop;
  else ids:=ids||array['ferro-ritual','ferro-ritual','ferro-ritual']; end if;
  foreach q in array ids loop
    if rp_pixel_private.cheia(c->'bag',q,espaco+3) then
      -- Peça valiosa: bolsa trancada (bolsa-trancada.sql); o resto, sobra_no_depot.
      if rp_pixel_private.sobra(q) then no_depot:=no_depot||to_jsonb(q); else perdidos:=perdidos||to_jsonb(q); end if;
    elsif q like 'joia-%' then c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(q));itens:=itens||to_jsonb(q);
    else c:=rp_pixel_private.guardar(c,q);itens:=itens||to_jsonb(q); end if;
  end loop;
  foreach q in array rp_pixel_private.pet_sorteio('bau',vezes*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100)) loop
    c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(q));itens:=itens||to_jsonb(q);
  end loop;
  c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+ouro));
  premio:=jsonb_build_object('modo','bau','grauBau',grau,'xp',0,'raw',0,'ouro',ouro,'niveis',0,'itens',itens,'perdidos',perdidos,'depot',no_depot,'troca',0,'serie',0,'partes',1);
end $$;
revoke all on function rp_pixel_private.dungeon_bau(jsonb,text,jsonb,int,int),rp_pixel_private.bau_ouro(uuid) from public,anon,authenticated;
