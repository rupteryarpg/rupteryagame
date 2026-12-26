-- Passiva em toda peça Lendária ou Mítica (26/12/2026). Pedido do dono: "todo o set tem que ter a passiva se eu pegar um capacete ele vai ter a passiva la
-- e se eu completar o set a passiva completa, deve ser diminuida um pouco começa nos 5% a mais de dano ou seja o que for a passiva".
-- Congelado: está no ar desde 26/12/2026. A tabela e as funções de hoje saem de set-completo.sql, que roda depois.
--  1. cat_config 'passivas': a tabela de força (chefes e conjuntos juntos); 'passivas_pecas': de qual conjunto é cada peça, lida só ao refazer a ficha.
--  2. A ficha leva pronto o que o golpe precisa (`golpes` e `teto`): passiva_golpe e passiva_uso não consultam mais nenhuma tabela.
--  3. registrar_usos passa a dizer qual tecla foi usada (as passivas do Guerreiro e da Clériga só valem depois de certas habilidades).
-- Roda depois de classes-itens.sql (e de novo se ele rodar de novo), em qualquer ordem com menos-peso.sql e monge-chi.sql. Rodar de novo não muda nada.
-- Nenhuma conta, item ou tabela é alterada. Volta: desfazer-passiva-do-set.sql.
-- Desligar só as passivas: update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{rank}','9') where chave='passivas';
begin;
insert into rp_pixel_private.cat_config(chave,valor) values
('passivas','{"versao":2,"rank":4,"teto":30,"grupos":{"gryphon":{"tipo":"cheia","v":[5,8,11,15],"vida":75,"media":0.35},"rider":{"tipo":"fraca","v":[5,8,11,15],"vida":35,"media":0.35},"minotaur":{"tipo":"mesmo","v":[5,8,11,15],"pilhas":5,"dura":6,"media":0.7},"medusa":{"tipo":"racha","v":[5,8,11,15],"dura":4,"volta":8,"media":0.5},"dragon":{"tipo":"brasa","v":[5,8,11,15],"pilhas":3,"dura":6,"media":0.67},"demon":{"tipo":"cura","v":[2,3,4,5],"media":0.9},"rex":{"tipo":"sangra","v":[5,8,11,15],"media":0.6},"glad":{"tipo":"brasa","teclas":["e","r"],"v":[5,7,10,12,15,17,20,22,25],"pilhas":1,"dura":5,"media":0.7},"viking":{"tipo":"fraca","v":[5,7,10,12,15,17,20,22,25],"vida":60,"media":0.6},"dwarf":{"tipo":"brasa","v":[5,8,11,14,17,20,22,25],"pilhas":3,"dura":6,"media":0.67},"monk":{"tipo":"racha","v":[5,7,10,12,15,17,20,22,25],"dura":5,"volta":8,"media":0.62},"arch":{"tipo":"cheia","v":[5,7,10,12,15,17,20,22,25],"vida":50,"media":0.55},"mage":{"tipo":"brasa","v":[5,7,10,12,15,17,20,22,25],"pilhas":1,"dura":4,"media":0.75},"pyro":{"tipo":"mesmo","v":[5,7,10,12,15,17,20,22,25],"pilhas":5,"dura":6,"media":0.7},"clerig":{"tipo":"brasa","teclas":["e","r","f"],"v":[5,7,10,12,15,17,20,22,25],"pilhas":1,"dura":6,"media":0.7},"kharveth":{"tipo":"brasa","v":[5,7,10,12,15],"pilhas":1,"dura":3,"media":0.6},"vorgath":{"tipo":"fraca","v":[5,7,10,12,15],"vida":35,"media":0.35},"morvane":{"tipo":"cheia","v":[5,7,10,12,15],"vida":75,"media":0.35}}}'),
('passivas_pecas',(select jsonb_object_agg(i.id,x.k) from (values
 ('glad','^(arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(guarda-real-de-eldravya|campeao-de-eldravya)$'),
 ('viking','^(arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(jarl-de-skaldheim|trovao-de-skaldheim)$'),
 ('dwarf','^(arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(mestre-ferreiro-de-thrundar|forja-viva-de-thrundar)$'),
 ('monk','^(arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(mestre-de-ryukuzan|dragao-de-ryukuzan)$'),
 ('arch','^(arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(luar-de-sylvaren|crepusculo-de-sylvaren)$'),
 ('mage','^(arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(magistrado-de-arka|arquimago-de-arka)$'),
 ('pyro','^(arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(incendiario-de-arka|senhor-das-cinzas)$'),
 ('clerig','^(arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(sacerdotisa-de-kadesh-ael|anjo-hazael)$'),
 ('kharveth','^(elmo-da-caldeira|couraca-da-caldeira|grevas-da-caldeira|manoplas-da-caldeira|botas-da-caldeira|sol-de-ambar|vigia-da-caldeira|peitoral-de-jade|aljava-de-azgarath|tomo-de-azgarath|bastao-de-azgarath|baculo-da-aurora|anel-da-bigorna|selo-das-brasas|pingente-do-coracao|gorjal-da-caldeira|relicario-da-chama|contas-da-forja)$'),
 ('vorgath','^(kabuto-do-oni|armadura-do-oni|haidate-do-oni|luvas-do-oni|botas-do-oni|faixa-de-kuro|orbe-do-ladrao-de-almas|anel-do-oni|selo-do-abismo|pingente-do-sangue|gorjal-do-oni|rodela-do-oni|aljava-do-oni|relicario-do-eclipse|contas-do-oni)$'),
 ('morvane','^(capuz-da-lua-velada|manto-da-lua-velada|calcas-da-lua-velada|luvas-da-lua-velada|botas-da-lua-velada|olho-do-ossario|codice-de-morvane|quebra-inverno|anel-da-cripta|selo-dos-esquecidos|pingente-da-vigilia|gorjal-da-cripta|paves-da-cripta|orbe-da-cripta|aljava-da-cripta|relicario-da-vigilia|contas-dos-esquecidos|lua-do-eclipse|lagrima-astral|aljava-das-rupturas|bastao-das-rupturas|lumenar)$')) x(k,nomes) join rp_pixel_private.cat_itens i on i.id=i.base and i.id ~ x.nomes)) on conflict(chave) do update set valor=excluded.valor;
