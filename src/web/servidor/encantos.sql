-- Encantamento com dois sorteios (pedido do dono, 24/12/2026). Vem depois de bigorna.sql e de pets.sql.
--  1. Primeiro sorteio, a quantidade: Comum e Incomum 1 bônus, Raro 2, Épico 3, Lendário 4. Segundo sorteio, um por bônus: cada um
--     tira a própria raridade, de Comum a Lendário. Um Comum de um bônus só pode vir com o bônus Lendário.
--     O selo vale nos dois sorteios. Os bônus da mesma peça são sempre diferentes; resistência e adicional só repetem com outro tipo.
--  2. A peça manda na lista (../encantos.json, a mesma tabela da tela): arma e aljava, grimório ou orbe só dão dano; armadura e escudo
--     dão defesa, com 20% de chance de ataque ou dano mágico; anel e colar, metade dano, metade defesa.
--  3. Bônus novos: dano mágico %, dano verdadeiro (ignora defesa e resistência), dano crítico, dano de habilidade, chance de sangrar
--     (o golpe se repete em 4 s), penetração, dano em Elite e chefe. Na defesa: bloqueio, esquiva, defesa contra Elite e chefe e vida
--     por segundo (estes quatro valem no jogo, como toda a defesa; aqui contam só no Poder).
--  4. Peça encantada antes fica como está: {k,v,r,e} continua valendo como um bônus. O formato novo é {q: raridade da quantidade,
--     l: [{k, v, r, e}, ...]}, em c.joias[marca].en (e em .pe, enquanto o jogador escolhe).
-- Custo (100 + 30 × nível em ouro), selos e a pergunta "fica o novo ou o atual" continuam os de bigorna.sql.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-encantos.sql.

create table if not exists rp_pixel_private.copia_encantos(nome text primary key, def text not null, quando timestamptz not null default clock_timestamp());
alter table rp_pixel_private.copia_encantos enable row level security;
revoke all on rp_pixel_private.copia_encantos from public,anon,authenticated;
insert into rp_pixel_private.copia_encantos(nome,def)
select p.oid::regprocedure::text,pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='rp_pixel_private' and p.proname in('jogo_command','atributos_peca','forca','combate_ficha','poder','registrar_usos')
on conflict(nome) do nothing;
insert into rp_pixel_private.copia_encantos(nome,def) select 'cat_config',valor::text from rp_pixel_private.cat_config where chave='encantamento'
on conflict(nome) do nothing;

-- Igual a ../encantos.json (servidor/teste/regras.cjs confere).
insert into rp_pixel_private.cat_config(chave,valor) values('encantamento',$cfg${"versao":2,"ouro":100,"ouroNivel":30,"chances":[55,28,12,4,1],"quantos":[1,1,2,3,4],"mult":[1,1.25,1.5,2,2.6],"selos":{"selo-comum":1,"selo-incomum":2,"selo-raro":3,"selo-arcano":4,"selo-lendario":5},"limites":{"penetra":60,"bloqueio":50,"esquiva":30,"firmeza":50},"sangra":{"dano":100,"segundos":4},"valores":{"fisico":{"b":3,"d":30,"p":1},"magico":{"b":3,"d":30,"p":1},"atk":{"b":2,"m":0.2},"bonus":{"b":1,"m":0.15},"verdadeiro":{"b":1,"m":0.1},"crit":{"b":1,"d":40,"p":1},"critdano":{"b":5,"d":15,"p":1},"habilidade":{"b":3,"d":30,"p":1},"sangra":{"b":3,"d":40,"p":1},"haste":{"b":2,"d":50,"p":1},"penetra":{"b":3,"d":30,"p":1},"elite":{"b":4,"d":20,"p":1},"roubo":{"b":1,"d":60,"p":1},"def":{"b":1,"m":0.1},"mdef":{"b":1,"m":0.1},"resist":{"b":3,"d":25,"p":1},"hp":{"b":4,"m":1.2},"mp":{"b":3,"m":0.8},"cura":{"b":2,"m":0.3},"vidaseg":{"b":1,"m":0.04},"bloqueio":{"b":2,"d":50,"p":1},"esquiva":{"b":1,"d":60,"p":1},"firmeza":{"b":3,"d":30,"p":1},"move":{"b":2,"d":60,"p":1}},"listas":{"arma":[["proprio",26],["atk",14],["bonus",16],["crit",8],["habilidade",8],["sangra",7],["critdano",6],["haste",4],["penetra",4],["elite",4],["verdadeiro",3]],"armadura":[["resist",20],["def",17],["mdef",15],["hp",12],["bloqueio",5],["firmeza",4],["vidaseg",4],["esquiva",3],["atk",10],["bonus",10,"magic"]],"anel":[["bonus",12],["atk",10],["crit",8],["critdano",6],["habilidade",6],["roubo",5],["verdadeiro",3],["resist",16],["hp",12],["mp",10],["def",5],["mdef",5],["vidaseg",2]],"colar":[["bonus",12],["habilidade",10],["crit",8],["atk",8],["critdano",7],["elite",2],["verdadeiro",3],["resist",14],["mp",12],["cura",10],["hp",10],["vidaseg",4]]},"slots":{"weapon":"arma","offhand":"armadura","helmet":"armadura","chest":"armadura","legs":"armadura","hands":"armadura","boots":"armadura","ring":"anel","neck":"colar"}}$cfg$::jsonb)
on conflict(chave) do update set valor=excluded.valor;

