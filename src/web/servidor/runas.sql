-- Runas do Caderno de Caça (27/12/2026, pedido do dono: "no bestiario o cara vai fazendo e vai ganhando pontos com esse pontos ele compra runa que da dano
-- sagrado sei lá coisas do tipo, vão ter diversos tipos de runas ele ver o que é melhor ele comprar e usar").
-- Pontos: cada grau aberto no Caderno vale pontos. Não ficam guardados: são contados das páginas (caderno_pontos), então quem já caçou já tem os dele, e o
-- que se gastou é o que ele pagou pelas runas que tem. Runas: na conta do herói, em "runas": {"tem": {"fogo": 2}, "usa": ["fogo"], "pago": {"fogo": 600}}; reset e exclusão levam
-- junto, e a cópia diária guarda com o resto. Quantas dá para usar depende dos pontos já ganhos (vagas).
-- Números em cat_config 'runas', a mesma cópia de runas.json (servidor/teste/runas.cjs confere):
--   pontos de cada grau por tipo de monstro (comum, dungeon e ruptura, chefe) e, no comum, peso pelo nível dele · custo de cada nível de runa (100, 500 e 1000 desde 29/12/2026, pedido do dono; era 20, 100 e 400) · volta: segundos entre dois golpes da mesma runa
--   ataque: v% do ataque como dano do elemento, num golpe a cada volta; passa pela defesa mágica (no impacto, pela física) e pela fraqueza do monstro
--   defesa (guarda, vento, vida): o jogo aplica, como nas passivas dos conjuntos · caça (mana, mira, ouro, saber): entram na ficha
-- Vale contra monstro, Eco e chefe; nunca entre jogadores. Só o servidor decide quando a runa bate: a resposta traz "runas": [[monstro, runa, dano, geração]].
-- Entra depois de caderno.sql. Rodar de novo não muda nada; se um trecho não bater, nada é aplicado. Nenhuma conta ou item é alterado.
-- Rode de novo se um script recriar jogo_command ou fazer_ficha. Volta: desfazer-runas.sql, antes de desfazer-caderno.sql.
begin;
insert into rp_pixel_private.cat_config(chave,valor) values('runas','{"versao":1,"pontos":{"comum":[0,2,15,40],"dungeon":[0,5,40,140],"chefe":[3,20,60,200]},"peso":[[1,1],[30,2],[100,3]],"vagas":[0,150,600],"custo":[100,500,1000],"antes":[20,100,400],"volta":60,"runas":{"fogo":{"fam":"ataque","el":"fire","v":[30,45,60]},"gelo":{"fam":"ataque","el":"ice","v":[30,45,60]},"sagrada":{"fam":"ataque","el":"holy","v":[30,45,60]},"sombra":{"fam":"ataque","el":"dark","v":[30,45,60]},"veneno":{"fam":"ataque","el":"poison","v":[30,45,60]},"terra":{"fam":"ataque","el":"nature","v":[30,45,60]},"impacto":{"fam":"ataque","el":"blunt","v":[30,45,60]},"guarda":{"fam":"defesa","ef":"guarda","v":[2,3,4]},"vento":{"fam":"defesa","ef":"esquiva","v":[2,3,4]},"vida":{"fam":"defesa","ef":"abate","v":[1,1.5,2]},"mana":{"fam":"caca","ef":"mana","v":[1,2,3]},"mira":{"fam":"caca","ef":"crit","v":[1,2,3]},"ouro":{"fam":"caca","ef":"ouro","v":[2,3,5]},"saber":{"fam":"caca","ef":"xp","v":[2,3,5]}}}')
  on conflict(chave) do update set valor=excluded.valor;

-- Pontos que o herói já ganhou, pelas páginas que abriu. A linha '_credito' da tabela não é monstro: são os pontos que faltavam a quem tinha gasto mais do que as
-- páginas dele passaram a dar quando os graus ficaram mais longos (29/12/2026). Some junto com o caderno, no reset e na exclusão.
create or replace function rp_pixel_private.caderno_pontos(me uuid,ch text) returns int language sql stable set search_path to '' as $f$
  select coalesce(sum(case t.tipo when 'comum' then (select (x.value->>1)::int from jsonb_array_elements(g.valor->'peso') x where (x.value->>0)::int<=m.nivel order by (x.value->>0)::int desc limit 1) else 1 end
    *(select coalesce(sum(p.v::int),0) from jsonb_array_elements_text(g.valor->'pontos'->t.tipo) with ordinality p(v,o) where p.o<=(select count(*) from jsonb_array_elements_text(d.valor->'degraus'->t.tipo) x where x.value::int<=c.n))),0)::int
    +coalesce((select q.n from rp_pixel_private.caderno q where q.user_id=me and q.heroi=ch and q.criatura='_credito'),0)
  from rp_pixel_private.caderno c join rp_pixel_private.caderno_tipos() t on t.id=c.criatura join rp_pixel_private.cat_criaturas m on m.id=c.criatura
    join rp_pixel_private.cat_config g on g.chave='runas' join rp_pixel_private.cat_config d on d.chave='caderno' where c.user_id=me and c.heroi=ch
$f$;
-- O que as runas já custaram: o que a conta pagou ("pago"). Quem comprou antes de 29/12/2026 não tem isso anotado, e vale a tabela daquela época ("antes"):
-- mudar o preço não deixa ninguém devendo.
create or replace function rp_pixel_private.runa_gasto(r jsonb,g jsonb) returns int language sql immutable set search_path to '' as $f$
  select coalesce(sum(coalesce((r->'pago'->>e.key)::int,(select sum(x.v::int) from jsonb_array_elements_text(g->'antes') with ordinality x(v,o) where x.o<=e.value::int))),0)::int
  from jsonb_each_text(case when jsonb_typeof(r->'tem')='object' then r->'tem' else '{}' end) e where g->'runas' ? e.key
$f$;
-- {acao: comprar | usar | tirar, runa, custo (o preço que a tela mostrou), sai (a runa que cede o lugar)}. Comprar a primeira vez já põe em uso, se houver vaga.
create or replace function rp_pixel_private.runa_mexe(me uuid,ch text,inout c jsonb,payload jsonb,out erro text,out detalhe jsonb) returns record language plpgsql stable set search_path to '' as $f$
declare g jsonb; r jsonb; k text:=payload->>'runa'; nv int; preco int; pontos int; vagas int; usa jsonb;
begin
  detalhe:='{}'; select s.valor into g from rp_pixel_private.cat_config s where s.chave='runas';
  if g is null or k is null or not g->'runas' ? k then erro:='mudou'; return; end if;
  r:=case when jsonb_typeof(c->'runas')='object' then c->'runas' else '{"tem":{},"usa":[]}' end; usa:=coalesce(r->'usa','[]'); nv:=coalesce((r->'tem'->>k)::int,0);
  if payload->>'acao'='tirar' then usa:=usa-k;
  elsif payload->>'acao' in('usar','comprar') then
    pontos:=rp_pixel_private.caderno_pontos(me,ch); select count(*) into vagas from jsonb_array_elements_text(g->'vagas') x where x.value::int<=pontos;
    if payload->>'acao'='comprar' then
      preco:=(g->'custo'->>nv)::int;
      if preco is null or payload->>'custo' is distinct from preco::text then erro:='mudou'; return; end if;
      if pontos-rp_pixel_private.runa_gasto(r,g)<preco then erro:='sem_pontos'; return; end if;
      nv:=nv+1; r:=r||jsonb_build_object('tem',coalesce(r->'tem','{}')||jsonb_build_object(k,nv),
        'pago',coalesce(r->'pago','{}')||jsonb_build_object(k,preco+rp_pixel_private.runa_gasto(jsonb_build_object('tem',jsonb_build_object(k,nv-1),'pago',coalesce(r->'pago','{}')),g))); detalhe:=jsonb_build_object('runa',k,'nivel',nv,'pontos',preco);
      if nv=1 and jsonb_array_length(usa)<vagas then usa:=usa||to_jsonb(k); end if;
    else
      if nv<1 then erro:='mudou'; return; end if;
      if not usa ? k then
        if payload->>'sai' is not null then usa:=usa-(payload->>'sai'); end if;
        if jsonb_array_length(usa)>=vagas then erro:='runa_cheia'; return; end if;
        usa:=usa||to_jsonb(k);
      end if;
    end if;
  else erro:='mudou'; return; end if;
  c:=c||jsonb_build_object('runas',r||jsonb_build_object('usa',usa));
end $f$;
-- Na ficha: as de ataque em "runas"; crítico, mana, ouro e XP pelos mesmos campos do pet. As de defesa são do jogo e não entram.
create or replace function rp_pixel_private.runa_ficha(f jsonb,c jsonb) returns jsonb language plpgsql stable set search_path to '' as $f$
declare g jsonb; r jsonb; k text; v numeric; bate jsonb:='[]'; pet jsonb; media numeric:=0;
begin
  if f is null then return f; end if;
  f:=f-'runas'; if jsonb_typeof(c->'runas'->'usa') is distinct from 'array' or c->'runas'->'usa'='[]' then return f; end if;
  select s.valor into g from rp_pixel_private.cat_config s where s.chave='runas'; if g is null then return f; end if;
  pet:=coalesce(f->'pet','{}');
  for k in select distinct u.value from (select x.value from jsonb_array_elements_text(c->'runas'->'usa') x limit jsonb_array_length(g->'vagas')) u loop
    r:=g->'runas'->k; v:=(r->'v'->>((c->'runas'->'tem'->>k)::int-1))::numeric; if v is null then continue; end if;
    if r ? 'el' then bate:=bate||jsonb_build_array(jsonb_build_object('k',k,'el',r->'el','v',v,'volta',greatest(60,(g->>'volta')::numeric))); media:=media+v/(2*greatest(60,(g->>'volta')::numeric));
    elsif r->>'ef'='crit' then f:=f||jsonb_build_object('crit',least(100,coalesce((f->>'crit')::numeric,0)+v));
    elsif r->>'ef'='mana' then f:=f||jsonb_build_object('regen',round((f->>'regen')::numeric+(f->>'mp')::numeric*v/1000,3));
    elsif r->>'ef' in('ouro','xp') then pet:=pet||jsonb_build_object(r->>'ef',coalesce((pet->>(r->>'ef'))::numeric,0)+v); end if;
  end loop;
  if pet<>'{}' then f:=f||jsonb_build_object('pet',pet); end if;
  return case when bate='[]' then f else f||jsonb_build_object('runas',bate,'passiva',coalesce((f->>'passiva')::numeric,0)+media) end;
end $f$;
-- Um golpe que o servidor aceitou: a runa que está pronta há mais tempo bate junto. Uma por vez, com um segundo entre duas; a que não fere este monstro (imune)
-- espera o próximo. `vale`: quanto o golpe perde pela diferença de nível (hunts-party.sql).
create or replace function rp_pixel_private.runa_golpe(inout st jsonb,f jsonb,m rp_pixel_private.cat_criaturas,vale numeric,agora numeric,out extra numeric,out qual text) returns record language plpgsql immutable set search_path to '' as $f$
declare s jsonb:=coalesce(st->'run','{}'); g jsonb; v numeric;
begin
  extra:=0; if coalesce((s->>'u')::numeric,0)>agora then return; end if;
  for g in select e.value from jsonb_array_elements(f->'runas') e where coalesce((s->>(e.value->>'k'))::numeric,0)<=agora order by coalesce((s->>(e.value->>'k'))::numeric,0),e.value->>'k' loop
    v:=round(rp_pixel_private.forca(jsonb_build_object('atk',f->'atk','poder',(f->>'poder')::numeric*(g->>'v')::numeric/100,'kind',g->'el','pen',f->'pen','penetra',f->'penetra'),m)*vale);
    if v>=1 then extra:=v; qual:=g->>'k'; st:=st||jsonb_build_object('run',s||jsonb_build_object(qual,agora+greatest(60,(g->>'volta')::numeric),'u',round(agora+1,2))); return; end if;
  end loop;
end $f$;
-- Ninguém fica devendo quando a conta dos pontos muda. Rodar de novo não põe nada: a dívida já foi coberta.
insert into rp_pixel_private.caderno as k(user_id,heroi,criatura,n)
  select h.user_id,h.ch,'_credito',h.falta from (select w.user_id,e.key ch,rp_pixel_private.runa_gasto(e.value->'runas',g.valor)-rp_pixel_private.caderno_pontos(w.user_id,e.key) falta
    from rp_pixel_private.cat_config g,rp_pixel_private.world_accounts w,jsonb_each(case when jsonb_typeof(w.data->'characters')='object' then w.data->'characters' else '{}' end) e
    where g.chave='runas' and jsonb_typeof(e.value->'runas'->'tem')='object') h where h.falta>0
  on conflict(user_id,heroi,criatura) do update set n=k.n+excluded.n;
revoke all on function rp_pixel_private.caderno_pontos(uuid,text),rp_pixel_private.runa_gasto(jsonb,jsonb),rp_pixel_private.runa_mexe(uuid,text,jsonb,jsonb),rp_pixel_private.runa_ficha(jsonb,jsonb),rp_pixel_private.runa_golpe(jsonb,jsonb,rp_pixel_private.cat_criaturas,numeric,numeric) from public,anon,authenticated;

do $migracao$
declare src text; k int; pares text[][]; f text; alvo record;
begin
  for alvo in select * from (values
    ('rp_pixel_private.fazer_ficha(uuid,text,jsonb)',array[[$a$select rp_pixel_private.caderno_ficha(rp_pixel_private.passiva_ficha(rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c),c),conta,heroi)$a$,$b$select rp_pixel_private.runa_ficha(rp_pixel_private.caderno_ficha(rp_pixel_private.passiva_ficha(rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c),c),conta,heroi),c)$b$]]),
    ('rp_pixel_private.jogo_command(text,jsonb)',array[[$a$  missoes jsonb; cad jsonb; /* caderno */ pend record;$a$,$b$  missoes jsonb; cad jsonb; /* caderno */ runou jsonb:='[]'; /* runas */ pend record;$b$],
      [$a$        -- A vida no banco usa as unidades do mapa. A fração vira sorteio, então a média fica exata.
        golpe:=floor($a$,$b$        if aceito>0 and f ? 'runas' then /* runas */
          select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,vale,agora) r;
          if verd>0 then dano:=dano+verd;runou:=runou||jsonb_build_array(jsonb_build_array(mob.i,k,verd,mob.generation)); elsif dano<=0 then continue; end if;
        end if;
        -- A vida no banco usa as unidades do mapa. A fração vira sorteio, então a média fica exata.
        golpe:=floor($b$],
      [$a$        vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-greatest(1,round(dano)))));$a$,$b$        if f ? 'runas' then select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,1,agora) r;
          if verd>0 then dano:=dano+verd;runou:=runou||jsonb_build_array(jsonb_build_array('eco',k,verd)); end if; end if; /* runas */
        vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-greatest(1,round(dano)))));$b$],
      [$a$||rp_pixel_private.dungeon_estado(me,ch,area,t)||case when cad is null$a$,$b$||rp_pixel_private.dungeon_estado(me,ch,area,t)||case when runou='[]' then '{}' else jsonb_build_object('runas',runou) end||case when cad is null$b$],
      [$a$'mp',st->'mp','rev',conta.rev)||case when cad is null$a$,$b$'mp',st->'mp','rev',conta.rev)||case when runou='[]' then '{}' else jsonb_build_object('runas',runou) end||case when cad is null$b$],
      [$a$  elsif op in('pet_chamar','pet_guardar') then
    k:=nullif(payload->>'pet','');$a$,$b$  elsif op='runa' then select r.c,r.erro,r.detalhe into c,erro,detalhe from rp_pixel_private.runa_mexe(me,ch,c,payload) r;
  elsif op in('pet_chamar','pet_guardar') then
    k:=nullif(payload->>'pet','');$b$],
      [$a$'encantar_escolher','pet_adotar','pet_chamar','pet_guardar') then
    f:=$a$,$b$'encantar_escolher','pet_adotar','pet_chamar','pet_guardar','runa') then
    f:=$b$]])) v(nome,trocas) loop
    f:=alvo.nome; src:=pg_get_functiondef(f::regprocedure); pares:=alvo.trocas;
    if f like '%jogo_command%' then pares:=pares||case when position('/* imune leva zero */' in src)>0 then array[[$a$        dano:=dano+case when total>0 then greatest(1,round(total)) else 0 end;
      end if;
      if jsonb_typeof(payload->'pecas')='array' then$a$,$b$        if f ? 'runas' then select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,1,agora) r;
          if verd>0 then total:=total+verd;runou:=runou||jsonb_build_array(jsonb_build_array('sala',k,verd)); end if; end if; /* runas */
        dano:=dano+case when total>0 then greatest(1,round(total)) else 0 end;
      end if;
      if jsonb_typeof(payload->'pecas')='array' then$b$],
      [$a$        if aceito>0 and dano<=0 then continue; end if; /* imune leva zero */
$a$,$b$        if aceito>0 and dano<=0 then /* imune leva zero */
          if not f ? 'runas' then continue; end if;
          select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,vale,agora) r; if verd<=0 then continue; end if; /* runas */
          dano:=verd;aceito:=-1;runou:=runou||jsonb_build_array(jsonb_build_array(mob.i,k,verd,mob.generation)); end if;
$b$],
      [$a$        if dano<=0 then continue; end if; /* imune leva zero */
$a$,$b$        if dano<=0 then /* imune leva zero */
          if f ? 'runas' then select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,1,agora) r; /* runas */
            if verd>0 then runou:=runou||jsonb_build_array(jsonb_build_array('eco',k,verd));vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-verd))); end if; end if;
          continue; end if;
$b$]]
      else array[[$a$        dano:=dano+greatest(1,round(total));
      end if;
      if jsonb_typeof(payload->'pecas')='array' then$a$,$b$        if f ? 'runas' then select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,1,agora) r;
          if verd>0 then total:=total+verd;runou:=runou||jsonb_build_array(jsonb_build_array('sala',k,verd)); end if; end if; /* runas */
        dano:=dano+greatest(1,round(total));
      end if;
      if jsonb_typeof(payload->'pecas')='array' then$b$]] end; end if;
    if position('runa_' in src)>0 then continue; end if;
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'runas: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end loop;
end $migracao$;
commit;
