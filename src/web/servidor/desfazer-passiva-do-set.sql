-- Volta de passiva-do-set.sql: as passivas só nas peças de chefe, com a força de antes (classes-itens.sql). Gerado por servidor/gerar-passivas.cjs.
begin;
insert into rp_pixel_private.cat_config(chave,valor) values('passivas','{"versao":1,"rank":4,"max":4,"chefes":{"gryphon":{"nome":"Mergulho do Grifo","faz":"Alvo com mais de 75% da vida recebe +{v}% de dano.","v":[12,18,25,33],"acima":75,"media":0.35},"rider":{"nome":"Ceifa do Cavaleiro","faz":"Alvo com menos de 35% da vida recebe +{v}% de dano.","v":[12,18,25,33],"abaixo":35,"media":0.35},"minotaur":{"nome":"Fúria do Labirinto","faz":"Cada golpe seguido no mesmo alvo dá +{v}% de dano, até 5 vezes.","v":[2,3,4,5],"pilhas":5,"dura":6,"media":3.5},"medusa":{"nome":"Olhar de Pedra","faz":"A cada 8 segundos, o golpe racha o alvo como pedra: ele recebe +{v}% de dano por 4 segundos.","v":[14,21,29,38],"dura":4,"volta":8,"media":0.5},"dragon":{"nome":"Brasa do Dragão","faz":"Cada habilidade usada dá +{v}% de dano por 6 segundos, até 3 vezes.","v":[4,6,8,10],"pilhas":3,"dura":6,"media":2},"demon":{"nome":"Fome do Abismo","faz":"O golpe crítico devolve {v}% do dano em vida.","v":[4,6,9,12],"media":0.9},"rex":{"nome":"Faro de Sangue","faz":"Alvo sangrando recebe +{v}% de dano.","v":[15,20,25,30],"media":0.6}}}') on conflict(chave) do update set valor=excluded.valor;
-- A passiva acende com uma peça de chefe da raridade `rank` (Lendário) ou melhor; toda peça do mesmo chefe, o Eco dele também, conta para crescer.
create or replace function rp_pixel_private.passiva_ficha(f jsonb,c jsonb) returns jsonb language sql stable set search_path to '' as $f$
  select case when f is null then null else (f-'passivas'-'passiva')||coalesce((
    select jsonb_build_object('passivas',jsonb_object_agg(x.k,x.v),'passiva',round(sum(x.v*x.media),2)) from (
      select z.k,(cf.valor->'chefes'->z.k->'v'->>(least((cf.valor->>'max')::int,z.n)-1))::numeric v,(cf.valor->'chefes'->z.k->>'media')::numeric media
      from rp_pixel_private.cat_config cf cross join lateral (
        select regexp_replace(i.fonte,'^(w_|eco-|d_)','') k,count(*)::int n,max(i.raridade) r
        from jsonb_each_text(case when jsonb_typeof(c->'equipment')='object' then c->'equipment' else '{}' end) q join rp_pixel_private.cat_itens i on i.id=q.value
        where i.slot is not null and i.fonte ~ '^(w_|eco-|d_)' group by 1) z
      where cf.chave='passivas' and cf.valor->'chefes' ? z.k and z.r>=(cf.valor->>'rank')::int) x having count(*)>0),'{}') end
$f$;
create or replace function rp_pixel_private.passiva_golpe(inout st jsonb,f jsonb,alvo text,quem text,vida numeric,agora numeric,out mult numeric)
language plpgsql stable set search_path to '' as $f$
declare p jsonb:=f->'passivas'; cf jsonb; s jsonb; j jsonb; q numeric:=0; n int; eu text:=alvo||'/'||coalesce(quem,'');
begin
  mult:=1;
  if p is null or p='{}'::jsonb then return; end if;
  select valor->'chefes' into cf from rp_pixel_private.cat_config where chave='passivas';
  s:=coalesce(st->'pas','{}');
  if p ? 'gryphon' and vida>=(cf->'gryphon'->>'acima')::numeric then q:=q+(p->>'gryphon')::numeric; end if;
  if p ? 'rider' and vida<=(cf->'rider'->>'abaixo')::numeric then q:=q+(p->>'rider')::numeric; end if;
  if p ? 'rex' and st->'sangra'->alvo->>0=quem and (st->'sangra'->alvo->>2)::numeric>agora then q:=q+(p->>'rex')::numeric; end if;
  if p ? 'minotaur' then
    j:=s->'minotaur';n:=case when j->>0=eu and (j->>2)::numeric>agora then (j->>1)::int else 0 end;q:=q+(p->>'minotaur')::numeric*n;
    if n=0 or agora-(j->>3)::numeric>.3 then
      s:=s||jsonb_build_object('minotaur',jsonb_build_array(eu,least((cf->'minotaur'->>'pilhas')::int,n+1),round(agora+(cf->'minotaur'->>'dura')::numeric,2),round(agora,2))); end if;
  end if;
  if p ? 'medusa' then
    j:=s->'medusa';
    if j->>0=eu and (j->>1)::numeric>agora then q:=q+(p->>'medusa')::numeric;
    elsif j is null or (j->>2)::numeric<=agora then
      q:=q+(p->>'medusa')::numeric;s:=s||jsonb_build_object('medusa',jsonb_build_array(eu,round(agora+(cf->'medusa'->>'dura')::numeric,2),round(agora+(cf->'medusa'->>'volta')::numeric,2)));
    end if;
  end if;
  if p ? 'dragon' and (s->'dragon'->>1)::numeric>agora then q:=q+(p->>'dragon')::numeric*(s->'dragon'->>0)::int; end if;
  mult:=1+q/100;
  if s<>coalesce(st->'pas','{}') then st:=st||jsonb_build_object('pas',s); end if;
end $f$;
-- Habilidade aceita: a brasa do Dragão sobe (até `pilhas`, por `dura` segundos).
create or replace function rp_pixel_private.passiva_uso(st jsonb,f jsonb,agora numeric) returns jsonb language sql stable set search_path to '' as $f$
  select case when not coalesce(f->'passivas','{}') ? 'dragon' then st else st||jsonb_build_object('pas',coalesce(st->'pas','{}')||jsonb_build_object('dragon',jsonb_build_array(
    least((c.valor->'chefes'->'dragon'->>'pilhas')::int,case when (st->'pas'->'dragon'->>1)::numeric>agora then (st->'pas'->'dragon'->>0)::int else 0 end+1),round(agora+(c.valor->'chefes'->'dragon'->>'dura')::numeric,2)))) end
  from rp_pixel_private.cat_config c where c.chave='passivas'
$f$;
revoke all on function rp_pixel_private.passiva_ficha(jsonb,jsonb),rp_pixel_private.passiva_golpe(jsonb,jsonb,text,text,numeric,numeric),rp_pixel_private.passiva_uso(jsonb,jsonb,numeric) from public,anon,authenticated;
do $migration$ begin execute replace(pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure),'rp_pixel_private.passiva_uso(st,f,k,agora)','rp_pixel_private.passiva_uso(st,f,agora)'); end $migration$;
drop function if exists rp_pixel_private.passiva_uso(jsonb,jsonb,text,numeric);
delete from rp_pixel_private.cat_config where chave='passivas_pecas';
update rp_pixel_private.combate set ficha_ate=now(),estado=estado-'pas';
commit;
