-- Defesa física ou mágica (28/12/2026). Gerado por servidor/gerar-defesas.cjs a partir de defesas.json, calibragem.json e defesas.modelo.sql. Não edite à mão.
-- Pedidos do dono: "o item ou ele vai ter só defesa física ou só defesa mágica [...] uns sets podem vir com defesa física e mágica. Porém, é sortido"; "uma pedra
-- mágica, para o cara poder imbuir a armadura dele com defesa mágica"; "na mochila tenha presets de equipamentos"; "os monstros também vão ter armadura mágica [ou]
-- física"; "o monge pode ser um mesclado, porque o R dele pode dar dano mágico"; "os bichos tão 8 leveis acima do meu [...] precisa ser mais dificil".
--  1. cat_itens: cada peça fica com uma defesa só (a maior + 25% da menor), e os graus de forja somam nela. Os Ecos despertos também.
--  2. Na queda (guardar), a peça sorteia o tipo: d = 'a' as duas, 'f' física, 'm' mágica; sem `d`, a de fábrica. Peça que já existe fica com a de fábrica.
--  3. Pedra da Guarda: cai de monstros e, no Ferreiro (operação `guarda`), grava g = 1 na peça: a defesa que falta, em 35% da principal.
--  4. cat_criaturas: armadura forte de um tipo e fraca do outro (coluna guarda: f, m; F, M nos chefes, mais brando), também no monstro que muda de nível.
--  5. Monge com o R aceso: o golpe leva junto o poder mágico dele (ficha.chi).
--  6. Operação `preset`: até 6 conjuntos de peças salvos no personagem, vestidos de uma vez. Só guarda a marca de cada peça; não cria nem copia item.
--  7. calibragem.nivel: monstro acima do herói aguenta mais e bate mais forte, a partir de 2 níveis de diferença. Abaixo do nível 15 a folga é maior (herói 1: 9 níveis).
-- Roda por último. Não apaga peça, ouro nem conta. Os números de antes ficam em copia_defesas. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada.
-- Volta: desfazer-defesas.sql, junto com o site de antes.
begin;
create table if not exists rp_pixel_private.copia_defesas(tipo text not null,id text not null,valor jsonb not null,primary key(tipo,id));
alter table rp_pixel_private.copia_defesas enable row level security;
revoke all on rp_pixel_private.copia_defesas from public,anon,authenticated;
insert into rp_pixel_private.cat_config(chave,valor) values('defesas','{"item":{"soma":25,"somaClasse":50,"outra":70,"trocada":35,"ambas":[4,6,8,10,14,18,20]},"pedra":{"id":"pedra-da-guarda","outra":35,"ouro":[200,40],"nivel":15,"queda":[0.6,6]},"monstro":{"forte":160,"fraca":40,"chefe":[130,70]},"monge":{"base":5,"porNivel":0.5}}') on conflict(chave) do update set valor=excluded.valor;
insert into rp_pixel_private.copia_defesas select 'config',chave,valor from rp_pixel_private.cat_config where chave in('eco','calibragem') on conflict do nothing;
-- 1. Uma defesa só.
create or replace function rp_pixel_private.defesa_unica(a jsonb,classes text[]) returns jsonb language sql immutable set search_path='' as $$
  select case when coalesce((a->>'def')::numeric,0)>0 and coalesce((a->>'mdef')::numeric,0)>0 then
    (a-'def'-'mdef')||jsonb_build_object(case when (a->>'def')::numeric>=(a->>'mdef')::numeric then 'def' else 'mdef' end,
      round(greatest((a->>'def')::numeric,(a->>'mdef')::numeric)+least((a->>'def')::numeric,(a->>'mdef')::numeric)*case when cardinality(classes)=1 then 50 else 25 end/100.0)) else a end $$;
insert into rp_pixel_private.copia_defesas select 'item',i.id,i.atributos from rp_pixel_private.cat_itens i join rp_pixel_private.cat_itens b on b.id=i.base
  where coalesce((b.atributos->>'def')::numeric,0)>0 and coalesce((b.atributos->>'mdef')::numeric,0)>0 on conflict do nothing;
update rp_pixel_private.cat_itens i set atributos=z.a from (
  select x.id,case when x.id=x.base then u.a else u.a||coalesce((select jsonb_build_object(k,(u.a->>k)::numeric+greatest(j*case when k in('hp','mp') then 5 else 1 end,floor((u.a->>k)::numeric*.04*j+.5)))
      from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality q(k,o),(select split_part(x.id,'~',2)::int j) g where coalesce((u.a->>k)::numeric,0)<>0 order by o limit 1),'{}') end a
  from rp_pixel_private.cat_itens x join rp_pixel_private.cat_itens b on b.id=x.base cross join lateral (select rp_pixel_private.defesa_unica(b.atributos,b.classes) a) u
  where coalesce((b.atributos->>'def')::numeric,0)>0 and coalesce((b.atributos->>'mdef')::numeric,0)>0) z where z.id=i.id;