-- De qual passiva é cada peça vestida: a do chefe que a solta (o Eco dele também) ou a do conjunto. Acende com uma peça da raridade `rank` ou melhor.
create or replace function rp_pixel_private.passiva_ficha(f jsonb,c jsonb) returns jsonb language plpgsql stable set search_path to '' as $f$
declare cf jsonb; pe jsonb; r record; v numeric; dano numeric:=0; cura numeric:=0; pas jsonb:='{}'; gol jsonb:='[]'; g jsonb;
begin
  if f is null then return null; end if;
  f:=f-'passivas'-'passiva'-'golpes'-'teto';
  if jsonb_typeof(c->'equipment') is distinct from 'object' or c->'equipment'='{}' then return f; end if;
  select valor into cf from rp_pixel_private.cat_config where chave='passivas';
  select valor into pe from rp_pixel_private.cat_config where chave='passivas_pecas';
  for r in select z.k,count(*)::int n,max(z.raridade) maior from (
      select case when i.fonte ~ '^(w_|eco-|d_)' and cf->'grupos' ? regexp_replace(i.fonte,'^(w_|eco-|d_)','') then regexp_replace(i.fonte,'^(w_|eco-|d_)','') else pe->>i.base end k,i.raridade
      from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value where i.slot is not null) z where z.k is not null group by 1 order by 1 loop
    if r.maior<(cf->>'rank')::int then continue; end if;
    g:=cf->'grupos'->r.k; v:=(g->'v'->>(least(jsonb_array_length(g->'v'),r.n)-1))::numeric; pas:=pas||jsonb_build_object(r.k,v);
    if g->>'tipo'='cura' then cura:=cura+v*(g->>'media')::numeric; else dano:=dano+v*(g->>'media')::numeric; gol:=gol||jsonb_build_array((g-'v'-'media')||jsonb_build_object('k',r.k,'v',v)); end if;
  end loop;
  if pas='{}' then return f; end if;
  return f||jsonb_build_object('passivas',pas,'passiva',round(least((cf->>'teto')::numeric,dano)+cura,2),'teto',cf->'teto','golpes',gol);
