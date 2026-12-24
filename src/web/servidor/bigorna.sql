-- Bigorna do Ferreiro e mesa da Alquimista (pedido do dono, 23/12/2026).
--  1. Forja na bigorna: a peça vem do corpo (`slot`) ou da mochila (`posicao` + `item`). Custos, chances, materiais, Energia do
--     Ferreiro e encaixes no +3, +6 e +9 continuam os de oficios.sql.
--  2. Imbuimento (antes "passiva" da Poeira Estelar), na mesa da Alquimista, em casa. O jogador escolhe o bônus, sem sorteio e sem
--     falha. Custo e duração em cat_config 'imbuimento': 20 de Poeira e 100 + 30 × nível da peça em ouro; 12 horas de caça.
--     O tempo fica em star_wallets.marks[marca].resta (segundos) e corre no sync, só fora de casa, com a peça vestida e o jogo
--     aberto; star_wallets.contado é a hora da última conta. Renovar volta para 12 h, sem somar; trocar apaga o anterior; os dois
--     cobram de novo. Quando acaba, a peça volta ao normal. Peça vendida no Mercado leva o tempo que resta (marca_dados).
--  3. Peças que já tinham passiva ganham 12 horas cheias agora e depois acabam como as outras.
--  4. A inscrição antiga pela função da Poeira (stellar_command 'inscribe', 10 de Poeira e para sempre) sai.
--  5. Encantadora nova: um encantamento por peça, com raridade (Comum, Incomum, Raro, Épico, Lendário). `encantar_rolar` gasta
--     ouro e, se vier, um selo (Comum, Incomum, Raro, Arcano = Épico, Lendário): cada nível de selo soma 1% em cada raridade
--     acima de Comum (cat_config 'encantamento'). Peça que já tem encantamento guarda o novo em c.joias[marca].pe até o jogador
--     escolher (`encantar_escolher`, novo=true fica com o novo). atributos_peca soma c.joias[marca].en na ficha.
--     Selos caem de Elite pelo grau (1 Comum, 2 Incomum, 3 Raro, 4 Arcano) e o Lendário de chefe (30%) e de Eco (10%).
-- O Despertar do Eco continua igual. Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
-- Volta: desfazer-bigorna.sql.

-- Cópia do que vai mudar, para desfazer-bigorna.sql (só na primeira vez).
create table if not exists rp_pixel_private.copia_bigorna(nome text primary key, def text not null, quando timestamptz not null default clock_timestamp());
alter table rp_pixel_private.copia_bigorna enable row level security;
revoke all on rp_pixel_private.copia_bigorna from public,anon,authenticated;
insert into rp_pixel_private.copia_bigorna(nome,def)
select p.oid::regprocedure::text,pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='rp_pixel_private' and p.proname in('jogo_command','ficha_base','stellar_command','atributos_peca','premiar')
on conflict(nome) do nothing;

-- Tabela do imbuimento. `escolhas`: bônus possíveis por tipo de peça (as chaves de estrelas.js); `outros` para o que não está na lista.
insert into rp_pixel_private.cat_config(chave,valor) values('imbuimento',$cfg${"versao":1,"poeira":20,"ouro":100,"ouroNivel":30,"duracao":43200,"aviso":1800,
 "escolhas":{"weapon":["power","critical","leech"],"hands":["power","critical","leech"],"wrist":["power","critical","leech"],
  "helmet":["physical","element","death"],"chest":["physical","element","death"],"offhand":["physical","element","death"],"back":["physical","element","death"],
  "ring":["mana","vitality"],"neck":["mana","vitality"],"ear":["mana","vitality"],"legs":["stride","freedom"],"boots":["stride","freedom"],
  "outros":["vitality","mana","physical"]}}$cfg$::jsonb)
on conflict(chave) do nothing;

alter table rp_pixel_private.star_wallets add column if not exists contado timestamptz;

