-- Encantamento temporário (4 horas) e segunda conta com menu DEV.
--  1. encanto_da_arma: a ficha soma 10% do golpe como o elemento encantado na arma;
--  2. operação `encantar`: 10 espólios da hunt do elemento + 100 + 30 × nível da peça em ouro; só na vila;
--  3. dev_nivel passa a aceitar também a segunda conta de teste.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
-- Encantamento ativo na arma: soma 10% do golpe como o elemento encantado.
create or replace function rp_pixel_private.encanto_da_arma(e jsonb,c jsonb) returns jsonb
language sql stable set search_path to '' as $$
  select case when (c->'encantos'->'weapon'->>'ate')::numeric>extract(epoch from clock_timestamp())
    then e||jsonb_build_object(c->'encantos'->'weapon'->>'el',coalesce((e->>(c->'encantos'->'weapon'->>'el'))::numeric,0)+10) else e end
$$;
revoke all on function rp_pixel_private.encanto_da_arma(jsonb,jsonb) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.fazer_ficha(uuid,text,jsonb)'::regprocedure);
 if position('encanto_da_arma' in src)=0 then
  antes:=src;src:=replace(src,$a$'elementos',coalesce(s.elem,'{}'),$a$,$b$'elementos',rp_pixel_private.encanto_da_arma(coalesce(s.elem,'{}'),c),$b$);
  if src=antes then raise exception 'encantamento: fazer_ficha mudou'; end if;
  execute src;
 end if;
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('encantar' in src)=0 then
  antes:=src;src:=replace(src,$a$falhou boolean:=false;$a$,$b$falhou boolean:=false; material text;$b$);
  if src=antes then raise exception 'encantamento: declaração mudou'; end if;
  antes:=src;src:=replace(src,$a$'forjar','recomecar') and not na_vila$a$,$b$'forjar','recomecar','encantar') and not na_vila$b$);
  if src=antes then raise exception 'encantamento: lista da vila mudou'; end if;
  antes:=src;src:=replace(src,$a$or op in('inscrever','despertar') then$a$,$b$or op in('inscrever','despertar','encantar') then$b$);
  if src=antes then raise exception 'encantamento: recálculo da ficha mudou'; end if;
  antes:=src;src:=replace(src,$a$<>'5c33d93426a070b14293d00b2475142da758e54f5dc69c53f603bfb2c70cd7d7' then erro:='sem_permissao';$a$,$b$ not in('5c33d93426a070b14293d00b2475142da758e54f5dc69c53f603bfb2c70cd7d7','51c7230e42e839556c553b91dc32ed91a1605d490dcc4c0613680c47c6930c93') then erro:='sem_permissao';$b$);
  if src=antes then raise exception 'encantamento: dono do menu DEV mudou'; end if;
  antes:=src;src:=replace(src,$a$  elsif op='dev_nivel' then$a$,$b$  elsif op='encantar' then
    -- Encantamento temporário: por 4 horas o espaço ganha um elemento. Na arma, +10% do golpe como esse elemento; em escudo, capacete, armadura
    -- e calça, +5% de proteção a ele (a proteção é aplicada no jogo). Custa 10 espólios da hunt do elemento e 100 + 30 × nível da peça em ouro.
    k:=payload->>'slot'; x:=b->'eq'->k;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    material:=case payload->>'elemento' when 'poison' then 'gosma-de-ossyr' when 'magic' then 'chifre-de-satiro' when 'holy' then 'pena-de-harpia'
      when 'dark' then 'osso-de-nerethis' when 'ice' then 'lasca-de-golem' when 'fire' then 'escama-de-dragao' end;
    golpe:=100+30*coalesce(i.nivel,1);
    if i.id is null or k not in('weapon','offhand','helmet','chest','legs') then erro:='nao_encanta';
    elsif material is null then erro:='elemento_invalido';
    elsif (select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0=material)<10 then erro:='sem_material';
    elsif (c->>'gold')::bigint<golpe then erro:='sem_ouro';
    else
      b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=material order by e.o) r
        from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=material and v.r<=10)));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe,'encantos',coalesce(case when jsonb_typeof(c->'encantos')='object' then c->'encantos' end,'{}')
        ||jsonb_build_object(k,jsonb_build_object('el',payload->>'elemento','ate',floor(agora)+14400)));
      detalhe:=jsonb_build_object('slot',k,'elemento',payload->>'elemento','custo',golpe);
    end if;
  elsif op='dev_nivel' then$b$);
  if src=antes then raise exception 'encantamento: trecho mudou'; end if;
  execute src;
 end if;
end $migration$;