end $f$;
-- Quanto o golpe cresce no alvo de agora (1 = nada). `vida`: quanto da vida o alvo tem, de 0 a 100. O que se acumula fica em st->'pas', por passiva.
create or replace function rp_pixel_private.passiva_golpe(inout st jsonb,f jsonb,alvo text,quem text,vida numeric,agora numeric,out mult numeric)
language plpgsql immutable set search_path to '' as $f$
declare s jsonb; j jsonb; g jsonb; k text; v numeric; q numeric:=0; n int; eu text; mudou boolean:=false;
begin
  mult:=1;
  if f->'golpes' is null then return; end if;
  s:=coalesce(st->'pas','{}'); eu:=alvo||'/'||coalesce(quem,'');
  for g in select e.value from jsonb_array_elements(f->'golpes') e loop
    k:=g->>'k'; v:=(g->>'v')::numeric; j:=s->k;
    case g->>'tipo'
    when 'cheia' then if vida>=(g->>'vida')::numeric then q:=q+v; end if;
    when 'fraca' then if vida<=(g->>'vida')::numeric then q:=q+v; end if;
    when 'sangra' then if st->'sangra'->alvo->>0=quem and (st->'sangra'->alvo->>2)::numeric>agora then q:=q+v; end if;
    when 'mesmo' then
      n:=case when j->>0=eu and (j->>2)::numeric>agora then (j->>1)::int else 0 end; q:=q+v*n/(g->>'pilhas')::int;
      if n=0 or agora-(j->>3)::numeric>.3 then s:=s||jsonb_build_object(k,jsonb_build_array(eu,least((g->>'pilhas')::int,n+1),round(agora+(g->>'dura')::numeric,2),round(agora,2))); mudou:=true; end if;
    when 'racha' then
      if j->>0=eu and (j->>1)::numeric>agora then q:=q+v;
      elsif j is null or (j->>2)::numeric<=agora then q:=q+v; s:=s||jsonb_build_object(k,jsonb_build_array(eu,round(agora+(g->>'dura')::numeric,2),round(agora+(g->>'volta')::numeric,2))); mudou:=true; end if;
    when 'brasa' then if (j->>1)::numeric>agora then q:=q+v*(j->>0)::int/(g->>'pilhas')::int; end if;
    else null; end case;
  end loop;
  mult:=1+least((f->>'teto')::numeric,q)/100;
  if mudou then st:=st||jsonb_build_object('pas',s); end if;
end $f$;
-- Habilidade aceita: as passivas de `brasa` que aceitam a tecla sobem (até `pilhas`, por `dura` segundos).
create or replace function rp_pixel_private.passiva_uso(st jsonb,f jsonb,tecla text,agora numeric) returns jsonb language plpgsql immutable set search_path to '' as $f$
declare s jsonb; j jsonb; g jsonb; k text;
begin
  if f->'golpes' is null then return st; end if;
  for g in select e.value from jsonb_array_elements(f->'golpes') e where e.value->>'tipo'='brasa' and (e.value->'teclas' is null or e.value->'teclas' ? tecla) loop
    k:=g->>'k'; s:=coalesce(s,st->'pas','{}'); j:=s->k;
    s:=s||jsonb_build_object(k,jsonb_build_array(least((g->>'pilhas')::int,case when (j->>1)::numeric>agora then (j->>0)::int else 0 end+1),round(agora+(g->>'dura')::numeric,2)));
  end loop;
  return case when s is null then st else st||jsonb_build_object('pas',s) end;
end $f$;
revoke all on function rp_pixel_private.passiva_ficha(jsonb,jsonb),rp_pixel_private.passiva_golpe(jsonb,jsonb,text,text,numeric,numeric),rp_pixel_private.passiva_uso(jsonb,jsonb,text,numeric) from public,anon,authenticated;
do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure); a text:='rp_pixel_private.passiva_uso(st,f,agora)'; b text:='rp_pixel_private.passiva_uso(st,f,k,agora)';
begin
  if position(b in src)=0 then
    if (length(src)-length(replace(src,a,'')))<>length(a) then raise exception 'passiva-do-set: registrar_usos mudou'; end if;
    execute replace(src,a,b);
  end if;
end $migration$;
drop function if exists rp_pixel_private.passiva_uso(jsonb,jsonb,numeric);
-- As fichas em uso são refeitas no próximo pedido de cada jogador. O que estava acumulado na conta antiga (st->'pas') sai em segundos, sozinho.
update rp_pixel_private.combate set ficha_ate=now(),estado=estado-'pas';
commit;