-- Selos da Encantadora (o Selo Arcano já existe e é o Épico).
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select v.id,v.id,null,1,f.classes,0,true,false,false,null,null,null,v.r,f.grupo,null,0,v.venda,null,null,null,'{}'::jsonb
from rp_pixel_private.cat_itens f,(values('selo-comum',0,60),('selo-incomum',1,150),('selo-raro',2,350),('selo-lendario',4,2000)) v(id,r,venda)
where f.id='selo-arcano'
on conflict(id) do update set raridade=excluded.raridade,venda=excluded.venda,grupo=excluded.grupo;
-- Encantadora: chances da raridade (Comum a Lendário, em %), multiplicador do valor, bônus de cada selo e o que cada peça pode
-- ganhar (as mesmas listas de afixos.js → POOL). A mesma tabela fica em oficios.js (ENCANTO_CFG) para a tela mostrar.
insert into rp_pixel_private.cat_config(chave,valor) values('encantamento',$cfg${"versao":1,"chances":[55,28,12,4,1],"mult":[1,1.25,1.5,2,2.6],
 "selos":{"selo-comum":1,"selo-incomum":2,"selo-raro":3,"selo-arcano":4,"selo-lendario":5},"ouro":100,"ouroNivel":30,
 "pool":{"weapon":["crit","haste","fisico","roubo","bonus"],"offhand":["hp","cura","crit","resist"],"helmet":["hp","mp","resist","crit"],"chest":["hp","resist","mp"],
  "legs":["hp","resist","move"],"hands":["crit","haste","hp","resist"],"boots":["move","hp","resist"],"ring":["crit","roubo","fisico","hp","mp","resist"],"neck":["mp","cura","hp","resist","crit"]}}$cfg$::jsonb)
on conflict(chave) do nothing;

