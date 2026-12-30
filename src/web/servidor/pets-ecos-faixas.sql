-- Depois de saque-camadas. Preserva adoções, itens e chances da Fênix no baú.
do $m$
declare c jsonb; r record; pos int; k text[];
begin
 select valor into strict c from rp_pixel_private.cat_config where chave='pets' for update;
 for r in select * from (values
    ('cerbero', 'hades', 30000, 150000),
    ('cerbero', 'hades2', 24000, 150000),
    ('cerbero', 'estige', 40000, 150000),
    ('leao', 'muralhas', 30000, 150000),
    ('touro', 'w_minotaur', 80, 500),
    ('touro', 'templo', 40000, 150000),
    ('grifo', 'w_gryphon', 80, 500),
    ('grifo', 'coroa', 30000, 150000),
    ('pegaso', 'harpias', 30000, 150000),
    ('pegaso', 'ceu', 40000, 150000),
    ('fenix', 'eco', 250, 1500),
    ('dragao', 'w_dragon', 250, 2000),
    ('dragao', 'hades', 3802190, 5000000),
    ('dragao', 'hades2', 3041752, 5000000),
    ('quimera', 'w_demon', 250, 2000),
    ('quimera', 'coroa', 3802190, 5000000),
    ('trex', 'd_rex', 33.3333, 500)
 ) as metas(id,origem,antes,depois) loop
   select ord-1 into strict pos from jsonb_array_elements(c->'pets'->r.id->'quedas') with ordinality t(v,ord) where v->>0=r.origem;
   k:=array['pets',r.id,'quedas',pos::text,'1'];
   if (c#>>k)::numeric not in (r.antes,r.depois) then raise exception 'Rever origem % de %',r.origem,r.id;end if;
   c:=jsonb_set(c,k,to_jsonb(r.depois),false);
 end loop;
 update rp_pixel_private.cat_config set valor=c where chave='pets' and valor<>c;
end $m$;

-- Intervalos contíguos da mesma raridade, depois da espécie. Sem cruzar origens.
create or replace function rp_pixel_private.pet_faixas(cfg jsonb,origem text,mult numeric)
returns table(item text,faixa int,peso numeric) language sql immutable set search_path to '' as $$
 select 'pet-'||p.key,(p.value->>'rank')::int,
   greatest(0,case when origem='bau' and p.key='fenix' then 1 else mult end)/(d.value->>1)::numeric
 from jsonb_each(cfg->'pets') p cross join lateral jsonb_array_elements(p.value->'quedas') d
 where d.value->>0=origem order by 2 desc,1
$$;
create or replace function rp_pixel_private.pet_escolher(cfg jsonb,origem text,mult numeric,u numeric)
returns text[] language plpgsql immutable set search_path to '' as $$
declare parte record; soma numeric:=0;
begin
 for parte in select * from rp_pixel_private.pet_faixas(cfg,origem,mult) order by faixa desc,item loop
   soma:=soma+parte.peso;
   if u<soma then return array[parte.item];end if;
 end loop;
 return '{}';
end $$;
create or replace function rp_pixel_private.pet_sorteio(onde text,vezes numeric) returns text[] language sql volatile set search_path to '' as $$
 select rp_pixel_private.pet_escolher(s.valor,onde,vezes,random()::numeric) from rp_pixel_private.cat_config s where chave='pets'
$$;
-- Lote multinomial. Depois de sortear uma espécie, só os abates restantes concorrem às outras.
create or replace function rp_pixel_private.pet_lote(cfg jsonb,origem text,mult numeric,n int)
returns table(item_id text,quantos int) language plpgsql volatile set search_path to '' as $$
declare parte record; saldo numeric:=1;
begin
 for parte in select * from rp_pixel_private.pet_faixas(cfg,origem,mult) order by faixa desc,item loop
   exit when n<1 or saldo<=0;
   item_id:=parte.item;quantos:=rp_pixel_private.camadas_lote(n,least(1,parte.peso/saldo));
   n:=n-quantos;saldo:=saldo-parte.peso;
   if quantos>0 then return next;end if;
 end loop;
end $$;
revoke all on function rp_pixel_private.pet_faixas(jsonb,text,numeric),rp_pixel_private.pet_escolher(jsonb,text,numeric,numeric),rp_pixel_private.pet_sorteio(text,numeric),rp_pixel_private.pet_lote(jsonb,text,numeric,int) from public,anon,authenticated;
do $m$
declare src text; fn text; par text[];
begin
 foreach par slice 1 in array array[
 ['jogo_command','if random()<.01+.005*least(1,perigo/60) then','if random()<.025+.0125*least(1,perigo/60) then'],
 ['offline_pagar',$d$union all select 'pet-'||w.key,fator_elite/(d.value->>1)::numeric from jsonb_each(pets->'pets') w cross join lateral jsonb_array_elements(w.value->'quedas') d where d.value->>0=z.chave loop$d$,'loop -- pets via pet_lote'],
 ['offline_pagar','      -- Espólio, materiais e selos',$p$      for r in select * from rp_pixel_private.pet_lote(pets,z.chave,taxa*fator_elite,q) loop
        caiu:=caiu||jsonb_build_object(r.item_id,coalesce((caiu->>r.item_id)::int,0)+r.quantos);
      end loop;
      -- Materiais, selos e espólio$p$]
 ] loop
 select pg_get_functiondef(oid) into strict src from pg_proc where proname=par[1] and pronamespace='rp_pixel_private'::regnamespace;
 if strpos(src,par[3])>0 then continue;end if;
 if cardinality(string_to_array(src,par[2]))<>2 then raise exception 'Rever % em %',par[2],par[1];end if;
 execute replace(src,par[2],par[3]);
 end loop;
end $m$;

-- A cada 2,5 vezes mais encontros, 40% do peso anterior por peça.
-- O grupo de peças é separado do espólio, materiais e pet. Só uma peça por Eco.
create or replace function rp_pixel_private.eco_peca(origem text,fora text[],taxa numeric,u numeric) returns text
language sql stable set search_path to '' as $$
 select x.id from (
  select i.id,i.raridade,sum(i.chance*taxa) over(order by i.raridade desc,i.id) ate
  from rp_pixel_private.cat_itens i where i.fonte=origem and i.eco and i.slot<>all(fora) and i.base=i.id
 ) x where u<x.ate order by x.raridade desc,x.id limit 1
$$;
revoke all on function rp_pixel_private.eco_peca(text,text[],numeric,numeric) from public,anon,authenticated;
do $m$
declare src text; de text:=$a$(t.fonte='eco-'||substr(criatura,3) and t.slot<>all(fora) and t.base=t.id and random()<least(1,t.chance*taxa))$a$;
 para text:=$b$t.id=(select rp_pixel_private.eco_peca('eco-'||substr(criatura,3),fora,taxa,random()::numeric))$b$;
begin
 select pg_get_functiondef(oid) into strict src from pg_proc where proname='premiar' and pronamespace='rp_pixel_private'::regnamespace;
 if strpos(src,para)=0 then
   if cardinality(string_to_array(src,de))<>2 then raise exception 'Rever saque dos Ecos';end if;
   execute replace(src,de,para);
 end if;
 if exists(select from rp_pixel_private.cat_itens where eco and slot is not null and fonte like 'eco-%' and base=id and chance not in (.002,.006,.012,.02,.01,.0008,.0024,.0048,.008,.004)) then raise exception 'Pesos de Eco divergentes';end if;
 update rp_pixel_private.cat_itens set chance=chance*.4 where eco and slot is not null and fonte like 'eco-%' and base=id and chance in (.002,.006,.012,.02,.01);
end $m$;