-- Ecos despertos: a tabela inteira do jogo de hoje (seis anéis e colares ainda tinham no banco os afixos de antes de 26/12).
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{pecas}',$eco${"eco-gryphon-arco-das-neves":{"atk":98,"bonus":{"ice":59},"kind":"pierce","roubo":3,"crit":4,"haste":6,"afixos":1.4,"esquiva":10},"eco-gryphon-passos-alados":{"hp":153,"resist":{"nature":7},"move":3,"afixos":1.4,"esquiva":6,"mdef":15},"eco-gryphon-asas-de-safira":{"mp":35,"resist":{"magic":8,"poison":-4},"cura":14,"crit":1,"afixos":1.4,"esquiva":4},"eco-gryphon-anel":{"mp":119,"resist":{"ice":11,"fire":-6,"nature":7},"cura":24,"afixos":1.4,"magico":4,"esquiva":6},"eco-gryphon-amuleto":{"mp":35,"resist":{"magic":8,"poison":-4},"cura":14,"crit":1,"afixos":1.4,"esquiva":4},"eco-rider-ceifa-das-almas":{"atk":98,"bonus":{"dark":59},"kind":"slash","haste":6,"fisico":8,"crit":4,"afixos":1.4,"sangra":13},"eco-rider-arco-da-cripta":{"resist":{"poison":18,"magic":-10,"ice":8},"cura":41,"crit":4,"afixos":1.4,"sangra":10,"def":41},"eco-rider-amuleto-do-ossario":{"atk":13,"resist":{"dark":15,"holy":-8,"nature":8},"crit":4,"mp":94,"afixos":1.4,"hp":154,"sangra":10},"eco-rider-anel":{"atk":11,"resist":{"fire":14,"ice":-7,"magic":8},"roubo":3,"hp":132,"afixos":1.4,"fisico":4,"habilidade":11},"eco-rider-amuleto":{"def":13,"resist":{"dark":11,"holy":-6,"poison":6},"cura":22,"hp":165,"afixos":1.4,"sangra":10},"eco-minotaur-martelo-do-ocaso":{"atk":98,"bonus":{"fire":59},"kind":"blunt","crit":4,"haste":6,"fisico":8,"afixos":1.4,"critdano":31},"eco-minotaur-portao-de-cobre":{"cura":18,"hp":64,"afixos":1.4,"critdano":11,"def":20},"eco-minotaur-grevas-rubras":{"hp":64,"move":3,"resist":{"holy":6},"afixos":1.4,"critdano":11,"def":19},"eco-minotaur-anel":{"crit":3,"resist":{"poison":8,"magic":-4},"roubo":1,"fisico":6,"afixos":1.4,"magico":6,"penetra":8},"eco-minotaur-amuleto":{"hp":249,"resist":{"poison":14,"magic":-7,"ice":7},"mp":71,"afixos":1.4,"critdano":22},"eco-medusa-escamas-de-jade":{"resist":{"poison":11,"magic":-6,"holy":6},"crit":3,"cura":22,"afixos":1.4,"penetra":11,"def":23},"eco-medusa-selo-de-esmeralda":{"crit":3,"resist":{"poison":8,"magic":-4},"roubo":1,"fisico":6,"afixos":1.4,"magico":6,"penetra":8},"eco-medusa-olho-da-penumbra":{"crit":13,"resist":{"dark":17,"holy":-8,"fire":10},"fisico":13,"roubo":3,"afixos":1.4,"magico":13,"penetra":17},"eco-medusa-anel":{"crit":13,"resist":{"dark":17,"holy":-8,"fire":10},"fisico":13,"roubo":3,"afixos":1.4,"magico":13,"penetra":17},"eco-medusa-amuleto":{"mp":221,"resist":{"magic":20,"poison":-10,"ice":10},"cura":45,"afixos":1.4,"habilidade":14,"penetra":14},"eco-dragon-talho-de-brasa":{"atk":60,"bonus":{"fire":39},"kind":"slash","fisico":7,"crit":3,"afixos":1.4,"habilidade":11},"eco-dragon-vara-de-fogo-vivo":{"atk":25,"bonus":{"fire":11},"kind":"magic","roubo":1,"crit":1,"afixos":1.4,"habilidade":6},"eco-dragon-anel-da-fornalha":{"atk":11,"resist":{"fire":14,"ice":-7,"magic":8},"roubo":3,"hp":132,"afixos":1.4,"fisico":4,"habilidade":11},"eco-dragon-anel":{"mp":119,"resist":{"ice":11,"fire":-6,"nature":7},"cura":24,"afixos":1.4,"magico":4,"habilidade":8},"eco-dragon-amuleto":{"def":13,"resist":{"dark":11,"holy":-6,"poison":6},"cura":22,"hp":165,"afixos":1.4,"habilidade":11},"eco-demon-lua-de-kuro":{"atk":98,"bonus":{"dark":59},"kind":"slash","haste":6,"crit":4,"roubo":3,"afixos":1.4,"elite":17},"eco-demon-escudo-do-oni":{"resist":{"dark":17,"holy":-8,"fire":8},"hp":140,"cura":36,"afixos":1.4,"elite":13,"def":39},"eco-demon-brinco-de-sangue":{"crit":6,"elite":13},"eco-demon-anel":{"crit":13,"resist":{"dark":17,"holy":-8,"fire":10},"fisico":13,"roubo":3,"afixos":1.4,"magico":13,"penetra":17},"eco-demon-amuleto":{"atk":13,"resist":{"dark":15,"holy":-8,"nature":8},"crit":4,"mp":94,"afixos":1.4,"hp":154,"sangra":10}}$eco$::jsonb) where chave='eco';
-- 2 e 3. A peça como ela caiu.
create or replace function rp_pixel_private.defesa_da_peca(a jsonb,jo jsonb) returns jsonb language plpgsql immutable set search_path='' as $$
declare d numeric:=coalesce((a->>'def')::numeric,0); m numeric:=coalesce((a->>'mdef')::numeric,0); v numeric:=d+m; fab text:=case when d>0 then 'f' else 'm' end; t text; o numeric:=0; f boolean;
begin
  if v<=0 or d>0 and m>0 or not(jo ? 'd' or jo ? 'g') then return a; end if;
  t:=coalesce(jo->>'d',fab);
  if t='a' then o:=round(v*70/100.0);t:=fab; elsif jo ? 'g' then o:=greatest(1,round(v*35/100.0)); end if;
  f:=t='f';a:=a-'def'-'mdef'||jsonb_build_object(case when f then 'def' else 'mdef' end,v);
  if o>0 then a:=a||jsonb_build_object(case when f then 'mdef' else 'def' end,o); end if;
  return a;