do $migration$
declare src text; antes text; p1 int; p2 int;
begin
 -- Ficha: só conta o imbuimento que ainda tem tempo.
 src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
 if position('resta' in src)=0 then
  antes:=src;src:=replace(src,$a$where u.marca is not null and w.marks->u.marca->>'piece'=u.base and w.marks->u.marca->>'slot'=u.slot)$a$,
    $b$where u.marca is not null and w.marks->u.marca->>'piece'=u.base and w.marks->u.marca->>'slot'=u.slot and coalesce((w.marks->u.marca->>'resta')::numeric,0)>0)$b$);
  if src=antes then raise exception 'bigorna: ficha_base mudou'; end if;
  execute src;
 end if;

 -- A inscrição antiga pela função da Poeira deixa de existir (o imbuimento é de jogo_command).
 src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
 if position($a$elsif op='inscribe' then err:='invalid';$a$ in src)=0 then
  antes:=src;src:=replace(src,$a$     elsif choice is null or not (choice=any(case$a$,$b$     elsif op='inscribe' then err:='invalid';
     elsif choice is null or not (choice=any(case$b$);
  if src=antes then raise exception 'bigorna: stellar_command mudou'; end if;
  execute src;
 end if;

 -- O encantamento da peça entra na ficha.
 src:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
 if position($a$jo->'en'$a$ in src)=0 then
  antes:=src;src:=replace(src,$a$  e:=jo->>'el';$a$,$b$  if jsonb_typeof(jo->'en')='object' and jo->'en' ? 'k' then
    a:=rp_pixel_private.somar_afixos(a,case when jo->'en'->>'k' in('bonus','resist') then jsonb_build_object(jo->'en'->>'k',jsonb_build_object(jo->'en'->>'e',(jo->'en'->>'v')::numeric))
      else jsonb_build_object(jo->'en'->>'k',(jo->'en'->>'v')::numeric) end,1);
  end if;
  e:=jo->>'el';$b$);
  if src=antes then raise exception 'bigorna: atributos_peca mudou'; end if;
  execute src;
 end if;

 -- Selos por raridade: de Elite pelo grau, o Lendário de chefe e de Eco.
 src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
 if position('selo-lendario' in src)=0 then
  antes:=src;src:=replace(src,$a$case when grau>0 and random()<least(1,.15*taxa) then 'selo-arcano' end,case when m.chefe then 'nucleo-de-ruptura' end],null) loop$a$,
    $b$case when grau>0 and random()<least(1,.15*taxa) then (array['selo-comum','selo-incomum','selo-raro','selo-arcano'])[least(grau,4)] end,case when m.chefe then 'nucleo-de-ruptura' end,
        case when m.chefe and random()<least(1,.3*taxa) then 'selo-lendario' end],null) loop$b$);
  if src=antes then raise exception 'bigorna: saque de selos mudou'; end if;
  antes:=src;src:=replace(src,$a$    if random()<least(1,.2*taxa) and not rp_pixel_private.cheia(c->'bag','nucleo-de-ruptura',espaco) then$a$,
    $b$    if random()<least(1,.1*taxa) and not rp_pixel_private.cheia(c->'bag','selo-lendario',espaco) then
      c:=rp_pixel_private.guardar(c,'selo-lendario');itens:=itens||to_jsonb('selo-lendario'::text); end if;
    if random()<least(1,.2*taxa) and not rp_pixel_private.cheia(c->'bag','nucleo-de-ruptura',espaco) then$b$);
  if src=antes then raise exception 'bigorna: saque do Eco mudou'; end if;
  execute src;
 end if;

 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('cat_config where chave=''imbuimento''' in src)=0 then
  antes:=src;src:=replace(src,$a$carteira rp_pixel_private.star_wallets%rowtype;$a$,$b$carteira rp_pixel_private.star_wallets%rowtype; onde int; acabou boolean:=false; corre numeric; en_k text; en_r int; en_v numeric;$b$);
  if src=antes then raise exception 'bigorna: declarações mudaram'; end if;
  -- A mesa da Alquimista fica em casa.
  antes:=src;src:=replace(src,$a$'reencantar','selar','infundir') and not na_vila$a$,$b$'reencantar','selar','infundir','inscrever','encantar_rolar','encantar_escolher') and not na_vila$b$);
  if src=antes then raise exception 'bigorna: lista da casa mudou'; end if;
  antes:=src;src:=replace(src,$a$'forjar','reencantar','selar','infundir') then$a$,$b$'forjar','reencantar','selar','infundir','encantar_rolar','encantar_escolher') then$b$);
  if src=antes then raise exception 'bigorna: recálculo da ficha mudou'; end if;
  antes:=src;src:=replace(src,$a$t.id not in('ferro-ritual','aco-estelar','selo-arcano','nucleo-de-ruptura')$a$,$b$t.id not in('ferro-ritual','aco-estelar','selo-arcano','nucleo-de-ruptura','selo-comum','selo-incomum','selo-raro','selo-lendario')$b$);
  if src=antes then raise exception 'bigorna: venda de espólio mudou'; end if;
  -- Encantadora nova.
  antes:=src;src:=replace(src,$a$  elsif op in('reencantar','selar','infundir') then$a$,$b$  elsif op in('encantar_rolar','encantar_escolher') then
    -- Encantadora: um encantamento por peça (c.joias[marca].en = {k, v, r, e}), na peça vestida (`slot`) ou da mochila (`posicao`).
    -- encantar_rolar: ouro (100 + 30 × nível) e, se vier `selo`, 1 selo; a raridade sai das chances de cat_config 'encantamento'
    -- com +1% por nível do selo em cada raridade acima de Comum (o Comum perde o que as outras ganham). O tipo sai da lista da
    -- peça e o valor é o de afixos.js × multiplicador da raridade. Com encantamento na peça, o novo espera em .pe.
    -- encantar_escolher: `novo` true fica com o novo; false mantém o antigo. Enquanto houver escolha, não rola de novo.
    g:=(select valor from rp_pixel_private.cat_config where chave='encantamento');
    onde:=case when payload ? 'posicao' then n end;
    if payload ? 'posicao' then x:=b->'bolsa'->onde; else k:=payload->>'slot'; x:=b->'eq'->k; end if;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    if i.id is null or i.id is distinct from payload->>'item' or (payload ? 'posicao' and (onde is null or onde<0)) then erro:='mudou';
    elsif g->'pool'->i.slot is null or coalesce(i.eco,false) then erro:='nao_encanta';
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
          if material is not null then
            b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=material order by e.o) r
              from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=material and v.r=1)));
          end if;
          -- a peça fica com a marca, no lugar dela (a mochila só perdeu o selo; a posição da peça é procurada pela marca)
          if onde is not null then
            onde:=coalesce((select (e.o-1)::int from jsonb_array_elements(b->'bolsa') with ordinality e(value,o) where e.value->>1=marca limit 1),
              case when material is not null and exists(select from jsonb_array_elements(c->'bag') with ordinality e(value,o) where e.value#>>'{}'=material and e.o-1<onde) then onde-1 else onde end);
            b:=jsonb_set(b,array['bolsa',onde::text],jsonb_build_array(i.id,marca));
          else b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca)); end if;
          total:=random()*100;en_r:=0;dano:=0;
          for n in reverse 4..1 loop
            dano:=dano+(g->'chances'->>n)::numeric+grau;
            if total<dano then en_r:=n;exit; end if;
          end loop;
          select x2 into en_k from jsonb_array_elements_text(g->'pool'->i.slot) x2 order by random() limit 1;
          n:=greatest(1,coalesce(i.nivel,1));
          en_v:=case en_k when 'hp' then round(4+n*1.2) when 'mp' then round(3+n*.8) when 'crit' then 1+floor(n/40.0) when 'haste' then 2+floor(n/50.0)
            when 'move' then 2+floor(n/60.0) when 'cura' then round(2+n*.3) when 'fisico' then 3+floor(n/30.0) when 'roubo' then 1+floor(n/60.0)
            when 'resist' then 3+floor(n/25.0) when 'bonus' then round(1+n*.15) end;
          en_v:=greatest(1,round(en_v*(g->'mult'->>en_r)::numeric));
          x:=jsonb_build_object('k',en_k,'v',en_v,'r',en_r);
          if en_k='bonus' then x:=x||jsonb_build_object('e',coalesce((select key from jsonb_each(case when jsonb_typeof(i.atributos->'bonus')='object' then i.atributos->'bonus' else '{}' end) limit 1),
            (array['fire','ice','holy','dark','nature','poison','magic'])[1+floor(random()*7)::int]));
          elsif en_k='resist' then x:=x||jsonb_build_object('e',(array['fire','ice','holy','dark','nature','poison','magic'])[1+floor(random()*7)::int]); end if;
          if jsonb_typeof(jo->'en')='object' then jo:=jo||jsonb_build_object('pe',x);detalhe:=jsonb_build_object('item',i.id,'marca',marca,'novo',x,'atual',jo->'en','pendente',true,'custo',golpe,'selo',material);
          else jo:=jo||jsonb_build_object('en',x);detalhe:=jsonb_build_object('item',i.id,'marca',marca,'novo',x,'pendente',false,'custo',golpe,'selo',material); end if;
          c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe);
        end if;
      end if;
      if erro is null then
        if op='encantar_escolher' then
          if onde is not null then b:=jsonb_set(b,array['bolsa',onde::text],jsonb_build_array(i.id,marca)); else b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca)); end if;
          perform rp_pixel_private.anotar(me,ch,op,(c->>'gold')::bigint,(c->>'gold')::bigint,detalhe);
        end if;
        c:=c||jsonb_build_object('joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')||jsonb_build_object(marca,jo));
      end if;
    end if;
  elsif op in('reencantar','selar','infundir') then$b$);
  if src=antes then raise exception 'bigorna: trecho da Encantadora mudou'; end if;

  -- Forja na bigorna (troca o trecho inteiro, do elsif op='forjar' até o próximo elsif).
  p1:=position($a$  elsif op='forjar' then$a$ in src);
  p2:=p1+position($a$  elsif op='comprar' then$a$ in substr(src,p1))-1;
  if p1=0 or p2<=p1 or position('Energia do Ferreiro' in substr(src,p1,p2-p1))=0 then raise exception 'bigorna: forja mudou'; end if;
  src:=substr(src,1,p1-1)||$b$  elsif op='forjar' then
    -- Forja (bigorna do Ferreiro da casa). A peça vem do corpo (`slot`) ou da mochila (`posicao`, com `item` para conferir).
    -- Dez graus; ferros: 1 até o +3, 2 até o +6, 3 depois; do +5 ao +7 também 1 Aço Estelar e do +8 ao +10 1 Núcleo de Ruptura.
    -- Do +5 em diante pode falhar (85% no +5, menos 10 por grau): gasta ouro e materiais, a peça fica como está e guarda 20 de
    -- Energia do Ferreiro (c.joias[marca].e); com 100 o grau seguinte não falha. Nos graus +3, +6 e +9 a peça ganha um encaixe
    -- de jóia, até 1 + raridade/2 (no máximo 3). A peça ganha marca se ainda não tiver.
    onde:=case when payload ? 'posicao' then n end;
    if payload ? 'posicao' then k:=null; x:=b->'bolsa'->onde; else k:=payload->>'slot'; x:=b->'eq'->k; end if;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    grau:=coalesce(nullif(split_part(i.id,'~',2),'')::int,0)+1;
    n:=case when grau<=3 then 1 when grau<=6 then 2 else 3 end;
    material:=case when grau between 5 and 7 then 'aco-estelar' when grau>=8 then 'nucleo-de-ruptura' end;
    marca:=x->>1;
    jo:=case when marca is not null and jsonb_typeof(c->'joias'->marca)='object' then c->'joias'->marca end;
    if i.id is null or (payload ? 'item' and i.id is distinct from payload->>'item') or (payload ? 'posicao' and (onde is null or onde<0)) then erro:='mudou';
    elsif i.forja is null then erro:='forja_maxima';
    elsif (select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0='ferro-ritual')<n then erro:='sem_ferro';
    elsif material is not null and not exists(select from jsonb_array_elements(b->'bolsa') e where e.value->>0=material) then
      erro:=case material when 'aco-estelar' then 'sem_aco' else 'sem_nucleo' end;
    elsif (c->>'gold')::bigint<i.forja_custo then erro:='sem_ouro';
    else
      falhou:=grau>=5 and coalesce((jo->>'e')::int,0)<100 and random()>=(85-10*(grau-5))/100.0;
      marca:=coalesce(marca,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      jo:=coalesce(jo,jsonb_build_object('s',0,'p','[]'::jsonb));
      golpe:=coalesce((jo->>'s')::int,0);
      if falhou then jo:=jo||jsonb_build_object('e',least(100,coalesce((jo->>'e')::int,0)+20));
      else
        jo:=jo-'e';
        if grau in(3,6,9) and golpe<least(3,1+coalesce(i.raridade,0)/2) then jo:=jo||jsonb_build_object('s',golpe+1); end if;
      end if;
      -- A peça muda no lugar dela antes de os materiais saírem da mochila (a saída mexe nas posições).
      x:=jsonb_build_array(case when falhou then i.id else i.forja end,marca);
      if onde is not null then b:=jsonb_set(b,array['bolsa',onde::text],x); else b:=jsonb_set(b,array['eq',k],x); end if;
      b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0='ferro-ritual' order by e.o) r
        from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0='ferro-ritual' and v.r<=n)));
      if material is not null then
        b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=material order by e.o) r
          from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=material and v.r=1)));
      end if;
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-i.forja_custo,
        'joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')||jsonb_build_object(marca,jo));
      detalhe:=jsonb_build_object('item',i.forja,'antes',i.id,'marca',marca,'custo',i.forja_custo,'falhou',falhou,'grau',grau,'material',material,
        'energia',coalesce((jo->>'e')::int,0),'encaixe',coalesce((jo->>'s')::int,0)>golpe);
    end if;
