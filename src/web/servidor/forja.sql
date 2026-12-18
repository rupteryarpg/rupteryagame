-- Forja nova: dez graus. Cada grau soma 4% do atributo principal (mínimo +1; +5 em vida e mana).
-- Custo = (10 + 10 × nível) × grau² × (1 + raridade/2). Ferro Ritual: 1 até o +3, 2 até o +6, 3 depois.
-- Do +5 em diante pode falhar (85% no +5, menos 10 por grau até 35% no +10): gasta ouro e ferro, a peça fica como está.
-- Peças já forjadas (+1 a +3) continuam no mesmo grau, com o atributo recalculado. Se os trechos não baterem, nada é aplicado.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('falhou boolean' in src)=0 then
  antes:=src;src:=replace(src,$a$acertou boolean:=false;$a$,$b$acertou boolean:=false; falhou boolean:=false;$b$);
  if src=antes then raise exception 'forja: declaração mudou'; end if;
  antes:=src;src:=replace(src,$a$  elsif op='forjar' then
    k:=payload->>'slot'; x:=b->'eq'->k;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    select o-1 into n from jsonb_array_elements(b->'bolsa') with ordinality e(value,o) where value->>0='ferro-ritual' order by o limit 1;
    if i.forja is null then erro:='forja_maxima';
    elsif n is null then erro:='sem_ferro';
    elsif (c->>'gold')::bigint<i.forja_custo then erro:='sem_ouro';
    else
      b:=jsonb_set(jsonb_set(b,'{bolsa}',(b->'bolsa')-n),array['eq',k],jsonb_build_array(i.forja,x->1));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-i.forja_custo);detalhe:=jsonb_build_object('item',i.forja,'custo',i.forja_custo);
    end if;$a$,$b$  elsif op='forjar' then
    -- Forja em dez graus. grau = o que a peça vai ganhar; ferros: 1 até o +3, 2 até o +6, 3 depois; do +5 em diante pode falhar
    -- (85% no +5, menos 10 por grau): o ouro e os ferros são gastos e a peça fica como está.
    k:=payload->>'slot'; x:=b->'eq'->k;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    grau:=coalesce(nullif(split_part(i.id,'~',2),'')::int,0)+1;
    n:=case when grau<=3 then 1 when grau<=6 then 2 else 3 end;
    if i.forja is null then erro:='forja_maxima';
    elsif (select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0='ferro-ritual')<n then erro:='sem_ferro';
    elsif (c->>'gold')::bigint<i.forja_custo then erro:='sem_ouro';
    else
      b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0='ferro-ritual' order by e.o) r
        from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0='ferro-ritual' and v.r<=n)));
      falhou:=grau>=5 and random()>=(85-10*(grau-5))/100.0;
      if not falhou then b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.forja,x->1)); end if;
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-i.forja_custo);detalhe:=jsonb_build_object('item',i.forja,'custo',i.forja_custo,'falhou',falhou);
    end if;$b$);
  if src=antes then raise exception 'forja: trecho mudou'; end if;
  execute src;
 end if;
 insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
 select i.id||'~'||j,i.id,i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,i.raridade,i.grupo,null,i.preco,i.venda,
  case when j<10 then i.id||'~'||(j+1) end,case when j<10 then round((10+10*i.nivel)*(j+1)*(j+1)*(1+.5*i.raridade)) end,i.mana,
  i.atributos||jsonb_build_object(k.k,(i.atributos->>k.k)::numeric+greatest(j*case when k.k in('hp','mp') then 5 else 1 end,floor((i.atributos->>k.k)::numeric*.04*j+.5)))
 from rp_pixel_private.cat_itens i cross join generate_series(1,10) j
 cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o) where coalesce((i.atributos->>k)::numeric,0)<>0 order by o limit 1) k
 where i.base=i.id and i.kit and i.slot is not null and not i.premium and not i.eco
 on conflict (id) do update set forja=excluded.forja,forja_custo=excluded.forja_custo,atributos=excluded.atributos;
 update rp_pixel_private.cat_itens i set forja=i.id||'~1',forja_custo=round((10+10*i.nivel)*(1+.5*i.raridade)) from rp_pixel_private.cat_itens g where g.id=i.id||'~1';
end $migration$;
