-- Efeito do conjunto completo e Rúpnica coringa (26/12/2026). Pedidos do dono: "podia também criar passivas diferentes para sets diferentes nao precisava ser
-- só dano [...] o set de mago por exemplo equipando todo o set poderia da mais dano magico regen de mana ou um um escudo"; "os itens rupnicos eles podem ter
-- passivas completa sem depender de set de bonus e ainda aservir para ocmpletar o set de bonus [...] item coringa"; "pode colocar passiva penetração magica".
-- Gerado por servidor/gerar-passivas.cjs a partir de passivas.json: não editar à mão.
--  1. cat_config 'passivas': a tabela inteira, agora com `cheios` (quantas peças cada conjunto de classe pede, quanto vale no Poder e o que muda na conta do
--     servidor), `coringa` e a Rúpnica no máximo com uma peça. 'passivas_pecas' não muda.
--  2. passiva_ficha: diz qual conjunto está inteiro (`cheio`), conta a Rúpnica como mais uma peça do conjunto da classe e soma em `pen` a defesa mágica ignorada.
--  3. passiva_golpe: a passiva do sangramento (só Rúpnica) fica fora do teto da soma.
--  4. registrar_usos: soma a mana por segundo (`fonte`). No mapa PvP não vale, como o resto dos efeitos do conjunto.
-- Vida, escudo e esquiva ficam no jogo de cada um, como os dos pets e das armaduras (a vida contra monstro não passa pelo servidor).
-- Roda depois de passiva-do-set.sql (e de novo se ele rodar de novo). Rodar de novo não muda nada. Nenhuma conta ou item é alterado. Volta: desfazer-set-completo.sql.
-- Desligar todas as passivas: update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{rank}','9') where chave='passivas';
begin;
update rp_pixel_private.cat_config set valor='{"versao":4,"rank":4,"teto":15,"coringa":"d_rex","grupos":{"gryphon":{"tipo":"cheia","v":[5,7,8,10],"vida":75,"media":0.35},"rider":{"tipo":"fraca","v":[5,7,8,10],"vida":35,"media":0.35},"minotaur":{"tipo":"mesmo","v":[5,7,8,10],"pilhas":5,"dura":6,"media":0.7},"medusa":{"tipo":"racha","v":[5,7,8,10],"dura":4,"volta":8,"media":0.5},"dragon":{"tipo":"brasa","v":[5,7,8,10],"pilhas":3,"dura":6,"media":0.67},"demon":{"tipo":"cura","v":[2,3,4,5],"media":0.9},"rex":{"tipo":"sangra","v":[15],"media":0.6,"troca":{"olho-do-rex-rubro":"rexmago","coracao-do-rex-rubro":"rexmago","presa-do-rex-rubro":"rexmago"}},"rexmago":{"tipo":"fura","v":[15],"media":0.6},"glad":{"tipo":"brasa","teclas":["e","r"],"v":[5,6,8,9,10,11,13,14,15],"pilhas":1,"dura":5,"media":0.7,"classe":1},"viking":{"tipo":"fraca","v":[5,6,8,9,10,11,13,14,15],"vida":60,"media":0.6,"classe":1},"dwarf":{"tipo":"brasa","v":[5,6,8,9,11,12,14,15],"pilhas":3,"dura":6,"media":0.67,"classe":1},"monk":{"tipo":"racha","v":[5,6,8,9,10,11,13,14,15],"dura":5,"volta":8,"media":0.62,"classe":1},"arch":{"tipo":"cheia","v":[5,6,8,9,10,11,13,14,15],"vida":50,"media":0.55,"classe":1},"mage":{"tipo":"brasa","v":[5,6,8,9,10,11,13,14,15],"pilhas":1,"dura":4,"media":0.75,"classe":1},"pyro":{"tipo":"mesmo","v":[5,6,8,9,10,11,13,14,15],"pilhas":5,"dura":6,"media":0.7,"classe":1},"clerig":{"tipo":"brasa","teclas":["e","r","f"],"v":[5,6,8,9,10,11,13,14,15],"pilhas":1,"dura":6,"media":0.7,"classe":1},"kharveth":{"tipo":"brasa","v":[5,6,7,9,10],"pilhas":1,"dura":3,"media":0.6},"vorgath":{"tipo":"fraca","v":[5,6,7,9,10],"vida":35,"media":0.35},"morvane":{"tipo":"cheia","v":[5,6,7,9,10],"vida":75,"media":0.35},"cent":{"tipo":"brasa","teclas":["e","r"],"v":[5,6,8,9,10,11,13,14,15],"pilhas":1,"dura":5,"media":0.7,"classe":1},"sam":{"tipo":"brasa","v":[5,6,8,9,11,12,14,15],"pilhas":3,"dura":6,"media":0.67,"classe":1}},"cheios":{"guarda-real-de-eldravya":{"n":9,"media":3},"campeao-de-eldravya":{"n":9,"media":5},"jarl-de-skaldheim":{"n":9,"media":3},"trovao-de-skaldheim":{"n":9,"media":5},"mestre-ferreiro-de-thrundar":{"n":8,"media":3},"forja-viva-de-thrundar":{"n":8,"media":5},"mestre-de-ryukuzan":{"n":9,"media":3},"dragao-de-ryukuzan":{"n":9,"media":5},"luar-de-sylvaren":{"n":9,"media":3},"crepusculo-de-sylvaren":{"n":9,"media":5},"magistrado-de-arka":{"n":9,"media":3,"fonte":0.5},"arquimago-de-arka":{"n":9,"media":5},"incendiario-de-arka":{"n":9,"media":3,"fura":5},"senhor-das-cinzas":{"n":9,"media":5},"sacerdotisa-de-kadesh-ael":{"n":9,"media":3},"anjo-hazael":{"n":9,"media":5},"fenda-glad-85":{"n":9,"media":5},"fenda-cent-85":{"n":9,"media":5},"fenda-arch-85":{"n":9,"media":5},"fenda-viking-85":{"n":9,"media":5},"fenda-sam-85":{"n":8,"media":5},"fenda-dwarf-85":{"n":8,"media":5},"fenda-mage-85":{"n":9,"media":5},"fenda-pyro-85":{"n":9,"media":5},"fenda-clerig-85":{"n":9,"media":5},"fenda-monk-85":{"n":9,"media":5},"fenda-glad-100":{"n":9,"media":5},"fenda-cent-100":{"n":9,"media":5},"fenda-arch-100":{"n":9,"media":5},"fenda-viking-100":{"n":9,"media":5},"fenda-sam-100":{"n":8,"media":5},"fenda-dwarf-100":{"n":8,"media":5},"fenda-mage-100":{"n":9,"media":5},"fenda-pyro-100":{"n":9,"media":5},"fenda-clerig-100":{"n":9,"media":5},"fenda-monk-100":{"n":9,"media":5}}}' where chave='passivas';
-- De qual passiva é cada peça vestida: a do chefe que a solta (o Eco dele também) ou a do conjunto. Acende com uma peça da raridade `rank` ou melhor.
create or replace function rp_pixel_private.passiva_ficha(f jsonb,c jsonb) returns jsonb language plpgsql stable set search_path to '' as $f$
declare cf jsonb; pe jsonb; r record; v numeric; dano numeric:=0; fora numeric:=0; pas jsonb:='{}'; gol jsonb:='[]'; g jsonb; ch text; mais int; pen numeric:=0;
begin
  if f is null then return null; end if;
  f:=f-'passivas'-'passiva'-'golpes'-'teto'-'cheio';
  if jsonb_typeof(c->'equipment') is distinct from 'object' or c->'equipment'='{}' then return f; end if;
  select valor into cf from rp_pixel_private.cat_config where chave='passivas';
  select valor into pe from rp_pixel_private.cat_config where chave='passivas_pecas';
  -- Peça Rúpnica: conta como mais uma do conjunto da classe.
  mais:=(exists(select from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value where i.slot is not null and i.fonte=cf->>'coringa'))::int;
  for r in select z.k,count(*)::int n,max(z.raridade) maior from (
      select case when i.fonte ~ '^(w_|eco-|d_)' and cf->'grupos' ? regexp_replace(i.fonte,'^(w_|eco-|d_)','')
          then coalesce(cf->'grupos'->regexp_replace(i.fonte,'^(w_|eco-|d_)','')->'troca'->>i.base,regexp_replace(i.fonte,'^(w_|eco-|d_)','')) else pe->>i.base end k,i.raridade
      from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value where i.slot is not null) z where z.k is not null group by 1 order by 1 loop
    if r.maior<(cf->>'rank')::int then continue; end if;
    g:=cf->'grupos'->r.k; v:=(g->'v'->>(least(jsonb_array_length(g->'v'),r.n+case when g ? 'classe' then mais else 0 end)-1))::numeric; pas:=pas||jsonb_build_object(r.k,v);
    if g->>'tipo' in('cura','sangra','fura') then fora:=fora+v*(g->>'media')::numeric; else dano:=dano+v*(g->>'media')::numeric; end if;
    if g->>'tipo'='fura' then pen:=pen+v; elsif g->>'tipo'<>'cura' then gol:=gol||jsonb_build_array((g-'v'-'media'-'classe'-'troca')||jsonb_build_object('k',r.k,'v',v)); end if;
  end loop;
  if pas='{}' then return f; end if;
  -- Conjunto inteiro do mesmo nome: `fonte` vira mana por segundo aqui, porque a ficha já sabe a mana máxima.
  select z.k into ch from (select substring(i.base from '^(?:arma|elmo|peito|pernas|botas|luvas|mao|anel|colar)-(.+)$') k,i.base from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value where i.slot is not null) z
    where cf->'cheios' ? z.k group by z.k having count(distinct z.base)+mais>=(cf->'cheios'->z.k->>'n')::int limit 1;
  if ch is not null then g:=cf->'cheios'->ch; fora:=fora+(g->>'media')::numeric; pen:=pen+coalesce((g->>'fura')::numeric,0);
    f:=f||jsonb_build_object('cheio',jsonb_build_object('k',ch)||case when g ? 'fonte' then jsonb_build_object('fonte',round((f->>'mp')::numeric*(g->>'fonte')::numeric/100,3)) else '{}' end); end if;
  if pen>0 then f:=f||jsonb_build_object('pen',coalesce((f->>'pen')::numeric,0)+pen); end if;
  return f||jsonb_build_object('passivas',pas,'passiva',round(least((cf->>'teto')::numeric,dano)+fora,2),'teto',cf->'teto','golpes',gol);
