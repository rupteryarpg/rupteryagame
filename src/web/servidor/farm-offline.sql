-- Farm offline (pedido do dono, 29/12/2026): "eu sair do jogo e meu persoangem continuar farmando ter um tempo limite de 6 horas de estamina offiline e se
-- for vip vão ser 12 horas". Números em cat_config 'offline', explicados em offline.json.
--
-- Nada roda enquanto a pessoa está fora. Com o jogo aberto, o servidor mede o ritmo do herói naquele mapa (combate.estado → 'off'): quantos monstros ele mesmo
-- tirou de cena, contados pela vida que ele tirou (em party, só a parte dele), e quantas poções bebeu. Quando a conta volta (join, ou o primeiro sync depois
-- de o aparelho dormir com a caçada aberta), offline_pagar paga a ausência de uma vez, com as mesmas chances de `premiar`, a `ritmo` % desse ritmo:
--  · vale só no mapa normal (cópia da pessoa ou da party). Cidade, mapa PvP, dungeon, ruptura e sala de chefe não contam;
--  · a estamina é da conta: gasta uma hora por hora caçada e volta sozinha com o herói parado; o limite é o do VIP na hora em que ele saiu;
--  · as poções da mochila são gastas no ritmo medido; quando acabam, a caçada para ali. Ninguém morre offline nem perde XP;
--  · sozinho sempre: sem o extra de party, sem série de abates, sem Eco e sem dungeon;
--  · o espólio vira ouro, como já acontece com a mochila cheia (tipo trancado pelo jogador fica); peças e jóias seguem o que ele marcou em "Vender na caçada";
--  · o que sobra entra na mochila do mais raro para o mais comum; sem lugar, vale a regra de sempre (bolsa trancada, depot, e o comum não cai);
--  · o Caderno e as quests contam os mesmos monstros.
-- Cada ausência é paga uma vez: a hora de saída é a do último pedido que o servidor recebeu (combate.quando), que anda para a frente na mesma gravação em que a
-- conta é paga, com a linha da conta travada. O relógio do aparelho não entra em conta nenhuma.
-- Entra por último, depois de vip.sql. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada nem desfaz um número calibrado. Volta: desfazer-farm-offline.sql.
create table if not exists rp_pixel_private.offline(
  user_id uuid primary key references auth.users(id) on delete cascade,
  gasto numeric not null default 0 check(gasto>=0), -- segundos de estamina gastos, contados em `em`
  em timestamptz not null default clock_timestamp(),
  vende jsonb not null default '{}', -- o que cada herói marcou em "Vender na caçada": {"glad":["comum","espolio"]}
  ultimo jsonb,visto boolean not null default true); -- a última caçada offline, até a tela dizer que mostrou
alter table rp_pixel_private.offline enable row level security;
revoke all on rp_pixel_private.offline from public,anon,authenticated;
insert into rp_pixel_private.cat_config(chave,valor) values('offline','{"ligado":true,"ritmo":50,"estamina":[6,12],"volta":[18,12],"minimo":5,"medir":[5,15],"janela":30}') on conflict(chave) do nothing;

-- Quantas vezes um sorteio de chance p sai em n tentativas, sem sortear n vezes.
create or replace function rp_pixel_private.offline_sorte(n numeric,p numeric) returns int language plpgsql volatile set search_path to '' as $$
declare m numeric:=n*p; k int:=0; r float8; q float8;
begin
  if n<1 or p<=0 then return 0; elsif p>=1 then return floor(n); end if;
  if m<25 then -- poucos: conta um a um até a soma dos intervalos passar de m
    q:=exp(-m::float8);r:=random();while r>q and k<n loop k:=k+1;r:=r*random(); end loop;return least(k,floor(n)); end if;
  return greatest(0,least(floor(n),round(m+sqrt(m*(1-p))*(sqrt(-2*ln(greatest(random(),1e-12)))*cos(2*pi()*random()))::numeric)))::int;
end $$;

-- Estamina da conta numa hora: o limite, quanto resta (segundos) e se era VIP.
create or replace function rp_pixel_private.offline_estamina(conta uuid,quando timestamptz,out limite numeric,out resta numeric,out volta numeric,out vip boolean) language plpgsql stable set search_path to '' as $$
declare g jsonb; o rp_pixel_private.offline%rowtype;
begin
  select s.valor into g from rp_pixel_private.cat_config s where s.chave='offline';
  vip:=rp_pixel_private.eh_vip(conta,quando);limite:=(g->'estamina'->>vip::int)::numeric*3600;volta:=(g->'volta'->>vip::int)::numeric*3600;
  select * into o from rp_pixel_private.offline w where w.user_id=conta;
  resta:=limite-greatest(0,least(limite,coalesce(o.gasto,0))-case when o.em is null then 0 else greatest(0,extract(epoch from quando-o.em))*limite/greatest(1,volta) end); -- quem gastou 12 h e deixou de ser VIP enche as 6 no tempo de sempre
