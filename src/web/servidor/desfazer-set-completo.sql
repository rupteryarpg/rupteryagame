-- Volta de set-completo.sql: a tabela e as funções de passiva-do-set.sql, sem o efeito do conjunto inteiro e com a Rúpnica como antes. Gerado por servidor/gerar-passivas.cjs.
begin;
update rp_pixel_private.cat_config set valor='{"versao":2,"rank":4,"teto":30,"grupos":{"gryphon":{"tipo":"cheia","v":[5,8,11,15],"vida":75,"media":0.35},"rider":{"tipo":"fraca","v":[5,8,11,15],"vida":35,"media":0.35},"minotaur":{"tipo":"mesmo","v":[5,8,11,15],"pilhas":5,"dura":6,"media":0.7},"medusa":{"tipo":"racha","v":[5,8,11,15],"dura":4,"volta":8,"media":0.5},"dragon":{"tipo":"brasa","v":[5,8,11,15],"pilhas":3,"dura":6,"media":0.67},"demon":{"tipo":"cura","v":[2,3,4,5],"media":0.9},"rex":{"tipo":"sangra","v":[5,8,11,15],"media":0.6},"glad":{"tipo":"brasa","teclas":["e","r"],"v":[5,7,10,12,15,17,20,22,25],"pilhas":1,"dura":5,"media":0.7},"viking":{"tipo":"fraca","v":[5,7,10,12,15,17,20,22,25],"vida":60,"media":0.6},"dwarf":{"tipo":"brasa","v":[5,8,11,14,17,20,22,25],"pilhas":3,"dura":6,"media":0.67},"monk":{"tipo":"racha","v":[5,7,10,12,15,17,20,22,25],"dura":5,"volta":8,"media":0.62},"arch":{"tipo":"cheia","v":[5,7,10,12,15,17,20,22,25],"vida":50,"media":0.55},"mage":{"tipo":"brasa","v":[5,7,10,12,15,17,20,22,25],"pilhas":1,"dura":4,"media":0.75},"pyro":{"tipo":"mesmo","v":[5,7,10,12,15,17,20,22,25],"pilhas":5,"dura":6,"media":0.7},"clerig":{"tipo":"brasa","teclas":["e","r","f"],"v":[5,7,10,12,15,17,20,22,25],"pilhas":1,"dura":6,"media":0.7},"kharveth":{"tipo":"brasa","v":[5,7,10,12,15],"pilhas":1,"dura":3,"media":0.6},"vorgath":{"tipo":"fraca","v":[5,7,10,12,15],"vida":35,"media":0.35},"morvane":{"tipo":"cheia","v":[5,7,10,12,15],"vida":75,"media":0.35}}}' where chave='passivas';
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
do $migration$ begin execute replace(pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure),$t$+greatest(0,least(30,passou))*((f->>'regen')::numeric+case when f->'cheio' ? 'fonte' and not coalesce((select pl.hunt_pvp from rp_pixel_private.players pl where pl.user_id=auth.uid()),false) then (f->'cheio'->>'fonte')::numeric else 0 end)); -- set-completo$t$,$t$+greatest(0,least(30,passou))*(f->>'regen')::numeric);$t$); end $migration$;
update rp_pixel_private.combate set ficha_ate=now();
commit;
