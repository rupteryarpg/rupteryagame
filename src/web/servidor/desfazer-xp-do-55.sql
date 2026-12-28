-- Volta de xp-do-55.sql: a curva, a party, a dungeon e os chefes de antes, com a barra de cada herói na mesma porcentagem. Ninguém muda de nível.
-- As funções ficam palavra por palavra como estavam. Rodar de novo não muda nada. Roda antes de qualquer outra volta.
do $migracao$
declare src text; k int; f text; pares text[][];
begin
  if to_regprocedure('rp_pixel_private.curva_xp(int)') is null then return; end if;
  if rp_pixel_private.proximo_nivel(100)<>606500 then perform rp_pixel_private.curva_xp(1); end if;

  f:='rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,int,int,int,boolean,text,int)';src:=pg_get_functiondef(f::regprocedure);
  if position('xp-do-55' in src)>0 then
    pares:=array[
      [$a$  if modo='eco' or modo='sala' and m.chefe then -- xp-do-55: chefe vale pelos bichos do nível do herói
    ganho_xp:=greatest(ganho_xp,coalesce(round(rp_pixel_private.xp_do_feito(case when modo='eco' then 'eco' when nivel_eco is null then 'sala' else 'ruptura' end,lv)*case when bonus then 1.5 else 1 end),0));raw:=greatest(raw,ganho_xp);
  end if;
  ganho_xp:=floor(ganho_xp*(1+coalesce((f->'pet'->>'xp')::numeric,0)/100)+$a$,$b$  ganho_xp:=floor(ganho_xp*(1+coalesce((f->'pet'->>'xp')::numeric,0)/100)+$b$]];
    for k in 1..array_length(pares,1) loop
      if length(src)-length(replace(src,pares[k][1],''))<>length(pares[k][1]) then raise exception 'desfazer xp-do-55: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;

  f:='rp_pixel_private.dungeon_bau(jsonb,text,jsonb,int,int)';src:=pg_get_functiondef(f::regprocedure);
  if position('xp-do-55' in src)>0 then
    pares:=array[
      [$a$'grauBau',grau,'xp',feito,'raw',feito,'ouro',ouro,'niveis',lv-lv0,$a$,$b$'grauBau',grau,'xp',0,'raw',0,'ouro',ouro,'niveis',0,$b$],
      [$a$  -- Terminar a dungeon paga XP a cada um que abre o baú, por inteiro.
  feito:=coalesce(rp_pixel_private.xp_do_feito('dungeon',lv,grau),0);xp:=coalesce((c->>'xp')::bigint,0)+feito;
  while lv<200 and xp>=rp_pixel_private.proximo_nivel(lv) loop xp:=xp-rp_pixel_private.proximo_nivel(lv);lv:=lv+1; end loop;
  if lv>=200 then xp:=least(xp,rp_pixel_private.proximo_nivel(lv)-1); end if;
  c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+ouro),'xp',xp,'level',lv);$a$,$b$  c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+ouro));$b$],
      [$a$  mesa jsonb; o jsonb; teto int; feito int; xp bigint; lv0 int:=(c->>'level')::int; /* xp-do-55 */
begin$a$,$b$  mesa jsonb; o jsonb; teto int;
begin$b$]];
    for k in 1..array_length(pares,1) loop
      if length(src)-length(replace(src,pares[k][1],''))<>length(pares[k][1]) then raise exception 'desfazer xp-do-55: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;

  f:='rp_pixel_private.jogo_command(text,jsonb)';src:=pg_get_functiondef(f::regprocedure);
  if position('xp-do-55' in src)>0 then
    pares:=array[
      [$a$      if (premio->>'niveis')::int>0 then f:=rp_pixel_private.fazer_ficha(me,ch,c);update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st||jsonb_build_object('mp',f->'mp') where user_id=me;res:=res||jsonb_build_object('ficha',f); end if; /* xp-do-55 */
      res:=(res-'pagar')||jsonb_build_object('bau',premio,'rev',conta.rev,$a$,$b$      res:=(res-'pagar')||jsonb_build_object('bau',premio,'rev',conta.rev,$b$]];
    for k in 1..array_length(pares,1) loop
      if length(src)-length(replace(src,pares[k][1],''))<>length(pares[k][1]) then raise exception 'desfazer xp-do-55: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;

  f:='rp_pixel_private.custo_morte(jsonb)';src:=pg_get_functiondef(f::regprocedure);
  if position('xp-do-55' in src)>0 then
    pares:=array[
      [$a$    golpe:=ceil(rp_pixel_private.nivel_base(grau)*coalesce((select (k.valor->'xp'->>'morte')::numeric from rp_pixel_private.cat_config k where k.chave='calibragem'),1) /* xp-do-55 */*case$a$,$b$    golpe:=ceil(rp_pixel_private.proximo_nivel(grau)*case$b$],
      [$a$ LANGUAGE plpgsql
 STABLE$a$,$b$ LANGUAGE plpgsql
 IMMUTABLE$b$]];
    for k in 1..array_length(pares,1) loop
      if length(src)-length(replace(src,pares[k][1],''))<>length(pares[k][1]) then raise exception 'desfazer xp-do-55: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end if;

  -- As duas contas da curva como xp-55-a-100.sql as deixou.
  create or replace function rp_pixel_private.proximo_nivel(nivel int) returns int language sql immutable set search_path to '' as $$
    select case when nivel between 55 and 100 then ((50::bigint*nivel*nivel-150*nivel+200)*(945+4*(nivel-55))+450)/900 when nivel between 101 and 111 then 606500 else 50::bigint*nivel*nivel-150*nivel+200 end::int $$;
  create or replace function rp_pixel_private.casa_xp_total(p_nivel int,p_xp bigint) returns bigint language sql immutable set search_path to '' as $$
    select (50*(n*(n+1)*(2*n+1)/6)-150*(n*(n+1)/2)+200*n+coalesce(p_xp,0)+case when n<55 then 0 else (select sum(rp_pixel_private.proximo_nivel(g)-(50*g*g-150*g+200)) from generate_series(55,least(n,111)::int) g) end)::bigint
    from (select greatest(0,coalesce(p_nivel,1)-1)::bigint n) q $$;
  update rp_pixel_private.cat_config set valor=(valor-'xp')||jsonb_build_object('party',(valor->'party')||'{"xp":[100,100,100]}') where chave='calibragem' and valor ? 'xp';
  drop function if exists rp_pixel_private.xp_do_feito(text,int,int);
  drop function if exists rp_pixel_private.curva_xp(int);
  drop function if exists rp_pixel_private.nivel_base(int);
end $migracao$;
