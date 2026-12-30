-- Recompra VIP também com o jogo fechado (pedido do dono, 30/12/2026): "msm eu colocando para recompra da que elas acabaram e me tiram da hunt [...] se eu estiveer
-- offiline é pra continuar comprando porção enquanto a opção estiver ativa."
--
-- Com o jogo fechado: o servidor guarda, por herói, os tipos que ele deixou ligados (offline.repoe, op `offline {acao:'repoe'}`). offline_pagar compra a poção que
-- ele mais bebeu na medida, pelo preço do Alquimista, com o ouro que a conta tem mais o que a caçada rende, e a caçada segue até ele voltar ou a estamina acabar.
-- Se o ouro não der, para ali (fim 'ouro'). Desligada, sem VIP ou depois de o VIP vencer, valem só as poções da mochila (fim 'pocao'), como antes.
-- Compra de cem em cem, como na caçada: o que sobra do último lote volta na mochila, se couber. O resumo diz `comprou` e `gastou`.
-- Com o jogo aberto: `repor_vip` completa 100 quando sobram 10, em vez de esperar o zero, e com pouco ouro compra o que der.
-- Preço, queda, XP e ouro por monstro não mudam. Entra depois de recompra-vip.sql e de pets-trinta.sql, e de novo se farm-offline.sql ou recompra-vip.sql rodarem.
-- Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-recompra-offline.sql, antes das voltas desses três.
do $$ begin
  if to_regprocedure('rp_pixel_private.offline_pagar(uuid,timestamptz)') is null or not exists(select from pg_proc where proname='espolio_vale' and pronamespace='rp_pixel_private'::regnamespace)
    or position('-- inicio recompra-vip' in pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure))=0 then raise exception 'recompra-offline: rode farm-offline.sql, pets-trinta.sql e recompra-vip.sql antes'; end if;
end $$;
alter table rp_pixel_private.offline add column if not exists repoe jsonb not null default '{}'; -- {"clerig":["vida","mana"]}; herói sem chave: ele nunca escolheu

-- O que a recompra compra para quem saiu nessa hora: {"ate":segundos de VIP,"mana":{"id":"pocao-de-mana-grande","preco":100}}. Vazio sem VIP ou sem tipo ligado.
create or replace function rp_pixel_private.offline_recompra(me uuid,ch text,saiu timestamptz,o jsonb) returns jsonb language sql stable set search_path to '' as $$
  select coalesce((select jsonb_object_agg(q.tipo,jsonb_build_object('id',q.id,'preco',q.preco))||jsonb_build_object('ate',extract(epoch from v.ate-saiu))
    from rp_pixel_private.vip v join rp_pixel_private.offline w on w.user_id=v.user_id join rp_pixel_private.cat_config l on l.chave='loja' and l.valor->'vip' ? 'recompra'
      cross join lateral (select distinct on(u.tipo) u.tipo,u.id,case when u.id='pots' then 4.4 else i.preco end preco -- a pequena de vida sai a 22 de ouro cada 5
        from (select case when k.key='pots' or k.key like 'pocao-de-vida%' then 'vida' when k.key like 'pocao-de-mana%' then 'mana' end tipo,case k.key when 'pocao-de-vida' then 'pots' else k.key end id,sum(k.value::numeric) n
          from jsonb_each_text(coalesce(o->'p','{}')) k group by 1,2) u left join rp_pixel_private.cat_itens i on i.id=u.id
        where u.n>0 and w.repoe->ch ? u.tipo and (u.id='pots' or i.loja is not null and i.preco>0) order by u.tipo,u.n desc,u.id) q
    where v.user_id=me and v.desde<=saiu and v.ate>saiu group by v.ate),'{}') $$;