end $$;

-- O ritmo, com o jogo aberto. `off`: a = andar, em = último pedido caçando ali, s = segundos medidos, n = monstros por tipo, p = poções bebidas.
create or replace function rp_pixel_private.offline_ritmo(st jsonb,area int,copia int,passou numeric,agora numeric,morto boolean) returns jsonb language plpgsql immutable set search_path to '' as $$
declare o jsonb:=st->'off'; s numeric;
begin
  if area between 21 and 32 then return st; end if; -- dungeon e ruptura: a medida espera a volta ao mapa
  if morto or copia=0 or area<1 then return st-'off'; end if;
  if o is null or (o->>'a')::int<>area then return st||jsonb_build_object('off',jsonb_build_object('a',area,'em',round(agora),'s',0,'n','{}'::jsonb,'p','{}'::jsonb)); end if;
  s:=(o->>'s')::numeric+least(5,greatest(0,passou));
  if s>1800 then -- só lembra a última meia hora: metade do que já contou sai de uma vez
    o:=o||jsonb_build_object('n',(select coalesce(jsonb_object_agg(key,round(value::numeric/2,3)),'{}') from jsonb_each_text(o->'n')),'p',(select coalesce(jsonb_object_agg(key,round(value::numeric/2,3)),'{}') from jsonb_each_text(o->'p')));s:=s/2;
  end if;
  return st||jsonb_build_object('off',o||jsonb_build_object('em',round(agora),'s',round(s,2)));
