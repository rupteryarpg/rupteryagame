-- Gerado por servidor/gerar-forca.cjs. Volta de forca-itens.sql: atributos, prazos e Poder de antes. Rode só depois de voltar o jogo.
-- O ouro já gasto para despertar não volta sozinho (está no livro-razão, operação 'despertar').
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$replace(prior->>'slot'$n$ in src)>0 then antes:=src; src:=replace(src,$a$replace(prior->>'slot','ring2','ring') is distinct from replace(slot_id,'ring2','ring')$a$,$b$prior->>'slot' is distinct from slot_id$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$coalesce(prior,'{}')||$n$ in src)>0 then antes:=src; src:=replace(src,$a$a.marks:=jsonb_set(a.marks,array[tag],coalesce(prior,'{}')||jsonb_build_object('piece',piece,'slot',replace(slot_id,'ring2','ring'),$a$,$b$a.marks:=jsonb_set(a.marks,array[tag],jsonb_build_object('piece',piece,'slot',slot_id,$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
  if position($n$  end loop;
  return rp_pixel_private.so_mago$n$ in src)>0 then antes:=src; src:=replace(src,$a$  end loop;
  return rp_pixel_private.so_mago(i.classes,a);
$a$,$b$  end loop;
  return a;
$b$);
    if src=antes then raise exception 'forca-itens: atributos_peca mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position($n$      jsonb_build_object('lease',tab,'class_id',ch,'slot',payload->>'slot','tag',marca,'piece',i.base,'choice',payload->>'escolha'));
    -- Recusou depois de cobrar: desfaz o pedido inteiro, com o ouro.
    if res->'stellar'->>'error' is not null then raise exception 'despertar_recusado'; end if;
$n$ in src)>0 then antes:=src; src:=replace(src,$a$      jsonb_build_object('lease',tab,'class_id',ch,'slot',payload->>'slot','tag',marca,'piece',i.base,'choice',payload->>'escolha'));
    -- Recusou depois de cobrar: desfaz o pedido inteiro, com o ouro.
    if res->'stellar'->>'error' is not null then raise exception 'despertar_recusado'; end if;
$a$,$b$      jsonb_build_object('lease',tab,'class_id',ch,'slot',payload->>'slot','tag',marca,'piece',i.base,'choice',payload->>'escolha'));
$b$);
    if src=antes then raise exception 'forca-itens: despertar mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$          +case when f->>'kind' in('slash','pierce','blunt','physical') then coalesce((f->>'fisico')::numeric,0) else$n$ in src)>0 then antes:=src; src:=replace(src,$a$          +case when f->>'kind' in('slash','pierce','blunt','physical') then coalesce((f->>'fisico')::numeric,0) else$a$,$b$          +coalesce((f->>'fisico')::numeric,0)
          +case when f->>'kind' in('slash','pierce','blunt','physical') then 0 else$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$*(1+coalesce((f->>'roubo')::numeric,0)/100)
      *(1+coalesce((f->>'crit')::numeric,0)/100*(.5+coalesce((f->>'critdano')::numeric,0)/100))
$n$ in src)>0 then antes:=src; src:=replace(src,$a$*(1+coalesce((f->>'roubo')::numeric,0)/100)
      *(1+coalesce((f->>'crit')::numeric,0)/100*(.5+coalesce((f->>'critdano')::numeric,0)/100))
$a$,$b$*(1+coalesce((f->>'roubo')::numeric,0)/100)
$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
$n$ in src)>0 then antes:=src; src:=replace(src,$a$+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
$a$,$b$+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
    +coalesce((f->>'crit')::numeric,0)*6+coalesce((f->>'critdano')::numeric,0)*2
$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position($n$    -- Despertar custa ouro (forca-itens.sql). A recarga é conferida antes de cobrar; stellar_command confere de novo.
    -- `ouro` é o preço que o jogador viu na tela: página antiga, que ainda diz "sem custo", não cobra ninguém.
    total:=(select (s.valor->>'ouro')::bigint from rp_pixel_private.cat_config s where s.chave='eco');
    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou';
    elsif i.eco_de is null or total is null or payload->>'ouro' is distinct from total::text then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.marks ? (x->>1)
      and (w.marks->(x->>1)->>'piece' is distinct from i.base or replace(w.marks->(x->>1)->>'slot','ring2','ring') is distinct from replace(k,'ring2','ring'))) then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.activated+interval '15 hours'>clock_timestamp()) then erro:='recarga';
    elsif (c->>'gold')::bigint<total then erro:='sem_ouro'; else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-total); detalhe:=jsonb_build_object('item',i.id,'marca',marca,'custo',total);
    end if;
  else raise$n$ in src)>0 then antes:=src; src:=replace(src,$a$    -- Despertar custa ouro (forca-itens.sql). A recarga é conferida antes de cobrar; stellar_command confere de novo.
    -- `ouro` é o preço que o jogador viu na tela: página antiga, que ainda diz "sem custo", não cobra ninguém.
    total:=(select (s.valor->>'ouro')::bigint from rp_pixel_private.cat_config s where s.chave='eco');
    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou';
    elsif i.eco_de is null or total is null or payload->>'ouro' is distinct from total::text then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.marks ? (x->>1)
      and (w.marks->(x->>1)->>'piece' is distinct from i.base or replace(w.marks->(x->>1)->>'slot','ring2','ring') is distinct from replace(k,'ring2','ring'))) then erro:='mudou';
    elsif exists(select from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch and w.activated+interval '15 hours'>clock_timestamp()) then erro:='recarga';
    elsif (c->>'gold')::bigint<total then erro:='sem_ouro'; else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
      c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-total); detalhe:=jsonb_build_object('item',i.id,'marca',marca,'custo',total);
    end if;
  else raise$a$,$b$    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou'; else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
    end if;
  else raise$b$);
    if src=antes then raise exception 'forca-itens: jogo_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$a.activated+interval '15 hours'>t$n$ in src)>0 then antes:=src; src:=replace(src,$a$a.activated+interval '15 hours'>t$a$,$b$a.activated+interval '24 hours'>t$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
  if position($n$then return rp_pixel_private.so_mago(i.classes,a); end if;
  -- Eco desperto (forca-itens.sql): a marca `eco` só existe na conta da ficha, nunca na mochila.
  if jo ? 'eco' then a:=coalesce((select s.valor->'pecas'->i.id from rp_pixel_private.cat_config s where s.chave='eco'),a); end if;
$n$ in src)>0 then antes:=src; src:=replace(src,$a$then return rp_pixel_private.so_mago(i.classes,a); end if;
  -- Eco desperto (forca-itens.sql): a marca `eco` só existe na conta da ficha, nunca na mochila.
  if jo ? 'eco' then a:=coalesce((select s.valor->'pecas'->i.id from rp_pixel_private.cat_config s where s.chave='eco'),a); end if;
$a$,$b$then return a; end if;
$b$);
    if src=antes then raise exception 'forca-itens: atributos_peca mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_v2(uuid,text,jsonb)'::regprocedure);
  if position($n$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,x.c),heroi,x.c) from (select rp_pixel_private.eco_acorda(conta,heroi,c) c) x$n$ in src)>0 then antes:=src; src:=replace(src,$a$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,x.c),heroi,x.c) from (select rp_pixel_private.eco_acorda(conta,heroi,c) c) x$a$,$b$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,c),heroi,c)$b$);
    if src=antes then raise exception 'forca-itens: ficha_v2 mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$      rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) a$n$ in src)>0 then antes:=src; src:=replace(src,$a$      rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) a$a$,$b$      case when i.eco_de is not null and c->'starKeys'->'equipment'->>q.key=desperto and w.marks->desperto->>'piece'=i.base
        then (select atributos from rp_pixel_private.cat_itens where id=i.eco_de) else rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) end a$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$if w.activated+interval '3 hours'>clock_timestamp()$n$ in src)>0 then antes:=src; src:=replace(src,$a$if w.activated+interval '3 hours'>clock_timestamp()$a$,$b$if w.activated+interval '1 hour'>clock_timestamp()$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$'ate',case when s.acordado then w.activated+interval '3 hours' end$n$ in src)>0 then antes:=src; src:=replace(src,$a$'ate',case when s.acordado then w.activated+interval '3 hours' end$a$,$b$'ate',case when s.acordado then w.activated+interval '1 hour' end$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
end $migration$;
drop function if exists rp_pixel_private.so_mago(text[],jsonb);
drop function if exists rp_pixel_private.eco_acorda(uuid,text,jsonb);
delete from rp_pixel_private.cat_config where chave='eco';
-- Atributos de antes.
with m(id,a) as (select key,value from jsonb_each($itens${"talho-de-brasa":{"atk":43,"crit":2,"kind":"slash","bonus":{"fire":28},"afixos":1,"fisico":5},"lua-de-kuro":{"atk":70,"crit":3,"kind":"slash","bonus":{"dark":42},"haste":4,"roubo":2,"afixos":1},"adaga-do-veu":{"atk":20,"kind":"slash","bonus":{"dark":14},"afixos":1,"fisico":4},"martelo-do-ocaso":{"atk":70,"crit":3,"kind":"blunt","bonus":{"fire":42},"haste":4,"afixos":1,"fisico":6},"arco-das-neves":{"atk":70,"crit":3,"kind":"pierce","bonus":{"ice":42},"haste":4,"roubo":2,"afixos":1},"ceifa-das-almas":{"atk":70,"crit":3,"kind":"slash","bonus":{"dark":42},"haste":4,"afixos":1,"fisico":6},"vara-de-fogo-vivo":{"atk":18,"crit":1,"kind":"magic","bonus":{"fire":8},"roubo":1,"afixos":1},"portao-de-cobre":{"hp":46,"def":13,"cura":13,"mdef":4,"afixos":1},"escudo-do-oni":{"hp":100,"def":24,"cura":26,"mdef":13,"afixos":1,"resist":{"dark":12,"fire":6,"holy":-6}},"arco-da-cripta":{"def":27,"crit":3,"cura":29,"mdef":9,"afixos":1,"resist":{"ice":6,"magic":-7,"poison":13}},"escamas-de-jade":{"def":15,"crit":2,"cura":16,"mdef":5,"afixos":1,"resist":{"holy":4,"magic":-4,"poison":8}},"grevas-rubras":{"hp":46,"def":12,"mdef":5,"move":2,"afixos":1,"resist":{"holy":4}},"passos-alados":{"hp":109,"def":5,"mdef":9,"move":2,"afixos":1,"resist":{"nature":5}},"selo-de-esmeralda":{"crit":2,"roubo":1,"afixos":1,"fisico":4,"resist":{"magic":-3,"poison":6}},"anel-de-inverno":{"mp":85,"crit":2,"roubo":1,"afixos":1,"resist":{"ice":8,"fire":-4}},"anel-da-fornalha":{"hp":94,"atk":8,"roubo":2,"afixos":1,"resist":{"ice":-5,"fire":10,"magic":6}},"olho-da-penumbra":{"crit":9,"roubo":2,"afixos":1,"fisico":6,"resist":{"dark":12,"fire":7,"holy":-6}},"asas-de-safira":{"mp":25,"crit":1,"cura":10,"afixos":1,"resist":{"magic":6,"poison":-3}},"medalha-do-sol":{"def":9,"crit":2,"cura":16,"afixos":1,"resist":{"dark":8,"holy":-4,"poison":4}},"gota-de-jade":{"hp":118,"crit":2,"afixos":1,"resist":{"ice":5,"magic":-5,"poison":10}},"amuleto-do-ossario":{"mp":67,"atk":9,"crit":3,"afixos":1,"resist":{"dark":11,"holy":-6,"nature":6}},"lagrima-astral":{"mp":158,"crit":3,"cura":32,"afixos":1,"resist":{"ice":7,"magic":14,"poison":-7}},"brinco-de-sangue":{"crit":4},"anel-do-meio-dia":{"atk":6,"roubo":1,"afixos":1,"fisico":4,"resist":{"ice":5,"dark":6,"holy":-3}},"selo-da-aurora":{"mp":40,"crit":4,"roubo":1,"afixos":1,"resist":{"holy":5}},"pingente-da-fonte":{"hp":104,"mp":43,"cura":10,"afixos":1,"resist":{"holy":5}},"gorjal-do-juramento":{"hp":64,"mp":43,"def":10,"crit":2,"afixos":1,"resist":{"dark":8,"holy":-4}},"anel-da-bigorna":{"hp":88,"mp":59,"atk":9,"afixos":1,"resist":{"ice":-4,"fire":8,"magic":5}},"selo-das-brasas":{"mp":60,"crit":5,"roubo":2,"afixos":1,"resist":{"fire":5}},"pingente-do-coracao":{"hp":153,"mp":59,"cura":39,"afixos":1},"gorjal-da-caldeira":{"def":14,"crit":2,"cura":23,"afixos":1,"resist":{"ice":-5,"fire":10,"holy":5}},"anel-do-oni":{"hp":100,"mp":67,"atk":11,"crit":5,"afixos":1},"selo-do-abismo":{"hp":100,"mp":147,"atk":4,"crit":3,"afixos":1},"pingente-do-sangue":{"hp":185,"crit":3,"cura":48,"afixos":1},"gorjal-do-oni":{"hp":100,"mp":67,"def":17,"cura":26,"mdef":6,"afixos":1,"resist":{"dark":12,"holy":-6}},"anel-da-cripta":{"atk":13,"crit":6,"roubo":2,"afixos":1,"fisico":6},"selo-dos-esquecidos":{"mp":100,"crit":7,"roubo":2,"afixos":1,"fisico":6},"pingente-da-vigilia":{"hp":222,"cura":59,"afixos":1,"resist":{"magic":6}},"gorjal-da-cripta":{"hp":112,"mp":75,"def":20,"crit":3,"mdef":8,"afixos":1,"resist":{"magic":-7,"poison":13}},"eco-gryphon-arco-das-neves":{"atk":17.5,"crit":0.75,"kind":"pierce","bonus":{"ice":10.5},"haste":1,"roubo":0.5,"afixos":0.25},"eco-gryphon-passos-alados":{"hp":27.25,"def":1.25,"mdef":2.25,"move":0.5,"afixos":0.25,"resist":{"nature":1.25}},"eco-gryphon-asas-de-safira":{"mp":6.25,"crit":0.25,"cura":2.5,"afixos":0.25,"resist":{"magic":1.5,"poison":-0.75}},"eco-gryphon-anel":{"mp":21.25,"crit":0.5,"roubo":0.25,"afixos":0.25,"resist":{"ice":2,"fire":-1}},"eco-gryphon-amuleto":{"mp":6.25,"crit":0.25,"cura":2.5,"afixos":0.25,"resist":{"magic":1.5,"poison":-0.75}},"eco-rider-ceifa-das-almas":{"atk":17.5,"crit":0.75,"kind":"slash","bonus":{"dark":10.5},"haste":1,"afixos":0.25,"fisico":1.5},"eco-rider-arco-da-cripta":{"def":6.75,"crit":0.75,"cura":7.25,"mdef":2.25,"afixos":0.25,"resist":{"ice":1.5,"magic":-1.75,"poison":3.25}},"eco-rider-amuleto-do-ossario":{"mp":16.75,"atk":2.25,"crit":0.75,"afixos":0.25,"resist":{"dark":2.75,"holy":-1.5,"nature":1.5}},"eco-rider-anel":{"hp":23.5,"atk":2,"roubo":0.5,"afixos":0.25,"resist":{"ice":-1.25,"fire":2.5,"magic":1.5}},"eco-rider-amuleto":{"def":2.25,"crit":0.5,"cura":4,"afixos":0.25,"resist":{"dark":2,"holy":-1,"poison":1}},"eco-minotaur-martelo-do-ocaso":{"atk":17.5,"crit":0.75,"kind":"blunt","bonus":{"fire":10.5},"haste":1,"afixos":0.25,"fisico":1.5},"eco-minotaur-portao-de-cobre":{"hp":11.5,"def":3.25,"cura":3.25,"mdef":1,"afixos":0.25},"eco-minotaur-grevas-rubras":{"hp":11.5,"def":3,"mdef":1.25,"move":0.5,"afixos":0.25,"resist":{"holy":1}},"eco-minotaur-anel":{"crit":0.5,"roubo":0.25,"afixos":0.25,"fisico":1,"resist":{"magic":-0.75,"poison":1.5}},"eco-minotaur-amuleto":{"hp":29.5,"crit":0.5,"afixos":0.25,"resist":{"ice":1.25,"magic":-1.25,"poison":2.5}},"eco-medusa-escamas-de-jade":{"def":3.75,"crit":0.5,"cura":4,"mdef":1.25,"afixos":0.25,"resist":{"holy":1,"magic":-1,"poison":2}},"eco-medusa-selo-de-esmeralda":{"crit":0.5,"roubo":0.25,"afixos":0.25,"fisico":1,"resist":{"magic":-0.75,"poison":1.5}},"eco-medusa-olho-da-penumbra":{"crit":2.25,"roubo":0.5,"afixos":0.25,"fisico":1.5,"resist":{"dark":3,"fire":1.75,"holy":-1.5}},"eco-medusa-anel":{"crit":2.25,"roubo":0.5,"afixos":0.25,"fisico":1.5,"resist":{"dark":3,"fire":1.75,"holy":-1.5}},"eco-medusa-amuleto":{"mp":39.5,"crit":0.75,"cura":8,"afixos":0.25,"resist":{"ice":1.75,"magic":3.5,"poison":-1.75}},"eco-dragon-talho-de-brasa":{"atk":10.75,"crit":0.5,"kind":"slash","bonus":{"fire":7},"afixos":0.25,"fisico":1.25},"eco-dragon-vara-de-fogo-vivo":{"atk":4.5,"crit":0.25,"kind":"magic","bonus":{"fire":2},"roubo":0.25,"afixos":0.25},"eco-dragon-anel-da-fornalha":{"hp":23.5,"atk":2,"roubo":0.5,"afixos":0.25,"resist":{"ice":-1.25,"fire":2.5,"magic":1.5}},"eco-dragon-anel":{"mp":21.25,"crit":0.5,"roubo":0.25,"afixos":0.25,"resist":{"ice":2,"fire":-1}},"eco-dragon-amuleto":{"def":2.25,"crit":0.5,"cura":4,"afixos":0.25,"resist":{"dark":2,"holy":-1,"poison":1}},"eco-demon-lua-de-kuro":{"atk":17.5,"crit":0.75,"kind":"slash","bonus":{"dark":10.5},"haste":1,"roubo":0.5,"afixos":0.25},"eco-demon-escudo-do-oni":{"hp":25,"def":6,"cura":6.5,"mdef":3.25,"afixos":0.25,"resist":{"dark":3,"fire":1.5,"holy":-1.5}},"eco-demon-brinco-de-sangue":{"crit":1},"eco-demon-anel":{"crit":2.25,"roubo":0.5,"afixos":0.25,"fisico":1.5,"resist":{"dark":3,"fire":1.75,"holy":-1.5}},"eco-demon-amuleto":{"mp":16.75,"atk":2.25,"crit":0.75,"afixos":0.25,"resist":{"dark":2.75,"holy":-1.5,"nature":1.5}},"anel-dos-chifres-de-asterio":{"hp":100,"mp":41,"atk":6,"roubo":1,"afixos":1},"anel-da-estrela-de-asterio":{"mp":40,"crit":6,"roubo":1,"afixos":1,"resist":{"magic":4}},"colar-do-fio-do-labirinto":{"hp":130,"crit":2,"cura":12,"afixos":1,"resist":{"fire":4}}}$itens$::jsonb))
update rp_pixel_private.cat_itens i set atributos=case when i.id=i.base then m.a else m.a||coalesce((select jsonb_build_object(k,(m.a->>k)::numeric+greatest(j*case when k in('hp','mp') then 5 else 1 end,floor((m.a->>k)::numeric*.04*j+.5)))
  from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o),(select split_part(i.id,'~',2)::int j) g where coalesce((m.a->>k)::numeric,0)<>0 order by o limit 1),'{}') end
from m where i.base=m.id;

update rp_pixel_private.combate set ficha_ate=clock_timestamp()-interval '1 second';
