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
-- O Despertar do Eco continua igual. Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
-- Volta: desfazer-bigorna.sql.

-- Cópia do que vai mudar, para desfazer-bigorna.sql (só na primeira vez).
create table if not exists rp_pixel_private.copia_bigorna(nome text primary key, def text not null, quando timestamptz not null default clock_timestamp());
alter table rp_pixel_private.copia_bigorna enable row level security;
revoke all on rp_pixel_private.copia_bigorna from public,anon,authenticated;
insert into rp_pixel_private.copia_bigorna(nome,def)
select p.oid::regprocedure::text,pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='rp_pixel_private' and p.proname in('jogo_command','ficha_base','stellar_command')
on conflict(nome) do nothing;

-- Tabela do imbuimento. `escolhas`: bônus possíveis por tipo de peça (as chaves de estrelas.js); `outros` para o que não está na lista.
insert into rp_pixel_private.cat_config(chave,valor) values('imbuimento',$cfg${"versao":1,"poeira":20,"ouro":100,"ouroNivel":30,"duracao":43200,"aviso":1800,
 "escolhas":{"weapon":["power","critical","leech"],"hands":["power","critical","leech"],"wrist":["power","critical","leech"],
  "helmet":["physical","element","death"],"chest":["physical","element","death"],"offhand":["physical","element","death"],"back":["physical","element","death"],
  "ring":["mana","vitality"],"neck":["mana","vitality"],"ear":["mana","vitality"],"legs":["stride","freedom"],"boots":["stride","freedom"],
  "outros":["vitality","mana","physical"]}}$cfg$::jsonb)
on conflict(chave) do nothing;

alter table rp_pixel_private.star_wallets add column if not exists contado timestamptz;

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

 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('cat_config where chave=''imbuimento''' in src)=0 then
  antes:=src;src:=replace(src,$a$carteira rp_pixel_private.star_wallets%rowtype;$a$,$b$carteira rp_pixel_private.star_wallets%rowtype; onde int; acabou boolean:=false; corre numeric;$b$);
  if src=antes then raise exception 'bigorna: declarações mudaram'; end if;
  -- A mesa da Alquimista fica em casa.
  antes:=src;src:=replace(src,$a$'reencantar','selar','infundir') and not na_vila$a$,$b$'reencantar','selar','infundir','inscrever') and not na_vila$b$);
  if src=antes then raise exception 'bigorna: lista da casa mudou'; end if;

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
