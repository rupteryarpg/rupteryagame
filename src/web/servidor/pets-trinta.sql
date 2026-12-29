-- Os 30 pets da lista de 29/12/2026 (pedido do dono: "vms precisar criar pelo menos mais 30 pets do incomum ao raro"; lista aprovada no mesmo dia).
-- Gerado por gerar-pets.cjs a partir de pets.json: não editar à mão. Entra por último. Volta: desfazer-pets-trinta.sql.
--  1. cat_config 'pets' e cat_itens ganham os 30. Os 26 de antes não mudam. 26 caem em hunt; 4 têm `loja` e não caem de nada.
--  2. Efeitos decididos aqui: ficha (penetra, elite, firmeza, habilidade, critdano, roubo, espacos, hpmax, defesa, fogo, ritmo), monstro quase caído
--     (fraca, em passiva_golpe), custo de mana e recarga (custo e recarga, em registrar_usos), XP perdida ao morrer (morte, em custo_morte), XP em party,
--     mana por abate e o ouro do baú (xpparty, manaabate e cofre, em premiar) e o preço do espólio vendido (espolio).
--     Os outros (perto, longe, aperto, resist, males, chao, regen, calmo, uso, pocao, voltar) são contas do jogo, como toda a vida do herói (pets.js).
--  3. Nada vale contra jogadores: o golpe entre jogadores não usa a ficha.
-- Rodar de novo não muda nada. Se um trecho não bater, nada é aplicado.
create table if not exists rp_pixel_private.copia_pets_trinta(nome text primary key,def text not null,quando timestamptz not null default clock_timestamp());
alter table rp_pixel_private.copia_pets_trinta enable row level security;
revoke all on rp_pixel_private.copia_pets_trinta from public,anon,authenticated;
insert into rp_pixel_private.copia_pets_trinta(nome,def)
select p.oid::regprocedure::text,pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='rp_pixel_private' and p.proname in('pet_ficha','passiva_golpe','registrar_usos','custo_morte','premiar','jogo_command','offline_pagar')
on conflict(nome) do nothing;

