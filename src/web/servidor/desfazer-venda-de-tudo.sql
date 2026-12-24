-- Volta de venda-de-tudo.sql: a venda em lote aceita só peça de vestir, como em revisao-geral.sql, e a loja vende um Ferro Ritual por vez.
do $migration$
declare src text; de int; ate int;
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('venda-de-tudo.sql' in src)=0 then return; end if;
  de:=position($a$  elsif op='vender_lote' then$a$ in src); ate:=position($a$  elsif op in('trancar','destrancar') then$a$ in src);
  if de=0 or ate<=de then raise exception 'desfazer venda-de-tudo: a venda em lote mudou'; end if;
  if array_length(string_to_array(src,$a$    -- O que não se veste sai em quantidade (até 100 de uma vez); peça de vestir, uma por compra.
    n:=case when i.slot is null then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;$a$),1) is distinct from 2 then raise exception 'desfazer venda-de-tudo: a compra mudou'; end if;
  execute replace(substr(src,1,de-1)||$b$  elsif op='vender_lote' then
    -- Várias peças da mochila de uma vez: `pecas` é a lista que o jogador viu, [[posição, item], …]. Se uma mudou de lugar, está trancada ou tem
    -- jóia encaixada, nada é vendido.
    g:=payload->'pecas';
    if jsonb_typeof(g) is distinct from 'array' or jsonb_array_length(g) not between 1 and 500
      or exists(select from jsonb_array_elements(g) e where jsonb_typeof(e.value) is distinct from 'array' or coalesce(e.value->>0,'') !~ '^[0-9]{1,5}$') then erro:='mudou';
    else
      select array_agg(distinct (e.value->>0)::int) into ids from jsonb_array_elements(g) e;
      select count(*),coalesce(sum(t.venda),0),coalesce(bool_or(rp_pixel_private.trancado(c,q.v)),false),coalesce(bool_or(jsonb_array_length(coalesce(c->'joias'->(q.v->>1)->'p','[]'))>0),false),
          jsonb_agg(q.v->>1) filter(where q.v->>1 is not null),jsonb_agg(t.id order by q.pos)
        into n,total,acertou,falhou,jo,x
        from (select (e.value->>0)::int pos,b->'bolsa'->(e.value->>0)::int v,e.value->>1 item from jsonb_array_elements(g) e) q
        join rp_pixel_private.cat_itens t on t.id=q.item and t.slot is not null and q.v->>0=q.item;
      if n<>jsonb_array_length(g) or cardinality(ids)<>n then erro:='mudou';
      elsif acertou then erro:='trancado';
      elsif falhou then erro:='tem_joias';
      else
        b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(e.value order by e.o) filter(where not (e.o-1)::int=any(ids)),'[]') from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)));
        c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+total::bigint));
        detalhe:=jsonb_build_object('itens',n,'ganho',total,'pecas',x);
        x:=null;
      end if;
    end if;
$b$||substr(src,ate),$a$    -- O que não se veste sai em quantidade (até 100 de uma vez); peça de vestir, uma por compra.
    n:=case when i.slot is null then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;$a$,$b$    -- Consumível sai em quantidade (até 100 de uma vez); o resto, um por compra.
    n:=case when i.grupo='Consumíveis' then rp_pixel_private.inteiro(payload->>'quantas',1,100,1) else 1 end;$b$);
end $migration$;
