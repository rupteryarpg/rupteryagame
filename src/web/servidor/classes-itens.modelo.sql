-- ITENS POR CLASSE E PASSIVA DE CHEFE (pedido do dono, 26/12/2026): "os itens gerais eles eram pra ir do level 1 ao level 55 [...] dps disso começar a
-- buscar os itens de classe cada um seguindo a sua classe"; "não podemos deixar os itens que são 'aparentemente' para mago ser para arqueiro"; "item
-- lendario pra cima já pode comçar a ter uma passiva que aumenta quanto mais item do msm chefe tem".
--  1. peças: quem usa cada uma, a força dos conjuntos de classe e as 93 peças novas (luvas, mão secundária, anel e colar de cada conjunto);
--  2. passiva: a ficha ganha `passivas` ({chefe: força}) e `passiva` (a parte dela no Poder); os golpes em caça, Eco, sala e peças da sala passam por
--     passiva_golpe. A conta é a mesma de passivas.js, com a mesma tabela (cat_config 'passivas').
-- Gerado por `node servidor/gerar-classes.cjs <pasta do jogo de antes>` a partir de classes-itens.modelo.sql: não edite classes-itens.sql à mão.
-- Rodar de novo não muda nada. Nenhuma conta ou personagem é alterado: quem veste uma peça que deixou de ser da sua classe fica com ela até trocar.
-- Para tirar os equipamentos de todas as contas: recomeco-itens.sql, à parte. Volta: desfazer-classes-itens.sql.
-- Desligar só as passivas: update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{rank}','9') where chave='passivas';
[[ITENS]]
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
-- Quanto o golpe cresce no alvo de agora (1 = nada). `vida`: quanto da vida o alvo tem, de 0 a 100. O que se acumula fica em st->'pas'.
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
create or replace function rp_pixel_private.fazer_ficha(conta uuid,heroi text,c jsonb) returns jsonb language sql stable set search_path to ''
as $f$ select rp_pixel_private.passiva_ficha(rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c),c) $f$;
revoke all on function rp_pixel_private.passiva_ficha(jsonb,jsonb),rp_pixel_private.passiva_golpe(jsonb,jsonb,text,text,numeric,numeric),rp_pixel_private.passiva_uso(jsonb,jsonb,numeric) from public,anon,authenticated;
-- Trechos trocados nas funções do jogo. Se alguma mudou de um jeito que este arquivo não conhece, ele para sem gravar nada.
do $migration$
declare r record; src text; novo text; t text[];
begin
  for r in select * from (values
    ('poder',array[array[
      $a$+coalesce((f->>'elite')::numeric,0)*.3)/100)$a$,
      $b$+coalesce((f->>'elite')::numeric,0)*.3+coalesce((f->>'passiva')::numeric,0))/100)$b$]]),
    ('registrar_usos',array[array[
      $a$    if forca>0 then soma:=soma+forca+.02;$a$,
      $b$    if k<>'a' then st:=rp_pixel_private.passiva_uso(st,f,agora); end if; -- classes-itens
    if forca>0 then soma:=soma+forca+.02;$b$]]),
    ('jogo_command',array[array[
      $a$        if aceito>0 and random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array(mob.i,$a$,
      $b$        if aceito>0 then select r.st,dano*r.mult into st,dano from rp_pixel_private.passiva_golpe(st,f,mob.i::text,mob.generation::text,100.0*coalesce(mob.hp,mob.maxhp)/greatest(1,mob.maxhp),agora) r; end if; -- classes-itens
        if aceito>0 and random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array(mob.i,$b$],array[
      $a$        if random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array('eco',$a$,
      $b$        select r.st,dano*r.mult into st,dano from rp_pixel_private.passiva_golpe(st,f,'eco',vivo->>'id',100*(vivo->>'hp')::numeric/greatest(1,(vivo->>'max')::numeric),agora) r; -- classes-itens
        if random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array('eco',$b$],array[
      $a$        if random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array('sala',$a$,
      $b$        select r.st,total*r.mult into st,total from rp_pixel_private.passiva_golpe(st,f,'sala',payload->>'run',coalesce((select 100.0*br.health/greatest(1,br.maxhp) from rp_pixel_private.boss_rooms br where br.run=(payload->>'run')::uuid),100),agora) r; -- classes-itens
        if random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array('sala',$b$],array[
      $a$            if random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array('sala:'||(g->>0),$a$,
      $b$            select r.st,total*r.mult into st,total from rp_pixel_private.passiva_golpe(st,f,'sala:'||(g->>0),payload->>'run',50,agora) r; -- classes-itens
            if random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array('sala:'||(g->>0),$b$]])
  ) v(nome,trocas) loop
    select pg_get_functiondef(p.oid) into strict src from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='rp_pixel_private' and p.proname=r.nome;
    novo:=replace(src,'passiva_uso(st,f,k,agora)','passiva_uso(st,f,agora)'); -- depois deste, passiva-do-set.sql roda de novo
    foreach t slice 1 in array r.trocas loop
      if position(t[2] in novo)>0 then continue; end if; -- já aplicado
      if (length(novo)-length(replace(novo,t[1],'')))/length(t[1])<>1 then raise exception 'classes-itens: % mudou (%)',r.nome,left(ltrim(t[1]),70); end if;
      novo:=replace(novo,t[1],t[2]);
    end loop;
    if novo<>src then execute novo; end if;
  end loop;
end $migration$;
-- As fichas em uso são refeitas no próximo pedido de cada jogador, já com as passivas e a força nova.
update rp_pixel_private.combate set ficha_ate=now();
-- [[VOLTA]]
-- Volta de classes-itens.sql: as peças como eram, sem passiva. As 93 peças novas continuam no banco, para quem já tem uma não perder, mas não caem mais.
[[ANTES]]
create or replace function rp_pixel_private.fazer_ficha(conta uuid,heroi text,c jsonb) returns jsonb language sql stable set search_path to ''
as $f$ select rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c) $f$;
do $migration$
declare n text; src text; novo text;
begin
  foreach n in array array['poder','registrar_usos','jogo_command'] loop
    select pg_get_functiondef(p.oid) into strict src from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='rp_pixel_private' and p.proname=n;
    novo:=regexp_replace(src,'\n[^\n]*-- classes-itens(?=\n)','','g');
    novo:=replace(novo,$a$+coalesce((f->>'elite')::numeric,0)*.3+coalesce((f->>'passiva')::numeric,0))/100)$a$,$b$+coalesce((f->>'elite')::numeric,0)*.3)/100)$b$);
    if novo<>src then execute novo; end if;
  end loop;
end $migration$;
-- Com rank 9 nada acende; as três funções da passiva ficam no banco, sem uso.
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{rank}','9') where chave='passivas';
update rp_pixel_private.combate set ficha_ate=now();