-- Os bônus de um encantamento, no formato antigo ou no novo.
create or replace function rp_pixel_private.encanto_linhas(en jsonb) returns jsonb
language sql immutable set search_path to '' as $$
  select case when jsonb_typeof(en->'l')='array' then en->'l' when jsonb_typeof(en)='object' and en ? 'k' then jsonb_build_array(en) else '[]'::jsonb end
$$;
-- Lista da peça: aljava, grimório e orbe (maos -1) dão dano, como a arma.
create or replace function rp_pixel_private.encanto_lista(i rp_pixel_private.cat_itens,g jsonb) returns text
language sql immutable set search_path to '' as $$
  select case when i.slot='offhand' and i.maos=-1 then 'arma' else g->'slots'->>i.slot end
$$;
-- O dano da própria arma: físico ou mágico (cajado, grimório, orbe).
create or replace function rp_pixel_private.encanto_proprio(i rp_pixel_private.cat_itens) returns text
language sql immutable set search_path to '' as $$
  select case when i.atributos->>'kind' in('slash','pierce','blunt','physical') then 'fisico' when i.atributos ? 'kind' then 'magico'
    when i.classes && array['mage','pyro','clerig'] then 'magico' else 'fisico' end
$$;
-- Raridade de 0 (Comum) a 4 (Lendário); cada grau do selo soma 1% em cada raridade acima de Comum.
create or replace function rp_pixel_private.encanto_raridade(g jsonb,grau int) returns int
language plpgsql volatile set search_path to '' as $$
declare r numeric:=random()*100; soma numeric:=0;
begin
  for n in reverse 4..1 loop
    soma:=soma+(g->'chances'->>n)::numeric+grau;
    if r<soma then return n; end if;
  end loop;
  return 0;
end $$;
-- Os dois sorteios. Devolve {q, l:[{k, v, r, e}]}.
create or replace function rp_pixel_private.encanto_sortear(i rp_pixel_private.cat_itens,g jsonb,grau int) returns jsonb
language plpgsql volatile set search_path to '' as $$
declare lista jsonb:=g->'listas'->rp_pixel_private.encanto_lista(i,g); q int:=rp_pixel_private.encanto_raridade(g,grau); nivel int:=greatest(1,coalesce(i.nivel,1));
  l jsonb:='[]'; usados text[]:='{}'; tipos text[]; p jsonb; x jsonb; f jsonb; r numeric; k text; e text; rar int;
