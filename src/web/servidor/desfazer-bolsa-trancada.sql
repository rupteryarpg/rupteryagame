-- Volta de bolsa-trancada.sql: o que não coube na mochila vai de novo para o depot, e a peça comum da caçada deixa de cair com a mochila cheia.
-- As peças já guardadas ficam na coluna deposito.trancados: nada é apagado. Aplicar o script de novo mostra todas outra vez.
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
  if position('bolsa-trancada.sql' in src)>0 then
    antes:=src;src:=replace(src,$a$      if found and rp_pixel_private.ocupa(c->'bag')<espaco then c:=rp_pixel_private.guardar(c,achado);itens:=itens||to_jsonb(achado);
      -- Mochila cheia: só a peça valiosa cai, na bolsa trancada (bolsa-trancada.sql; o que não é valioso vai por sobra_no_depot). O resto não cai.
      elsif found and exists(select from rp_pixel_private.cat_itens t where t.id=achado and t.raridade>=(select (s.valor->>'raridade')::int from rp_pixel_private.cat_config s where s.chave='trancada')) then
        if rp_pixel_private.sobra(achado) then no_depot:=no_depot||to_jsonb(achado); else perdidos:=perdidos||to_jsonb(achado); end if;
      end if;
$a$,$b$      if found then c:=rp_pixel_private.guardar(c,achado);itens:=itens||to_jsonb(achado); end if;
$b$);
    if src=antes then raise exception 'desfazer bolsa-trancada: entrega do saque mudou'; end if;
    antes:=src;src:=replace(src,$a$    if random()<(case when m.chefe then .20*$a$,$b$    if rp_pixel_private.ocupa(c->'bag')<espaco and random()<(case when m.chefe then .20*$b$);
    if src=antes then raise exception 'desfazer bolsa-trancada: saque comum mudou'; end if;
    execute replace(src,'rp_pixel_private.sobra(','rp_pixel_private.sobra_no_depot(');
  end if;
  src:=pg_get_functiondef('rp_pixel_private.dungeon_bau(jsonb,text,jsonb,integer,integer)'::regprocedure);
  if position('bolsa-trancada.sql' in src)>0 then
    antes:=src;src:=replace(src,$a$      -- Peça valiosa: bolsa trancada (bolsa-trancada.sql); o resto, sobra_no_depot.
      if rp_pixel_private.sobra(q) then$a$,$b$      if rp_pixel_private.sobra_no_depot(q) then$b$);
    if src=antes then raise exception 'desfazer bolsa-trancada: baú mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('trancada_mexe' in src)>0 then
    antes:=src;src:=replace(src,$a$  elsif op in('trancada_abrir','trancada_tirar','trancada_descartar') then
    -- Bolsa trancada da conta (bolsa-trancada.sql).
    x:=rp_pixel_private.trancada_mexe(me,op,payload,c,b,(f->>'espacos')::int); erro:=x->>'erro';
    if erro is null then
      -- Com ouro gasto, quem anota é o fim da função; de graça ou jogada fora, aqui.
      detalhe:=x->'detalhe';
      if op<>'trancada_abrir' and (x->'c'->>'gold')::bigint=(c->>'gold')::bigint then perform rp_pixel_private.anotar(me,ch,op,(c->>'gold')::bigint,(c->>'gold')::bigint,detalhe-array['trancados','tirar','limite']); end if;
      c:=x->'c'; b:=x->'b';
    end if;
$a$,'');
    if src=antes then raise exception 'desfazer bolsa-trancada: operações da mochila mudaram'; end if;
    antes:=src;src:=replace(src,$a$(c0->>'gold')::bigint,(c->>'gold')::bigint,detalhe-'trancados');$a$,$b$(c0->>'gold')::bigint,(c->>'gold')::bigint,detalhe);$b$);
    if src=antes then raise exception 'desfazer bolsa-trancada: livro-razão mudou'; end if;
    execute src;
  end if;
end $migration$;
drop function if exists rp_pixel_private.trancada_mexe(uuid,text,jsonb,jsonb,jsonb,int);
drop function if exists rp_pixel_private.sobra(text);
delete from rp_pixel_private.cat_config where chave='trancada';