end $$;
create or replace function rp_pixel_private.defesa_rolar(i rp_pixel_private.cat_itens) returns text language plpgsql volatile set search_path='' as $$
declare v jsonb; d boolean:=coalesce((i.atributos->>'def')::numeric,0)>0; m boolean:=coalesce((i.atributos->>'mdef')::numeric,0)>0;
begin
  if d=m then return null; end if;
  select valor->'item' into v from rp_pixel_private.cat_config where chave='defesas';
  if random()*100<coalesce((v->'ambas'->>i.raridade)::numeric,0) then return 'a'; end if;
  if random()*100<(v->>'trocada')::numeric then return case when d then 'm' else 'f' end; end if;
  return null;
end $$;
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,raridade,preco,venda,atributos)
  select 'pedra-da-guarda','pedra-da-guarda',null,1,a.classes,0,true,false,false,2,0,400,'{}' from rp_pixel_private.cat_itens a where a.id='aco-estelar' on conflict(id) do nothing;
-- Põe a Pedra numa peça de uma defesa só, vestida (`slot`) ou da mochila (`posicao`).
create or replace function rp_pixel_private.guarda_mexe(c jsonb,b jsonb,payload jsonb,out nc jsonb,out nb jsonb,out erro text,out detalhe jsonb) language plpgsql set search_path='' as $$
declare g jsonb; x jsonb; i rp_pixel_private.cat_itens%rowtype; marca text; jo jsonb; custo int; n int:=(payload->>'posicao')::int;
begin
  nc:=c;nb:=b;select valor->'pedra' into g from rp_pixel_private.cat_config where chave='defesas';
  if payload ? 'slot' then x:=b->'eq'->(payload->>'slot'); else x:=b->'bolsa'->n; end if;
  select * into i from rp_pixel_private.cat_itens where id=x->>0;marca:=x->>1;jo:=c->'joias'->marca;
  if i.id is null or i.id is distinct from payload->>'item' or marca is distinct from payload->>'marca' then erro:='mudou';return; end if;
  if (coalesce((i.atributos->>'def')::numeric,0)>0)=(coalesce((i.atributos->>'mdef')::numeric,0)>0) then erro:='sem_defesa';return; end if;
  if jo->>'d'='a' or jo ? 'g' then erro:='ja_tem_guarda';return; end if;
  if not exists(select from jsonb_array_elements(b->'bolsa') e where e.value->>0=g->>'id') then erro:='sem_pedra';return; end if;
  custo:=(g->'ouro'->>0)::int+(g->'ouro'->>1)::int*i.nivel;
  if (c->>'gold')::bigint<custo then erro:='sem_ouro';return; end if;
  marca:=coalesce(marca,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24));
  if payload ? 'slot' then nb:=jsonb_set(nb,array['eq',payload->>'slot'],jsonb_build_array(i.id,marca)); else nb:=jsonb_set(nb,array['bolsa',n::text],jsonb_build_array(i.id,marca)); end if;
  nb:=jsonb_set(nb,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=g->>'id' order by e.o desc) r
    from jsonb_array_elements(nb->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=g->>'id' and v.r=1)));
  nc:=nc||jsonb_build_object('gold',(c->>'gold')::bigint-custo,'joias',case when jsonb_typeof(c->'joias')='object' then c->'joias' else '{}' end
    ||jsonb_build_object(marca,coalesce(jo,'{"s":0,"p":[]}')||'{"g":1}'));
  detalhe:=jsonb_build_object('item',i.id,'marca',marca,'custo',custo);
