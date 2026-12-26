-- Plague, Profundezas de Vorgath e a Rainha de Vorgath (pedido do dono, 25/12/2026: "criar um mapa Novo Chamado Plague", "o mapa de Vorgath, bem
-- grande, porque será uns dos Late game" e "a Mulher Large Skull, será a Boss Hell"). Muda no servidor:
--  1. cat_criaturas e cat_espolio: 13 monstros novos, a Rainha e o que cada um larga; a resistência do Olho e do Ancião, que agora são de fogo.
--  2. cat_areas 7 (plague, nível 120) e 8 (hades2, nível 180), e as vagas dos monstros desses dois andares (olimpo_spawns 16100 a 16253).
--  3. cat_config: joias e pets que caem nas áreas novas, a força da Rainha nas salas e o troféu dela na casa.
--  4. chefe_regras e chefe_mec: a mecânica "coroa", só dela, no mesmo molde das outras seis.
--  5. world_command: a chegada nos dois mapas e as passagens; chegada_hunt: as duas chegadas entram na lista. O fim do Trono de Hades leva às Profundezas de Vorgath, e a volta também.
-- Não mexe em contas, itens nem prêmios. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-inferno-e-praga.sql.
-- Os blocos entre colchetes saem de catalogo.sql e criaturas.json: npm run catalogo && node servidor/gerar-inferno.cjs.
do $migration$
declare src text; par text[]; n int;
begin
  -- [criaturas]
  insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
    ('inf_anciao',178,1980,360,false,3960,4950,165,129,'{"fire":40,"dark":30,"holy":-35,"ice":-15}',false),
    ('inf_arvore',203,2255,410,false,4510,5638,188,146,'{"fire":40,"nature":40,"ice":-25,"slash":-15,"holy":-20}',false),
    ('inf_azul',194,2156,392,false,4312,5390,180,140,'{"fire":65,"ice":20,"holy":-30,"dark":20}',false),
    ('inf_cabeca',182,2024,368,false,4048,5060,169,131,'{"fire":50,"dark":25,"holy":-30,"ice":-25}',false),
    ('inf_caldeirao',220,2442,444,false,4884,6105,203,158,'{"fire":75,"dark":35,"holy":-30,"ice":-30}',false),
    ('inf_cranio_azul',198,2200,400,false,4400,5500,183,143,'{"fire":65,"ice":20,"holy":-30,"dark":20}',false),
    ('inf_krampus',213,2365,430,false,4730,5913,197,153,'{"fire":60,"ice":25,"holy":-35,"dark":30}',false),
    ('inf_mina',207,2299,418,false,4598,5748,191,149,'{"fire":55,"pierce":25,"blunt":-15,"holy":-25,"ice":-20}',false),
    ('inf_olho',158,1760,320,false,3520,4400,147,115,'{"fire":40,"holy":-30,"dark":20,"pierce":-10}',false),
    ('inf_retorcido',186,2068,376,false,4136,5170,172,134,'{"fire":30,"dark":25,"holy":-30,"ice":-15}',false),
    ('inf_vela',190,2112,384,false,4224,5280,176,137,'{"fire":60,"holy":-25,"ice":-30,"blunt":-10}',false),
    ('pg_inchado',128,1430,260,false,2860,3575,120,94,'{"poison":60,"fire":-30,"holy":-25,"pierce":-10}',false),
    ('pg_mosca',120,1342,244,false,2684,3355,113,88,'{"poison":60,"fire":-35,"ice":-15,"blunt":15}',false),
    ('pg_putrido',148,1650,300,false,3300,4125,138,108,'{"poison":70,"fire":-30,"holy":-30,"ice":10}',false),
    ('pg_varejeira',138,1540,280,false,3080,3850,129,101,'{"poison":65,"fire":-35,"ice":-20,"blunt":10}',false),
    ('w_rainha',95,3437,669,true,51350,71890,96,75,'{"fire":75,"dark":30,"holy":-25,"ice":-25}',false)
    on conflict(id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;
  -- [/criaturas]
  -- [espolio]
  insert into rp_pixel_private.cat_espolio(criatura,item,chance) values
    ('pg_mosca','gosma-de-ossyr',0.3),
    ('pg_mosca','esmeralda-real',0.02),
    ('pg_inchado','escama-de-gorgona',0.3),
    ('pg_inchado','esmeralda-real',0.02),
    ('pg_varejeira','gosma-de-ossyr',0.3),
    ('pg_varejeira','barra-de-ouro',0.02),
    ('pg_putrido','escama-de-gorgona',0.3),
    ('pg_putrido','barra-de-ouro',0.02),
    ('inf_cabeca','chifre-de-demonio',0.3),
    ('inf_cabeca','barra-de-ouro',0.025),
    ('inf_retorcido','enxofre-de-vorgath',0.3),
    ('inf_retorcido','barra-de-ouro',0.025),
    ('inf_vela','enxofre-de-vorgath',0.3),
    ('inf_vela','rocha-de-brasa',0.04),
    ('inf_azul','enxofre-de-vorgath',0.3),
    ('inf_azul','barra-de-ouro',0.025),
    ('inf_cranio_azul','enxofre-de-vorgath',0.3),
    ('inf_cranio_azul','rocha-de-brasa',0.04),
    ('inf_arvore','enxofre-de-vorgath',0.3),
    ('inf_arvore','pluma-de-fenix',0.01),
    ('inf_mina','chifre-de-demonio',0.3),
    ('inf_mina','rocha-de-brasa',0.05),
    ('inf_krampus','chifre-de-demonio',0.3),
    ('inf_krampus','pluma-de-fenix',0.012),
    ('inf_caldeirao','chifre-de-demonio',0.35),
    ('inf_caldeirao','pluma-de-fenix',0.015),
    ('inf_caldeirao','ovo-draconico',0.004),
    ('w_rainha','pluma-de-fenix',1),
    ('w_rainha','barra-de-ouro',1),
    ('w_rainha','ovo-draconico',0.25)
    on conflict(criatura,item) do update set chance=excluded.chance;
  -- [/espolio]
  -- [areas]
  update rp_pixel_private.cat_areas a set chave=v.chave,nivel=v.nivel,caca=v.caca,xp=v.xp,ouro=v.ouro from (values (7,'plague',120,true,1,1),(8,'hades2',180,true,1.25,0.85)) v(id,chave,nivel,caca,xp,ouro) where a.id=v.id;
  -- [/areas]
  select count(*) into n from rp_pixel_private.cat_areas where id in(7,8) and caca;
  if n<>2 then raise exception 'inferno-e-praga: áreas 7 e 8 não existem (%)',n; end if;
  -- Uma vaga que já existe só é acertada se for destes andares.
  if exists(select from rp_pixel_private.olimpo_spawns where i between 16100 and 16299 and hy/64 not in(7,8)) or exists(select from rp_pixel_private.olimpo_spawns where i<100000 and i not between 16100 and 16299 and hy/64 in(7,8)) then
    raise exception 'inferno-e-praga: as vagas 16100 a 16299 ou os andares 7 e 8 já têm outro uso'; end if;
  -- [vagas]
  insert into rp_pixel_private.olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values
    (16100,'pg_mosca',31,456,2684,30),(16101,'pg_mosca',8,457,2684,30),(16102,'pg_mosca',20,459,2684,30),(16103,'pg_mosca',38,460,2684,30),(16104,'pg_mosca',15,456,2684,30),(16105,'pg_mosca',26,460,2684,30),
    (16106,'pg_mosca',12,460,2684,30),(16107,'pg_mosca',23,456,2684,30),(16108,'pg_mosca',34,459,2684,30),(16109,'pg_mosca',36,456,2684,30),(16110,'pg_inchado',48,456,2860,30),(16111,'pg_inchado',59,459,2860,30),
    (16112,'pg_inchado',53,460,2860,30),(16113,'pg_inchado',43,458,2860,30),(16114,'pg_inchado',55,456,2860,30),(16115,'pg_inchado',46,460,2860,30),(16116,'pg_inchado',50,459,2860,30),(16117,'pg_inchado',29,459,2860,30),
    (16118,'pg_varejeira',10,482,3080,30),(16119,'pg_varejeira',25,480,3080,30),(16120,'pg_varejeira',36,482,3080,30),(16121,'pg_varejeira',18,484,3080,30),(16122,'pg_varejeira',29,484,3080,30),(16123,'pg_varejeira',15,480,3080,30),
    (16124,'pg_varejeira',32,481,3080,30),(16125,'pg_varejeira',21,481,3080,30),(16126,'pg_varejeira',13,484,3080,30),(16127,'pg_putrido',58,481,3300,30),(16128,'pg_putrido',47,484,3300,30),(16129,'pg_putrido',42,480,3300,30),
    (16130,'pg_putrido',52,480,3300,30),(16131,'pg_putrido',55,484,3300,30),(16132,'pg_putrido',39,484,3300,30),(16133,'pg_putrido',50,483,3300,30),(16134,'pg_putrido',44,483,3300,30),(16135,'pg_putrido',48,480,3300,30),
    (16200,'inf_cabeca',19,522,4048,30),(16201,'inf_cabeca',8,520,4048,30),(16202,'inf_cabeca',28,524,4048,30),(16203,'inf_cabeca',13,524,4048,30),(16204,'inf_cabeca',24,520,4048,30),(16205,'inf_cabeca',15,520,4048,30),
    (16206,'inf_retorcido',44,521,4136,30),(16207,'inf_retorcido',35,520,4136,30),(16208,'inf_retorcido',39,524,4136,30),(16209,'inf_retorcido',32,523,4136,30),(16210,'inf_retorcido',22,524,4136,30),(16211,'inf_retorcido',41,520,4136,30),
    (16212,'inf_vela',57,522,4224,30),(16213,'inf_vela',50,524,4224,30),(16214,'inf_vela',53,521,4224,30),(16215,'inf_vela',46,524,4224,30),(16216,'inf_vela',48,520,4224,30),(16217,'inf_vela',42,524,4224,30),
    (16218,'inf_azul',20,536,4312,30),(16219,'inf_azul',8,533,4312,30),(16220,'inf_azul',30,532,4312,30),(16221,'inf_azul',13,536,4312,30),(16222,'inf_azul',25,534,4312,30),(16223,'inf_azul',17,532,4312,30),
    (16224,'inf_azul',22,532,4312,30),(16225,'inf_cranio_azul',46,536,4400,30),(16226,'inf_cranio_azul',38,534,4400,30),(16227,'inf_cranio_azul',33,536,4400,30),(16228,'inf_cranio_azul',43,532,4400,30),(16229,'inf_cranio_azul',28,536,4400,30),
    (16230,'inf_cranio_azul',41,536,4400,30),(16231,'inf_arvore',57,534,4510,30),(16232,'inf_arvore',51,532,4510,30),(16233,'inf_arvore',53,536,4510,30),(16234,'inf_arvore',48,533,4510,30),(16235,'inf_arvore',50,536,4510,30),
    (16236,'inf_mina',14,545,4598,30),(16237,'inf_mina',33,546,4598,30),(16238,'inf_mina',24,544,4598,30),(16239,'inf_mina',9,548,4598,30),(16240,'inf_mina',19,548,4598,30),(16241,'inf_mina',28,547,4598,30),
    (16242,'inf_mina',11,544,4598,30),(16243,'inf_krampus',46,548,4730,30),(16244,'inf_krampus',40,544,4730,30),(16245,'inf_krampus',37,548,4730,30),(16246,'inf_krampus',43,546,4730,30),(16247,'inf_krampus',30,544,4730,30),
    (16248,'inf_krampus',36,544,4730,30),(16249,'inf_caldeirao',56,544,4884,30),(16250,'inf_caldeirao',51,546,4884,30),(16251,'inf_caldeirao',54,548,4884,30),(16252,'inf_caldeirao',48,544,4884,30),(16253,'inf_caldeirao',57,548,4884,30)
    on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown,hp=case when olimpo_spawns.kind=excluded.kind then olimpo_spawns.hp end;
  -- [/vagas]

  update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{areas}',valor->'areas'||'{"plague":"descida","hades2":"descida"}') where chave='joias';
  update rp_pixel_private.cat_config set valor=jsonb_set(jsonb_set(valor,'{pets,cerbero,quedas}','[["hades",30000],["hades2",24000],["estige",40000]]'),'{pets,dragao,quedas}','[["w_dragon",250],["hades",150000],["hades2",120000]]') where chave='pets';
  update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{forca,ajuste,w_rainha}','1.2') where chave='salas';
  update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{chefes}',(valor->'chefes')||'["w_rainha"]') where chave='casa' and not valor->'chefes' ? 'w_rainha';

  src:=pg_get_functiondef('rp_pixel_private.chefe_regras()'::regprocedure);
  foreach par slice 1 in array array[
   ['{"versao":2,"ligado":true','{"versao":3,"ligado":true'],
   ['"cura":5,"dor":65}}',$a$"cura":5,"dor":65},
 "w_rainha":{"k":"coroa","seg":6.5,"por":2,"longe":11,"alcance":46,"dor":[75,30]}}$a$]] loop
    if position(par[2] in src)>0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'inferno-e-praga: chefe_regras mudou (%)',left(par[1],50); end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;

  src:=pg_get_functiondef('rp_pixel_private.chefe_mec(rp_pixel_private.boss_rooms,uuid,jsonb,integer,timestamp with time zone)'::regprocedure);
  foreach par slice 1 in array array[
   [$a$    elsif k='meteoro' then
      o:=jsonb_build_array($a$,
    $a$    elsif k='coroa' then
      -- Uma coroa a cada `por` jogadores, até 3, e um caldeirão por coroa, a `longe` casas de quem a recebeu, para o lado do meio da sala.
      s:=floor(random()*5)::int;
      select jsonb_agg(jsonb_build_object('i',n*10+z.ord,'x',greatest(592,least(1488,floor(z.px/32)*32+16+(case when z.px>=cx then -1 else 1 end)*(b->>'longe')::int*32)),
        'y',(22+(z.ord*2+s)%5)*32+16,'c',false) order by z.ord),jsonb_agg(z.id order by z.ord) into o,col
        from (select w.value->'id' id,(w.value->>'x')::numeric px,row_number() over(order by random()) ord from jsonb_array_elements(gente) w) z
        where z.ord<=least(3,ceil(vivos/(b->>'por')::numeric));
      q:=q||jsonb_build_object('marca',col);
    elsif k='meteoro' then
      o:=jsonb_build_array($a$],
   [$a$  elsif k='meteoro' then
    e:=o->0;novo:=o;$a$,
    $a$  elsif k='coroa' then
    -- marca: quem ainda está com a coroa na cabeça. Quem caiu ou saiu leva a dele. Cada caldeirão apaga uma.
    select coalesce(jsonb_agg(z.value),'[]') into col from jsonb_array_elements(q->'marca') z where exists(select from jsonb_array_elements(gente) w where w.value->'id'=z.value);
    for e in select value from jsonb_array_elements(o) loop
      if not (e->>'c')::boolean then
        select z.value->'id' into quem from jsonb_array_elements(gente) z where col @> jsonb_build_array(z.value->'id') and abs((z.value->>'x')::numeric-(e->>'x')::numeric)<=(b->>'alcance')::numeric
          and abs((z.value->>'y')::numeric-(e->>'y')::numeric)<=(b->>'alcance')::numeric limit 1;
        if found then
          e:=e||'{"c":true}';select coalesce(jsonb_agg(z.value),'[]') into col from jsonb_array_elements(col) z where z.value<>quem;
        end if;
      end if;
      novo:=novo||jsonb_build_array(e);
    end loop;
    q:=q||jsonb_build_object('marca',col);
    if jsonb_array_length(col)=0 or ms>=(q->>'fim')::bigint then
      fecha:=true;ok:=jsonb_array_length(col)=0 and novo @> '[{"c":true}]';res:=jsonb_build_object('quem',col);
    end if;
  elsif k='meteoro' then
    e:=o->0;novo:=o;$a$],
   [$a$-'b'-'alvo'-'pausa'-'u')$a$,$a$-'b'-'alvo'-'pausa'-'u'-'marca')$a$]] loop
    if position(par[2] in src)>0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'inferno-e-praga: chefe_mec mudou (%)',left(par[1],50); end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;

  -- Chegada (x,y) e passagens (de x, de y, para x, para y), em px do mundo.
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  foreach par slice 1 in array array[
   ['(272,368),(272,720),','(112,14672),(112,16720),(272,368),(272,720),'],
   ['(16,13008,1968,13392),','(16,13008,1968,13392),(2032,14672,80,15440),(16,15440,1968,14672),(2032,13008,80,16720),(16,16720,1968,13008),(2032,16720,80,17104),(16,17104,1968,16720),(2032,17104,80,17488),(16,17488,1968,17104),']] loop
    if position(par[2] in src)>0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'inferno-e-praga: world_command mudou (%)',par[1]; end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
  -- Mapa normal ou PvP vale na chegada: a lista das chegadas de caçada (mapas-copias.sql).
  src:=pg_get_functiondef('rp_pixel_private.chegada_hunt(double precision,double precision)'::regprocedure);
  if position('(112,14672),(112,16720)' in src)=0 then
    if array_length(string_to_array(src,'(112,12624),'),1)<>2 then raise exception 'inferno-e-praga: chegada_hunt mudou'; end if;
    execute replace(src,'(112,12624),','(112,12624),(112,14672),(112,16720),');
  end if;
end $migration$;
