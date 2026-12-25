-- Gerado por servidor/gerar-forca.cjs (modelo: forca-itens.modelo.sql). Não edite à mão.
-- Anéis, colares, peças de chefe e Ecos mais fortes (pedido do dono, 25/12/2026): "os itens míticos e de bosses devem realmente trazer uma
-- diferença"; Eco desperto por 3 horas, 5 mil de ouro, 12 horas de recarga depois, e melhor quando está desligado.
--  1. Atributos novos no catálogo. Quem já tem a peça recebe os valores novos; nenhuma conta, mochila ou ouro muda.
--  2. Eco desligado: 70% da peça original; desperto: 140%, agora também em dano %, roubo, resistência e efeitos, e com as jóias da peça.
--  3. Poder: dano físico só conta para quem bate com físico, e o crítico vale o que rende.
-- Números em cat_config 'eco'. Os prazos (3 h e 15 h) estão nas funções. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada.
insert into rp_pixel_private.cat_config(chave,valor) values('eco',$c${"desligado":0.7,"desperto":1.4,"horas":3,"recarga":12,"ouro":5000,"pecas":{"eco-gryphon-arco-das-neves":{"atk":98,"bonus":{"ice":59},"kind":"pierce","roubo":3,"crit":4,"haste":6,"afixos":1.4,"esquiva":10},"eco-gryphon-passos-alados":{"def":7,"mdef":13,"hp":153,"resist":{"nature":7},"move":3,"afixos":1.4,"esquiva":6},"eco-gryphon-asas-de-safira":{"mp":35,"resist":{"magic":8,"poison":-4},"cura":14,"crit":1,"afixos":1.4,"esquiva":4},"eco-gryphon-anel":{"mp":119,"resist":{"ice":11,"fire":-6},"crit":3,"roubo":1,"afixos":1.4,"fisico":4,"magico":4,"esquiva":6},"eco-gryphon-amuleto":{"mp":35,"resist":{"magic":8,"poison":-4},"cura":14,"crit":1,"afixos":1.4,"esquiva":4},"eco-rider-ceifa-das-almas":{"atk":98,"bonus":{"dark":59},"kind":"slash","haste":6,"fisico":8,"crit":4,"afixos":1.4,"sangra":13},"eco-rider-arco-da-cripta":{"def":38,"mdef":13,"resist":{"poison":18,"magic":-10,"ice":8},"cura":41,"crit":4,"afixos":1.4,"sangra":10},"eco-rider-amuleto-do-ossario":{"atk":13,"resist":{"dark":15,"holy":-8,"nature":8},"crit":4,"mp":94,"afixos":1.4,"hp":154,"sangra":10},"eco-rider-anel":{"atk":11,"resist":{"fire":14,"ice":-7,"magic":8},"roubo":3,"hp":132,"afixos":1.4,"fisico":4,"habilidade":11},"eco-rider-amuleto":{"def":13,"resist":{"dark":11,"holy":-6,"poison":6},"cura":22,"crit":3,"afixos":1.4,"hp":84,"sangra":10},"eco-minotaur-martelo-do-ocaso":{"atk":98,"bonus":{"fire":59},"kind":"blunt","crit":4,"haste":6,"fisico":8,"afixos":1.4,"critdano":31},"eco-minotaur-portao-de-cobre":{"def":18,"mdef":6,"cura":18,"hp":64,"afixos":1.4,"critdano":11},"eco-minotaur-grevas-rubras":{"def":17,"mdef":7,"hp":64,"move":3,"resist":{"holy":6},"afixos":1.4,"critdano":11},"eco-minotaur-anel":{"crit":3,"resist":{"poison":8,"magic":-4},"roubo":1,"fisico":6,"afixos":1.4,"magico":6,"penetra":8},"eco-minotaur-amuleto":{"hp":249,"resist":{"poison":14,"magic":-7,"ice":7},"crit":3,"afixos":1.4,"critdano":22},"eco-medusa-escamas-de-jade":{"def":21,"mdef":7,"resist":{"poison":11,"magic":-6,"holy":6},"crit":3,"cura":22,"afixos":1.4,"penetra":11},"eco-medusa-selo-de-esmeralda":{"crit":3,"resist":{"poison":8,"magic":-4},"roubo":1,"fisico":6,"afixos":1.4,"magico":6,"penetra":8},"eco-medusa-olho-da-penumbra":{"crit":13,"resist":{"dark":17,"holy":-8,"fire":10},"fisico":13,"roubo":3,"afixos":1.4,"magico":13,"penetra":17},"eco-medusa-anel":{"crit":13,"resist":{"dark":17,"holy":-8,"fire":10},"fisico":13,"roubo":3,"afixos":1.4,"magico":13,"penetra":17},"eco-medusa-amuleto":{"mp":221,"resist":{"magic":20,"poison":-10,"ice":10},"cura":45,"crit":4,"afixos":1.4,"habilidade":14,"penetra":14},"eco-dragon-talho-de-brasa":{"atk":60,"bonus":{"fire":39},"kind":"slash","fisico":7,"crit":3,"afixos":1.4,"habilidade":11},"eco-dragon-vara-de-fogo-vivo":{"atk":25,"bonus":{"fire":11},"kind":"magic","roubo":1,"crit":1,"afixos":1.4,"habilidade":6},"eco-dragon-anel-da-fornalha":{"atk":11,"resist":{"fire":14,"ice":-7,"magic":8},"roubo":3,"hp":132,"afixos":1.4,"fisico":4,"habilidade":11},"eco-dragon-anel":{"mp":119,"resist":{"ice":11,"fire":-6},"crit":3,"roubo":1,"afixos":1.4,"fisico":4,"magico":4,"habilidade":8},"eco-dragon-amuleto":{"def":13,"resist":{"dark":11,"holy":-6,"poison":6},"cura":22,"crit":3,"afixos":1.4,"hp":84,"habilidade":11},"eco-demon-lua-de-kuro":{"atk":98,"bonus":{"dark":59},"kind":"slash","haste":6,"crit":4,"roubo":3,"afixos":1.4,"elite":17},"eco-demon-escudo-do-oni":{"def":34,"mdef":18,"resist":{"dark":17,"holy":-8,"fire":8},"hp":140,"cura":36,"afixos":1.4,"elite":13},"eco-demon-brinco-de-sangue":{"crit":6,"elite":13},"eco-demon-anel":{"crit":13,"resist":{"dark":17,"holy":-8,"fire":10},"fisico":13,"roubo":3,"afixos":1.4,"magico":13,"penetra":17},"eco-demon-amuleto":{"atk":13,"resist":{"dark":15,"holy":-8,"nature":8},"crit":4,"mp":94,"afixos":1.4,"hp":154,"sangra":10}}}$c$) on conflict(chave) do update set valor=excluded.valor;
-- Atributos novos: 72 peças.
with m(id,a) as (select key,value from jsonb_each($itens${"talho-de-brasa":{"atk":43,"bonus":{"fire":28},"kind":"slash","fisico":5,"crit":2,"afixos":1,"habilidade":8},"lua-de-kuro":{"atk":70,"bonus":{"dark":42},"kind":"slash","haste":4,"crit":3,"roubo":2,"afixos":1,"elite":12},"adaga-do-veu":{"atk":20,"bonus":{"dark":14},"kind":"slash","fisico":4,"afixos":1,"magico":4},"martelo-do-ocaso":{"atk":70,"bonus":{"fire":42},"kind":"blunt","crit":3,"haste":4,"fisico":6,"afixos":1,"critdano":22},"arco-das-neves":{"atk":70,"bonus":{"ice":42},"kind":"pierce","roubo":2,"crit":3,"haste":4,"afixos":1,"esquiva":7},"ceifa-das-almas":{"atk":70,"bonus":{"dark":42},"kind":"slash","haste":4,"fisico":6,"crit":3,"afixos":1,"sangra":9},"vara-de-fogo-vivo":{"atk":18,"bonus":{"fire":8},"kind":"magic","roubo":1,"crit":1,"afixos":1,"habilidade":4},"portao-de-cobre":{"def":13,"mdef":4,"cura":13,"hp":46,"afixos":1,"critdano":8},"escudo-do-oni":{"def":24,"mdef":13,"resist":{"dark":12,"holy":-6,"fire":6},"hp":100,"cura":26,"afixos":1,"elite":9},"arco-da-cripta":{"def":27,"mdef":9,"resist":{"poison":13,"magic":-7,"ice":6},"cura":29,"crit":3,"afixos":1,"sangra":7},"escamas-de-jade":{"def":15,"mdef":5,"resist":{"poison":8,"magic":-4,"holy":4},"crit":2,"cura":16,"afixos":1,"penetra":8},"grevas-rubras":{"def":12,"mdef":5,"hp":46,"move":2,"resist":{"holy":4},"afixos":1,"critdano":8},"passos-alados":{"def":5,"mdef":9,"hp":109,"resist":{"nature":5},"move":2,"afixos":1,"esquiva":4},"selo-de-esmeralda":{"crit":2,"resist":{"poison":6,"magic":-3},"roubo":1,"fisico":4,"afixos":1,"magico":4,"penetra":6},"anel-de-inverno":{"mp":85,"resist":{"ice":8,"fire":-4},"crit":2,"roubo":1,"afixos":1,"fisico":3,"magico":3},"anel-da-fornalha":{"atk":8,"resist":{"fire":10,"ice":-5,"magic":6},"roubo":2,"hp":94,"afixos":1,"fisico":3,"habilidade":8},"olho-da-penumbra":{"crit":9,"resist":{"dark":12,"holy":-6,"fire":7},"fisico":9,"roubo":2,"afixos":1,"magico":9,"penetra":12},"asas-de-safira":{"mp":25,"resist":{"magic":6,"poison":-3},"cura":10,"crit":1,"afixos":1,"esquiva":3},"medalha-do-sol":{"def":9,"resist":{"dark":8,"holy":-4,"poison":4},"cura":16,"crit":2,"afixos":1,"hp":60},"gota-de-jade":{"hp":178,"resist":{"poison":10,"magic":-5,"ice":5},"crit":2,"afixos":1},"amuleto-do-ossario":{"atk":9,"resist":{"dark":11,"holy":-6,"nature":6},"crit":3,"mp":67,"afixos":1,"hp":110,"sangra":7},"lagrima-astral":{"mp":158,"resist":{"magic":14,"poison":-7,"ice":7},"cura":32,"crit":3,"afixos":1,"habilidade":10},"brinco-de-sangue":{"crit":4,"elite":9},"anel-do-meio-dia":{"atk":6,"resist":{"dark":6,"holy":-3,"ice":5},"fisico":7,"roubo":1,"afixos":1},"selo-da-aurora":{"mp":40,"crit":4,"resist":{"holy":5},"roubo":1,"afixos":1,"magico":3},"pingente-da-fonte":{"hp":164,"cura":10,"mp":43,"resist":{"holy":5},"afixos":1},"gorjal-do-juramento":{"def":10,"resist":{"dark":8,"holy":-4},"crit":2,"hp":124,"mp":43,"afixos":1},"anel-da-bigorna":{"atk":9,"resist":{"fire":8,"ice":-4,"magic":5},"mp":59,"hp":88,"afixos":1,"fisico":3},"selo-das-brasas":{"mp":60,"crit":5,"roubo":2,"resist":{"fire":5},"afixos":1,"magico":3},"pingente-do-coracao":{"hp":263,"cura":39,"mp":59,"afixos":1},"gorjal-da-caldeira":{"def":14,"resist":{"fire":10,"ice":-5,"holy":5},"crit":2,"cura":23,"afixos":1,"hp":110},"anel-do-oni":{"atk":11,"crit":5,"hp":100,"mp":67,"afixos":1,"fisico":3},"selo-do-abismo":{"mp":147,"atk":4,"hp":100,"crit":3,"afixos":1,"magico":3},"pingente-do-sangue":{"hp":295,"cura":48,"crit":3,"afixos":1},"gorjal-do-oni":{"def":17,"mdef":6,"resist":{"dark":12,"holy":-6},"hp":210,"mp":67,"cura":26,"afixos":1},"anel-da-cripta":{"atk":13,"crit":6,"fisico":9,"roubo":2,"afixos":1},"selo-dos-esquecidos":{"mp":100,"crit":7,"fisico":6,"roubo":2,"afixos":1,"magico":3},"pingente-da-vigilia":{"hp":332,"cura":59,"resist":{"magic":6},"afixos":1},"gorjal-da-cripta":{"def":20,"mdef":8,"resist":{"poison":13,"magic":-7},"mp":75,"hp":222,"crit":3,"afixos":1},"eco-gryphon-arco-das-neves":{"atk":49,"bonus":{"ice":29},"kind":"pierce","roubo":1,"crit":2,"haste":3,"afixos":0.7,"esquiva":5},"eco-gryphon-passos-alados":{"def":4,"mdef":6,"hp":76,"resist":{"nature":4},"move":1,"afixos":0.7,"esquiva":3},"eco-gryphon-asas-de-safira":{"mp":18,"resist":{"magic":4,"poison":-2},"cura":7,"crit":1,"afixos":0.7,"esquiva":2},"eco-gryphon-anel":{"mp":59,"resist":{"ice":6,"fire":-3},"crit":1,"roubo":1,"afixos":0.7,"fisico":2,"magico":2,"esquiva":3},"eco-gryphon-amuleto":{"mp":18,"resist":{"magic":4,"poison":-2},"cura":7,"crit":1,"afixos":0.7,"esquiva":2},"eco-rider-ceifa-das-almas":{"atk":49,"bonus":{"dark":29},"kind":"slash","haste":3,"fisico":4,"crit":2,"afixos":0.7,"sangra":6},"eco-rider-arco-da-cripta":{"def":19,"mdef":6,"resist":{"poison":9,"magic":-5,"ice":4},"cura":20,"crit":2,"afixos":0.7,"sangra":5},"eco-rider-amuleto-do-ossario":{"atk":6,"resist":{"dark":8,"holy":-4,"nature":4},"crit":2,"mp":47,"afixos":0.7,"hp":77,"sangra":5},"eco-rider-anel":{"atk":6,"resist":{"fire":7,"ice":-4,"magic":4},"roubo":1,"hp":66,"afixos":0.7,"fisico":2,"habilidade":6},"eco-rider-amuleto":{"def":6,"resist":{"dark":6,"holy":-3,"poison":3},"cura":11,"crit":1,"afixos":0.7,"hp":42,"sangra":5},"eco-minotaur-martelo-do-ocaso":{"atk":49,"bonus":{"fire":29},"kind":"blunt","crit":2,"haste":3,"fisico":4,"afixos":0.7,"critdano":15},"eco-minotaur-portao-de-cobre":{"def":9,"mdef":3,"cura":9,"hp":32,"afixos":0.7,"critdano":6},"eco-minotaur-grevas-rubras":{"def":8,"mdef":4,"hp":32,"move":1,"resist":{"holy":3},"afixos":0.7,"critdano":6},"eco-minotaur-anel":{"crit":1,"resist":{"poison":4,"magic":-2},"roubo":1,"fisico":3,"afixos":0.7,"magico":3,"penetra":4},"eco-minotaur-amuleto":{"hp":125,"resist":{"poison":7,"magic":-4,"ice":4},"crit":1,"afixos":0.7,"critdano":11},"eco-medusa-escamas-de-jade":{"def":11,"mdef":4,"resist":{"poison":6,"magic":-3,"holy":3},"crit":1,"cura":11,"afixos":0.7,"penetra":6},"eco-medusa-selo-de-esmeralda":{"crit":1,"resist":{"poison":4,"magic":-2},"roubo":1,"fisico":3,"afixos":0.7,"magico":3,"penetra":4},"eco-medusa-olho-da-penumbra":{"crit":6,"resist":{"dark":8,"holy":-4,"fire":5},"fisico":6,"roubo":1,"afixos":0.7,"magico":6,"penetra":8},"eco-medusa-anel":{"crit":6,"resist":{"dark":8,"holy":-4,"fire":5},"fisico":6,"roubo":1,"afixos":0.7,"magico":6,"penetra":8},"eco-medusa-amuleto":{"mp":111,"resist":{"magic":10,"poison":-5,"ice":5},"cura":22,"crit":2,"afixos":0.7,"habilidade":7,"penetra":7},"eco-dragon-talho-de-brasa":{"atk":30,"bonus":{"fire":20},"kind":"slash","fisico":4,"crit":1,"afixos":0.7,"habilidade":6},"eco-dragon-vara-de-fogo-vivo":{"atk":13,"bonus":{"fire":6},"kind":"magic","roubo":1,"crit":1,"afixos":0.7,"habilidade":3},"eco-dragon-anel-da-fornalha":{"atk":6,"resist":{"fire":7,"ice":-4,"magic":4},"roubo":1,"hp":66,"afixos":0.7,"fisico":2,"habilidade":6},"eco-dragon-anel":{"mp":59,"resist":{"ice":6,"fire":-3},"crit":1,"roubo":1,"afixos":0.7,"fisico":2,"magico":2,"habilidade":4},"eco-dragon-amuleto":{"def":6,"resist":{"dark":6,"holy":-3,"poison":3},"cura":11,"crit":1,"afixos":0.7,"hp":42,"habilidade":6},"eco-demon-lua-de-kuro":{"atk":49,"bonus":{"dark":29},"kind":"slash","haste":3,"crit":2,"roubo":1,"afixos":0.7,"elite":8},"eco-demon-escudo-do-oni":{"def":17,"mdef":9,"resist":{"dark":8,"holy":-4,"fire":4},"hp":70,"cura":18,"afixos":0.7,"elite":6},"eco-demon-brinco-de-sangue":{"crit":3,"elite":6},"eco-demon-anel":{"crit":6,"resist":{"dark":8,"holy":-4,"fire":5},"fisico":6,"roubo":1,"afixos":0.7,"magico":6,"penetra":8},"eco-demon-amuleto":{"atk":6,"resist":{"dark":8,"holy":-4,"nature":4},"crit":2,"mp":47,"afixos":0.7,"hp":77,"sangra":5},"anel-dos-chifres-de-asterio":{"atk":6,"hp":100,"mp":41,"roubo":1,"afixos":1,"fisico":3,"magico":3},"anel-da-estrela-de-asterio":{"mp":40,"crit":6,"resist":{"magic":4},"roubo":1,"afixos":1,"fisico":3,"magico":3},"colar-do-fio-do-labirinto":{"hp":190,"cura":12,"crit":2,"resist":{"fire":4},"afixos":1}}$itens$::jsonb))
update rp_pixel_private.cat_itens i set atributos=case when i.id=i.base then m.a else m.a||coalesce((select jsonb_build_object(k,(m.a->>k)::numeric+greatest(j*case when k in('hp','mp') then 5 else 1 end,floor((m.a->>k)::numeric*.04*j+.5)))
  from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o),(select split_part(i.id,'~',2)::int j) g where coalesce((m.a->>k)::numeric,0)<>0 order by o limit 1),'{}') end
