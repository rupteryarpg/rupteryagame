-- Volta de recompra-offline.sql: com o jogo fechado, a caçada volta a parar na última poção da mochila; com ele aberto, a recompra volta a esperar o zero.
-- Antes de desfazer-recompra-vip.sql, desfazer-pets-trinta.sql e desfazer-farm-offline.sql. O que cada um ligou fica guardado em offline.repoe; compra já feita não muda.
-- O site novo continua funcionando: sem `repoe` na resposta, ele não manda a escolha.
do $migration$
declare src text; f text; v text[];
begin
  foreach f in array array['offline_pagar(uuid,timestamptz)','offline_ver(uuid,text)','offline_command(uuid,text,jsonb,jsonb,jsonb)','jogo_command(text,jsonb)'] loop
    src:=pg_get_functiondef(('rp_pixel_private.'||f)::regprocedure);
    if position('recompra-offline.sql' in src)=0 then continue; end if;
    foreach v slice 1 in array array[
      ['jogo_command(text,jsonb)',$b$      if n>10 then erro:='estoque_suficiente'; -- recompra-offline.sql: completa 100 antes de acabar, ou o que o ouro pagar
      else
        payload:=jsonb_build_object('item',k,'quantas',greatest(1,least(100-n,case when k='pocoes' then (c->>'gold')::bigint/22*5+least(4,(c->>'gold')::bigint%22/5) else (c->>'gold')::bigint/(select t2.preco from rp_pixel_private.cat_itens t2 where t2.id=k) end)));$b$,$a$      if n<>0 then erro:='estoque_suficiente';
      else
        payload:=jsonb_build_object('item',k,'quantas',100);$a$],
      ['offline_command(uuid,text,jsonb,jsonb,jsonb)',$b$  if jsonb_typeof(pronto->'pocoes')='object' then
    pronto:=jsonb_set(pronto,'{pocoes}',(select jsonb_object_agg(v.key,v.value||case when x ? v.key then jsonb_build_object('custo',round((v.value->>'hora')::numeric*(x->v.key->>'preco')::numeric)) else '{}' end)
      from jsonb_each(pronto->'pocoes') v cross join rp_pixel_private.offline_recompra(me,ch,clock_timestamp(),o) x)); end if;
  return rp_pixel_private.offline_ver(me,ch)||jsonb_build_object('pronto',pronto);$b$,$a$  return rp_pixel_private.offline_ver(me,ch)||jsonb_build_object('pronto',pronto);$a$],
      ['offline_command(uuid,text,jsonb,jsonb,jsonb)',$b$  elsif payload->>'acao'='repoe' then -- recompra-offline.sql
    if jsonb_typeof(payload->'tipos') is distinct from 'array' or not payload->'tipos'<@'["vida","mana"]' or jsonb_array_length(payload->'tipos')>2 then return '{"erro":"mudou"}'; end if;
    insert into rp_pixel_private.offline as w(user_id,repoe) values(me,jsonb_build_object(ch,payload->'tipos')) on conflict(user_id) do update set repoe=w.repoe||excluded.repoe;return '{"ok":true}';
  elsif payload->>'acao'='vende' then$b$,$a$  elsif payload->>'acao'='vende' then$a$],
      ['offline_ver(uuid,text)',$b$'heroi',ch,'repoe',(select w.repoe->ch from rp_pixel_private.offline w where w.user_id=me) /* recompra-offline.sql */,'vende',coalesce($b$,$a$'vende',coalesce($a$],
      ['offline_pagar(uuid,timestamptz)',$b$'pocoes',gasta,'comprou',comprou,'gastou',gastou,$b$,$a$'pocoes',gasta,$a$],
      ['offline_pagar(uuid,timestamptz)',$b$(c->>'gold')::bigint+ouro+espolio+vendido-gastou)::bigint,'kills'$b$,$a$(c->>'gold')::bigint+ouro+espolio+vendido)::bigint,'kills'$a$],
      ['offline_pagar(uuid,timestamptz)',$b$  gastou:=least(gastou,(c->>'gold')::bigint+ouro+espolio+vendido)::bigint;
  c:=rp_pixel_private.fechar_bolsa(c,b)||jsonb_build_object('level',lv$b$,$a$  c:=rp_pixel_private.fechar_bolsa(c,b)||jsonb_build_object('level',lv$a$],
      ['offline_pagar(uuid,timestamptz)',$b$ where not(v.value->>0=e.id and v.r<=q))); end if;
    end loop;
    if n>0 and (repoe->r.tipo->>'de')::numeric<dura then
      k:=repoe->r.tipo->>'id';p:=(repoe->r.tipo->>'preco')::numeric;sobra:=(100-n%100)%100;
      if fim='ouro' or dura>=(repoe->>'ate')::numeric or saldo<sobra*p or k<>'pots' and rp_pixel_private.quantas_cabem(true,rp_pixel_private.ocupa(rp_pixel_private.ids(b->'bolsa')),espaco,0)<sobra then sobra:=0; end if;
      saldo:=saldo-sobra*p;gasta:=gasta||jsonb_build_object(k,coalesce((gasta->>k)::int,0)+n);n:=n+sobra;
      comprou:=comprou||jsonb_build_object(k,n);gastou:=gastou+case when k='pots' then n/5*22+n%5*5 else n*p end;
      if k='pots' then c:=c||jsonb_build_object('pots',(c->>'pots')::int+sobra);
      elsif sobra>0 then b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||(select jsonb_agg(jsonb_build_array(k,null)) from generate_series(1,sobra))); end if;
    end if;$b$,$a$ where not(v.value->>0=e.id and v.r<=q))); end if;
    end loop;$a$],
      ['offline_pagar(uuid,timestamptz)',$b$  repoe:=rp_pixel_private.offline_recompra(me,ch,comb.quando,o);
  dura:=fora;if est.resta<dura then$b$,$a$  dura:=fora;if est.resta<dura then$a$],
      ['offline_pagar(uuid,timestamptz)',$b$    p:=tem/por;
    if repoe ? r.tipo then repoe:=jsonb_set(repoe,array[r.tipo],(repoe->r.tipo)||jsonb_build_object('de',p,'custo',por*(repoe->r.tipo->>'preco')::numeric));p:=greatest(p,(repoe->>'ate')::numeric); end if;
    if p<dura then dura:=p;fim:='pocao'; end if;
  end loop;
  if exists(select from jsonb_each(repoe) x1 where (x1.value->>'de')::numeric<dura) then
    saldo:=(c->>'gold')::numeric;renda:=rp_pixel_private.offline_renda(me,ch,c,f,o)/med.segundos*ritmo;resto:=0;
    for r in select (x1.value->>'de')::numeric de,(x1.value->>'custo')::numeric custo from jsonb_each(repoe) x1 where (x1.value->>'de')::numeric<dura union all select dura,0 order by 1 loop
      if saldo+renda*(r.de-resto)<0 then dura:=resto+saldo/-renda;fim:='ouro';saldo:=0;exit; end if;
      saldo:=saldo+renda*(r.de-resto);resto:=r.de;renda:=renda-r.custo;
    end loop;
  end if;$b$,$a$    if tem/por<dura then dura:=tem/por;fim:='pocao'; end if;
  end loop;$a$],
      ['offline_pagar(uuid,timestamptz)',$b$  repoe jsonb; comprou jsonb:='{}'; gastou bigint:=0; saldo numeric; renda numeric; -- recompra-offline.sql
  poder0 int; provado jsonb:='{}';$b$,$a$  poder0 int; provado jsonb:='{}';$a$]] loop
      if v[1]<>f then continue; end if;
      if array_length(string_to_array(src,v[2]),1) is distinct from 2 then raise exception 'desfazer recompra-offline: trecho mudou: %',left(v[2],70); end if;
      src:=replace(src,v[2],v[3]);
    end loop;
    execute src;
  end loop;
end $migration$;
drop function if exists rp_pixel_private.offline_recompra(uuid,text,timestamptz,jsonb),rp_pixel_private.offline_renda(uuid,text,jsonb,jsonb,jsonb);