begin
  for n in 1..(g->'quantos'->>q)::int loop
    r:=random()*(select sum((v->>1)::numeric) from jsonb_array_elements(lista) v where not v->>0=any(usados));
    for p in select v from jsonb_array_elements(lista) with ordinality z(v,o) where not v->>0=any(usados) order by o loop
      r:=r-(p->>1)::numeric;exit when r<0;
    end loop;
    k:=p->>0;e:=p->>2;
    if k in('bonus','resist') and e is null then
      -- Tipo que a peça ainda não ganhou; o adicional da arma é sempre de outro tipo que não o dela.
      tipos:=array(select t from unnest(array['magic','fire','ice','holy','dark','nature','poison']||case when k='resist' then array['physical'] else '{}'::text[] end) t
        where not (k||':'||t)=any(usados) and (k='resist' or t is distinct from i.atributos->>'kind'));
      e:=tipos[1+floor(random()*cardinality(tipos))::int];usados:=usados||(k||':'||e);
    else usados:=usados||k; end if;
    if k='proprio' then k:=rp_pixel_private.encanto_proprio(i); end if;
    f:=g->'valores'->k;rar:=rp_pixel_private.encanto_raridade(g,grau);
    -- Porcentagem com uma casa; número cheio inteiro e sempre maior que o da raridade de baixo.
    r:=case when f ? 'm' then round((f->>'b')::numeric+(f->>'m')::numeric*nivel) else (f->>'b')::numeric+floor(nivel/(f->>'d')::numeric) end;
    x:=jsonb_build_object('k',k,'r',rar,'v',case when f ? 'p' then trim_scale(round(r*(g->'mult'->>rar)::numeric,1)) else greatest(round(r*(g->'mult'->>rar)::numeric),r+rar) end);
    l:=l||jsonb_build_array(case when e is null then x else x||jsonb_build_object('e',e) end);
  end loop;
  return jsonb_build_object('q',q,'l',l);
end $$;
-- O que os bônus novos somam nas peças vestidas (entra na ficha).
create or replace function rp_pixel_private.encanto_ficha(c jsonb) returns jsonb
language sql stable set search_path to '' as $$
  select coalesce(jsonb_object_agg(k,t),'{}') from (
    select x.k,sum((a->>x.k)::numeric) t from (
      select rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) a
      from jsonb_each_text(case when jsonb_typeof(c->'equipment')='object' then c->'equipment' else '{}' end) q join rp_pixel_private.cat_itens i on i.id=q.value) z,
      unnest(array['magico','verdadeiro','critdano','habilidade','sangra','penetra','elite','bloqueio','esquiva','firmeza','vidaseg']) x(k)
    where a ? x.k group by x.k) y where t>0
$$;
-- Sangramento: st.sangra = {alvo: [quem é o alvo, dano por segundo, até quando, última conta]}. O golpe se repete em `segundos`;
-- novo sangramento no mesmo alvo recomeça o tempo e fica com o mais forte, sem somar.
create or replace function rp_pixel_private.sangrar_poe(st jsonb,alvo text,quem text,total numeric,agora numeric) returns jsonb
language sql stable set search_path to '' as $$
  select st||jsonb_build_object('sangra',coalesce(st->'sangra','{}')||jsonb_build_object(alvo,jsonb_build_array(quem,
    round(greatest(total*(g.s->>'dano')::numeric/100/(g.s->>'segundos')::numeric,case when st->'sangra'->alvo->>0=quem then (st->'sangra'->alvo->>1)::numeric else 0 end),3),
    round(agora+(g.s->>'segundos')::numeric,2),case when st->'sangra'->alvo->>0=quem then (st->'sangra'->alvo->>3)::numeric else round(agora,2) end)))
  from (select valor->'sangra' s from rp_pixel_private.cat_config where chave='encantamento') g
$$;
-- Cobra o que já sangrou, uma vez por segundo. `so`: 'caca' (criaturas do mapa), 'eco' ou 'sala'. golpes: [[alvo, quem, 0, dano]].
create or replace function rp_pixel_private.sangrar(inout st jsonb,agora numeric,so text,out golpes jsonb)
language plpgsql immutable set search_path to '' as $$
declare e record; resta jsonb:=st->'sangra'; tempo numeric;
begin
  golpes:='[]';
  if resta is null then return; end if;
  for e in select key,value from jsonb_each(resta) loop
    if (case when e.key in('eco','sala') then e.key else 'caca' end)<>so then continue; end if;
    if agora-(e.value->>3)::numeric<1 and agora<(e.value->>2)::numeric then continue; end if;
    tempo:=least(agora,(e.value->>2)::numeric)-(e.value->>3)::numeric;
    if tempo>0 then golpes:=golpes||jsonb_build_array(jsonb_build_array(case when so='caca' then to_jsonb(e.key::int) else to_jsonb(e.key) end,
      case when so='caca' then to_jsonb((e.value->>0)::int) else e.value->0 end,0,round((e.value->>1)::numeric*tempo,2))); end if;
    if agora>=(e.value->>2)::numeric then resta:=resta-e.key; else resta:=jsonb_set(resta,array[e.key,'3'],to_jsonb(round(agora,2))); end if;
  end loop;
  st:=case when resta='{}'::jsonb then st-'sangra' else st||jsonb_build_object('sangra',resta) end;