update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{pets}',(valor->'pets')||$cfg${"rato":{"nome":"Rato Coveiro","rank":1,"voa":0,"passiva":"Faro de tumba","ef":{"espolio":5},
 "quedas":[["legacy",4000]]},
 "jacare":{"nome":"Jacaré do Esgoto","rank":1,"voa":0,"passiva":"Mordida final","ef":{"fraca":6,"abaixo":25},
 "quedas":[["esgotos",4000]]},
 "ourico":{"nome":"Ouriço de Sylvaren","rank":1,"voa":0,"passiva":"Dorso de espinho","ef":{"perto":5},
 "quedas":[["bosque",4000]]},
 "fantasma":{"nome":"Fantasminha de Nerethis","rank":1,"voa":1,"passiva":"Quase ninguém viu","ef":{"longe":5},
 "quedas":[["estige",4000]]},
 "caranguejo":{"nome":"Caranguejo do Cais","rank":1,"voa":0,"passiva":"Casco de craca","ef":{"defesa":5},
 "quedas":[["cais",4000]]},
 "tatu":{"nome":"Tatu de Rebite","rank":1,"voa":0,"passiva":"Bola de aço","ef":{"aperto":10,"aperto_em":35},
 "quedas":[["fundicao",4000]]},
 "broto":{"nome":"Broto Mordedor","rank":1,"voa":0,"passiva":"Raiz sedenta","ef":{"manaabate":1},
 "quedas":[["pomar",4000]]},
 "escorpiao":{"nome":"Escorpião de Vidro","rank":1,"voa":0,"passiva":"Ferrão de vidro","ef":{"penetra":3},
 "quedas":[["salinas",4000]]},
 "aranha":{"nome":"Aranha do Claustro","rank":1,"voa":0,"passiva":"Teia da memória","ef":{"morte":15},
 "quedas":[["mosteiro",4000]]},
 "burrico":{"nome":"Burrico da Caravana","rank":1,"voa":0,"passiva":"Alforje cheio","ef":{"espacos":5},
 "quedas":[["caravana",4000]]},
 "foca":{"nome":"Foquinha do Sino","rank":1,"voa":0,"passiva":"Fôlego de gelo","ef":{"hpmax":3},
 "quedas":[["geleira",4000]]},
 "pombo":{"nome":"Pombo da Última Carta","rank":1,"voa":1,"passiva":"Rota de volta","ef":{"voltar":2},
 "quedas":[["estacao",4000]]},
 "castor":{"nome":"Castor de Basalto","rank":1,"voa":0,"passiva":"Água represada","ef":{"pocao":8},
 "quedas":[["barragem",4000]]},
 "sapo":{"nome":"Sapo do Mangue","rank":1,"voa":0,"passiva":"Pele que não pega","ef":{"males":20},
 "quedas":[["mangueolhos",4000]]},
 "capivara":{"nome":"Capivara Real","rank":1,"voa":0,"loja":1,"passiva":"Calma de rei","ef":{"calmo":1,"espera_calmo":5},
 "quedas":[]},
 "panda":{"nome":"Panda-vermelho","rank":1,"voa":0,"loja":1,"passiva":"Amigo da turma","ef":{"xpparty":3},
 "quedas":[]},
 "salamandra":{"nome":"Salamandra de Brasa","rank":2,"voa":0,"passiva":"Pele em brasa","ef":{"fogo":3},
 "quedas":[["piche",10000]]},
 "macaco":{"nome":"Macaco de Corda","rank":2,"voa":0,"passiva":"Corda toda","ef":{"ritmo":2},
 "quedas":[["teatro",10000]]},
 "ossos":{"nome":"Cãozinho de Ossos","rank":2,"voa":0,"passiva":"Farejador de gigantes","ef":{"elite":4},
 "quedas":[["jardimossos",10000]]},
 "abelha":{"nome":"Abelha da Lua","rank":2,"voa":1,"passiva":"Mel da lua","ef":{"uso":1},
 "quedas":[["enxame",10000]]},
 "livro":{"nome":"Livro Mordente","rank":2,"voa":1,"passiva":"Página marcada","ef":{"habilidade":3},
 "quedas":[["arquivo",10000]]},
 "cavalomarinho":{"nome":"Cavalo-marinho do Recife","rank":2,"voa":1,"passiva":"Maré mansa","ef":{"custo":5},
 "quedas":[["recife",10000]]},
 "gargula":{"nome":"Gárgula Filhote","rank":2,"voa":1,"passiva":"Pedra vigia","ef":{"firmeza":5},
 "quedas":[["invertida",10000]]},
 "escaravelho":{"nome":"Escaravelho do Zênite","rank":2,"voa":0,"passiva":"Sol que rola","ef":{"recarga":3},
 "quedas":[["poco",10000]]},
 "mamute":{"nome":"Filhote de Mamute","rank":2,"voa":0,"passiva":"Presa pesada","ef":{"critdano":6},
 "quedas":[["ossario",10000]]},
 "mimico":{"nome":"Baú Mímico","rank":2,"voa":0,"passiva":"Barriga de ouro","ef":{"cofre":5,"cada":100},
 "quedas":[["bazar",10000]]},
 "urubu":{"nome":"Urubu da Peste","rank":2,"voa":1,"passiva":"Nada se perde","ef":{"roubo":1},
 "quedas":[["plague",10000]]},
 "arara":{"nome":"Arara de Kharveth","rank":2,"voa":1,"passiva":"Pena de sete cores","ef":{"resist":3},
 "quedas":[["muralhas",10000]]},
 "axolote":{"nome":"Axolote da Ruptura","rank":2,"voa":1,"loja":1,"passiva":"Corpo que refaz","ef":{"regen":0.3},
 "quedas":[]},
 "alien":{"nome":"Alienzinho da Ruptura","rank":2,"voa":1,"loja":1,"passiva":"Campo de força","ef":{"chao":30},
 "quedas":[]}}$cfg$::jsonb) where chave='pets';
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select v.id,v.id,null,1,f.classes,0,true,false,false,null,null,null,v.r,null,null,0,v.venda,null,null,null,'{}'::jsonb
from (select classes from rp_pixel_private.cat_itens where id='pet-gosma') f,(values
 ('pet-rato',1,1000),
 ('pet-jacare',1,1000),
 ('pet-ourico',1,1000),
 ('pet-fantasma',1,1000),
 ('pet-caranguejo',1,1000),
 ('pet-tatu',1,1000),
 ('pet-broto',1,1000),
 ('pet-escorpiao',1,1000),
 ('pet-aranha',1,1000),
 ('pet-burrico',1,1000),
 ('pet-foca',1,1000),
 ('pet-pombo',1,1000),
 ('pet-castor',1,1000),
 ('pet-sapo',1,1000),
 ('pet-capivara',1,1000),
 ('pet-panda',1,1000),
 ('pet-salamandra',2,4000),
 ('pet-macaco',2,4000),
 ('pet-ossos',2,4000),
 ('pet-abelha',2,4000),
 ('pet-livro',2,4000),
 ('pet-cavalomarinho',2,4000),
 ('pet-gargula',2,4000),
 ('pet-escaravelho',2,4000),
 ('pet-mamute',2,4000),
 ('pet-mimico',2,4000),
 ('pet-urubu',2,4000),
 ('pet-arara',2,4000),
 ('pet-axolote',2,4000),
 ('pet-alien',2,4000)) v(id,r,venda)
