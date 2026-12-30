-- Após as migrações de itens, defesa e combate. Reaplicável. A marca, o grau salvo,
-- a energia, as joias e os encantamentos de cada exemplar permanecem intactos.
-- Roda de novo, por último, se defesas.sql, forca-itens.sql, classes-itens.sql, premios.sql ou primitivos.sql rodarem: eles
-- refazem os graus das peças na conta antiga de 4%. Volta: desfazer-forja-12.sql.
begin;
create or replace function rp_pixel_private.forja_curva() returns jsonb
language sql immutable set search_path='' as $$
 select '{"chance":[100,100,100,100,70,55,43,33,25,18,12,8,5],
 "principal":[0,4,8,12,17,22,27,32,38,44,50,57,65],
 "afixos":[0,0,0,0,3,5,8,11,14,17,21,25,30],
  "protecao": [0,4,8,12,17,22,27,35,45,57,71,87,105],
  "vigor": [0,0,0,0,3,5,8,14,22,32,45,61,80],
  "resistencia": [0,0,0,0,3,5,8,12,17,24,32,42,55]}'::jsonb
$$;
-- Só os bônus de origem, antes da infusão e do encantamento. Quantidades inteiras,
-- percentuais com uma casa decimal. Uma marca antiga sem rolagem usa o catálogo.
create or replace function rp_pixel_private.forja_afixos(a jsonb,g int) returns jsonb
language sql immutable strict set search_path='' as $$
 with curva as (select rp_pixel_private.forja_curva() c)
 select jsonb_object_agg(k,case jsonb_typeof(v)
  when 'number' then to_jsonb(trim_scale(round((v::text)::numeric*case when v::text::numeric>0 then fator else 1 end,case when k in('hp','mp','cura') then 0 else 1 end)))
  else (select jsonb_object_agg(e,trim_scale(round(n::numeric*case when n::numeric>0 then fator else 1 end,case when k='bonus' then 0 else 1 end))) from jsonb_each_text(v) f(e,n))
 end) from jsonb_each(a) z(k,v) cross join curva
 cross join lateral (select 1+(c->(case when k in ('hp','def','mdef') then 'vigor'
   when k='resist' then 'resistencia' else 'afixos' end)->>g)::numeric/100 fator) escala
$$;
revoke all on function rp_pixel_private.forja_curva(),rp_pixel_private.forja_afixos(jsonb,int) from public,anon,authenticated;

-- Recalcula exclusivamente o atributo que a bigorna já reforçava. O preço dos
-- graus existentes permanece intacto. A mesma fórmula segue no +11 e no +12.
with base as (
 select i.*,x.k from rp_pixel_private.cat_itens i
 cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality a(k,n)
  where coalesce((i.atributos->>k)::numeric,0)<>0 order by n limit 1) x
 where i.base=i.id and i.kit and i.slot is not null and not i.premium and not i.eco and i.forja is not null
)
insert into rp_pixel_private.cat_itens as dest
(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select i.id||'~'||g,i.id,i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,i.raridade,i.grupo,null,i.preco,i.venda,
 case when g<12 then i.id||'~'||(g+1) end,case when g<12 then round((10+10*i.nivel)*(g+1)*(g+1)*(1+.5*i.raridade)) end,i.mana,
 i.atributos||jsonb_build_object(i.k,(i.atributos->>i.k)::numeric+greatest(g*case when i.k in('hp','mp') then 5 else 1 end,
 round((i.atributos->>i.k)::numeric*(rp_pixel_private.forja_curva()->(case when i.k in ('hp','def','mdef') then 'protecao' else 'principal' end)->>g)::numeric/100)))
from base i cross join generate_series(4,12) g
-- O +11 e o +12 acompanham a peça de origem: os scripts mais antigos só mexem até o ~10.
on conflict(id) do update set slot=excluded.slot,nivel=excluded.nivel,classes=excluded.classes,maos=excluded.maos,fonte=excluded.fonte,
 chance=excluded.chance,raridade=excluded.raridade,grupo=excluded.grupo,preco=excluded.preco,venda=excluded.venda,mana=excluded.mana,
 atributos=excluded.atributos,forja=excluded.forja,forja_custo=case when dest.forja is null then excluded.forja_custo else dest.forja_custo end
where (dest.slot,dest.nivel,dest.classes,dest.maos,dest.fonte,dest.chance,dest.raridade,dest.grupo,dest.preco,dest.venda,dest.mana,dest.atributos,dest.forja)
 is distinct from (excluded.slot,excluded.nivel,excluded.classes,excluded.maos,excluded.fonte,excluded.chance,excluded.raridade,excluded.grupo,excluded.preco,excluded.venda,excluded.mana,excluded.atributos,excluded.forja);

-- Instala nos dois caminhos existentes. Uma mudança incompatível aborta a transação.
do $mig$
declare
 src text:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
 ponto text:=$q$  if a is null or jo is null or jsonb_typeof(jo)<>'object' then$q$;
 antigo text:=$q$falhou:=grau>=5 and coalesce((jo->>'e')::int,0)<100 and random()>=(85-10*(grau-5))/100.0;$q$;
 colegas text:=$q$else v end /* rupturas.sql: quem a tela já conhece$q$;
begin
 if position('rp_pixel_private.forja_afixos(' in src)=0 then
  if array_length(string_to_array(src,ponto),1)<>2 then raise exception 'forja-12: confira atributos_peca'; end if;
  execute replace(src,ponto,$q$  -- forja-12: usa o grau confirmado e lê a marca sem gravar nela.
  if a ? 'afixos' and not i.eco and i.id ~ '~([4-9]|1[0-2])$' then
    base:=case when jsonb_typeof(jo->'a')='object' then jo->'a' else rp_pixel_private.afixos_mapa()->i.base end;
    if base is not null then
      jo:=(case when jsonb_typeof(jo)='object' then jo else '{}'::jsonb end)
         ||jsonb_build_object('a',rp_pixel_private.forja_afixos(base,split_part(i.id,'~',2)::int));
    end if;
  end if;
$q$||ponto);
 end if;
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('rp_pixel_private.forja_curva()' in src)=0 then
  if array_length(string_to_array(src,antigo),1)<>2 then raise exception 'forja-12: confira a chance em jogo_command'; end if;
  src:=replace(src,antigo,$q$falhou:=grau>=4 and coalesce((jo->>'e')::int,0)<100
       and random()*100 >= (rp_pixel_private.forja_curva()->'chance'->>grau)::int;$q$);
 end if;
 -- Os vizinhos só precisam de um sinal visual junto da roupa, sem ID do item ou outros dados.
 if position('''forja12''' in src)=0 then
  if array_length(string_to_array(src,colegas),1)<>2 then raise exception 'forja-12: confira a aparência dos aliados'; end if;
  src:=replace(src,colegas,$q$else v||jsonb_build_object('forja12',coalesce((
      select (wa.data->'characters'->(v->>'class_id')->'equipment'->>'weapon') like '%~12'
      from rp_pixel_private.world_accounts wa where wa.user_id=(v->>'id')::uuid),false))
      end /* rupturas.sql: quem a tela já conhece$q$);
 end if;
 execute src;
end $mig$;
commit;