end $$;
revoke all on function rp_pixel_private.encanto_linhas(jsonb),rp_pixel_private.encanto_lista(rp_pixel_private.cat_itens,jsonb),rp_pixel_private.encanto_proprio(rp_pixel_private.cat_itens),
  rp_pixel_private.encanto_raridade(jsonb,int),rp_pixel_private.encanto_sortear(rp_pixel_private.cat_itens,jsonb,int),rp_pixel_private.encanto_ficha(jsonb),
  rp_pixel_private.sangrar_poe(jsonb,text,text,numeric,numeric),rp_pixel_private.sangrar(jsonb,numeric,text) from public,anon,authenticated;

do $migration$
declare src text; antes text; p1 int; p2 int;
begin
 -- Peça: todos os bônus do encantamento, depois da infusão (o adicional de gelo continua de gelo numa arma infundida com fogo).
 src:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
 if position('encanto_linhas' in src)=0 then
  p1:=position($a$  if jsonb_typeof(jo->'en')='object' and jo->'en' ? 'k' then$a$ in src);p2:=position($a$  e:=jo->>'el';$a$ in src);
  if p1=0 or p2<=p1 then raise exception 'encantos: atributos_peca mudou'; end if;
  src:=substr(src,1,p1-1)||substr(src,p2);
  antes:=src;src:=replace(src,$a$declare a jsonb:=i.atributos;$a$,$b$declare a jsonb:=i.atributos; en jsonb;$b$);
  if src=antes then raise exception 'encantos: declarações de atributos_peca mudaram'; end if;
  antes:=src;src:=regexp_replace(src,$a$\n  return a;\nend $a$,$b$
  for en in select value from jsonb_array_elements(rp_pixel_private.encanto_linhas(jo->'en')) loop
    a:=rp_pixel_private.somar_afixos(a,jsonb_build_object(en->>'k',case when en->>'k' in('bonus','resist') then jsonb_build_object(en->>'e',(en->>'v')::numeric) else to_jsonb((en->>'v')::numeric) end),1);
  end loop;
  return a;
end $b$);
  if src=antes then raise exception 'encantos: fim de atributos_peca mudou'; end if;
  execute src;
 end if;

 src:=pg_get_functiondef('rp_pixel_private.combate_ficha(jsonb,text,jsonb)'::regprocedure);
 if position('encanto_ficha' in src)=0 then
  antes:=src;src:=replace(src,$a$    'papel',papel);$a$,$b$    'papel',papel)||rp_pixel_private.encanto_ficha(c);$b$);
  if src=antes then raise exception 'encantos: combate_ficha mudou'; end if;
  execute src;
 end if;

 -- Golpe: dano mágico %, penetração nas duas defesas e dano verdadeiro por fora de defesa e resistência.
 src:=pg_get_functiondef('rp_pixel_private.forca(jsonb,rp_pixel_private.cat_criaturas)'::regprocedure);
 if position($a$f->>'verdadeiro'$a$ in src)=0 then
  antes:=src;src:=replace(src,$a$then 1+coalesce((f->>'fisico')::numeric,0)/100 else 1 end v from b$a$,$b$then 1+coalesce((f->>'fisico')::numeric,0)/100 else 1+coalesce((f->>'magico')::numeric,0)/100 end v from b$b$);
  if src=antes then raise exception 'encantos: forca (dano mágico) mudou'; end if;
  antes:=src;src:=replace(src,$a$sum(v*100/(100+case$a$,$b$sum(v*100/(100+(1-least(60,coalesce((f->>'penetra')::numeric,0))/100)*case$b$);
  if src=antes then raise exception 'encantos: forca (penetração) mudou'; end if;
  -- Vem depois do dano verdadeiro do pet (pets.sql), que soma no mesmo lugar.
  antes:=src;src:=replace(src,$a$ from partes$a$,$b$+(select (f->>'poder')::numeric from b)*coalesce((f->>'verdadeiro')::numeric,0) from partes$b$);
  if array_length(string_to_array(src,$a$(f->>'verdadeiro')::numeric,0) from partes$a$),1) is distinct from 2 then raise exception 'encantos: forca (fim) mudou'; end if;
  if src=antes then raise exception 'encantos: forca (dano verdadeiro) mudou'; end if;
  execute src;
 end if;

 -- Poder: as mesmas contas de poder.js.
 src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
 if position('verdadeiro' in src)=0 then
  antes:=src;src:=replace(src,$a$((f->>'atk')::numeric+coalesce($a$,$b$((f->>'atk')::numeric+coalesce((f->>'verdadeiro')::numeric,0)+coalesce($b$);
  if src=antes then raise exception 'encantos: poder (ataque) mudou'; end if;
  antes:=src;src:=replace(src,$a$          +coalesce((f->>'fisico')::numeric,0))/100)$a$,$b$          +coalesce((f->>'fisico')::numeric,0)
          +case when f->>'kind' in('slash','pierce','blunt','physical') then 0 else coalesce((f->>'magico')::numeric,0) end
          +coalesce((f->>'habilidade')::numeric,0)*.5+coalesce((f->>'penetra')::numeric,0)*.4+coalesce((f->>'sangra')::numeric,0)*.5+coalesce((f->>'elite')::numeric,0)*.3)/100)$b$);
  if src=antes then raise exception 'encantos: poder (porcentagens) mudou'; end if;
  antes:=src;src:=replace(src,$a$    +coalesce((f->>'crit')::numeric,0)*6$a$,$b$    +coalesce((f->>'crit')::numeric,0)*6+coalesce((f->>'critdano')::numeric,0)*2$b$);
  if src=antes then raise exception 'encantos: poder (crítico) mudou'; end if;
  antes:=src;src:=replace(src,$a$      +coalesce((f->>'resist_itens')::numeric,0))*10$a$,$b$      +coalesce((f->>'resist_itens')::numeric,0)+coalesce((f->>'bloqueio')::numeric,0)+coalesce((f->>'esquiva')::numeric,0)*1.5
      +coalesce((f->>'firmeza')::numeric,0)*.5+coalesce((f->>'vidaseg')::numeric,0)*.8)*10$b$);
  if src=antes then raise exception 'encantos: poder (resistências) mudou'; end if;
  execute src;
 end if;

 -- Dano de habilidade: aumenta a força das teclas Q, E, R e F, não a do ataque básico.
 select p.oid::regprocedure::text into src from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='rp_pixel_private' and p.proname='registrar_usos';
 src:=pg_get_functiondef(src::regprocedure);
 if position('habilidade''' in src)=0 then
  antes:=src;src:=replace(src,$a$coalesce((f->'graus'->>k)::int,1)))-1));$a$,$b$coalesce((f->'graus'->>k)::int,1)))-1))*case when k='a' then 1 else 1+coalesce((f->>'habilidade')::numeric,0)/100 end;$b$);
  if src=antes then raise exception 'encantos: registrar_usos mudou'; end if;
  execute src;
 end if;

 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('encanto_sortear' in src)=0 then
  antes:=src;src:=replace(src,$a$en_k text; en_r int; en_v numeric;$a$,$b$sangrias jsonb:='[]'; sangrou jsonb:='[]';$b$);
  if src=antes then raise exception 'encantos: declarações mudaram'; end if;
  -- Encantadora: os dois sorteios (troca o trecho inteiro).
  p1:=position($a$  elsif op in('encantar_rolar','encantar_escolher') then$a$ in src);p2:=position($a$  elsif op in('reencantar','selar','infundir') then$a$ in src);
  if p1=0 or p2<=p1 then raise exception 'encantos: trecho da Encantadora mudou'; end if;
  src:=substr(src,1,p1-1)||$b$  elsif op in('encantar_rolar','encantar_escolher') then
    -- Encantadora (encantos.sql): c.joias[marca].en = {q, l:[{k, v, r, e}]}, na peça vestida (`slot`) ou da mochila (`posicao`).
    -- encantar_rolar: ouro (100 + 30 × nível) e, se vier `selo`, 1 selo; encanto_sortear tira a quantidade e a raridade de cada bônus.
    -- Com encantamento na peça, o novo espera em .pe. encantar_escolher: `novo` true fica com o novo; false mantém o atual.
    -- Enquanto houver escolha, não rola de novo.
    g:=(select valor from rp_pixel_private.cat_config where chave='encantamento');
    onde:=case when payload ? 'posicao' then n end;
    if payload ? 'posicao' then x:=b->'bolsa'->onde; else k:=payload->>'slot'; x:=b->'eq'->k; end if;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    if i.id is null or i.id is distinct from payload->>'item' or (payload ? 'posicao' and (onde is null or onde<0)) then erro:='mudou';
    elsif rp_pixel_private.encanto_lista(i,g) is null or coalesce(i.eco,false) then erro:='nao_encanta';
    else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      jo:=coalesce(case when jsonb_typeof(c->'joias'->marca)='object' then c->'joias'->marca end,jsonb_build_object('s',0,'p','[]'::jsonb));
      if op='encantar_escolher' then
        if jsonb_typeof(jo->'pe') is distinct from 'object' then erro:='sem_escolha';
        elsif coalesce((payload->>'novo')::boolean,false) then detalhe:=jsonb_build_object('item',i.id,'marca',marca,'ficou','novo','en',jo->'pe','antes',jo->'en');jo:=(jo-'pe')||jsonb_build_object('en',jo->'pe');
        else detalhe:=jsonb_build_object('item',i.id,'marca',marca,'ficou','antigo','en',jo->'en');jo:=jo-'pe';
        end if;
      else
        material:=nullif(payload->>'selo','');grau:=coalesce((g->'selos'->>material)::int,0);
        golpe:=(g->>'ouro')::int+(g->>'ouroNivel')::int*coalesce(i.nivel,1);
        if jsonb_typeof(jo->'pe')='object' then erro:='escolha_pendente';
        elsif material is not null and (grau=0 or not exists(select from jsonb_array_elements(b->'bolsa') e where e.value->>0=material)) then erro:='sem_selo';
        elsif (c->>'gold')::bigint<golpe then erro:='sem_ouro';
        else
          -- A peça ganha a marca no lugar dela antes de o selo sair da mochila (a saída mexe nas posições).
          x:=jsonb_build_array(i.id,marca);
          if onde is not null then b:=jsonb_set(b,array['bolsa',onde::text],x); else b:=jsonb_set(b,array['eq',k],x); end if;
          if material is not null then
            b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=material order by e.o) r
              from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=material and v.r=1)));
          end if;
          x:=rp_pixel_private.encanto_sortear(i,g,grau);
          detalhe:=jsonb_build_object('item',i.id,'marca',marca,'novo',x,'atual',jo->'en','pendente',coalesce(jsonb_typeof(jo->'en')='object',false),'custo',golpe,'selo',material);
          jo:=jo||jsonb_build_object(case when jsonb_typeof(jo->'en')='object' then 'pe' else 'en' end,x);
          c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe);
        end if;
      end if;
      if erro is null then
        if op='encantar_escolher' then
          x:=jsonb_build_array(i.id,marca);
          if onde is not null then b:=jsonb_set(b,array['bolsa',onde::text],x); else b:=jsonb_set(b,array['eq',k],x); end if;
          perform rp_pixel_private.anotar(me,ch,op,(c->>'gold')::bigint,(c->>'gold')::bigint,detalhe);
        end if;
        c:=c||jsonb_build_object('joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')||jsonb_build_object(marca,jo));
      end if;
    end if;