from m where i.base=m.id;

-- "Dano físico" em peça que só mago veste vale como dano mágico, também nas linhas próprias de cada peça.
create or replace function rp_pixel_private.so_mago(classes text[],a jsonb) returns jsonb language sql immutable set search_path to '' as $$
  select case when a ? 'fisico' and classes && array['mage','pyro','clerig'] and not classes && array['glad','viking','arch','dwarf','monk']
    then (a-'fisico')||jsonb_build_object('magico',coalesce((a->>'magico')::numeric,0)+(a->>'fisico')::numeric) else a end
$$;
revoke all on function rp_pixel_private.so_mago(text[],jsonb) from public,anon,authenticated;
-- Marca, só para a conta da ficha, a peça Eco que está desperta agora.
create or replace function rp_pixel_private.eco_acorda(conta uuid,heroi text,c jsonb) returns jsonb language plpgsql stable set search_path to '' as $$
declare w rp_pixel_private.star_wallets%rowtype;
begin
  select * into w from rp_pixel_private.star_wallets where owner_id=conta and hero=heroi;
  if w.active_tag is null or w.activated is null or w.activated+interval '3 hours'<=clock_timestamp()
    or not exists(select from jsonb_each_text(case when jsonb_typeof(c->'equipment')='object' then c->'equipment' else '{}' end) q join rp_pixel_private.cat_itens i on i.id=q.value
      where i.eco_de is not null and c->'starKeys'->'equipment'->>q.key=w.active_tag and w.marks->w.active_tag->>'piece'=i.base) then return c; end if;
  return c||jsonb_build_object('joias',coalesce(case when jsonb_typeof(c->'joias')='object' then c->'joias' end,'{}')
    ||jsonb_build_object(w.active_tag,coalesce(c->'joias'->w.active_tag,'{}')||'{"eco":true}'));
