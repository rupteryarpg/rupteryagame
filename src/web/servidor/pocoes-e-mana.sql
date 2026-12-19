-- Poções média e grande, compra de consumível em quantidade, nível para usar poção, jogar fora e custo de mana que cresce com a mana máxima.
-- Não altera contas, personagens nem itens de ninguém. Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
-- 1. Catálogo: 4 poções novas e a Poção de Mana Pequena a 20 de ouro (venda 10).
insert into rp_pixel_private.cat_itens(id,eco,kit,base,loja,mana,maos,slot,fonte,forja,grupo,nivel,preco,venda,chance,eco_de,classes,premium,raridade,atributos,forja_custo)
select id,eco,kit,base,loja,mana,maos,slot,fonte,forja,grupo,nivel,preco,venda,chance,eco_de,classes,premium,raridade,atributos,forja_custo from jsonb_populate_recordset(null::rp_pixel_private.cat_itens,'[{"id":"pocao-de-mana","eco":false,"kit":true,"base":"pocao-de-mana","loja":"catalogo","mana":45,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":"Consumíveis","nivel":1,"preco":20,"venda":10,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","monk","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},{"id":"pocao-de-mana-grande","eco":false,"kit":true,"base":"pocao-de-mana-grande","loja":"catalogo","mana":350,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":"Consumíveis","nivel":70,"preco":100,"venda":50,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","monk","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},{"id":"pocao-de-mana-media","eco":false,"kit":true,"base":"pocao-de-mana-media","loja":"catalogo","mana":150,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":"Consumíveis","nivel":30,"preco":50,"venda":25,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","monk","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},{"id":"pocao-de-vida-grande","eco":false,"kit":true,"base":"pocao-de-vida-grande","loja":"catalogo","mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":"Consumíveis","nivel":70,"preco":80,"venda":40,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","monk","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},{"id":"pocao-de-vida-media","eco":false,"kit":true,"base":"pocao-de-vida-media","loja":"catalogo","mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":"Consumíveis","nivel":30,"preco":35,"venda":17,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","monk","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null}]'::jsonb)
on conflict (id) do update set eco=excluded.eco,kit=excluded.kit,base=excluded.base,loja=excluded.loja,mana=excluded.mana,maos=excluded.maos,slot=excluded.slot,fonte=excluded.fonte,forja=excluded.forja,grupo=excluded.grupo,nivel=excluded.nivel,preco=excluded.preco,venda=excluded.venda,chance=excluded.chance,eco_de=excluded.eco_de,classes=excluded.classes,premium=excluded.premium,raridade=excluded.raridade,atributos=excluded.atributos,forja_custo=excluded.forja_custo;
-- 2. Servidor: registrar_usos (custo de mana) e jogo_command (comprar em quantidade, nível para usar, jogar fora).
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure);
 if position($t$  hist jsonb:=coalesce(st->'hist','[]'); x jsonb; novo jsonb:='[]'; custo numeric;
$t$ in src)=0 then
  antes:=src;src:=replace(src,$t$  hist jsonb:=coalesce(st->'hist','[]'); x jsonb; novo jsonb:='[]';
$t$,$t$  hist jsonb:=coalesce(st->'hist','[]'); x jsonb; novo jsonb:='[]'; custo numeric;
$t$);
  if src=antes then raise exception 'trecho não encontrado em rp_pixel_private.registrar_usos'; end if;
 end if;
 if position($t$    pronto:=coalesce((cd->>k)::numeric,0);espera:=h.recarga;forca:=h.por_alvo;
    -- Custo de mana: o da ficha mais uma parte da mana máxima (Q 2%, E 3%, R 4%, F 5%). Mesma conta de custoMana() em arts.js.
    custo:=h.custo+case when h.custo>0 then round(maximo*case k when 'q' then .02 when 'e' then .03 when 'r' then .04 when 'f' then .05 else 0 end) else 0 end;
$t$ in src)=0 then
  antes:=src;src:=replace(src,$t$    pronto:=coalesce((cd->>k)::numeric,0);espera:=h.recarga;forca:=h.por_alvo;
$t$,$t$    pronto:=coalesce((cd->>k)::numeric,0);espera:=h.recarga;forca:=h.por_alvo;
    -- Custo de mana: o da ficha mais uma parte da mana máxima (Q 2%, E 3%, R 4%, F 5%). Mesma conta de custoMana() em arts.js.
    custo:=h.custo+case when h.custo>0 then round(maximo*case k when 'q' then .02 when 'e' then .03 when 'r' then .04 when 'f' then .05 else 0 end) else 0 end;
$t$);
  if src=antes then raise exception 'trecho não encontrado em rp_pixel_private.registrar_usos'; end if;
 end if;
 if position($t$or mp+6+maximo*.08<custo then recusas:=recusas||to_jsonb(k);continue; end if;
    mp:=greatest(0,mp-custo);$t$ in src)=0 then
  antes:=src;src:=replace(src,$t$or mp+6+maximo*.08<h.custo then recusas:=recusas||to_jsonb(k);continue; end if;
    mp:=greatest(0,mp-h.custo);$t$,$t$or mp+6+maximo*.08<custo then recusas:=recusas||to_jsonb(k);continue; end if;
    mp:=greatest(0,mp-custo);$t$);
  if src=antes then raise exception 'trecho não encontrado em rp_pixel_private.registrar_usos'; end if;
 end if;
 execute src;

 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position($t$  if op in('equipar','vender','usar','descartar') then
$t$ in src)=0 then
  antes:=src;src:=replace(src,$t$  if op in('equipar','vender','usar') then
$t$,$t$  if op in('equipar','vender','usar','descartar') then
$t$);
  if src=antes then raise exception 'trecho não encontrado em rp_pixel_private.jogo_command'; end if;
 end if;
 if position($t$  elsif op='comprar' then
    select * into i from rp_pixel_private.cat_itens where id=payload->>'item' and loja is not null;
    -- Consumível sai em quantidade (até 100 de uma vez); o resto, um por compra.
    n:=case when i.grupo='Consumíveis' then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;
    if i.id is null then erro:='nao_vende';
    elsif (i.loja='encantadora' or i.grupo='Consumíveis') and (c->>'level')::int<i.nivel then erro:='nivel_baixo';
    elsif (c->>'gold')::bigint<i.preco*n then erro:='sem_ouro';
    elsif rp_pixel_private.ocupa(rp_pixel_private.ids(b->'bolsa')||(select jsonb_agg(to_jsonb(i.id)) from generate_series(1,n)))>(f->>'espacos')::int then erro:='cheia';
    else b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||(select jsonb_agg(jsonb_build_array(i.id,null)) from generate_series(1,n)));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-i.preco*n);detalhe:=jsonb_build_object('item',i.id,'custo',i.preco*n,'quantas',n);
    end if;