$b$||substr(src,p2);

  -- Dano crítico: 50% a mais, somado ao bônus da peça.
  antes:=src;src:=replace(src,$a$round(dano*.5)));dano:=dano*1.5;$a$,$b$round(dano*(.5+coalesce((f->>'critdano')::numeric,0)/100))));dano:=dano*(1.5+coalesce((f->>'critdano')::numeric,0)/100);$b$);
  if src=antes then raise exception 'encantos: crítico da caça mudou'; end if;
  antes:=src;src:=replace(src,$a$round(total*.5)));total:=total*1.5;$a$,$b$round(total*(.5+coalesce((f->>'critdano')::numeric,0)/100))));total:=total*(1.5+coalesce((f->>'critdano')::numeric,0)/100);$b$);
  if src=antes then raise exception 'encantos: crítico da sala mudou'; end if;

  -- Caça: o que sangra entra como golpe pronto (4 valores), mesmo no pedido que não traz golpe.
  antes:=src;src:=replace(src,$a$    if x<>'{}' and a.user_id is not null then
      update rp_pixel_private.world_accounts set last_batch=(payload->>'batch')::int where user_id=me;
      select array_agg((e.value->>0)::int) into ids from (select value from jsonb_array_elements(coalesce(x->'hits','[]')) limit 32) e;$a$,
$b$    select s.st,s.golpes into st,sangrias from rp_pixel_private.sangrar(st,agora,'caca') s;
    if (x<>'{}' or sangrias<>'[]') and a.user_id is not null then
      if x<>'{}' then update rp_pixel_private.world_accounts set last_batch=(payload->>'batch')::int where user_id=me; end if;
      select array_agg((e.value->>0)::int) into ids from ((select value from jsonb_array_elements(coalesce(x->'hits','[]')) limit 32) union all select value from jsonb_array_elements(sangrias)) e;$b$);
  if src=antes then raise exception 'encantos: começo dos golpes mudou'; end if;
  antes:=src;src:=replace(src,$a$      for g in select value from jsonb_array_elements(coalesce(x->'hits','[]')) limit 32 loop$a$,
$b$      for g in (select jsonb_build_array(value->0,value->1,value->2) from jsonb_array_elements(coalesce(x->'hits','[]')) limit 32) union all select value from jsonb_array_elements(sangrias) loop$b$);
  if src=antes then raise exception 'encantos: laço dos golpes mudou'; end if;
  antes:=src;src:=replace(src,$a$        select r.st,r.aceito into st,aceito from rp_pixel_private.gastar(st,mob.i::text,(g->>2)::numeric) r;
        if aceito<=0 then continue; end if;
        acertou:=true;$a$,
$b$        aceito:=0;
        if jsonb_array_length(g)=3 then
          select r.st,r.aceito into st,aceito from rp_pixel_private.gastar(st,mob.i::text,(g->>2)::numeric) r;
          if aceito<=0 then continue; end if;
          acertou:=true;
        end if;$b$);
  if src=antes then raise exception 'encantos: saldo do golpe mudou'; end if;
  antes:=src;src:=replace(src,$a$        dano:=aceito*(unidade->>mob.kind)::numeric;
        grau:=rp_pixel_private.elite_grade(mob.i,mob.generation);
        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);
        if random()*100$a$,
