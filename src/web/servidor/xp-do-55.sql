-- XP DO 55 EM DIANTE (pedido do dono, 28/12/2026: "a partir do level 55 acho legal já começar a aumentar a quantidade de bichos necessários mortos"; "5 vezes
-- mais"; "procurar pt's pra farmar melhor, dungeons deve dar bsatante exp ao ser finalizada também, fazer bosses tudo deve dar exp").
--  1. Curva: do 55 em diante cada nível pede 5 vezes o que pedia. Do 1 ao 54 nada muda. Ninguém perde nem ganha nível: a XP guardada de quem já passou do 55
--     cresce na mesma medida, e a barra fica na mesma porcentagem. A morte tira a mesma XP de antes ("vamos manter dess jeito atual"): 10% da conta sem as
--     vezes (`morte` 1; 5 cobraria 10% do que o nível pede agora).
--  2. Party na hunt: cada um ganha mais XP do que sozinho (cat_config 'calibragem' → party.xp, em %).
--  3. Dungeon terminada: abrir o baú do chefe paga XP a cada um, por inteiro, conforme a raridade.
--  4. Chefe de sala, chefe de ruptura e Eco: a XP vale tantos bichos comuns DO NÍVEL DO HERÓI, em vez de uns três do nível do chefe.
--  Em 3 e 4 o prêmio nunca passa de `teto` % do que o nível pede: ninguém pula nível com um prêmio, nem quem é levado por alguém mais forte.
-- Números em cat_config 'calibragem' → xp e party.xp, explicados em calibragem.json. Só `vezes` não se troca lá: ele é da curva. Para trocar:
--    select rp_pixel_private.curva_xp(3);   -- 3 vezes; acerta a curva, a barra de todo mundo e o número que o jogo lê
-- Roda por último, e de novo se um script recriar premiar, dungeon_bau, custo_morte ou jogo_command. Rodar de novo não mexe em conta nenhuma nem apaga número calibrado.
-- Se um trecho não bater, nada é aplicado. Volta: desfazer-xp-do-55.sql, antes de qualquer outra volta.
-- A conta do nível sem as vezes: a do Tibia, com 5% a 25% a mais do 55 ao 100 e o custo do 100 parado até o 111 (xp-55-a-100.sql).
create or replace function rp_pixel_private.nivel_base(nivel int) returns bigint language sql immutable set search_path='' as $f$
  select case when nivel between 55 and 100 then ((50::bigint*nivel*nivel-150*nivel+200)*(945+4*(nivel-55))+450)/900 when nivel between 101 and 111 then 606500 else 50::bigint*nivel*nivel-150*nivel+200 end $f$;
create or replace function rp_pixel_private.curva_xp(p_vezes int) returns int language plpgsql set search_path='' as $f$
declare n int; velha int[];
begin
  if p_vezes is null or p_vezes not between 1 and 20 then raise exception 'curva_xp: de 1 a 20 vezes'; end if;
  -- Espera quem está sincronizando terminar: ninguém pode somar XP com a curva velha em cima da barra nova.
  perform pg_advisory_xact_lock(89263452);
  select array_agg(rp_pixel_private.proximo_nivel(g) order by g) into velha from generate_series(1,1000) g;
  execute format($q$create or replace function rp_pixel_private.proximo_nivel(nivel int) returns int language sql immutable set search_path to '' as $$
    select (rp_pixel_private.nivel_base(nivel)*case when nivel>=55 then %s else 1 end)::int $$ $q$,p_vezes);
  -- XP total desde o nível 1 (a soma de proximo_nivel): do 55 ao 111 somando, antes e depois pela conta fechada.
  execute format($q$create or replace function rp_pixel_private.casa_xp_total(p_nivel int,p_xp bigint) returns bigint language sql immutable set search_path to '' as $$
    select (coalesce(p_xp,0)+50*(b*(b+1)*(2*b+1)/6)-150*(b*(b+1)/2)+200*b+case when n<55 then 0 else (select sum(rp_pixel_private.proximo_nivel(g)::bigint) from generate_series(55,least(n,111)::int) g) end
      +case when n<112 then 0 else %s*(50*(n*(n+1)*(2*n+1)/6)-150*(n*(n+1)/2)+200*n-22192600) end)::bigint
    from (select k n,least(k,54) b from (select greatest(0,coalesce(p_nivel,1)-1)::bigint k) z) q $$ $q$,p_vezes);
  -- A barra de cada herói fica no lugar. O descanso da casa não pode ler isto como XP de caçada (casa-do-jogador.sql).
  alter table rp_pixel_private.world_accounts disable trigger casa_descanso;
  update rp_pixel_private.world_accounts w set rev=rev+1,data=jsonb_set(w.data,'{characters}',(select jsonb_object_agg(c.key,case
      when jsonb_typeof(c.value)='object' and (c.value->>'level')::int between 55 and 1000 and (c.value->>'xp')::numeric>0
      then jsonb_set(c.value,'{xp}',to_jsonb(least(rp_pixel_private.proximo_nivel((c.value->>'level')::int)-1,
        ceil((c.value->>'xp')::numeric*rp_pixel_private.proximo_nivel((c.value->>'level')::int)/velha[(c.value->>'level')::int]))::bigint)) else c.value end)
      from jsonb_each(w.data->'characters') c))
    where velha[55]<>rp_pixel_private.proximo_nivel(55) and jsonb_typeof(w.data->'characters')='object'
      and exists(select from jsonb_each(w.data->'characters') e where jsonb_typeof(e.value)='object' and (e.value->>'level')::int>=55 and (e.value->>'xp')::numeric>0);
  get diagnostics n=row_count;
  alter table rp_pixel_private.world_accounts enable trigger casa_descanso;
  update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{xp,vezes}',to_jsonb(p_vezes)) where chave='calibragem' and valor ? 'xp';
  return n;
end $f$;
-- A XP de um feito, em bichos comuns do nível do herói (22 + 11 × nível), com o teto. Nulo quando o banco não tem os números.
create or replace function rp_pixel_private.xp_do_feito(p_que text,p_lv int,p_grau int default 0) returns int language plpgsql stable set search_path='' as $f$
declare v jsonb; q numeric;
begin
  select c.valor->'xp' into v from rp_pixel_private.cat_config c where c.chave='calibragem';
  q:=case jsonb_typeof(v->p_que) when 'array' then (v->p_que->>p_grau)::numeric else (v->>p_que)::numeric end;
  if q is null or q<=0 then return null; end if;
  return floor(least(q*(22+11*p_lv),rp_pixel_private.proximo_nivel(p_lv)*(v->>'teto')::numeric/100));
end $f$;
revoke all on function rp_pixel_private.nivel_base(int),rp_pixel_private.curva_xp(int),rp_pixel_private.xp_do_feito(text,int,int) from public,anon,authenticated;
do $migracao$
declare src text; k int; f text; pares text[][];
begin
  if not exists(select from rp_pixel_private.cat_config where chave='calibragem') then raise exception 'xp-do-55: rode hunts-party.sql antes'; end if;
  if rp_pixel_private.proximo_nivel(100)%606500<>0 then raise exception 'xp-do-55: a curva de XP mudou'; end if;
  -- O que já foi calibrado fica; só entra a parte que faltava. party.xp só troca quando ainda é a de antes.
  update rp_pixel_private.cat_config set valor=valor||jsonb_build_object('xp','{"de":55,"vezes":1,"dungeon":[80,100,130,180],"sala":150,"ruptura":200,"eco":40,"teto":15,"morte":1}'::jsonb||coalesce(valor->'xp','{}')) where chave='calibragem';
  update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{party,xp}','[100,125,150]') where chave='calibragem' and valor->'party'->'xp'='[100,100,100]';
  if rp_pixel_private.proximo_nivel(100)=606500 then raise notice 'xp-do-55: % contas com herói do 55 em diante',rp_pixel_private.curva_xp(5); end if;

  f:='rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,int,int,int,boolean,text,int)';src:=pg_get_functiondef(f::regprocedure);
  if position('xp-do-55' in src)=0 then
    pares:=array[[$a$  ganho_xp:=floor(ganho_xp*(1+coalesce((f->'pet'->>'xp')::numeric,0)/100)+$a$,
      $b$  if modo='eco' or modo='sala' and m.chefe then -- xp-do-55: chefe vale pelos bichos do nível do herói
    ganho_xp:=greatest(ganho_xp,coalesce(round(rp_pixel_private.xp_do_feito(case when modo='eco' then 'eco' when nivel_eco is null then 'sala' else 'ruptura' end,lv)*case when bonus then 1.5 else 1 end),0));raw:=greatest(raw,ganho_xp);
  end if;
  ganho_xp:=floor(ganho_xp*(1+coalesce((f->'pet'->>'xp')::numeric,0)/100)+$b$]];
    for k in 1..array_length(pares,1) loop
      if length(src)-length(replace(src,pares[k][1],''))<>length(pares[k][1]) then raise exception 'xp-do-55: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;

  f:='rp_pixel_private.dungeon_bau(jsonb,text,jsonb,int,int)';src:=pg_get_functiondef(f::regprocedure);
  if position('xp-do-55' in src)=0 then
    pares:=array[
      [$a$  mesa jsonb; o jsonb; teto int;
begin$a$,$b$  mesa jsonb; o jsonb; teto int; feito int; xp bigint; lv0 int:=(c->>'level')::int; /* xp-do-55 */
begin$b$],
      [$a$  c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+ouro));$a$,$b$  -- Terminar a dungeon paga XP a cada um que abre o baú, por inteiro.
  feito:=coalesce(rp_pixel_private.xp_do_feito('dungeon',lv,grau),0);xp:=coalesce((c->>'xp')::bigint,0)+feito;
  while lv<200 and xp>=rp_pixel_private.proximo_nivel(lv) loop xp:=xp-rp_pixel_private.proximo_nivel(lv);lv:=lv+1; end loop;
  if lv>=200 then xp:=least(xp,rp_pixel_private.proximo_nivel(lv)-1); end if;
  c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+ouro),'xp',xp,'level',lv);$b$],
      [$a$'grauBau',grau,'xp',0,'raw',0,'ouro',ouro,'niveis',0,$a$,$b$'grauBau',grau,'xp',feito,'raw',feito,'ouro',ouro,'niveis',lv-lv0,$b$]];
    for k in 1..array_length(pares,1) loop
      if length(src)-length(replace(src,pares[k][1],''))<>length(pares[k][1]) then raise exception 'xp-do-55: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;

  -- Quem sobe de nível abrindo o baú já sai com a ficha e a mana do nível novo.
  f:='rp_pixel_private.jogo_command(text,jsonb)';src:=pg_get_functiondef(f::regprocedure);
  if position('xp-do-55' in src)=0 then
    pares:=array[[$a$      res:=(res-'pagar')||jsonb_build_object('bau',premio,'rev',conta.rev,$a$,
      $b$      if (premio->>'niveis')::int>0 then f:=rp_pixel_private.fazer_ficha(me,ch,c);update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st||jsonb_build_object('mp',f->'mp') where user_id=me;res:=res||jsonb_build_object('ficha',f); end if; /* xp-do-55 */
      res:=(res-'pagar')||jsonb_build_object('bau',premio,'rev',conta.rev,$b$]];
    for k in 1..array_length(pares,1) loop
      if length(src)-length(replace(src,pares[k][1],''))<>length(pares[k][1]) then raise exception 'xp-do-55: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;

  -- Morte: 10% da conta sem as vezes, vezes `morte`.
  f:='rp_pixel_private.custo_morte(jsonb)';src:=pg_get_functiondef(f::regprocedure);
  if position('xp-do-55' in src)=0 then
    pares:=array[
      [$a$ LANGUAGE plpgsql
 IMMUTABLE$a$,$b$ LANGUAGE plpgsql
 STABLE$b$],
      [$a$    golpe:=ceil(rp_pixel_private.proximo_nivel(grau)*case$a$,$b$    golpe:=ceil(rp_pixel_private.nivel_base(grau)*coalesce((select (k.valor->'xp'->>'morte')::numeric from rp_pixel_private.cat_config k where k.chave='calibragem'),1) /* xp-do-55 */*case$b$]];
    for k in 1..array_length(pares,1) loop
      if length(src)-length(replace(src,pares[k][1],''))<>length(pares[k][1]) then raise exception 'xp-do-55: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;
end $migracao$;
