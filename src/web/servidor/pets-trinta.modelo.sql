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

update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{pets}',(valor->'pets')||$cfg$/*PETS*/$cfg$::jsonb) where chave='pets';
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select v.id,v.id,null,1,f.classes,0,true,false,false,null,null,null,v.r,null,null,0,v.venda,null,null,null,'{}'::jsonb
from (select classes from rp_pixel_private.cat_itens where id='pet-gosma') f,(values
/*ITENS*/) v(id,r,venda)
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