-- Quanto ouro rendem, em média, os monstros da medida (o deles e o do espólio, com as contas de offline_pagar). Só para saber até quando o ouro paga as poções.
create or replace function rp_pixel_private.offline_renda(me uuid,ch text,c jsonb,f jsonb,o jsonb) returns numeric language plpgsql stable set search_path to '' as $$
declare deixa text[]:='{}'; r numeric; taxa numeric:=1+coalesce((f->'pet'->>'drop')::numeric,0)/100;
begin
  if to_regprocedure('rp_pixel_private.filtro_deixa(uuid,text)') is not null then execute 'select rp_pixel_private.filtro_deixa($1,$2)' into deixa using me,ch; end if;
  select sum(v.value::numeric*(greatest(1,(2+greatest(1,m.nivel)*.44+(z.nivel-1)*.23)*z.ouro)*case when m.nivel>=10 then 1.069 else 1 end -- os elites, na chance de cada grau
      *(1+coalesce((f->'pet'->>'ouro')::numeric,0)/100+coalesce((f->'pet'->>'cofre')::numeric/nullif((f->'pet'->>'cada')::numeric,0),0))
    +coalesce((select sum(least(1,w.chance::numeric*taxa)*rp_pixel_private.espolio_vale(f,i.id,i.venda)) from rp_pixel_private.cat_espolio w join rp_pixel_private.cat_itens i on i.id=w.item
      where w.criatura=m.id and i.slot is null and i.grupo is distinct from 'Consumíveis' and i.id not in('ferro-ritual','aco-estelar','nucleo-de-ruptura','pedra-da-guarda') and i.id not like 'selo-%' and i.id not like 'pet-%' and i.id not like 'joia-%'
        and not coalesce(c->'locks' ? ('#'||i.id),false) and i.id<>all(coalesce(deixa,'{}'))),0))) into r
    from jsonb_each_text(o->'n') v join rp_pixel_private.cat_criaturas m on m.id=v.key and not m.chefe join rp_pixel_private.cat_areas z on z.id=(o->>'a')::int;
  return coalesce(r,0);
end $$;
revoke all on function rp_pixel_private.offline_recompra(uuid,text,timestamptz,jsonb),rp_pixel_private.offline_renda(uuid,text,jsonb,jsonb,jsonb) from public,anon,authenticated;

