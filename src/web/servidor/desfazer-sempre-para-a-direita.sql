-- Volta de sempre-para-a-direita.sql: os andares 2 e 4 da dungeon, da Ruptura Ativa e das rupturas de quest voltam a andar da direita para a esquerda.
-- Rode junto com a versão antiga do jogo.
do $migration$
declare v jsonb; src text; virou boolean:=false;
begin
  -- 1. as casas dos monstros: [i, x, y] na dungeon; [i, monstro, x, y] nas rupturas
  select valor into v from rp_pixel_private.cat_config where chave='dungeons' for update;
  if exists(select from jsonb_array_elements(v->'lugares') e where (e->>0)::int=25 and (e->>1)::int=12) then
    virou:=true;
    update rp_pixel_private.cat_config set valor=jsonb_set(v,'{lugares}',(select jsonb_agg(case when (e->>0)::int/25 in(1,3) then jsonb_set(e,'{1}',to_jsonb(63-(e->>1)::int)) else e end order by o)
      from jsonb_array_elements(v->'lugares') with ordinality t(e,o))) where chave='dungeons';
  end if;
  select valor into v from rp_pixel_private.cat_config where chave='quests' for update;
  if exists(select from jsonb_array_elements(v->'mapas'->'101'->'monstros') e where (e->>0)::int=25 and (e->>2)::int=14) then
    update rp_pixel_private.cat_config set valor=jsonb_set(v,'{mapas}',(select jsonb_object_agg(m.k,jsonb_set(m.d,'{monstros}',(select jsonb_agg(case when (e->>0)::int/25 in(1,3) then jsonb_set(e,'{2}',to_jsonb(63-(e->>2)::int)) else e end order by o)
      from jsonb_array_elements(m.d->'monstros') with ordinality t(e,o)))) from jsonb_each(v->'mapas') m(k,d))) where chave='quests';
  end if;
  select valor into v from rp_pixel_private.cat_config where chave='rupturas' for update;
  if (v->'chegada'->1->>0)::int=3 then
    v:=jsonb_set(v,'{chegada}',(select jsonb_agg(case when o in(2,4) then jsonb_set(e,'{0}',to_jsonb(63-(e->>0)::int)) else e end order by o) from jsonb_array_elements(v->'chegada') with ordinality t(e,o)));
    v:=jsonb_set(v,'{hordas}',(select jsonb_agg(jsonb_set(h,'{bichos}',(select jsonb_agg(case when (e->>0)::int/25 in(1,3) then jsonb_set(e,'{2}',to_jsonb(63-(e->>2)::int)) else e end order by o)
      from jsonb_array_elements(h->'bichos') with ordinality t(e,o))) order by n) from jsonb_array_elements(v->'hordas') with ordinality w(h,n)));
    v:=jsonb_set(v,'{chefe,2}',to_jsonb(63-(v->'chefe'->>2)::int));
    update rp_pixel_private.cat_config set valor=v where chave='rupturas';
  end if;

  -- 2. as passagens entre os andares: (de x, de y, para x, para y, andar que precisa estar limpo)
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('(2032,112,1936,528,0),(2032,528,1936,112,null),(16,528,112,944,1),(16,944,112,528,null),(2032,944,1936,1360,2),(2032,1360,1936,944,null)' in src)=0 then
    if array_length(string_to_array(src,'(2032,112,112,528,0),(16,528,1936,112,null),(2032,528,112,944,1),(16,944,1936,528,null),(2032,944,112,1360,2),(16,1360,1936,944,null)'),1)<>2 then raise exception 'desfazer-sempre-para-a-direita: as passagens de world_command mudaram'; end if;
    execute replace(src,'(2032,112,112,528,0),(16,528,1936,112,null),(2032,528,112,944,1),(16,944,1936,528,null),(2032,944,112,1360,2),(16,1360,1936,944,null)','(2032,112,1936,528,0),(2032,528,1936,112,null),(16,528,112,944,1),(16,944,112,528,null),(2032,944,1936,1360,2),(2032,1360,1936,944,null)');
  end if;

  -- 3. o canto do baú
  src:=pg_get_functiondef('rp_pixel_private.dungeon_command(uuid,text,jsonb)'::regprocedure);
  if position('abs(a.x-348)>160' in src)=0 then
    if array_length(string_to_array(src,'abs(a.x-1700)>160'),1)<>2 then raise exception 'desfazer-sempre-para-a-direita: o baú de dungeon_command mudou'; end if;
    execute replace(src,'abs(a.x-1700)>160','abs(a.x-348)>160');
  end if;

  -- 4. quem já está lá dentro
  if virou then update rp_pixel_private.olimpo_spawns set hx=63-hx where i between 20000 and 21199 and (i%100)/25 in(1,3); end if;
end $migration$;