$b$        grau:=rp_pixel_private.elite_grade(mob.i,mob.generation);
        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);
        if aceito=0 then dano:=(g->>3)::numeric;sangrou:=sangrou||jsonb_build_array(jsonb_build_array(mob.i,greatest(1,round(dano)),mob.generation));
        else dano:=aceito*(unidade->>mob.kind)::numeric*case when grau>0 then 1+coalesce((f->>'elite')::numeric,0)/100 else 1 end; end if;
        if aceito>0 and random()*100$b$);
  if src=antes then raise exception 'encantos: dano do golpe mudou'; end if;
  antes:=src;src:=replace(src,$a$        -- A vida no banco usa as unidades do mapa.$a$,
$b$        if aceito>0 and random()*100<coalesce((f->>'sangra')::numeric,0) then
          st:=rp_pixel_private.sangrar_poe(st,mob.i::text,mob.generation::text,dano,agora);sangrou:=sangrou||jsonb_build_array(jsonb_build_array(mob.i,0,mob.generation)); end if;
        -- A vida no banco usa as unidades do mapa.$b$);
  if src=antes then raise exception 'encantos: vida da criatura mudou'; end if;

  -- Eco pessoal.
  antes:=src;src:=replace(src,$a$    if vivo is not null and x<>'{}' then
      for g in$a$,$b$    select s.st,s.golpes into st,sangrias from rp_pixel_private.sangrar(st,agora,'eco') s;
    if vivo is not null and (x<>'{}' or sangrias<>'[]') then
      for g in select value from jsonb_array_elements(sangrias) loop
        if g->>1 is distinct from vivo->>'id' then continue; end if;
        dano:=greatest(1,round((g->>3)::numeric));vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-dano)));
        sangrou:=sangrou||jsonb_build_array(jsonb_build_array('eco',dano));
      end loop;
      for g in$b$);
  if src=antes then raise exception 'encantos: Eco mudou'; end if;
  antes:=src;src:=replace(src,$a$        dano:=aceito*rp_pixel_private.forca(f,m);$a$,$b$        dano:=aceito*rp_pixel_private.forca(f,m)*(1+coalesce((f->>'elite')::numeric,0)/100);$b$);
  if src=antes then raise exception 'encantos: golpe no Eco mudou'; end if;
  antes:=src;src:=replace(src,$a$        vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-greatest(1,round(dano)))));$a$,