end $$;
-- 4. Armadura de monstro.
alter table rp_pixel_private.cat_criaturas add column if not exists guarda text;
insert into rp_pixel_private.copia_defesas select 'bicho',id,jsonb_build_array(def,mdef) from rp_pixel_private.cat_criaturas on conflict do nothing;
update rp_pixel_private.cat_criaturas m set guarda=v.g,def=v.d,mdef=v.m from (values ('ar_atlas','f',146,28),('ar_cao','m',34,107),('ar_escriba','m',36,110),('ba_ariete','m',31,96),('ba_carcereiro','m',33,104),('ba_garca','m',32,99),('blood','f',264,52),('bz_balanca','f',152,30),('bz_bolsa','f',149,29),('bz_tapete','f',150,29),('cp_gargula','f',51,10),('cp_pavio','m',13,40),('cp_sineiro','F',48,20),('cp_sino','f',51,10),('cs_cao','f',88,17),('cs_guarda','f',98,19),('cs_viuva','f',91,18),('cv_atirador','m',26,83),('cv_faqueira','m',26,80),('cv_porteiro','f',112,22),('d_dilo','m',13,40),('d_raptor','m',13,40),('d_rex','F',48,20),('d_trik','f',51,10),('ea_cofre','f',51,10),('ea_draco','m',13,40),('ea_mordran','F',48,20),('ea_pinca','f',51,10),('en_escaravelho','f',141,27),('en_louva','m',34,106),('en_vespa','m',33,101),('es_maquinista','f',128,25),('es_passageira','f',133,26),('es_picotador','f',123,24),('fly','m',62,190),('fs_besteiro','m',23,72),('fs_golem','m',24,75),('fs_mastim','m',22,69),('ge_bode','f',109,21),('ge_foca','m',28,88),('ge_urso','f',118,23),('hammer','f',72,14),('in_penitente','f',152,30),('in_querubim','m',36,114),('in_serafim','m',37,117),('inf_anciao','m',66,206),('inf_ardente','m',62,190),('inf_arvore','f',301,58),('inf_azul','f',288,56),('inf_cabeca','m',68,210),('inf_caldeirao','f',325,63),('inf_condenado','f',198,38),('inf_cranio','m',56,174),('inf_cranio_azul','m',73,229),('inf_diabrete','m',54,170),('inf_krampus','f',315,61),('inf_mina','f',306,60),('inf_olho','m',59,184),('inf_retorcido','f',275,54),('inf_vela','m',70,219),('jo_cervo','f',117,23),('jo_coruja','m',30,94),('jo_coveiro','f',126,24),('kob','m',8,27),('lance','f',54,10),('liz','f',26,5),('mg_ra','m',34,106),('mg_salamandra','f',131,25),('mg_sapo','f',141,27),('mo_abade','m',28,86),('mo_broca','f',106,21),('mo_traca','f',102,20),('nx_baltor','F',48,20),('nx_cuspidor','m',13,40),('nx_errante','f',51,10),('nx_veloz','m',13,40),('os_mamute','m',38,117),('os_raptor','m',37,117),('os_tatu','f',152,30),('pal','m',16,50),('pd_flor','m',25,77),('pd_pera','m',24,74),('pd_tronco','f',104,20),('pg_inchado','f',192,38),('pg_mosca','m',45,141),('pg_putrido','f',221,43),('pg_varejeira','m',52,162),('pi_brasinha','m',27,85),('pi_carvoeiro','f',118,23),('pi_chamine','m',28,88),('po_brutamontes','f',152,30),('po_chacal','m',36,114),('po_olho','f',149,29),('q_acougueiro','F',48,20),('q_campeao','F',55,23),('q_carrasco','F',48,20),('q_colosso','F',38,16),('q_fera','F',66,28),('q_gosma','F',26,11),('q_leviata','F',61,26),('q_maestro','M',23,34),('q_olho','M',11,16),('q_tecelao','M',26,38),('q_tirano','F',31,13),('re_moreia','f',138,27),('re_peixe','m',36,114),('re_raia','f',142,28),('sl_camarao','f',99,19),('sl_ermitao','f',104,20),('sl_tesoura','f',94,18),('te_bailarina','m',29,91),('te_ponto','f',120,24),('te_rei','m',32,98),('tiny','f',224,44),('w_asterio','f',59,12),('w_centaur','m',33,102),('w_centaur_celeste','f',158,31),('w_centaur_fenda','f',59,12),('w_centaur_labirinto','m',12,38),('w_centaur_patio','m',8,24),('w_centaur_templo','m',10,32),('w_cerberus','f',235,46),('w_cyclops','f',187,36),('w_cyclops_fenda','f',38,8),('w_cyclops_labirinto','f',53,10),('w_cyclops_patio','f',35,7),('w_cyclops_templo','f',45,9),('w_demon','M',55,79),('w_dilo_fenda','m',8,24),('w_dragon','F',95,40),('w_drake','f',198,38),('w_eye','m',11,35),('w_eye_fenda','m',4,13),('w_gargoyle','f',141,27),('w_gargoyle_solar','f',178,35),('w_golem','f',98,19),('w_gorgon1','m',41,128),('w_gorgon1_fenda','m',17,53),('w_gorgon2','m',47,146),('w_gorgon3','f',187,36),('w_gryphon','M',39,56),('w_gryphon_aurora','f',187,36),('w_gryphon_nuvens','f',163,32),('w_gryphon_solar','f',195,38),('w_harpy','m',8,24),('w_harpy_dourada','m',42,131),('w_harpy_fenda','m',18,58),('w_harpy_tempestade','m',36,114),('w_imp','m',54,170),('w_medusa','M',48,70),('w_mimic','f',42,8),('w_mimic_fenda','f',45,9),('w_minotaur','F',83,35),('w_minotaur_labirinto','f',56,11),('w_minotaur_patio','f',38,8),('w_minotaur_templo','f',48,10),('w_orc','m',19,61),('w_orc_fenda','f',59,12),('w_rainha','M',67,98),('w_raptor_fenda','m',8,24),('w_rat','m',2,5),('w_rat_fenda','f',14,2),('w_rat_gigante','f',18,2),('w_ratazana_fenda','f',22,4),('w_rider','F',78,33),('w_rider_cripta','f',30,6),('w_satyr','m',11,34),('w_satyr1','m',11,34),('w_satyr2','m',29,90),('w_satyr3','m',14,42),('w_satyr3_fenda','m',11,35),('w_satyr_atrio','m',19,61),('w_satyr_fenda','f',37,7),('w_satyr_ventos','m',38,118),('w_skeleton','f',59,12),('w_skeleton_cripta','f',22,4),('w_skeleton_fenda','f',66,13),('w_skull','m',18,56),('w_skull_cripta','m',6,19),('w_slime','f',22,4),('w_slime_azul','f',35,6),('w_slime_fenda','f',22,4),('w_watcher','m',21,64),('w_witch','m',23,72),('w_wolf','m',9,29),('w_wolf_fenda','m',18,56)) v(id,g,d,m) where v.id=m.id;
create or replace function rp_pixel_private.armadura_bicho(m rp_pixel_private.cat_criaturas) returns rp_pixel_private.cat_criaturas language plpgsql immutable set search_path='' as $$
declare chefe boolean:=m.guarda in('F','M'); a numeric:=case when chefe then 130 else 160 end; b numeric:=case when chefe then 70 else 40 end;
begin
  if m.guarda is null then return m; end if;
  if lower(m.guarda)='f' then m.def:=round(m.def*a/100);m.mdef:=round(m.mdef*b/100); else m.def:=round(m.def*b/100);m.mdef:=round(m.mdef*a/100); end if;
  return m;
