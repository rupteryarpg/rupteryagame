-- Volta de dungeon.sql. Quem estiver numa dungeon volta para casa; as entradas somem. Contas, itens e ouro ganhos lá ficam.
-- Só depois de voltar o jogo para a versão anterior. Para apenas fechar as entradas, use a linha do cabeçalho de dungeon.sql.
do $migration$
declare src text;
begin
  update rp_pixel_private.players set x=1040,y=784,moving=false where y>=43008;
  delete from rp_pixel_private.olimpo_spawns where i between 20000 and 21199;
  delete from rp_pixel_private.cat_areas where id between 21 and 32;
  delete from rp_pixel_private.cat_config where chave='dungeons';
  delete from rp_pixel_private.cat_espolio where criatura like 'w\_%\_cripta';
  delete from rp_pixel_private.cat_criaturas where id like 'w\_%\_cripta';
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  src:=replace(src,'yy<67584','yy<43008');
  src:=regexp_replace(src,' or\n\s*-- Dungeon: passagem entre os andares.*?s\.wakes<=t\)\)\)\)\)','');
  execute src;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  src:=replace(replace(replace(src,'''respawn'',''dungeon'') then perform','''respawn'') then perform'),'secs=>case when s.i between 20000 and 21199 then 86400 else 30 end','secs=>30'),'||rp_pixel_private.dungeon_estado(me,ch,area,t);',';');
  src:=regexp_replace(src,'  if op=''dungeon'' then.*?return res;\n  end if;\n\n','');
  execute src;
  select pg_get_functiondef(p.oid) into strict src from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname='premiar';
  src:=replace(replace(replace(src,' and modo<>''sala'' and area<21;',' and modo<>''sala'';'),'case when bonus or modo=''caca'' and area>=21 then 1.5 else 1 end; -- dungeon (andares 21 em diante): saque melhor','case when bonus then 1.5 else 1 end;'),
    'random()*case when modo=''caca'' and area>=21 then .5 else 1 end;','random();');
  execute src;
end $migration$;
alter table rp_pixel_private.players drop constraint players_y_check;
alter table rp_pixel_private.players add constraint players_y_check check((y>=0 and (y<3360 or y>=4480 and y<6016 or y>=7040 and y<8576 or y>=9600 and y<11136)) or (y>=0 and y<43008 and mod(floor(y)::int,2048)<1536));
drop function if exists rp_pixel_private.dungeon_command(uuid,text,jsonb),rp_pixel_private.dungeon_estado(uuid,text,int,timestamptz),rp_pixel_private.dungeon_povoar(int,int,timestamptz),
  rp_pixel_private.dungeon_entrada(int,timestamptz),rp_pixel_private.dungeon_bau(jsonb,text,jsonb,int,int);
create or replace function rp_pixel_private.elite_grade(spawn_id int, gen int)
returns integer language sql stable strict set search_path='' as $$
  select case when exists(select 1 from rp_pixel_private.olimpo_spawns v join rp_pixel_private.cat_criaturas c on c.id=v.kind where v.i=spawn_id and c.nivel<10) then 0
    when n<20 then 4 when n<100 then 3 when n<300 then 2 when n<800 then 1 else 0 end
  from (select (pg_catalog.hashtextextended(spawn_id::text||'/'||gen::text,74297)&2147483647)%10000 n) s
$$;
drop table if exists rp_pixel_private.dungeon_visitas,rp_pixel_private.dungeons;
