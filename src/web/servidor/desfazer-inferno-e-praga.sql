-- Volta de inferno-e-praga.sql: os andares 7 e 8 ficam vazios, os 13 monstros e a Rainha saem do catálogo e as funções voltam ao que eram.
-- Não apaga nada de conta: vitórias e troféus da Rainha ficam guardados. Quem estiver num dos dois andares volta para a praça. Rodar de novo não muda nada.
-- Use junto com a volta do jogo na Vercel: o jogo novo com este servidor mostraria os dois mapas sem monstros.
do $migration$
declare src text; par text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.chefe_regras()'::regprocedure);
  foreach par slice 1 in array array[
   ['{"versao":3,"ligado":true',
    '{"versao":2,"ligado":true'],
   [$a$"cura":5,"dor":65},
 "w_rainha":{"k":"coroa","seg":6.5,"por":2,"longe":11,"alcance":46,"dor":[75,30]}}$a$,
    '"cura":5,"dor":65}}']] loop
    if position(par[1] in src)=0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'desfazer-inferno-e-praga: chefe_regras mudou (%)',left(par[1],50); end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;

  src:=pg_get_functiondef('rp_pixel_private.chefe_mec(rp_pixel_private.boss_rooms,uuid,jsonb,integer,timestamp with time zone)'::regprocedure);
  foreach par slice 1 in array array[
   [$a$    elsif k='coroa' then
      -- Uma coroa a cada `por` jogadores, até 3, e um caldeirão por coroa, a `longe` casas de quem a recebeu, para o lado do meio da sala.
      s:=floor(random()*5)::int;
      select jsonb_agg(jsonb_build_object('i',n*10+z.ord,'x',greatest(592,least(1488,floor(z.px/32)*32+16+(case when z.px>=cx then -1 else 1 end)*(b->>'longe')::int*32)),
        'y',(22+(z.ord*2+s)%5)*32+16,'c',false) order by z.ord),jsonb_agg(z.id order by z.ord) into o,col
        from (select w.value->'id' id,(w.value->>'x')::numeric px,row_number() over(order by random()) ord from jsonb_array_elements(gente) w) z
        where z.ord<=least(3,ceil(vivos/(b->>'por')::numeric));
      q:=q||jsonb_build_object('marca',col);
    elsif k='meteoro' then
      o:=jsonb_build_array($a$,
    $a$    elsif k='meteoro' then
      o:=jsonb_build_array($a$],
   [$a$  elsif k='coroa' then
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
    e:=o->0;novo:=o;$a$,
    $a$  elsif k='meteoro' then
    e:=o->0;novo:=o;$a$],
   [$a$-'b'-'alvo'-'pausa'-'u'-'marca')$a$,
    $a$-'b'-'alvo'-'pausa'-'u')$a$]] loop
    if position(par[1] in src)=0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'desfazer-inferno-e-praga: chefe_mec mudou (%)',left(par[1],50); end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;

  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  foreach par slice 1 in array array[
   ['(112,14672),(112,16720),(272,368),(272,720),',
    '(272,368),(272,720),'],
   ['(16,13008,1968,13392),(2032,14672,80,15440),(16,15440,1968,14672),(2032,13008,80,16720),(16,16720,1968,13008),(2032,16720,80,17104),(16,17104,1968,16720),(2032,17104,80,17488),(16,17488,1968,17104),',
    '(16,13008,1968,13392),']] loop
    if position(par[1] in src)=0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'desfazer-inferno-e-praga: world_command mudou (%)',left(par[1],50); end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;

  src:=pg_get_functiondef('rp_pixel_private.chegada_hunt(double precision,double precision)'::regprocedure);
  execute replace(src,'(112,12624),(112,14672),(112,16720),','(112,12624),');
  update rp_pixel_private.players set x=1040,y=784 where floor(y/2048) in(7,8);
  delete from rp_pixel_private.olimpo_spawns where hy/64 in(7,8);
  update rp_pixel_private.cat_areas set chave='vago'||id,nivel=1,caca=false,xp=1,ouro=1 where id in(7,8);
  delete from rp_pixel_private.cat_espolio where criatura in('pg_mosca','pg_inchado','pg_varejeira','pg_putrido','inf_cabeca','inf_retorcido','inf_vela','inf_azul','inf_cranio_azul','inf_arvore','inf_mina','inf_krampus','inf_caldeirao','w_rainha');
  delete from rp_pixel_private.cat_criaturas where id in('pg_mosca','pg_inchado','pg_varejeira','pg_putrido','inf_cabeca','inf_retorcido','inf_vela','inf_azul','inf_cranio_azul','inf_arvore','inf_mina','inf_krampus','inf_caldeirao','w_rainha');
  update rp_pixel_private.cat_criaturas set resist='{"dark":40,"holy":-35,"fire":30,"ice":-15}' where id='inf_anciao';
  update rp_pixel_private.cat_criaturas set resist='{"dark":40,"holy":-30,"fire":20,"pierce":-10}' where id='inf_olho';
  update rp_pixel_private.cat_config set valor=valor#-'{areas,plague}'#-'{areas,hades2}' where chave='joias';
  update rp_pixel_private.cat_config set valor=jsonb_set(jsonb_set(valor,'{pets,cerbero,quedas}','[["hades",30000],["estige",40000]]'),'{pets,dragao,quedas}','[["w_dragon",250],["hades",150000]]') where chave='pets';
  update rp_pixel_private.cat_config set valor=valor#-'{forca,ajuste,w_rainha}' where chave='salas';
  update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{chefes}',(valor->'chefes')-'w_rainha') where chave='casa';
end $migration$;