end $$;
-- 5. Poder mágico do Monge.
create or replace function rp_pixel_private.poder_ficha(f jsonb,heroi text,c jsonb) returns jsonb language sql immutable set search_path='' as $$
  select case when f is not null and heroi='monk' then f||jsonb_build_object('chi',floor(5+0.5*greatest(0,coalesce((c->>'level')::int,1)-1))) else f end $$;
create or replace function rp_pixel_private.chi_ficha(f jsonb,st jsonb,heroi text,agora numeric) returns jsonb language sql immutable set search_path='' as $$
  select case when heroi='monk' and coalesce((f->>'chi')::numeric,0)>0 and agora<coalesce((st->>'chiAte')::numeric,0)
    then f||jsonb_build_object('bonus',coalesce(f->'bonus','{}')||jsonb_build_object('magic',coalesce((f->'bonus'->>'magic')::numeric,0)+(f->>'chi')::numeric)) else f end $$;
-- 6. Presets de equipamento: [{n: nome, e: {espaço: [peça de base, marca]}}].
create or replace function rp_pixel_private.preset_mexe(c jsonb,b jsonb,heroi text,payload jsonb,out nc jsonb,out nb jsonb,out erro text,out detalhe jsonb) language plpgsql set search_path='' as $$
declare L jsonb:=case when jsonb_typeof(c->'presets')='array' then c->'presets' else '[]' end; k int:=(payload->>'indice')::int; acao text:=payload->>'acao'; nome text; e jsonb; s text; v jsonb; n int; i rp_pixel_private.cat_itens%rowtype; faltam int:=0; pecas int:=0; sai jsonb:='[]'; motivo text;
begin
  nc:=c;nb:=b;nome:=left(btrim(regexp_replace(coalesce(payload->>'nome',''),'[[:cntrl:]<>&"\\]','','g')),14);
  if acao='salvar' then
    k:=coalesce(k,jsonb_array_length(L));if k<0 or k>5 or k>jsonb_array_length(L) then erro:='presets_cheios';return; end if;
    -- Peça sem marca ganha uma agora: o preset continua achando a mesma peça depois de forjar, encantar ou gravar.
    select coalesce(jsonb_object_agg(z.key,jsonb_build_array(z.value->>0,coalesce(z.value->>1,left(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),24)))),'{}') into e from jsonb_each(b->'eq') z where z.key<>'bag';
    if e='{}' then erro:='preset_vazio';return; end if;
    nb:=jsonb_set(nb,'{eq}',(nb->'eq')||e);select jsonb_object_agg(z.key,jsonb_build_array(split_part(z.value->>0,'~',1),z.value->1)) into e from jsonb_each(e) z;
    if nome='' then nome:=coalesce(L->k->>'n','Set '||(k+1)); end if;
    e:=jsonb_build_object('n',nome,'e',e);L:=case when k=jsonb_array_length(L) then L||jsonb_build_array(e) else jsonb_set(L,array[k::text],e) end;
  elsif L->k is null or k<0 then erro:='mudou';return;
  elsif acao='nome' then if nome='' then erro:='mudou';return; end if;L:=jsonb_set(L,array[k::text,'n'],to_jsonb(nome));
  elsif acao='apagar' then L:=L-k;
  elsif acao='vestir' then
    -- Tira as peças que mudam e põe as do preset, a arma primeiro. O espaço que o preset não tem fica como está; peça que não está mais com o herói deixa a de agora.
    for s,v in select z.key,z.value from jsonb_each(L->k->'e') z order by case z.key when 'weapon' then 0 when 'offhand' then 2 else 1 end,z.key loop
      if nb->'eq'->s->>1=v->>1 then continue; end if;
      select (q.o-1)::int into n from jsonb_array_elements(nb->'bolsa') with ordinality q(x,o)
        where q.x->>1=v->>1 order by q.o limit 1;
      if n is null then -- pode estar no outro anel
        if s in('ring','ring2') and nb->'eq'->(case s when 'ring' then 'ring2' else 'ring' end)->>1=v->>1 then continue; end if;
        faltam:=faltam+1;continue; end if;
      select * into i from rp_pixel_private.cat_itens where id=nb->'bolsa'->n->>0;
      -- Arma de duas mãos com escudo (ou o contrário): o que atrapalha volta para a mochila antes.
      if s='weapon' and i.maos=2 and nb->'eq' ? 'offhand' and rp_pixel_private.motivo(i,heroi,(c->>'level')::int,nb->'eq')='tire_o_escudo' then sai:=nb->'eq'->'offhand';nb:=jsonb_build_object('eq',(nb->'eq')-'offhand','bolsa',(nb->'bolsa')||jsonb_build_array(sai)); end if;
      motivo:=rp_pixel_private.motivo(i,heroi,(c->>'level')::int,(nb->'eq')-s);
      if motivo is not null or i.slot is distinct from (case s when 'ring2' then 'ring' else s end) then faltam:=faltam+1;continue; end if;
      v:=nb->'bolsa'->n;
      if nb->'eq' ? s then nb:=jsonb_set(nb,array['bolsa',n::text],nb->'eq'->s); else nb:=jsonb_set(nb,'{bolsa}',(nb->'bolsa')-n); end if;
      nb:=jsonb_set(nb,array['eq',s],v);pecas:=pecas+1;n:=null;
    end loop;
    detalhe:=jsonb_build_object('preset',L->k->>'n','pecas',pecas,'faltam',faltam);return;
  else erro:='mudou';return;
  end if;
  nc:=nc||jsonb_build_object('presets',L);detalhe:=jsonb_build_object('presets',jsonb_array_length(L));