do $migration$
declare src text; f text; v text[];
begin
  foreach f in array array['offline_pagar(uuid,timestamptz)','offline_ver(uuid,text)','offline_command(uuid,text,jsonb,jsonb,jsonb)','jogo_command(text,jsonb)'] loop
    src:=pg_get_functiondef(('rp_pixel_private.'||f)::regprocedure);
    if position('recompra-offline.sql' in src)>0 then continue; end if;
    foreach v slice 1 in array array[
      ['offline_pagar(uuid,timestamptz)',$a$  poder0 int; provado jsonb:='{}';$a$,$b$  repoe jsonb; comprou jsonb:='{}'; gastou bigint:=0; saldo numeric; renda numeric; -- recompra-offline.sql
  poder0 int; provado jsonb:='{}';$b$],
      -- 1. O tipo com recompra não acaba com a mochila: acaba com o VIP ou com o ouro.
      ['offline_pagar(uuid,timestamptz)',$a$    if tem/por<dura then dura:=tem/por;fim:='pocao'; end if;
  end loop;$a$,$b$    p:=tem/por;
    if repoe ? r.tipo then repoe:=jsonb_set(repoe,array[r.tipo],(repoe->r.tipo)||jsonb_build_object('de',p,'custo',por*(repoe->r.tipo->>'preco')::numeric));p:=greatest(p,(repoe->>'ate')::numeric); end if;
    if p<dura then dura:=p;fim:='pocao'; end if;
  end loop;
  if exists(select from jsonb_each(repoe) x1 where (x1.value->>'de')::numeric<dura) then
    saldo:=(c->>'gold')::numeric;renda:=rp_pixel_private.offline_renda(me,ch,c,f,o)/med.segundos*ritmo;resto:=0;
    for r in select (x1.value->>'de')::numeric de,(x1.value->>'custo')::numeric custo from jsonb_each(repoe) x1 where (x1.value->>'de')::numeric<dura union all select dura,0 order by 1 loop
      if saldo+renda*(r.de-resto)<0 then dura:=resto+saldo/-renda;fim:='ouro';saldo:=0;exit; end if;
      saldo:=saldo+renda*(r.de-resto);resto:=r.de;renda:=renda-r.custo;
    end loop;
  end if;$b$],
      ['offline_pagar(uuid,timestamptz)',$a$  dura:=fora;if est.resta<dura then$a$,$b$  repoe:=rp_pixel_private.offline_recompra(me,ch,comb.quando,o);
  dura:=fora;if est.resta<dura then$b$],
      -- 2. O que faltou na mochila foi comprado.
      ['offline_pagar(uuid,timestamptz)',$a$ where not(v.value->>0=e.id and v.r<=q))); end if;
    end loop;$a$,$b$ where not(v.value->>0=e.id and v.r<=q))); end if;
    end loop;
    if n>0 and (repoe->r.tipo->>'de')::numeric<dura then
      k:=repoe->r.tipo->>'id';p:=(repoe->r.tipo->>'preco')::numeric;sobra:=(100-n%100)%100;
      if fim='ouro' or dura>=(repoe->>'ate')::numeric or saldo<sobra*p or k<>'pots' and rp_pixel_private.quantas_cabem(true,rp_pixel_private.ocupa(rp_pixel_private.ids(b->'bolsa')),espaco,0)<sobra then sobra:=0; end if;
      saldo:=saldo-sobra*p;gasta:=gasta||jsonb_build_object(k,coalesce((gasta->>k)::int,0)+n);n:=n+sobra;
      comprou:=comprou||jsonb_build_object(k,n);gastou:=gastou+case when k='pots' then n/5*22+n%5*5 else n*p end;
      if k='pots' then c:=c||jsonb_build_object('pots',(c->>'pots')::int+sobra);
      elsif sobra>0 then b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||(select jsonb_agg(jsonb_build_array(k,null)) from generate_series(1,sobra))); end if;
    end if;$b$],
      -- 6. Paga uma vez, na mesma gravação do que ele ganhou. A média pode errar por pouco: o ouro nunca passa do zero.
      ['offline_pagar(uuid,timestamptz)',$a$  c:=rp_pixel_private.fechar_bolsa(c,b)||jsonb_build_object('level',lv$a$,$b$  gastou:=least(gastou,(c->>'gold')::bigint+ouro+espolio+vendido)::bigint;
  c:=rp_pixel_private.fechar_bolsa(c,b)||jsonb_build_object('level',lv$b$],
      ['offline_pagar(uuid,timestamptz)',$a$(c->>'gold')::bigint+ouro+espolio+vendido)::bigint,'kills'$a$,$b$(c->>'gold')::bigint+ouro+espolio+vendido-gastou)::bigint,'kills'$b$],
      ['offline_pagar(uuid,timestamptz)',$a$'pocoes',gasta,$a$,$b$'pocoes',gasta,'comprou',comprou,'gastou',gastou,$b$],
      ['offline_ver(uuid,text)',$a$'vende',coalesce($a$,$b$'heroi',ch,'repoe',(select w.repoe->ch from rp_pixel_private.offline w where w.user_id=me) /* recompra-offline.sql */,'vende',coalesce($b$],
      ['offline_command(uuid,text,jsonb,jsonb,jsonb)',$a$  elsif payload->>'acao'='vende' then$a$,$b$  elsif payload->>'acao'='repoe' then -- recompra-offline.sql
    if jsonb_typeof(payload->'tipos') is distinct from 'array' or not payload->'tipos'<@'["vida","mana"]' or jsonb_array_length(payload->'tipos')>2 then return '{"erro":"mudou"}'; end if;
    insert into rp_pixel_private.offline as w(user_id,repoe) values(me,jsonb_build_object(ch,payload->'tipos')) on conflict(user_id) do update set repoe=w.repoe||excluded.repoe;return '{"ok":true}';
  elsif payload->>'acao'='vende' then$b$],
      -- Para a tela: quanto a recompra gasta por hora fora do jogo.
      ['offline_command(uuid,text,jsonb,jsonb,jsonb)',$a$  return rp_pixel_private.offline_ver(me,ch)||jsonb_build_object('pronto',pronto);$a$,$b$  if jsonb_typeof(pronto->'pocoes')='object' then
    pronto:=jsonb_set(pronto,'{pocoes}',(select jsonb_object_agg(v.key,v.value||case when x ? v.key then jsonb_build_object('custo',round((v.value->>'hora')::numeric*(x->v.key->>'preco')::numeric)) else '{}' end)
      from jsonb_each(pronto->'pocoes') v cross join rp_pixel_private.offline_recompra(me,ch,clock_timestamp(),o) x)); end if;
  return rp_pixel_private.offline_ver(me,ch)||jsonb_build_object('pronto',pronto);$b$],
      ['jogo_command(text,jsonb)',$a$      if n<>0 then erro:='estoque_suficiente';
      else
        payload:=jsonb_build_object('item',k,'quantas',100);$a$,$b$      if n>10 then erro:='estoque_suficiente'; -- recompra-offline.sql: completa 100 antes de acabar, ou o que o ouro pagar
      else
        payload:=jsonb_build_object('item',k,'quantas',greatest(1,least(100-n,case when k='pocoes' then (c->>'gold')::bigint/22*5+least(4,(c->>'gold')::bigint%22/5) else (c->>'gold')::bigint/(select t2.preco from rp_pixel_private.cat_itens t2 where t2.id=k) end)));$b$]] loop
      if v[1]<>f then continue; end if;
      if array_length(string_to_array(src,v[2]),1) is distinct from 2 then raise exception 'recompra-offline: trecho mudou: %',left(v[2],70); end if;
      src:=replace(src,v[2],v[3]);
    end loop;
    execute src;
  end loop;
end $migration$;