end $$;
create or replace function rp_pixel_private.offline_soma(st jsonb,onde text,nome text,q numeric) returns jsonb language sql immutable set search_path to '' as $$
  select case when st ? 'off' then jsonb_set(st,array['off',onde,nome],to_jsonb(coalesce((st#>>array['off',onde,nome])::numeric,0)+round(q,4))) else st end $$;

-- Caça por hora, poções por hora e o que falta medir. `falta` em segundos; nulo o resto quando o herói não está caçando num mapa que vale.
create or replace function rp_pixel_private.offline_medida(estado jsonb,quando numeric,out area int,out falta numeric,out segundos numeric) language plpgsql stable set search_path to '' as $$
declare g jsonb; o jsonb:=estado->'off';
begin
  select s.valor into g from rp_pixel_private.cat_config s where s.chave='offline';
  if o is null or not coalesce((g->>'ligado')::boolean,false) or quando-(o->>'em')::numeric>15 or not exists(select from rp_pixel_private.cat_areas z where z.id=(o->>'a')::int and z.caca and z.id not between 21 and 32) then return; end if;
  area:=(o->>'a')::int;segundos:=(o->>'s')::numeric;
  falta:=greatest(0,60*(g->'medir'->>case when coalesce((estado->'morte'->>'em')::numeric,0)>quando-1800 then 1 else 0 end)::numeric-segundos);
  if falta=0 and o->'n'='{}' then falta:=60; end if;
end $$;

-- Paga a ausência. Chamada só de dentro de jogo_command, com a linha da conta travada. Devolve o resumo, ou nulo quando não havia caçada nenhuma.
create or replace function rp_pixel_private.offline_pagar(me uuid,t timestamptz) returns jsonb language plpgsql set search_path to '' as $$
declare g jsonb; comb rp_pixel_private.combate%rowtype; o jsonb; f jsonb; med record; est record; z rp_pixel_private.cat_areas%rowtype; conta rp_pixel_private.world_accounts%rowtype; ch text; c jsonb; c0 jsonb; b jsonb;
  m rp_pixel_private.cat_criaturas%rowtype; i rp_pixel_private.cat_itens%rowtype; r record; k text; x jsonb; marca text; e record;
  sai numeric; fora numeric; dura numeric; ritmo numeric; por numeric; fim text:='volta'; lv int; lv0 int; xp numeric; ganho numeric:=0; media numeric; pede numeric; resto numeric; vezes numeric;
  n int; q int; nk int; g_ int; mortos int:=0; ng int[]; soltas int[]; sobra int; espaco int; ocupa int; tem int; cabe int; taxa numeric; ouro numeric:=0; poeira int:=0; elites int:=0; p numeric; teto int; fora_ text[]; epico numeric; limite int; massa numeric[];
  saque jsonb; pedra jsonb; joias jsonb; pets jsonb; vende text[]; caiu jsonb:='{}'; deixou jsonb:='{}'; monstros jsonb:='{}'; gasta jsonb:='{}'; entrou jsonb:='{}'; guardou jsonb:='{}'; vendeu int:=0; vendido bigint:=0; perdeu int:=0; espolio bigint:=0; subiu jsonb:='[]'; livro jsonb:='{}'; degraus jsonb; antes int;
  poder0 int; provado jsonb:='{}'; resumo jsonb; lista text[]; premios jsonb; xs int[]:='{}'; xb numeric[]:='{}'; xq int[]:='{}';
begin
  select * into comb from rp_pixel_private.combate where user_id=me for update;
  if comb.user_id is null or not comb.estado ? 'off' then return null; end if;
  select s.valor into g from rp_pixel_private.cat_config s where s.chave='offline';
  fora:=extract(epoch from t-comb.quando);
  if g is null or fora<(g->>'minimo')::numeric*60 then return null; end if;
  -- Daqui em diante esta ausência está usada, renda ou não renda.
  update rp_pixel_private.combate w set estado=w.estado-'off',quando=t where w.user_id=me;
  sai:=extract(epoch from comb.quando);o:=comb.estado->'off';ch:=comb.heroi;
  select * into med from rp_pixel_private.offline_medida(comb.estado,sai);
  if med.area is null then return null; end if;
  select * into z from rp_pixel_private.cat_areas a where a.id=med.area;
  resumo:=jsonb_build_object('heroi',ch,'area',med.area,'saiu',round(sai*1000),'fora',round(fora));
  insert into rp_pixel_private.offline(user_id,em) values(me,comb.quando) on conflict(user_id) do nothing;
  perform 1 from rp_pixel_private.offline w where w.user_id=me for update;
  select * into est from rp_pixel_private.offline_estamina(me,comb.quando);
  if med.falta>0 or est.resta<60 then
    resumo:=resumo||jsonb_build_object('cacou',0,'fim',case when med.falta>0 then 'medir' else 'estamina' end,'falta',ceil(med.falta));
    update rp_pixel_private.offline w set ultimo=resumo,visto=false where w.user_id=me;return resumo;
  end if;
  select * into conta from rp_pixel_private.world_accounts w where w.user_id=me for update;
  c:=conta.data->'characters'->ch;if jsonb_typeof(c) is distinct from 'object' or jsonb_typeof(c->'bag') is distinct from 'array' then return null; end if;
  c0:=c;f:=comb.ficha;lv:=(c->>'level')::int;lv0:=lv;espaco:=(f->>'espacos')::int;ritmo:=(g->>'ritmo')::numeric/100;
  b:=rp_pixel_private.abrir_bolsa(c,ch,lv);

  -- 1. Quanto tempo: até voltar, até a estamina acabar ou até a última poção que o ritmo pede (de vida ou de mana; o tamanho não importa).
  dura:=fora;if est.resta<dura then dura:=est.resta;fim:='estamina'; end if;
  for r in select q1.tipo,sum(q1.u) u from (select case when v.key='pots' or v.key like 'pocao-de-vida%' then 'vida' when v.key like 'pocao-de-mana%' then 'mana' end tipo,v.value::numeric u from jsonb_each_text(o->'p') v) q1 where q1.tipo is not null and q1.u>0 group by 1 loop
    por:=r.u/med.segundos*ritmo;
    select count(*)+case when r.tipo='vida' then (c->>'pots')::int else 0 end into tem from jsonb_array_elements(b->'bolsa') v where v.value->>0 like 'pocao-de-'||r.tipo||'%';
    if tem/por<dura then dura:=tem/por;fim:='pocao'; end if;
  end loop;
  -- 2. As poções bebidas: primeiro as do tipo que ele vinha usando, depois as outras, das maiores para as menores.
  for r in select q1.tipo,sum(q1.u) u from (select case when v.key='pots' or v.key like 'pocao-de-vida%' then 'vida' when v.key like 'pocao-de-mana%' then 'mana' end tipo,v.value::numeric u from jsonb_each_text(o->'p') v) q1 where q1.tipo is not null and q1.u>0 group by 1 loop
    n:=floor(r.u/med.segundos*ritmo*dura+random()::numeric);
    for e in select w.id,w.tem from (select 'pots' id,(c->>'pots')::int tem,0 preco where r.tipo='vida' union all select v.value->>0,count(*)::int,max(t2.preco) from jsonb_array_elements(b->'bolsa') v join rp_pixel_private.cat_itens t2 on t2.id=v.value->>0 where t2.id like 'pocao-de-'||r.tipo||'%' group by 1) w where w.tem>0 order by coalesce((o->'p'->>w.id)::numeric,0) desc,w.preco desc loop
      q:=least(n,e.tem);exit when q<=0;n:=n-q;gasta:=gasta||jsonb_build_object(e.id,q);
      if e.id='pots' then c:=c||jsonb_build_object('pots',e.tem-q);
      else b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select a.value,a.o,row_number() over(partition by a.value->>0=e.id order by a.o) r from jsonb_array_elements(b->'bolsa') with ordinality a(value,o)) v where not(v.value->>0=e.id and v.r<=q))); end if;
    end loop;
  end loop;

  -- 3. Os monstros, por tipo e grau de elite, e o que cada um deixa. As chances são as de `premiar` (autoridade.sql e o que veio depois dela).
  select s.valor into saque from rp_pixel_private.cat_config s where s.chave='saque';select s.valor->'pedra' into pedra from rp_pixel_private.cat_config s where s.chave='defesas';
  select s.valor into joias from rp_pixel_private.cat_config s where s.chave='joias';select s.valor into pets from rp_pixel_private.cat_config s where s.chave='pets';
  fora_:=array(select jsonb_array_elements_text(saque->'fora'));teto:=(saque->>'tetoHunt')::int;epico:=least(.09,coalesce((saque->>'epicoHunt')::numeric/100,.09));
  massa:=array[.5,.28,.22-epico,epico-least(epico,.03),least(epico,.03)-least(epico,.005),least(epico,.005)]; -- de Comum a Mítico; o teto da hunt vem depois
  taxa:=1+coalesce((f->'pet'->>'drop')::numeric,0)/100;
  vende:=array(select jsonb_array_elements_text(coalesce((select w.vende->ch from rp_pixel_private.offline w where w.user_id=me),'[]')));
  for k,vezes in select v.key,v.value::numeric from jsonb_each_text(o->'n') v order by 1 loop
    select * into m from rp_pixel_private.cat_criaturas a where a.id=k;if not found or m.chefe then continue; end if;
    nk:=floor(vezes/med.segundos*ritmo*dura+random()::numeric);if nk<1 then continue; end if;
    mortos:=mortos+nk;monstros:=monstros||jsonb_build_object(k,nk);
    -- Graus, como em elite_grade: de cada dez mil, 20 Premier, 80 Vermelho, 200 Azul e 500 Branco; abaixo do nível 10 não há elite.
    ng:=array[0,0,0,0,0];sobra:=nk;
    if m.nivel>=10 then for g_ in 1..4 loop q:=least(sobra,rp_pixel_private.offline_sorte(nk,(array[.05,.02,.008,.002])[g_]));ng[g_+1]:=q;sobra:=sobra-q; end loop; end if;
    ng[1]:=sobra;elites:=elites+nk-sobra;
    for g_ in 0..4 loop
      q:=ng[g_+1];if q<1 then continue; end if;
      xs:=xs||m.nivel;xb:=xb||greatest(1,round(round(m.xp*(array[1,1.4,1.9,2.7,4])[g_+1])*z.xp));xq:=xq||q;
      ouro:=ouro+q*greatest(1,(2+greatest(1,m.nivel)*.44+(z.nivel-1)*.23)*(array[1,1.5,2,3,5])[g_+1]*z.ouro);
      poeira:=poeira+q*(array[0,1,3,6,12])[g_+1];
      -- Peças: a chance, a raridade e só então a peça, entre as mais raras que houver e de preferência perto do nível.
      n:=rp_pixel_private.offline_sorte(q,least(1,(array[.08,.12,.16,.20,.24])[g_+1]*taxa));limite:=least(lv+3,greatest(1,m.nivel+3+3*g_));p:=1;
      for r in select (a.ord-1)::int rar,a.parte from unnest(massa) with ordinality a(parte,ord) order by a.ord desc loop
        exit when n<1;sobra:=case when r.rar=0 then n else rp_pixel_private.offline_sorte(n,r.parte/greatest(p,1e-9)) end;p:=p-r.parte;if sobra<1 then continue; end if;n:=n-sobra;
        select array_agg(w.id) into lista from (select t2.id,rank() over(order by t2.raridade desc,(t2.nivel>=limite-30) desc) ordem from rp_pixel_private.cat_itens t2
          where t2.kit and t2.base=t2.id and t2.fonte is null and t2.slot<>all(fora_) and not t2.premium and t2.nivel<=limite and t2.raridade<=least(teto,r.rar)) w where w.ordem=1;
        if lista is not null then for tem in 1..sobra loop k:=lista[1+floor(random()*cardinality(lista))::int];caiu:=caiu||jsonb_build_object(k,coalesce((caiu->>k)::int,0)+1); end loop; end if;
      end loop;
      -- Espólio, materiais e selos
      for r in select w.item id,w.chance::numeric ch from rp_pixel_private.cat_espolio w where w.criatura=m.id
          union all select 'aco-estelar',.4 where g_>0 union all select (array['selo-comum','selo-incomum','selo-raro','selo-arcano'])[g_],.15 where g_>0
          union all select 'pedra-da-guarda',(pedra->'queda'->>least(g_,1))::numeric/100 where m.nivel>=(pedra->>'nivel')::int
          union all select 'pet-'||w.key,(pets->'elite'->>g_)::numeric/(d.value->>1)::numeric from jsonb_each(pets->'pets') w cross join lateral jsonb_array_elements(w.value->'quedas') d where d.value->>0=z.chave loop
        tem:=rp_pixel_private.offline_sorte(q,least(1,r.ch*taxa));if tem>0 then caiu:=caiu||jsonb_build_object(r.id,coalesce((caiu->>r.id)::int,0)+tem); end if;
      end loop;
      -- Jóias: quantas saem, e cada uma sorteada na mesma função da caçada, já com a certeza de sair.
      if joias is not null and m.nivel>=coalesce((joias->>'nivelMin')::int,0) then
        p:=((joias->'chancePor100'->>0)::numeric+(joias->'chancePor100'->>1)::numeric+case when g_>0 or not coalesce((joias->>'grandeSoEliteEco')::boolean,false) then (joias->'chancePor100'->>2)::numeric else 0 end)/10000;
        for tem in 1..rp_pixel_private.offline_sorte(q,least(1,p*taxa)) loop k:=rp_pixel_private.joia_sorteio(z.chave,1/p,m.nivel,g_>0);if k is not null then caiu:=caiu||jsonb_build_object(k,coalesce((caiu->>k)::int,0)+1); end if; end loop;
      end if;
    end loop;
  end loop;
  if mortos>=5 then caiu:=caiu||jsonb_build_object('ferro-ritual',mortos/5); end if;
  if to_regprocedure('rp_pixel_private.filtro_deixa(uuid,text)') is not null then -- filtro de itens do VIP: o que ele escolheu deixar no chão
    execute 'select rp_pixel_private.filtro_deixa($1,$2)' into lista using me,ch;deixou:=caiu;caiu:=caiu-coalesce(lista,'{}');deixou:=deixou-array(select jsonb_object_keys(caiu)); end if;
  ouro:=floor(ouro*(1+coalesce((f->'pet'->>'ouro')::numeric,0)/100));

  -- 4. XP, nível a nível: a distância entre o herói e o monstro muda no caminho.
  xp:=(c->>'xp')::numeric;resto:=mortos;p:=1+coalesce((f->'pet'->>'xp')::numeric,0)/100;
  while resto>0 loop
    select sum(greatest(1,round(w.base*rp_pixel_private.xp_por_nivel(lv,greatest(1,w.especie))))*w.quantos)/sum(w.quantos)*p into media from unnest(xs,xb,xq) w(especie,base,quantos);
    pede:=rp_pixel_private.proximo_nivel(lv);
    if lv>=200 or xp+resto*media<pede then ganho:=ganho+resto*media;xp:=xp+resto*media;if lv>=200 then xp:=least(xp,pede-1); end if;exit; end if;
    resto:=resto-(pede-xp)/media;ganho:=ganho+pede-xp;xp:=0;lv:=lv+1;
  end loop;

  -- 5. O que caiu: o espólio vira ouro; as peças e jóias marcadas são vendidas; o resto entra do mais raro para o mais comum.
  if array_length(vende,1)>0 then poder0:=rp_pixel_private.poder(rp_pixel_private.fazer_ficha(me,ch,c||jsonb_build_object('level',lv+5))); end if;
  ocupa:=rp_pixel_private.ocupa(rp_pixel_private.ids(b->'bolsa'));
  for r in select v.key id,v.value::int q from jsonb_each_text(caiu) v join rp_pixel_private.cat_itens t2 on t2.id=v.key order by (t2.id like 'pet-%') desc,t2.slot is null desc,t2.raridade desc,t2.nivel desc,v.key loop
    select * into i from rp_pixel_private.cat_itens t2 where t2.id=r.id;q:=r.q;
    if i.slot is null and i.grupo is distinct from 'Consumíveis' and i.id not in('ferro-ritual','aco-estelar','nucleo-de-ruptura','pedra-da-guarda') and i.id not like 'selo-%' and i.id not like 'pet-%' and i.id not like 'joia-%' then
      if not coalesce(c->'locks' ? ('#'||i.id),false) then espolio:=espolio+q::bigint*i.venda;continue; end if;
    elsif i.venda>0 and i.raridade<=2 and not coalesce(c->'locks' ? ('#'||i.id),false) and (i.id like 'joia-%' and 'joias'=any(vende) or i.slot is not null and (array['comum','incomum','raro'])[i.raridade+1]=any(vende)) then
      -- Como na venda da caçada: a peça que deixaria o herói mais forte, agora ou em até cinco níveis, fica.
      if i.slot is null or i.slot<>'bag' and (rp_pixel_private.motivo(i,ch,lv+5,b->'eq') is not null
        or rp_pixel_private.poder(rp_pixel_private.fazer_ficha(me,ch,c||jsonb_build_object('level',lv+5,'equipment',(c->'equipment')||jsonb_build_object(i.slot,i.id),'starKeys',jsonb_set(coalesce(c->'starKeys','{}'),'{equipment}',coalesce(c->'starKeys'->'equipment','{}')-i.slot))))<=poder0) then
        vendeu:=vendeu+q;vendido:=vendido+q::bigint*i.venda;continue; end if;
    end if;
    if i.slot is null then -- empilha: o que couber na mochila, depois o depot
      select count(*) into tem from jsonb_array_elements(b->'bolsa') v where v.value->>0=i.id;
      cabe:=case when i.id like 'pet-%' then q else least(q,rp_pixel_private.quantas_cabem(true,ocupa,espaco,tem)) end;
      if cabe>0 then b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||(select jsonb_agg(jsonb_build_array(i.id,null)) from generate_series(1,cabe)));entrou:=entrou||jsonb_build_object(i.id,cabe);ocupa:=ocupa-ceil(tem/100.0)::int+ceil((tem+cabe)/100.0)::int; end if;
      n:=0;while n<q-cabe and n<300 and rp_pixel_private.sobra_no_depot(i.id) loop n:=n+1; end loop;
      if n>0 then guardou:=guardou||jsonb_build_object(i.id,n); end if;perdeu:=perdeu+q-cabe-n;
    else for tem in 1..q loop
      if ocupa<espaco then
        x:=rp_pixel_private.guardar('{"bag":[]}',i.id);marca:=x->'starKeys'->'bag'->>'0';
        if marca is not null then c:=c||jsonb_build_object('joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')||(x->'joias')); end if;
        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(i.id,marca)));ocupa:=ocupa+1;entrou:=entrou||jsonb_build_object(i.id,coalesce((entrou->>i.id)::int,0)+1);
      elsif i.raridade>=(select (s.valor->>'raridade')::int from rp_pixel_private.cat_config s where s.chave='trancada') and rp_pixel_private.sobra(i.id) then guardou:=guardou||jsonb_build_object(i.id,coalesce((guardou->>i.id)::int,0)+1);
      else perdeu:=perdeu+1; end if;
    end loop; end if;
  end loop;

  -- 6. Gravar: herói, livro, Poeira, Caderno, quests e estamina.
  c:=rp_pixel_private.fechar_bolsa(c,b)||jsonb_build_object('level',lv,'xp',floor(xp)::bigint,'gold',least(1000000000,(c->>'gold')::bigint+ouro+espolio+vendido)::bigint,'kills',(c->>'kills')::bigint+mortos);
  update rp_pixel_private.world_accounts w set data=jsonb_set(w.data,array['characters',ch],c),rev=w.rev+1,saved_at=t where w.user_id=me;
  if poeira>0 then insert into rp_pixel_private.star_wallets(owner_id,hero,dust,revision) values(me,ch,poeira,1) on conflict(owner_id,hero) do update set dust=star_wallets.dust+poeira,revision=star_wallets.revision+1; end if;
  select s.valor->'degraus' into degraus from rp_pixel_private.cat_config s where s.chave='caderno';
  if degraus is not null then
    for k,q in select v.key,v.value::int from jsonb_each_text(monstros) v order by 1 loop
      insert into rp_pixel_private.caderno as d(user_id,heroi,criatura,n) values(me,ch,k,q) on conflict(user_id,heroi,criatura) do update set n=d.n+excluded.n returning d.n into n;livro:=livro||jsonb_build_object(k,n);
      if exists(select from rp_pixel_private.caderno_tipos() t2,jsonb_array_elements_text(degraus->t2.tipo) v where t2.id=k and v.value::int>n-q and v.value::int<=n) then subiu:=subiu||to_jsonb(k); end if;
    end loop;
  end if;
  if exists(select from rp_pixel_private.quests w where w.user_id=me and w.heroi=ch and w.feita is null) then
    select coalesce(jsonb_agg(jsonb_build_object('criatura',v.key,'modo','caca')),'[]') into premios from jsonb_each_text(monstros) v,generate_series(1,least(1000,v.value::int));
    perform rp_pixel_private.quest_contar(me,ch,premios||jsonb_build_array(jsonb_build_object('modo','caca','itens',(select coalesce(jsonb_agg(v.key),'[]') from jsonb_each_text(caiu||deixou) v,generate_series(1,least(1000,v.value::int))))));
  end if;
  update rp_pixel_private.offline w set gasto=est.limite-est.resta+dura,em=comb.quando+make_interval(secs=>dura::float8) where w.user_id=me;
  select * into est from rp_pixel_private.offline_estamina(me,t);
  resumo:=resumo||jsonb_build_object('cacou',round(dura),'fim',fim,'nivel',jsonb_build_array(lv0,lv),'xp',floor(ganho)::bigint,'ouro',ouro::bigint,'espolio',espolio,'vendeu',jsonb_build_array(vendeu,vendido),'mortes',monstros,'elites',elites,
    'itens',entrou,'depot',guardou,'perdeu',perdeu,'pocoes',gasta,'poeira',poeira,'caderno',subiu,'livro',livro,'vip',est.vip,'resta',round(est.resta));
  perform rp_pixel_private.anotar(me,ch,'offline',(c0->>'gold')::bigint,(c->>'gold')::bigint,resumo-array['heroi','depot','livro']);
  update rp_pixel_private.offline w set ultimo=resumo,visto=false where w.user_id=me;
  return resumo;