end $$;
revoke all on function rp_pixel_private.defesa_unica(jsonb,text[]),rp_pixel_private.defesa_da_peca(jsonb,jsonb),rp_pixel_private.defesa_rolar(rp_pixel_private.cat_itens),rp_pixel_private.guarda_mexe(jsonb,jsonb,jsonb),rp_pixel_private.armadura_bicho(rp_pixel_private.cat_criaturas),
  rp_pixel_private.poder_ficha(jsonb,text,jsonb),rp_pixel_private.chi_ficha(jsonb,jsonb,text,numeric),rp_pixel_private.preset_mexe(jsonb,jsonb,text,jsonb) from public,anon,authenticated;
-- 7. Monstro acima do nível do herói.
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{nivel}','{"ligado":true,"folga":2,"folgaPct":7,"novato":15,"curva":[[0,100],[3,80],[6,58],[10,44],[15,31],[20,23],[30,15],[45,10]],"acima":[[0,100],[3,130],[6,175],[10,215],[15,255],[20,290],[30,350],[45,400]],"folgaAbaixo":10,"abaixo":[[0,100],[15,80],[40,50],[80,30],[130,20]]}') where chave='calibragem';
-- Os trechos das funções do jogo: (função, antes, depois, quantas vezes).
create or replace function rp_pixel_private.defesas_trechos() returns table(ordem int,fn text,de text,para text,vezes int) language sql immutable set search_path='' as $trechos$ values
 (1,'rp_pixel_private.atributos_peca(rp_pixel_private.cat_itens,jsonb)',$x$  if jsonb_typeof(jo->'a')='object' and not coalesce(i.eco,false) then$x$,$x$  a:=rp_pixel_private.defesa_da_peca(a,jo); -- defesas.sql
  if jsonb_typeof(jo->'a')='object' and not coalesce(i.eco,false) then$x$,1),
 (2,'rp_pixel_private.guardar(jsonb,text)',$x$ marca text; afx jsonb;$x$,$x$ marca text; tipo text; afx jsonb;$x$,1),
 (3,'rp_pixel_private.guardar(jsonb,text)',$x$  if s<1 and afx is null then return c; end if;$x$,$x$  tipo:=rp_pixel_private.defesa_rolar(i); -- defesas.sql
  if s<1 and afx is null and tipo is null then return c; end if;$x$,1),
 (4,'rp_pixel_private.guardar(jsonb,text)',$x$case when afx is not null then jsonb_build_object('a',afx) else '{}' end));$x$,$x$case when afx is not null then jsonb_build_object('a',afx) else '{}' end||case when tipo is not null then jsonb_build_object('d',tipo) else '{}' end));$x$,1),
 (5,'rp_pixel_private.bicho_no_nivel(rp_pixel_private.cat_criaturas,integer)',$x$m.mdef:=4+(7*m.nivel+5)/10;
$x$,$x$m.mdef:=4+(7*m.nivel+5)/10;m:=rp_pixel_private.armadura_bicho(m);
$x$,1),
 (6,'rp_pixel_private.fazer_ficha(uuid,text,jsonb)',$x$ select rp_pixel_private.runa_ficha(rp_pixel_private.caderno_ficha(rp_pixel_private.passiva_ficha(rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c),c),conta,heroi),c) $x$,$x$ select rp_pixel_private.poder_ficha(rp_pixel_private.runa_ficha(rp_pixel_private.caderno_ficha(rp_pixel_private.passiva_ficha(rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c),c),conta,heroi),c),heroi,c) $x$,1),
 (8,'rp_pixel_private.jogo_command(text,jsonb)',$x$rp_pixel_private.forca(f,m)$x$,$x$rp_pixel_private.forca(rp_pixel_private.chi_ficha(f,st,ch,agora),m)$x$,4),
 (9,'rp_pixel_private.jogo_command(text,jsonb)',$x$if erro is null and op in('equipar','retirar','auto_equipar','forjar','pet_adotar','pet_chamar','pet_guardar') and agora-$x$,$x$if erro is null and (op in('equipar','retirar','auto_equipar','forjar','pet_adotar','pet_chamar','pet_guardar','guarda') or op='preset' and payload->>'acao'='vestir') and agora-$x$,1),
 (10,'rp_pixel_private.jogo_command(text,jsonb)',$x$'depot_abrir','depot_guardar','depot_tirar') and not na_vila$x$,$x$'depot_abrir','depot_guardar','depot_tirar','guarda') and not na_vila$x$,1),
 (11,'rp_pixel_private.jogo_command(text,jsonb)',$x$  elsif op='retirar' then
    k:=payload->>'slot';$x$,$x$  elsif op='preset' then select r.nc,r.nb,r.erro,r.detalhe into c,b,erro,detalhe from rp_pixel_private.preset_mexe(c,b,ch,payload) r; -- defesas.sql
  elsif op='guarda' then select r.nc,r.nb,r.erro,r.detalhe into c,b,erro,detalhe from rp_pixel_private.guarda_mexe(c,b,payload) r;
  elsif op='retirar' then
    k:=payload->>'slot';$x$,1),
 (12,'rp_pixel_private.jogo_command(text,jsonb)',$x$    if op in('equipar','retirar','auto_equipar') then$x$,$x$    if op in('equipar','retirar','auto_equipar') or op='preset' and payload->>'acao'='vestir' then$x$,1),
 (13,'rp_pixel_private.jogo_command(text,jsonb)',$x$'pet_adotar','pet_chamar','pet_guardar','runa') then$x$,$x$'pet_adotar','pet_chamar','pet_guardar','runa','guarda') then$x$,1),
 (15,'rp_pixel_private.jogo_command(text,jsonb)',$x$  if c->'equipment' is distinct from c0->'equipment' or op in('inscrever'$x$,$x$  if c->'equipment' is distinct from c0->'equipment' or c->'starKeys'->'equipment' is distinct from c0->'starKeys'->'equipment' or op in('inscrever'$x$,1),
 (16,'rp_pixel_private.nivel_golpe(jsonb,integer,integer)',$x$greatest((v->>'folga')::numeric,$x$,$x$greatest((v->>'folga')::numeric+greatest(0,floor((coalesce((v->>'novato')::numeric,0)-heroi)/2)),$x$,1),
 (14,'rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$x$        case when m.chefe and random()<least(1,.3*taxa) then 'selo-lendario' end],null) loop$x$,$x$        case when m.chefe and random()<least(1,.3*taxa) then 'selo-lendario' end,
        case when m.nivel>=(select (q.valor->'pedra'->>'nivel')::int from rp_pixel_private.cat_config q where q.chave='defesas') and random()*100<(select (q.valor->'pedra'->'queda'->>case when grau>0 or m.chefe then 1 else 0 end)::numeric from rp_pixel_private.cat_config q where q.chave='defesas')*taxa then 'pedra-da-guarda' end],null) loop$x$,1)
$trechos$;
revoke all on function rp_pixel_private.defesas_trechos() from public,anon,authenticated;
do $migracao$
declare r record; src text; n int;
begin
  for r in select * from rp_pixel_private.defesas_trechos() order by ordem loop
    src:=pg_get_functiondef(r.fn::regprocedure);
    if (length(src)-length(replace(src,r.para,'')))=r.vezes*length(r.para) then continue; end if;
    n:=(length(src)-length(replace(src,r.de,'')))/length(r.de);
    if n<>r.vezes then raise exception 'defesas: o trecho % de % mudou (% de %)',r.ordem,r.fn,n,r.vezes; end if;
    execute replace(src,r.de,r.para);
  end loop;
end $migracao$;
-- As fichas de quem está jogando se refazem no próximo pedido.
update rp_pixel_private.combate set ficha_ate=now() where ficha_ate is null or ficha_ate>now();
commit;