$b$||substr(src,p2);

  -- Imbuimento (mesa da Alquimista). O Despertar do Eco segue pelo trecho antigo.
  antes:=src;src:=replace(src,$a$  elsif op in('inscrever','despertar') then
    k:=payload->>'slot'; x:=b->'eq'->k;$a$,$b$  elsif op='inscrever' then
    -- Imbuimento: a peça vestida (`slot`) ou da mochila (`posicao`) ganha o bônus `escolha` por 12 horas de caça.
    -- Custo e duração em cat_config 'imbuimento'. Sem sorteio. Renovar volta para 12 h e trocar apaga o anterior; os dois cobram.
    g:=(select valor from rp_pixel_private.cat_config where chave='imbuimento');
    onde:=case when payload ? 'posicao' then n end;
    if payload ? 'posicao' then x:=b->'bolsa'->onde; else k:=payload->>'slot'; x:=b->'eq'->k; end if;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    golpe:=(g->>'ouro')::int+(g->>'ouroNivel')::int*coalesce(i.nivel,1);
    select * into carteira from rp_pixel_private.star_wallets where owner_id=me and hero=ch for update;
    if i.id is null or i.id is distinct from payload->>'item' or i.slot is null or (payload ? 'posicao' and (onde is null or onde<0)) then erro:='mudou';
    elsif not (coalesce(g->'escolhas'->i.slot,g->'escolhas'->'outros') ? coalesce(payload->>'escolha','')) then erro:='imbuimento_invalido';
    elsif coalesce(carteira.dust,0)<(g->>'poeira')::int then erro:='sem_poeira';
    elsif (c->>'gold')::bigint<golpe then erro:='sem_ouro';
    else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      x:=jsonb_build_array(i.id,marca);
      if onde is not null then b:=jsonb_set(b,array['bolsa',onde::text],x); else b:=jsonb_set(b,array['eq',k],x); end if;
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe);
      update rp_pixel_private.star_wallets w set dust=w.dust-(g->>'poeira')::int,revision=w.revision+1,
        marks=w.marks||jsonb_build_object(marca,coalesce(w.marks->marca,'{}')||jsonb_build_object('piece',i.base,'slot',i.slot,'choice',payload->>'escolha','resta',(g->>'duracao')::int))
        where w.owner_id=me and w.hero=ch;
      detalhe:=jsonb_build_object('item',i.id,'marca',marca,'escolha',payload->>'escolha','custo',golpe,'poeira',(g->>'poeira')::int,
        'renovou',carteira.marks->marca->>'choice' is not distinct from payload->>'escolha','trocou',carteira.marks->marca->>'choice');
    end if;
  elsif op='despertar' then
    k:=payload->>'slot'; x:=b->'eq'->k;$b$);
  if src=antes then raise exception 'bigorna: trecho da Poeira mudou'; end if;
  antes:=src;src:=replace(src,$a$  if op in('inscrever','despertar') then
    res:=rp_pixel_private.stellar_command($a$,$b$  if op='inscrever' then
    select * into carteira from rp_pixel_private.star_wallets where owner_id=me and hero=ch;
    res:=jsonb_build_object('stellar',jsonb_build_object('dust',coalesce(carteira.dust,0),'marks',coalesce(carteira.marks,'{}'),'tag',carteira.active_tag,
      'start',coalesce(floor(extract(epoch from carteira.activated)*1000),0),'now',floor(extract(epoch from t)*1000),'revision',coalesce(carteira.revision,0),'earned',0,
      'contado',floor(extract(epoch from carteira.contado)*1000),'imbuimento',g));
  elsif op='despertar' then
    res:=rp_pixel_private.stellar_command($b$);
  if src=antes then raise exception 'bigorna: chamada da Poeira mudou'; end if;
  -- A janela da Poeira recebe também o tempo e a tabela.
  antes:=src;src:=replace(src,$a$    return rp_pixel_private.stellar_command('status',jsonb_build_object('lease',tab,'class_id',ch));$a$,
    $b$    res:=rp_pixel_private.stellar_command('status',jsonb_build_object('lease',tab,'class_id',ch));
    return jsonb_set(res,'{stellar}',(res->'stellar')||jsonb_build_object('imbuimento',(select valor from rp_pixel_private.cat_config where chave='imbuimento'),
      'contado',(select floor(extract(epoch from w.contado)*1000) from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch)));$b$);
  if src=antes then raise exception 'bigorna: estado da Poeira mudou'; end if;

  -- O relógio do imbuimento, no sync.
  antes:=src;src:=replace(src,$a$        on conflict(owner_id,hero) do update set dust=star_wallets.dust+poeira,revision=star_wallets.revision+1;
    end if;
    -- 4. Eco pessoal$a$,$b$        on conflict(owner_id,hero) do update set dust=star_wallets.dust+poeira,revision=star_wallets.revision+1;
    end if;
    -- 3b. Imbuimentos (bigorna.sql): o tempo corre só na caça, fora de casa, com a peça vestida e o jogo aberto. A conta é de minuto
    --     em minuto; mais de 3 minutos entre duas contas (jogo fechado ou parado) não contam. Quando acaba, sai o bônus.
    select * into carteira from rp_pixel_private.star_wallets where owner_id=me and hero=ch;
    if carteira.owner_id is not null and coalesce(carteira.contado,'-infinity'::timestamptz)<=t-interval '60 seconds'
       and exists(select from jsonb_each(carteira.marks) e where e.value ? 'resta') then
      corre:=case when carteira.contado is null or a.y<1536 then 0 else extract(epoch from t-carteira.contado) end;
      if corre>180 then corre:=0; end if;
      x:=carteira.marks;
      if corre>0 then
        for k in select distinct e.value from jsonb_each_text(coalesce(c->'starKeys'->'equipment','{}')) e where (x->e.value) ? 'resta' loop
          if (x->k->>'resta')::numeric<=corre then x:=jsonb_set(x,array[k],(x->k)-'choice'-'resta');acabou:=true;
          else x:=jsonb_set(x,array[k],(x->k)||jsonb_build_object('resta',round((x->k->>'resta')::numeric-corre))); end if;
        end loop;
      end if;
      update rp_pixel_private.star_wallets set marks=x,contado=t,revision=revision+case when acabou then 1 else 0 end where owner_id=me and hero=ch;
      if acabou then f:=rp_pixel_private.fazer_ficha(me,ch,c); end if;
    end if;
    -- 4. Eco pessoal$b$);
  if src=antes then raise exception 'bigorna: Poeira do sync mudou'; end if;
  antes:=src;src:=replace(src,$a$    if poeira>0 or payload->>'stellar'='true' then$a$,$b$    if acabou then res:=res||jsonb_build_object('ficha',f); end if;
    if poeira>0 or acabou or payload->>'stellar'='true' then$b$);
  if src=antes then raise exception 'bigorna: resposta do sync mudou'; end if;
  antes:=src;src:=replace(src,$a$'revision',coalesce(carteira.revision,0),'earned',poeira));$a$,
    $b$'revision',coalesce(carteira.revision,0),'earned',poeira,'contado',floor(extract(epoch from carteira.contado)*1000),
        'imbuimento',(select valor from rp_pixel_private.cat_config where chave='imbuimento')));$b$);
  if src=antes then raise exception 'bigorna: Poeira na resposta do sync mudou'; end if;
  execute src;
 end if;
end $migration$;

-- Quem já tinha passiva ganha 12 horas cheias de caça a partir de agora (na carteira e nas peças à venda no Mercado).
update rp_pixel_private.star_wallets w set revision=w.revision+1,contado=null,
  marks=(select jsonb_object_agg(e.key,case when e.value ? 'choice' and not e.value ? 'resta' then e.value||jsonb_build_object('resta',43200) else e.value end) from jsonb_each(w.marks) e)
 where exists(select from jsonb_each(w.marks) e where e.value ? 'choice' and not e.value ? 'resta');
update rp_pixel_private.mercado set marca_dados=marca_dados||jsonb_build_object('resta',43200)
 where marca_dados ? 'choice' and not marca_dados ? 'resta';