end $$;

-- Para a tela: a estamina de agora, o que este herói vende offline e, se ela ainda não mostrou, a última caçada offline.
create or replace function rp_pixel_private.offline_ver(me uuid,ch text) returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object('resta',round(e.resta),'limite',e.limite,'volta',e.volta,'vip',e.vip,'ultimo',(select w.ultimo from rp_pixel_private.offline w where w.user_id=me and not w.visto),'vende',coalesce((select w.vende->ch from rp_pixel_private.offline w where w.user_id=me),'[]'),
    'cfg',(select s.valor-'leia' from rp_pixel_private.cat_config s where s.chave='offline')) from rp_pixel_private.offline_estamina(me,clock_timestamp()) e $$;
create or replace function rp_pixel_private.offline_command(me uuid,ch text,st jsonb,c jsonb,payload jsonb) returns jsonb language plpgsql set search_path to '' as $$
declare med record; g jsonb; o jsonb:=st->'off'; pronto jsonb; h numeric; q numeric;
begin
  if payload->>'acao'='dev' then -- menu DEV: "voltar N horas depois". Só empurra os relógios da própria conta para trás; quem paga é o caminho de sempre, no próximo pedido.
    if not rp_pixel_private.conta_dev(me) then return '{"erro":"sem_permissao"}'; end if;
    h:=case when jsonb_typeof(payload->'horas')='number' then (payload->>'horas')::numeric end*3600;if h is null or h not between 600 and 86400 then return '{"erro":"mudou"}'; end if;
    if o is null or (o->>'s')::numeric<30 or o->'n'='{}' then return '{"erro":"sem_caca"}'; end if;
    q:=greatest(1,900/(o->>'s')::numeric); -- o mesmo ritmo, como se já tivesse medido 15 minutos
    update rp_pixel_private.combate w set quando=w.quando-make_interval(secs=>h::float8),estado=w.estado||jsonb_build_object('off',jsonb_build_object('a',o->'a','em',extract(epoch from w.quando)-h,'s',(o->>'s')::numeric*q,
      'n',(select coalesce(jsonb_object_agg(key,value::numeric*q),'{}') from jsonb_each_text(o->'n')),'p',(select coalesce(jsonb_object_agg(key,value::numeric*q),'{}') from jsonb_each_text(o->'p')))) where w.user_id=me;
    update rp_pixel_private.offline w set em=w.em-make_interval(secs=>h::float8) where w.user_id=me;
    update rp_pixel_private.vip w set desde=w.desde-make_interval(secs=>h::float8) where w.user_id=me;return '{"ok":true}';
  end if;
  if payload->>'acao'='visto' then update rp_pixel_private.offline w set visto=true where w.user_id=me;return '{"ok":true}';
  elsif payload->>'acao'='vende' then
    if jsonb_typeof(payload->'tipos') is distinct from 'array' or exists(select from jsonb_array_elements_text(payload->'tipos') v where v.value not in('comum','incomum','raro','espolio','joias')) then return '{"erro":"mudou"}'; end if;
    insert into rp_pixel_private.offline as w(user_id,vende) values(me,jsonb_build_object(ch,payload->'tipos')) on conflict(user_id) do update set vende=w.vende||excluded.vende;return '{"ok":true}';
  elsif payload->>'acao'<>'estado' then return '{"erro":"mudou"}'; end if;
  select s.valor into g from rp_pixel_private.cat_config s where s.chave='offline';
  select * into med from rp_pixel_private.offline_medida(st,extract(epoch from clock_timestamp()));
  if med.area is not null then
    pronto:=jsonb_build_object('area',med.area,'falta',ceil(med.falta));
    if med.segundos>30 then
      pronto:=pronto||jsonb_build_object('hora',round((select sum(v.value::numeric) from jsonb_each_text(o->'n') v)/med.segundos*3600),
        -- Por quantos segundos de farm offline as poções da mochila dão, no ritmo medido
        'pocoes',(select jsonb_object_agg(q.tipo,jsonb_build_object('hora',round(q.u/med.segundos*3600*(g->>'ritmo')::numeric/100,1),'tem',q.tem,'dura',floor(q.tem/(q.u/med.segundos*(g->>'ritmo')::numeric/100))))
          from (select w.tipo,(select coalesce(sum(v.value::numeric),0) from jsonb_each_text(o->'p') v where v.key like 'pocao-de-'||w.tipo||'%' or w.tipo='vida' and v.key='pots') u,
            (select count(*) from jsonb_array_elements_text(c->'bag') v where v.value like 'pocao-de-'||w.tipo||'%')+case when w.tipo='vida' then (c->>'pots')::int else 0 end tem from unnest(array['vida','mana']) w(tipo)) q where q.u>0));
    end if;
  end if;
  return rp_pixel_private.offline_ver(me,ch)||jsonb_build_object('pronto',pronto);