on conflict(id) do update set raridade=excluded.raridade,venda=excluded.venda,nivel=excluded.nivel,classes=excluded.classes;

-- Quanto o Ferreiro e a Casa de Caça pagam por um item da mochila: o preço do catálogo, mais a parte do pet no espólio de monstro.
create or replace function rp_pixel_private.espolio_vale(f jsonb,item text,venda numeric) returns numeric language sql stable set search_path to '' as $$
  select venda*case when f->'pet' ? 'espolio' and exists(select from rp_pixel_private.cat_espolio e where e.item=espolio_vale.item) then 1+(f->'pet'->>'espolio')::numeric/100 else 1 end
$$;
revoke all on function rp_pixel_private.espolio_vale(jsonb,text,numeric) from public,anon,authenticated;

do $migration$
declare src text; t text[]; alvo text;
begin
  foreach t slice 1 in array array[
    ['rp_pixel_private.pet_ficha(jsonb,jsonb)',$a$  -- Pets de quest: vida por segundo$a$,$b$  -- pets-trinta.sql
  for canal in select x.key from jsonb_each(e) x where x.key in('penetra','elite','firmeza','habilidade','critdano','roubo','espacos') loop
    f:=f||jsonb_build_object(canal,coalesce((f->>canal)::numeric,0)+(e->>canal)::numeric);
  end loop;
  if e ? 'hpmax' then f:=f||jsonb_build_object('hp',round((f->>'hp')::numeric*(1+(e->>'hpmax')::numeric/100))); end if;
  if e ? 'defesa' then f:=f||jsonb_build_object('def',round((f->>'def')::numeric*(1+(e->>'defesa')::numeric/100))); end if;
  if e ? 'ritmo' then f:=f||jsonb_build_object('ritmo',greatest(.45,(f->>'ritmo')::numeric/(1+(e->>'ritmo')::numeric/100))); end if;
  if e ? 'fogo' then f:=f||jsonb_build_object('elementos',coalesce(f->'elementos','{}')||jsonb_build_object('fire',coalesce((f->'elementos'->>'fire')::numeric,0)+(e->>'fogo')::numeric)); end if;
  -- Pets de quest: vida por segundo$b$],
    ['rp_pixel_private.passiva_golpe(jsonb,jsonb,text,text,numeric,numeric)',$a$  mult:=1;
  if f->'golpes' is null then return; end if;$a$,$b$  mult:=case when f->'pet' ? 'fraca' and vida<(f->'pet'->>'abaixo')::numeric then 1+(f->'pet'->>'fraca')::numeric/100 else 1 end; -- pets-trinta.sql
  if f->'golpes' is null then return; end if;$b$],
    ['rp_pixel_private.passiva_golpe(jsonb,jsonb,text,text,numeric,numeric)',$a$  mult:=1+(least((f->>'teto')::numeric,q)+fora)/100;$a$,$b$  mult:=mult*(1+(least((f->>'teto')::numeric,q)+fora)/100);$b$],
    ['rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)',$a$    if k='a' then
      espera:=(f->>'ritmo')::numeric;$a$,$b$    if k<>'a' and f ? 'pet' then -- pets-trinta.sql: custo e recarga. Mesma conta de custoMana() e de recarrega() em pets.js.
      custo:=round(custo*(1-coalesce((f->'pet'->>'custo')::numeric,0)/100));espera:=espera*(1-coalesce((f->'pet'->>'recarga')::numeric,0)/100);
    end if;
    if k='a' then
      espera:=(f->>'ritmo')::numeric;$b$],
    ['rp_pixel_private.custo_morte(jsonb)',$a$*case when bencao then 0 else .10 end);$a$,$b$*case when bencao then 0 else .10 end
      *(1-coalesce((select (s.valor->'pets'->(c->'pets'->>'ativo')->'ef'->>'morte')::numeric from rp_pixel_private.cat_config s where s.chave='pets' and jsonb_typeof(c->'pets'->'tem')='array' and c->'pets'->'tem' ? (c->'pets'->>'ativo')),0)/100) /* pets-trinta.sql */);$b$],
    ['rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$troca int:=0; gq int$a$,$b$troca int:=0; cofre int:=0; gq int$b$],
    ['rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$  taxa:=taxa*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100);$a$,$b$  -- pets-trinta.sql: XP de quem caça com a party, o ouro do baú a cada tantos abates e a mana do abate.
  if modo='caca' and coalesce((f->>'xpparty')::numeric,1)>1 and f->'pet' ? 'xpparty' then ganho_xp:=floor(ganho_xp*(1+(f->'pet'->>'xpparty')::numeric/100)+random()::numeric); end if;
  if modo='caca' and f->'pet' ? 'cofre' and (abates+1)%(f->'pet'->>'cada')::int=0 then cofre:=greatest(1,round(ganho_ouro*(f->'pet'->>'cofre')::numeric/(array[1,1.5,2,3,5])[grau+1]));ganho_ouro:=ganho_ouro+cofre; end if;
  if f->'pet' ? 'manaabate' and st ? 'mp' then st:=st||jsonb_build_object('mp',least((f->>'mp')::numeric,(st->>'mp')::numeric+(f->>'mp')::numeric*(f->'pet'->>'manaabate')::numeric/100)); end if;
  taxa:=taxa*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100);$b$],
    ['rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$'serie',serie,'partes',partes)$a$,$b$'serie',serie,'partes',partes)||case when cofre>0 then jsonb_build_object('cofre',cofre) else '{}' end$b$],
    ['rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$      if rp_pixel_private.cheia(c->'bag',i.id,espaco) then ouro:=least(1000000000,ouro+i.venda)$a$,$b$      if f->'pet' ? 'espolio' then i.venda:=floor(rp_pixel_private.espolio_vale(f,i.id,i.venda)+random()::numeric); end if; -- pets-trinta.sql
      if rp_pixel_private.cheia(c->'bag',i.id,espaco) then ouro:=least(1000000000,ouro+i.venda)$b$],
    ['rp_pixel_private.jogo_command(text,jsonb)',$a$      c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+i.venda::bigint*vendidas));
      detalhe:=jsonb_build_object('item',i.id,'ganho',i.venda::bigint*vendidas,'quantas',vendidas);$a$,$b$      total:=floor(rp_pixel_private.espolio_vale(f,i.id,i.venda)*vendidas); -- pets-trinta.sql
      c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+total::bigint));
      detalhe:=jsonb_build_object('item',i.id,'ganho',total,'quantas',vendidas);$b$],
    ['rp_pixel_private.jogo_command(text,jsonb)',$a$(select sum(q) from pedido),coalesce(sum(t.venda),0),$a$,$b$(select sum(q) from pedido),coalesce(floor(sum(rp_pixel_private.espolio_vale(f,t.id,t.venda))),0),$b$],
    ['rp_pixel_private.jogo_command(text,jsonb)',$a$    select coalesce(sum(t.venda),0),count(*) into golpe,n from jsonb_array_elements(b->'bolsa') e$a$,$b$    select coalesce(floor(sum(rp_pixel_private.espolio_vale(f,t.id,t.venda))),0),count(*) into golpe,n from jsonb_array_elements(b->'bolsa') e$b$],
    -- Farm offline (farm-offline.sql): o espólio e o baú valem na volta também. Os outros efeitos ou já estão na ficha, ou só servem com a tela aberta.
    ['rp_pixel_private.offline_pagar(uuid,timestamptz)',$a$coalesce((f->'pet'->>'ouro')::numeric,0)/100)$a$,$b$coalesce((f->'pet'->>'ouro')::numeric,0)/100+coalesce((f->'pet'->>'cofre')::numeric/nullif((f->'pet'->>'cada')::numeric,0),0) /* pets-trinta.sql */)$b$],
    ['rp_pixel_private.offline_pagar(uuid,timestamptz)',$a$espolio:=espolio+q::bigint*i.venda;$a$,$b$espolio:=espolio+floor(q*rp_pixel_private.espolio_vale(f,i.id,i.venda))::bigint;$b$]] loop
    if to_regprocedure(t[1]) is null then continue; end if; -- farm offline ainda não instalado
    src:=pg_get_functiondef(t[1]::regprocedure);
    if position(t[3] in src)>0 then continue; end if;
    if array_length(string_to_array(src,t[2]),1) is distinct from 2 then raise exception 'pets-trinta: trecho de % mudou: %',t[1],left(t[2],70); end if;
    execute replace(src,t[2],t[3]);
  end loop;
end $migration$;
