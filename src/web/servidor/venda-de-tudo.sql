-- Vender no Ferreiro, tudo numa tela (pedido do dono, 24/12/2026): "se eu clicar em vender aparece os itens e eu escolho múltiplos ou alguns".
-- `vender_lote` já vendia várias peças de vestir de uma vez. Agora aceita também o que empilha (espólio, material, selo, jóia solta), com a
-- quantidade: `pecas` é [[posição, item, quantas], …]. A peça de vestir continua única, conferida na posição dela. Do que empilha saem as
-- `quantas` primeiras unidades daquele item, e cada item aparece uma vez só na lista.
-- Se um item mudou de lugar, falta, está trancado ou tem jóia encaixada, nada é vendido.
-- E na loja o Ferro Ritual sai em quantidade, de 1 a 100 por compra, como as poções: antes era um por vez.
-- Entra depois de revisao-geral.sql. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-venda-de-tudo.sql.
do $migration$
declare src text; de int; ate int;
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('venda-de-tudo.sql' in src)>0 then return; end if;
  de:=position($a$  elsif op='vender_lote' then$a$ in src); ate:=position($a$  elsif op in('trancar','destrancar') then$a$ in src);
  if de=0 or ate<=de or position('cardinality(ids)<>n' in substr(src,de,ate-de))=0 then raise exception 'venda-de-tudo: a venda em lote mudou'; end if;
  src:=substr(src,1,de-1)||$b$  elsif op='vender_lote' then
    -- Vários itens da mochila de uma vez (venda-de-tudo.sql): `pecas` é o que o jogador marcou, [[posição, item, quantas], …].
    g:=payload->'pecas';
    if jsonb_typeof(g) is distinct from 'array' or jsonb_array_length(g) not between 1 and 500
      or exists(select from jsonb_array_elements(g) e where jsonb_typeof(e.value) is distinct from 'array' or coalesce(e.value->>0,'') !~ '^[0-9]{1,5}$' or coalesce(e.value->>2,'1') !~ '^[1-9][0-9]{0,4}$') then erro:='mudou';
    else
      -- `ids`: as posições que saem. Peça de vestir: a dela. O que empilha: as primeiras `quantas` unidades daquele item.
      with pedido as (select (e.value->>0)::int pos,t.id,t.slot is null empilha,case when t.slot is null then coalesce(e.value->>2,'1')::int else 1 end q
          from jsonb_array_elements(g) e left join rp_pixel_private.cat_itens t on t.id=e.value->>1),
        casa as (select e.value v,(e.o-1)::int pos,row_number() over(partition by e.value->>0,e.value->>1 is null order by e.o) r from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)),
        sai as (select k.pos,k.v,q.id,q.empilha from pedido q join casa k on k.v->>0=q.id and case when q.empilha then k.v->>1 is null and k.r<=q.q else k.pos=q.pos end)
      select array_agg(distinct s.pos),count(*),(select sum(q) from pedido),coalesce(sum(t.venda),0),coalesce(bool_or(rp_pixel_private.trancado(c,s.v)),false),
          coalesce(bool_or(jsonb_array_length(coalesce(c->'joias'->(s.v->>1)->'p','[]'))>0),false),jsonb_agg(s.v->>1) filter(where s.v->>1 is not null),
          (select jsonb_agg(case when p.empilha then jsonb_build_array(p.id,p.q) else to_jsonb(p.id) end order by p.pos) from pedido p)
        into ids,n,golpe,total,acertou,falhou,jo,x from sai s join rp_pixel_private.cat_itens t on t.id=s.id;
      -- Tudo o que foi pedido tem de existir, uma vez só: item repetido na lista também cai aqui.
      if n is distinct from golpe or cardinality(ids) is distinct from n then erro:='mudou';
      elsif acertou then erro:='trancado';
      elsif falhou then erro:='tem_joias';
      else
        b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(e.value order by e.o) filter(where not (e.o-1)::int=any(ids)),'[]') from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)));
        c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+total::bigint));
        detalhe:=jsonb_build_object('itens',n,'ganho',total,'pecas',x);
        x:=null;
      end if;
    end if;
$b$||substr(src,ate);
  if array_length(string_to_array(src,$a$    -- Consumível sai em quantidade (até 100 de uma vez); o resto, um por compra.
    n:=case when i.grupo='Consumíveis' then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;$a$),1) is distinct from 2 then raise exception 'venda-de-tudo: a compra mudou'; end if;
  src:=replace(src,$a$    -- Consumível sai em quantidade (até 100 de uma vez); o resto, um por compra.
    n:=case when i.grupo='Consumíveis' then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;$a$,$b$    -- O que não se veste sai em quantidade (até 100 de uma vez); peça de vestir, uma por compra.
    n:=case when i.slot is null then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;$b$);
  execute src;
end $migration$;