end $f$;
-- Quanto o golpe cresce no alvo de agora (1 = nada). `vida`: quanto da vida o alvo tem, de 0 a 100. O que se acumula fica em st->'pas', por passiva.
create or replace function rp_pixel_private.passiva_golpe(inout st jsonb,f jsonb,alvo text,quem text,vida numeric,agora numeric,out mult numeric)
language plpgsql immutable set search_path to '' as $f$
declare s jsonb; j jsonb; g jsonb; k text; v numeric; q numeric:=0; fora numeric:=0; n int; eu text; mudou boolean:=false;
begin
  mult:=1;
  if f->'golpes' is null then return; end if;
  s:=coalesce(st->'pas','{}'); eu:=alvo||'/'||coalesce(quem,'');
  for g in select e.value from jsonb_array_elements(f->'golpes') e loop
    k:=g->>'k'; v:=(g->>'v')::numeric; j:=s->k;
    case g->>'tipo'
    when 'cheia' then if vida>=(g->>'vida')::numeric then q:=q+v; end if;
    when 'fraca' then if vida<=(g->>'vida')::numeric then q:=q+v; end if;
    when 'sangra' then if st->'sangra'->alvo->>0=quem and (st->'sangra'->alvo->>2)::numeric>agora then fora:=fora+v; end if;
    when 'mesmo' then
      n:=case when j->>0=eu and (j->>2)::numeric>agora then (j->>1)::int else 0 end; q:=q+v*n/(g->>'pilhas')::int;
      if n=0 or agora-(j->>3)::numeric>.3 then s:=s||jsonb_build_object(k,jsonb_build_array(eu,least((g->>'pilhas')::int,n+1),round(agora+(g->>'dura')::numeric,2),round(agora,2))); mudou:=true; end if;
    when 'racha' then
      if j->>0=eu and (j->>1)::numeric>agora then q:=q+v;
      elsif j is null or (j->>2)::numeric<=agora then q:=q+v; s:=s||jsonb_build_object(k,jsonb_build_array(eu,round(agora+(g->>'dura')::numeric,2),round(agora+(g->>'volta')::numeric,2))); mudou:=true; end if;
    when 'brasa' then if (j->>1)::numeric>agora then q:=q+v*(j->>0)::int/(g->>'pilhas')::int; end if;
    else null; end case;
  end loop;
  mult:=1+(least((f->>'teto')::numeric,q)+fora)/100;
  if mudou then st:=st||jsonb_build_object('pas',s); end if;
end $f$;
do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure); a text:=$t$+greatest(0,least(30,passou))*(f->>'regen')::numeric);$t$; b text:=$t$+greatest(0,least(30,passou))*((f->>'regen')::numeric+case when f->'cheio' ? 'fonte' and not coalesce((select pl.hunt_pvp from rp_pixel_private.players pl where pl.user_id=auth.uid()),false) then (f->'cheio'->>'fonte')::numeric else 0 end)); -- set-completo$t$;
begin
  if position('set-completo' in src)=0 then
    if (length(src)-length(replace(src,a,'')))<>length(a) then raise exception 'set-completo: registrar_usos mudou'; end if;
    execute replace(src,a,b);
  end if;
end $migration$;
-- As fichas em uso são refeitas no próximo pedido de cada jogador.
update rp_pixel_private.combate set ficha_ate=now();
commit;
