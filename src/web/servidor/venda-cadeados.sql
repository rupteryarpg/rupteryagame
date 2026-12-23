-- Venda por quantidade e cadeado (pedidos do dono, 23/12/2026).
--  1. `vender` aceita `quantas`: vende de uma vez as unidades iguais que o jogador escolheu na barra. Peça com marca é única e sai só ela.
--  2. Cadeado: `trancar` e `destrancar`, na peça da mochila (`posicao`) ou na vestida (`slot`). Fica em c.locks = {marca ou '#id': true}.
--     Item trancado não se vende, não se joga fora e não se anuncia no Mercado ('trancado'); a venda de espólio da Casa de Caça pula os tipos trancados.
--  3. A pergunta antes de vender equipamento ou item acima de Raro é da tela (cadeados.js). A trava de verdade é o cadeado, que o servidor confere.
-- Contas, itens e ouro de hoje não mudam. A versão antiga do jogo continua vendendo uma por vez: pode rodar antes de publicar o site.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-venda-cadeados.sql.

-- x = [item, marca] da mochila ou do corpo.
create or replace function rp_pixel_private.trancado(c jsonb,x jsonb) returns boolean
language sql immutable set search_path to '' as $$ select coalesce(c->'locks' ? (x->>1),false) or coalesce(c->'locks' ? ('#'||(x->>0)),false) $$;
revoke all on function rp_pixel_private.trancado(jsonb,jsonb) from public,anon,authenticated;

do $migration$
declare src text; par text[];
begin
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('''destrancar''' in src)=0 then
  foreach par slice 1 in array array[
   ['conferência da posição','1',$a$    if n is null or n<0 or i.id is null or i.id is distinct from payload->>'item' then erro:='mudou'; end if;
  end if;$a$,$b$    if n is null or n<0 or i.id is null or i.id is distinct from payload->>'item' then erro:='mudou';
    elsif op in('vender','descartar') and rp_pixel_private.trancado(c,x) then erro:='trancado'; end if;
  end if;$b$],
   ['vender','1',$a$  elsif op='vender' then
    b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n);
    c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+i.venda));detalhe:=jsonb_build_object('item',i.id,'ganho',i.venda);
$a$,$b$  elsif op='vender' then
    -- Até `quantas` unidades iguais de uma vez, a da posição primeiro. Peça com marca é única: sai só ela.
    declare resto jsonb; vendidas int;
    begin
      golpe:=rp_pixel_private.inteiro(payload->>'quantas',1,100000,1);
      with q as (select e.value v,e.o,case when x->>1 is null then e.value->>0=i.id and e.value->>1 is null else e.o-1=n end igual
          from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)),
        r as (select q.*,row_number() over(partition by q.igual order by q.o-1=n desc,q.o) ordem from q)
      select coalesce(jsonb_agg(r.v order by r.o) filter(where not(r.igual and r.ordem<=golpe)),'[]'),count(*) filter(where r.igual and r.ordem<=golpe)
        into resto,vendidas from r;
      b:=jsonb_set(b,'{bolsa}',resto);
      c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+i.venda::bigint*vendidas));
      detalhe:=jsonb_build_object('item',i.id,'ganho',i.venda::bigint*vendidas,'quantas',vendidas);
    end;
  elsif op in('trancar','destrancar') then
    -- Cadeado, na peça da mochila (`posicao`) ou na vestida (`slot`). Peça vestível tranca pela marca (ganha uma se não tiver);
    -- o que empilha tranca pelo tipo, com '#' na frente: vale para todas as unidades, as de agora e as que caírem depois.
    x:=case when payload ? 'slot' then b->'eq'->(payload->>'slot') when n>=0 then b->'bolsa'->n end;
    select * into i from rp_pixel_private.cat_itens where id=x->>0;
    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou';
    else
      k:=case when i.slot is null then '#'||i.id else x->>1 end;
      if k is null then
        k:=left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24);
        b:=jsonb_set(b,case when payload ? 'slot' then array['eq',payload->>'slot'] else array['bolsa',n::text] end,jsonb_build_array(i.id,k));
      end if;
      c:=c||jsonb_build_object('locks',case when op='trancar' then coalesce(case when jsonb_typeof(c->'locks')='object' then c->'locks' end,'{}')||jsonb_build_object(k,true)
        else coalesce(case when jsonb_typeof(c->'locks')='object' then c->'locks' end,'{}')-k end);
      detalhe:=jsonb_build_object('item',i.id,'trancado',op='trancar');
    end if;
$b$],
   ['espólio','2',$a$t.slot is null and t.grupo is distinct from 'Consumíveis'$a$,$b$t.slot is null and not coalesce(c->'locks' ? ('#'||t.id),false) and t.grupo is distinct from 'Consumíveis'$b$],
   ['anunciar no Mercado','1',$a$      elsif total is null or total<1 or total>100000000 then erro:='preco_invalido';$a$,$b$      elsif rp_pixel_private.trancado(c,x) then erro:='trancado';
      elsif total is null or total<1 or total>100000000 then erro:='preco_invalido';$b$]
  ] loop
   if (length(src)-length(replace(src,par[3],'')))/length(par[3])<>par[2]::int then raise exception 'venda-cadeados: trecho mudou (%)',par[1]; end if;
   src:=replace(src,par[3],par[4]);
  end loop;
  execute src;
 end if;
end $migration$;