$t$ in src)=0 then
  antes:=src;src:=replace(src,$t$  elsif op='comprar' then
    select * into i from rp_pixel_private.cat_itens where id=payload->>'item' and loja is not null;
    if not found then erro:='nao_vende';
    elsif i.loja='encantadora' and (c->>'level')::int<i.nivel then erro:='nivel_baixo';
    elsif (c->>'gold')::bigint<i.preco then erro:='sem_ouro';
    elsif rp_pixel_private.cheia(rp_pixel_private.ids(b->'bolsa'),i.id,(f->>'espacos')::int) then erro:='cheia';
    else b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(i.id,null)));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-i.preco);detalhe:=jsonb_build_object('item',i.id,'custo',i.preco);
    end if;
$t$,$t$  elsif op='comprar' then
    select * into i from rp_pixel_private.cat_itens where id=payload->>'item' and loja is not null;
    -- Consumível sai em quantidade (até 100 de uma vez); o resto, um por compra.
    n:=case when i.grupo='Consumíveis' then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;
    if i.id is null then erro:='nao_vende';
    elsif (i.loja='encantadora' or i.grupo='Consumíveis') and (c->>'level')::int<i.nivel then erro:='nivel_baixo';
    elsif (c->>'gold')::bigint<i.preco*n then erro:='sem_ouro';
    elsif rp_pixel_private.ocupa(rp_pixel_private.ids(b->'bolsa')||(select jsonb_agg(to_jsonb(i.id)) from generate_series(1,n)))>(f->>'espacos')::int then erro:='cheia';
    else b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||(select jsonb_agg(jsonb_build_array(i.id,null)) from generate_series(1,n)));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-i.preco*n);detalhe:=jsonb_build_object('item',i.id,'custo',i.preco*n,'quantas',n);
    end if;
$t$);
  if src=antes then raise exception 'trecho não encontrado em rp_pixel_private.jogo_command'; end if;
 end if;
 if position($t$  elsif op='descartar' then
    -- Jogar fora: some da mochila sem render ouro. Peça vestível sai uma por vez; num lote, até `quantas` unidades iguais.
    golpe:=case when i.slot is null then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;
    detalhe:=jsonb_build_object('item',i.id,'quantas',least(golpe,(select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0=i.id)));
    b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=i.id order by e.o-1=n desc,e.o) r
      from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=i.id and v.r<=golpe)));
  elsif op='vender_espolio' then
$t$ in src)=0 then
  antes:=src;src:=replace(src,$t$  elsif op='vender_espolio' then
$t$,$t$  elsif op='descartar' then
    -- Jogar fora: some da mochila sem render ouro. Peça vestível sai uma por vez; num lote, até `quantas` unidades iguais.
    golpe:=case when i.slot is null then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;
    detalhe:=jsonb_build_object('item',i.id,'quantas',least(golpe,(select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0=i.id)));
    b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=i.id order by e.o-1=n desc,e.o) r
      from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=i.id and v.r<=golpe)));
  elsif op='vender_espolio' then
$t$);
  if src=antes then raise exception 'trecho não encontrado em rp_pixel_private.jogo_command'; end if;
 end if;
 if position($t$    if i.grupo is distinct from 'Consumíveis' then erro:='nao_consumivel';
    elsif (c->>'level')::int<i.nivel then erro:='nivel_baixo'; else
$t$ in src)=0 then
  antes:=src;src:=replace(src,$t$    if i.grupo is distinct from 'Consumíveis' then erro:='nao_consumivel'; else
$t$,$t$    if i.grupo is distinct from 'Consumíveis' then erro:='nao_consumivel';
    elsif (c->>'level')::int<i.nivel then erro:='nivel_baixo'; else
$t$);
  if src=antes then raise exception 'trecho não encontrado em rp_pixel_private.jogo_command'; end if;
 end if;
 execute src;

end $migration$;