end $$;
revoke all on function rp_pixel_private.eco_acorda(uuid,text,jsonb) from public,anon,authenticated;
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$      rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) a$n$ in src)=0 then antes:=src; src:=replace(src,$a$      case when i.eco_de is not null and c->'starKeys'->'equipment'->>q.key=desperto and w.marks->desperto->>'piece'=i.base
        then (select atributos from rp_pixel_private.cat_itens where id=i.eco_de) else rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) end a$a$,$b$      rp_pixel_private.atributos_peca(i,c->'joias'->(c->'starKeys'->'equipment'->>q.key)) a$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$if w.activated+interval '3 hours'>clock_timestamp()$n$ in src)=0 then antes:=src; src:=replace(src,$a$if w.activated+interval '1 hour'>clock_timestamp()$a$,$b$if w.activated+interval '3 hours'>clock_timestamp()$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position($n$'ate',case when s.acordado then w.activated+interval '3 hours' end$n$ in src)=0 then antes:=src; src:=replace(src,$a$'ate',case when s.acordado then w.activated+interval '1 hour' end$a$,$b$'ate',case when s.acordado then w.activated+interval '3 hours' end$b$);
    if src=antes then raise exception 'forca-itens: ficha_base mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.ficha_v2(uuid,text,jsonb)'::regprocedure);
  if position($n$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,x.c),heroi,x.c) from (select rp_pixel_private.eco_acorda(conta,heroi,c) c) x$n$ in src)=0 then antes:=src; src:=replace(src,$a$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,c),heroi,c)$a$,$b$select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,x.c),heroi,x.c) from (select rp_pixel_private.eco_acorda(conta,heroi,c) c) x$b$);
    if src=antes then raise exception 'forca-itens: ficha_v2 mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
  if position($n$then return rp_pixel_private.so_mago(i.classes,a); end if;
  -- Eco desperto (forca-itens.sql): a marca `eco` só existe na conta da ficha, nunca na mochila.
  if jo ? 'eco' then a:=coalesce((select s.valor->'pecas'->i.id from rp_pixel_private.cat_config s where s.chave='eco'),a); end if;
$n$ in src)=0 then antes:=src; src:=replace(src,$a$then return a; end if;
$a$,$b$then return rp_pixel_private.so_mago(i.classes,a); end if;
  -- Eco desperto (forca-itens.sql): a marca `eco` só existe na conta da ficha, nunca na mochila.
  if jo ? 'eco' then a:=coalesce((select s.valor->'pecas'->i.id from rp_pixel_private.cat_config s where s.chave='eco'),a); end if;
$b$);
    if src=antes then raise exception 'forca-itens: atributos_peca mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$a.activated+interval '15 hours'>t$n$ in src)=0 then antes:=src; src:=replace(src,$a$a.activated+interval '24 hours'>t$a$,$b$a.activated+interval '15 hours'>t$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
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
  else raise$n$ in src)=0 then antes:=src; src:=replace(src,$a$    if i.id is null or i.id is distinct from payload->>'item' then erro:='mudou'; else
      marca:=coalesce(x->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
      b:=jsonb_set(b,array['eq',k],jsonb_build_array(i.id,marca));
    end if;
  else raise$a$,$b$    -- Despertar custa ouro (forca-itens.sql). A recarga é conferida antes de cobrar; stellar_command confere de novo.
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
  else raise$b$);
    if src=antes then raise exception 'forca-itens: jogo_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$          +case when f->>'kind' in('slash','pierce','blunt','physical') then coalesce((f->>'fisico')::numeric,0) else$n$ in src)=0 then antes:=src; src:=replace(src,$a$          +coalesce((f->>'fisico')::numeric,0)
          +case when f->>'kind' in('slash','pierce','blunt','physical') then 0 else$a$,$b$          +case when f->>'kind' in('slash','pierce','blunt','physical') then coalesce((f->>'fisico')::numeric,0) else$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$*(1+coalesce((f->>'roubo')::numeric,0)/100)
      *(1+coalesce((f->>'crit')::numeric,0)/100*(.5+coalesce((f->>'critdano')::numeric,0)/100))
$n$ in src)=0 then antes:=src; src:=replace(src,$a$*(1+coalesce((f->>'roubo')::numeric,0)/100)
$a$,$b$*(1+coalesce((f->>'roubo')::numeric,0)/100)
      *(1+coalesce((f->>'crit')::numeric,0)/100*(.5+coalesce((f->>'critdano')::numeric,0)/100))
$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.poder(jsonb)'::regprocedure);
  if position($n$    +coalesce((f->>'crit')::numeric,0)*6+coalesce((f->>'critdano')::numeric,0)*2
$n$ in src)>0 then antes:=src; src:=replace(src,$a$+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
    +coalesce((f->>'crit')::numeric,0)*6+coalesce((f->>'critdano')::numeric,0)*2
$a$,$b$+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
$b$);
    if src=antes then raise exception 'forca-itens: poder mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position($n$despertar_recusado$n$ in src)=0 then antes:=src; src:=replace(src,$a$      jsonb_build_object('lease',tab,'class_id',ch,'slot',payload->>'slot','tag',marca,'piece',i.base,'choice',payload->>'escolha'));
$a$,$b$      jsonb_build_object('lease',tab,'class_id',ch,'slot',payload->>'slot','tag',marca,'piece',i.base,'choice',payload->>'escolha'));
    -- Recusou depois de cobrar: desfaz o pedido inteiro, com o ouro.
    if res->'stellar'->>'error' is not null then raise exception 'despertar_recusado'; end if;
