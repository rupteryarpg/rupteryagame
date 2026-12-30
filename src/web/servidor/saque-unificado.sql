-- Hunts e DG, 30/12/2026. Aplicar depois de farm-offline, pets-trinta, bau-cores e forja-12.
-- Só altera duas funções e três valores do catálogo. Não recalcula nem remove itens já entregues.
-- Um bloco atômico. Aceita repetição e recusa trechos divergentes.
do $saque$
declare fn text; src text; original text; t text[]; v jsonb; a jsonb; b jsonb;
begin
  foreach fn in array array['premiar','offline_pagar'] loop
    select pg_get_functiondef(p.oid) into strict src from pg_proc p
      join pg_namespace n on n.oid=p.pronamespace where n.nspname='rp_pixel_private' and p.proname=fn;
    original:=src;
    foreach t slice 1 in array array[
      ['premiar',$de$sorte numeric; troca int$de$,$para$sorte numeric; fator_elite numeric; troca int$para$],
      ['premiar',$de$-- Lendário e Mítico: só chefe de sala e Premier da dungeon.$de$,$para$-- saque-unificado.sql: em DG, Lendário e Mítico vêm do baú.$para$],
      ['premiar',$de$case when m.chefe or modo='caca' and area between 21 and 32 and gq=4 then 5$de$,$para$case when m.chefe then 5$para$],
      ['premiar',$de$-- dungeon (andares 21 em diante): saque melhor$de$,$para$-- o bônus de DG aqui vale para XP$para$],
      ['premiar',$de$  taxa:=taxa*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100);$de$,$para$  -- O fator de elite só multiplica a base uma vez, sem acumular o bônus de XP da DG.
  taxa:=(case when bonus then 1.5 else 1 end)*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100);
  select least(1.25,coalesce((s.valor->'elite'->>greatest(0,least(4,coalesce(gq,0))))::numeric,1))
    into strict fator_elite from rp_pixel_private.cat_config s where s.chave='pets';$para$],
      ['premiar',$de$(array[.08,.12,.16,.20,.24])[gq+1]*taxa$de$,$para$.08*fator_elite*taxa$para$],
      ['premiar',$de$sorte:=random()*case when modo='caca' and area between 21 and 32 then .5 else 1 end;$de$,$para$sorte:=random(); -- raridade sem bônus de DG$para$],
      ['premiar',$de$if modo='caca' and not m.chefe and (area<=20 or area>=33) and sorte<.09$de$,$para$if modo='caca' and not m.chefe and sorte<.09$para$],
      ['premiar',$de$where s.chave='saque'),.09) then sorte:=.09;$de$,$para$where s.chave='saque'),.00125) then sorte:=.09;$para$],
      ['premiar',$de$      taxa*(select (s.valor->'elite'->>greatest(0,least(4,coalesce(gq,0))))::numeric from rp_pixel_private.cat_config s where s.chave='pets')) loop$de$,$para$      taxa*fator_elite) loop$para$],
      ['offline_pagar',$de$teto int; fora_ text[]; epico numeric; limite int;$de$,$para$teto int; fora_ text[]; epico numeric; fator_elite numeric; limite int;$para$],
      ['offline_pagar',$de$epico:=least(.09,coalesce((saque->>'epicoHunt')::numeric/100,.09));$de$,$para$epico:=least(.09,coalesce((saque->>'epicoHunt')::numeric/100,.00125));$para$],
      ['offline_pagar',$de$n:=rp_pixel_private.offline_sorte(q,least(1,(array[.08,.12,.16,.20,.24])[g_+1]*taxa));$de$,$para$-- saque-unificado.sql: a mesma curva para peças e pets, por grupo de abates.
      fator_elite:=least(1.25,coalesce((pets->'elite'->>g_)::numeric,1));
      n:=rp_pixel_private.offline_sorte(q,least(1,.08*fator_elite*taxa));$para$],
      ['offline_pagar',$de$(pets->'elite'->>g_)::numeric/(d.value->>1)::numeric$de$,$para$fator_elite/(d.value->>1)::numeric$para$]
    ] loop
      if fn<>t[1] then continue; end if;
      if position(t[2] in src)>0 then
        if position(t[2] in substring(src from position(t[2] in src)+length(t[2])))>0 then
          raise exception 'Trecho duplicado em % (%).',fn,left(t[2],70);
        end if;
        src:=replace(src,t[2],t[3]);
      elsif position(t[3] in src)=0 then
        raise exception 'Rever % antes de continuar (%).',fn,left(t[2],70);
      end if;
    end loop;
    if src<>original then execute src; end if;
  end loop;
  foreach t slice 1 in array array[
    ['saque','epicoHunt','0.4167','0.125'],
    ['pets','elite','[1,2,3,5,10]','[1,1.05,1.10,1.15,1.25]'],
    ['bau','peca','[0,16,30,15,6,3]','[0,16,52.88,1,0.1,0.02]']
  ] loop
    select valor->t[2] into strict v from rp_pixel_private.cat_config where chave=t[1] for update;
    a:=t[3]::jsonb; b:=t[4]::jsonb;
    -- A prévia seguia a tabela de 29/12. Sua reversão deve preservar o valor daquele ambiente.
    if t[1]='saque' and to_regprocedure('montagem.rodar(text,text)') is not null then
      if a='0.4167'::jsonb then a:='4.5'::jsonb; else b:='4.5'::jsonb; end if;
    end if;
    if v=b then continue; end if;
    if v is distinct from a then raise exception 'A configuração %.% foi alterada (%).',t[1],t[2],v; end if;
    update rp_pixel_private.cat_config set valor=jsonb_set(valor,array[t[2]],b) where chave=t[1];
  end loop;
end $saque$;