$b$        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'eco',vivo->>'id',dano,agora);sangrou:=sangrou||'[["eco",0]]'::jsonb; end if;
        vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-greatest(1,round(dano)))));$b$);
  if src=antes then raise exception 'encantos: vida do Eco mudou'; end if;

  -- Sala de chefe.
  antes:=src;src:=replace(src,$a$    dano:=coalesce((st->>'sobra')::numeric,0);$a$,$b$    dano:=coalesce((st->>'sobra')::numeric,0);
    select s.st,s.golpes into st,sangrias from rp_pixel_private.sangrar(st,agora,'sala') s;
    if m.id is not null and sangrias->0->>1=payload->>'run' then
      total:=greatest(1,round((sangrias->0->>3)::numeric));dano:=dano+total;sangrou:=jsonb_build_array(jsonb_build_array('sala',total)); end if;$b$);
  if src=antes then raise exception 'encantos: sobra da sala mudou'; end if;
  antes:=src;src:=replace(src,$a$        total:=aceito*rp_pixel_private.forca(f,m);$a$,$b$        total:=aceito*rp_pixel_private.forca(f,m)*(1+coalesce((f->>'elite')::numeric,0)/100);$b$);
  if src=antes then raise exception 'encantos: golpe na sala mudou'; end if;
  antes:=src;src:=replace(src,$a$        dano:=dano+greatest(1,round(total));$a$,$b$        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'sala',payload->>'run',total,agora);sangrou:=sangrou||'[["sala",0]]'::jsonb; end if;
        dano:=dano+greatest(1,round(total));$b$);
  if src=antes then raise exception 'encantos: dano na sala mudou'; end if;
  antes:=src;src:=replace(src,$a$'criticos',criticos,$a$,$b$'criticos',criticos,'sangrias',sangrou,$b$);
  if src=antes then raise exception 'encantos: resposta mudou'; end if;
  execute src;
 end if;
end $migration$;

-- Quem voltou de desfazer-encantos.sql recupera o encantamento inteiro, guardado em en_v2 / pe_v2.
update rp_pixel_private.world_accounts w set rev=w.rev+1,data=jsonb_set(w.data,'{characters}',(select jsonb_object_agg(h.key,
  case when jsonb_typeof(h.value->'joias')='object' then h.value||jsonb_build_object('joias',(select coalesce(jsonb_object_agg(j.key,
    (j.value-'en_v2'-'pe_v2')||case when j.value ? 'en_v2' then jsonb_build_object('en',j.value->'en_v2') else '{}' end||case when j.value ? 'pe_v2' then jsonb_build_object('pe',j.value->'pe_v2') else '{}' end),'{}')
    from jsonb_each(h.value->'joias') j)) else h.value end) from jsonb_each(w.data->'characters') h))
 where jsonb_typeof(w.data->'characters')='object' and w.data->>'characters' ~ '"(en|pe)_v2"';