$b$);
    if src=antes then raise exception 'forca-itens: despertar mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)'::regprocedure);
  if position($n$  end loop;
  return rp_pixel_private.so_mago$n$ in src)=0 then antes:=src; src:=replace(src,$a$  end loop;
  return a;
$a$,$b$  end loop;
  return rp_pixel_private.so_mago(i.classes,a);
$b$);
    if src=antes then raise exception 'forca-itens: atributos_peca mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$coalesce(prior,'{}')||$n$ in src)=0 then antes:=src; src:=replace(src,$a$a.marks:=jsonb_set(a.marks,array[tag],jsonb_build_object('piece',piece,'slot',slot_id,$a$,$b$a.marks:=jsonb_set(a.marks,array[tag],coalesce(prior,'{}')||jsonb_build_object('piece',piece,'slot',replace(slot_id,'ring2','ring'),$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
  src:=pg_get_functiondef('rp_pixel_private.stellar_command(text,jsonb)'::regprocedure);
  if position($n$replace(prior->>'slot'$n$ in src)=0 then antes:=src; src:=replace(src,$a$prior->>'slot' is distinct from slot_id$a$,$b$replace(prior->>'slot','ring2','ring') is distinct from replace(slot_id,'ring2','ring')$b$);
    if src=antes then raise exception 'forca-itens: stellar_command mudou'; end if; execute src; end if;
end $migration$;
-- Fichas em uso são refeitas no próximo pedido de cada jogador.
update rp_pixel_private.combate set ficha_ate=clock_timestamp()-interval '1 second';
