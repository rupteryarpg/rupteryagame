-- Aplicar após saque-unificado e pets-hunt-cinco. Só equipamento geral.
-- A parcela rara é o saldo depois de comum, incomum e epicoHunt (percentual do catálogo).
create or replace function rp_pixel_private.camadas_config() returns jsonb language sql immutable set search_path to '' as $$
 select '{"base":0.08,"comum":0.40,"incomum":0.32,"tetoElite":1.25}'::jsonb
$$;
create or replace function rp_pixel_private.camadas_pesos(epico numeric) returns numeric[]
language plpgsql immutable set search_path to '' as $$
declare cfg jsonb:=rp_pixel_private.camadas_config(); c numeric:=(cfg->>'comum')::numeric; i numeric:=(cfg->>'incomum')::numeric;
begin
 if epico is null or epico<0 or c<0 or i<0 or c+i+epico>1 then raise exception 'Pesos inválidos para equipamento';end if;
 return array[c,i,1-c-i-epico,epico];
end $$;
create or replace function rp_pixel_private.camadas_chance(elite numeric,modificador numeric) returns numeric
language sql immutable set search_path to '' as $$
 select greatest(0,least(1,(cfg->>'base')::numeric*least(elite,(cfg->>'tetoElite')::numeric)*modificador)) from rp_pixel_private.camadas_config() cfg
$$;
create or replace function rp_pixel_private.camadas_raridade(u numeric,pesos numeric[]) returns int
language sql immutable set search_path to '' as $$
 select case when u<pesos[4] then 3 when u<pesos[4]+pesos[3] then 2 when u<1-pesos[1] then 1 else 0 end
$$;
-- Binomial exata por intervalos geométricos. Uma tentativa isolada mantém a chance p.
-- Só equipamento usa essa função. As demais recompensas continuam com offline_sorte.
create or replace function rp_pixel_private.camadas_lote(n int,p numeric) returns int
language plpgsql volatile set search_path to '' as $$
declare k int:=0; pos float8:=0; salto float8;
begin
 if n<=0 or p<=0 then return 0;elsif p>=1 then return n;end if;
 if p>.5 then return n-rp_pixel_private.camadas_lote(n,1-p);end if;
 salto:=ln((1-p)::float8);
 loop
  pos:=pos+1+floor(ln(1-random())/salto);
  exit when pos>n;
  k:=k+1;
 end loop;
 return k;
end $$;
revoke all on function rp_pixel_private.camadas_config(),rp_pixel_private.camadas_pesos(numeric),
 rp_pixel_private.camadas_chance(numeric,numeric),rp_pixel_private.camadas_raridade(numeric,numeric[]),
 rp_pixel_private.camadas_lote(int,numeric) from public,anon,authenticated;

do $mig$
declare fn text; src text; par text[]; a int; b int;
begin
 foreach fn in array array['premiar','offline_pagar'] loop
  select pg_get_functiondef(oid) into strict src from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname=fn;
  if strpos(src,'/* saque-camadas */')>0 then continue;end if;
  if fn='premiar' then
   a:=strpos(src,'      -- Primeiro a raridade (Comum 50%');
   b:=strpos(src,'      select t.id into achado from rp_pixel_private.cat_itens t');
   if a=0 or b<=a or b-a>1400 or strpos(substr(src,a,b-a),'epicoHunt')=0 then raise exception 'Rever raridade em premiar';end if;
   src:=left(src,a-1)||$novo$      sorte:=random(); /* saque-camadas */
      if modo='caca' and not m.chefe then
        teto:=least(teto,rp_pixel_private.camadas_raridade(sorte,rp_pixel_private.camadas_pesos(
          (select (s.valor->>'epicoHunt')::numeric/100 from rp_pixel_private.cat_config s where s.chave='saque'))));
      else
        teto:=least(teto,case when sorte<.005 then 5 when sorte<.03 then 4 when sorte<.09 then 3 when sorte<.22 then 2 when sorte<.5 then 1 else 0 end);
      end if;
$novo$||substr(src,b);
  end if;
  foreach par slice 1 in array array[
   ['premiar','else least(1,.08*fator_elite*taxa) end','else rp_pixel_private.camadas_chance(fator_elite,taxa) end'],
   ['premiar','t.raridade<=least(teto,case when sorte<.005 then 5 when sorte<.03 then 4 when sorte<.09 then 3 when sorte<.22 then 2 when sorte<.5 then 1 else 0 end)','t.raridade<=teto'],
   ['offline_pagar',$x$epico:=least(.09,coalesce((saque->>'epicoHunt')::numeric/100,.00125));$x$,$x$epico:=(saque->>'epicoHunt')::numeric/100;$x$],
   ['offline_pagar','massa:=array[.5,.28,.22-epico,epico-least(epico,.03),least(epico,.03)-least(epico,.005),least(epico,.005)]; -- de Comum a Mítico; o teto da hunt vem depois','massa:=rp_pixel_private.camadas_pesos(epico); /* saque-camadas */'],
   ['offline_pagar','rp_pixel_private.offline_sorte(q,least(1,.08*fator_elite*taxa))','rp_pixel_private.camadas_lote(q,rp_pixel_private.camadas_chance(fator_elite,taxa))'],
   ['offline_pagar','rp_pixel_private.offline_sorte(n,r.parte/greatest(p,1e-9))','rp_pixel_private.camadas_lote(n,r.parte/greatest(p,1e-9))']
  ] loop
   if fn<>par[1] then continue;end if;
   if cardinality(string_to_array(src,par[2]))<>2 then raise exception 'Rever % em %',par[2],fn;end if;
   src:=replace(src,par[2],par[3]);
  end loop;
  execute src;
 end loop;
end $mig$;