end $$;
revoke all on function rp_pixel_private.offline_sorte(numeric,numeric),rp_pixel_private.offline_estamina(uuid,timestamptz),rp_pixel_private.offline_ritmo(jsonb,int,int,numeric,numeric,boolean),rp_pixel_private.offline_soma(jsonb,text,text,numeric),
  rp_pixel_private.offline_medida(jsonb,numeric),rp_pixel_private.offline_pagar(uuid,timestamptz),rp_pixel_private.offline_ver(uuid,text),rp_pixel_private.offline_command(uuid,text,jsonb,jsonb,jsonb) from public,anon,authenticated;

do $migration$
declare src text; v text[];
begin
  if to_regprocedure('rp_pixel_private.eh_vip(uuid,timestamptz)') is null then raise exception 'farm-offline: rode vip.sql antes'; end if;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('farm-offline.sql' in src)>0 then return; end if;
  foreach v slice 1 in array array[
    -- Voltou: a ausência do herói que ficou caçando é paga antes de a conta ser lida, mesmo que ele entre com outro.
    [$a$    res:=rp_pixel_private.world_command('join',payload);$a$,$b$    res:=rp_pixel_private.world_command('join',payload);
    perform rp_pixel_private.offline_pagar(me,t); -- farm-offline.sql$b$],
    -- O aparelho dormiu com a caçada aberta e acordou: o mesmo, sem sair do mapa. `stellar` pede a resposta completa.
    [$a$  passou:=extract(epoch from t-comb.quando);$a$,$b$  passou:=extract(epoch from t-comb.quando);
  if op='sync' and passou>=60 and st ? 'off' then -- farm-offline.sql
    if rp_pixel_private.offline_pagar(me,t) is not null then
      select * into conta from rp_pixel_private.world_accounts where user_id=me;c:=conta.data->'characters'->ch;c0:=c;
      select * into comb from rp_pixel_private.combate where user_id=me;st:=comb.estado;f:=rp_pixel_private.fazer_ficha(me,ch,c);passou:=0;payload:=payload||'{"stellar":true}';
    end if;
  end if;$b$],
    [$a$        golpe:=floor(greatest(1,round(dano))*mob.maxhp/total+random()::numeric);$a$,$b$        golpe:=floor(greatest(1,round(dano))*mob.maxhp/total+random()::numeric);
        if golpe>0 and a.copia>0 and mob.i<20000 then st:=rp_pixel_private.offline_soma(st,'n',mob.kind,least(golpe,coalesce(mob.hp,mob.maxhp))::numeric/mob.maxhp); end if; -- farm-offline.sql$b$],
    [$a$    st:=st-'eco'; if vivo is not null then st:=st||jsonb_build_object('eco',vivo); end if;$a$,$b$    st:=st-'eco'; if vivo is not null then st:=st||jsonb_build_object('eco',vivo); end if;
    st:=rp_pixel_private.offline_ritmo(st,area,a.copia,passou,agora,payload->>'morto'='true'); -- farm-offline.sql$b$],
    [$a$    if poeira>0 or acabou or payload->>'stellar'='true' then$a$,$b$    if payload->>'stellar'='true' then res:=res||jsonb_build_object('offline',rp_pixel_private.offline_ver(me,ch)); end if; -- farm-offline.sql
    if poeira>0 or acabou or payload->>'stellar'='true' then$b$],
    [$a$  if op='sala' then
$a$,$b$  if op='offline' then return rp_pixel_private.offline_command(me,ch,st,c,payload); end if; -- farm-offline.sql
  if op='sala' then
$b$],
    [$a$      b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n);detalhe:=jsonb_build_object('item',i.id);
      if i.mana>0 then$a$,$b$      b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n);detalhe:=jsonb_build_object('item',i.id);
      if i.id like 'pocao-de-%' then st:=rp_pixel_private.offline_soma(st,'p',i.id,1); end if; -- farm-offline.sql
      if i.mana>0 then$b$],
    [$a$  elsif op='pocao' then
    if (c->>'pots')::int<1 then erro:='sem_pocao'; else c:=$a$,$b$  elsif op='pocao' then
    if (c->>'pots')::int<1 then erro:='sem_pocao'; else st:=rp_pixel_private.offline_soma(st,'p','pots',1) /* farm-offline.sql */;c:=$b$]] loop
    if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'farm-offline: trecho mudou: %',left(v[1],70); end if;
    src:=replace(src,v[1],v[2]);
  end loop;
  execute src;
end $migration$;
