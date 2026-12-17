-- Rupterya · Progressão contínua · Executar com o jogo em manutenção.
-- Não altera fichas salvas. Interrompe a transação se a função ou os spawns divergirem.
begin;
set local lock_timeout='5s';
select pg_advisory_xact_lock(89263452);
do $ajuste$
declare
  ddl text := pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  total integer;
begin
  if md5(ddl) <> 'ebdc5804618b45920183db5e88d588b4' then
    raise exception 'Versão de world_command inesperada';
  end if;
  ddl := replace(ddl,$a$not between 1 and 1000$a$,$b$< 1$b$);
  ddl := replace(ddl,$a$lv:=greatest(1,least(1000,coalesce((payload->>'level')::int,1)));$a$,$b$lv:=greatest(1,coalesce((payload->>'level')::int,1));$b$);
  ddl := replace(ddl,$a$data=stored,seq=0,last_batch=0;$a$,$b$data=stored,seq=0,last_batch=0,saved_at=t;$b$);
  ddl := replace(ddl,$a$return jsonb_build_object('state',stored);$a$,$b$return jsonb_build_object('state',stored,'ausencia',
     case when account.active=c and account.sid is not null and account.seq>0 and account.saved_at is not null
       then greatest(0,floor(extract(epoch from (t-account.saved_at))*1000)::bigint)
       else 0 end);$b$);
  ddl := replace(ddl,$a$return jsonb_build_object('mobs',mobs,'shares',shares,'self',$a$,$b$return jsonb_build_object('mobs',mobs,'shares',shares,'agora',floor(extract(epoch from t)*1000)::bigint,'self',$b$);
  if md5(ddl) <> 'ea8d93efdd858b81cc85fd00c0849304' then
    raise exception 'Falha ao preparar world_command';
  end if;
  execute ddl;
  alter table rp_pixel_private.players drop constraint players_level_check,
    add constraint players_level_check check (level >= 1);
  with ajuste(kind,antigo,novo) as (
    values
      ('blood',120,175),
      ('fly',135,176),
      ('hammer',148,195),
      ('kob',95,136),
      ('lance',108,155),
      ('liz',75,117),
      ('pal',132,175),
      ('tiny',100,155),
      ('w_centaur',791,1311),
      ('w_cerberus',1720,2826),
      ('w_cyclops',1027,1514),
      ('w_demon',5236,7979),
      ('w_dragon',4155,6338),
      ('w_drake',1332,1958),
      ('w_eye',556,830),
      ('w_gargoyle',640,951),
      ('w_goblin',73,136),
      ('w_golem',640,1065),
      ('w_gorgon1',1027,1514),
      ('w_gorgon2',1027,1514),
      ('w_gorgon3',1027,1696),
      ('w_gryphon',645,1040),
      ('w_harpy',197,312),
      ('w_imp',1720,2523),
      ('w_medusa',3194,4881),
      ('w_mimic',477,716),
      ('w_minotaur',2353,3609),
      ('w_orc',101,175),
      ('w_rider',1154,1801),
      ('w_satyr',669,993),
      ('w_satyr1',669,993),
      ('w_satyr2',669,993),
      ('w_satyr3',669,894),
      ('w_skeleton',273,421),
      ('w_skull',314,432),
      ('w_watcher',381,518),
      ('w_witch',146,215),
      ('w_wolf',163,263),
      ('w_wolf_black',163,294),
      ('w_wolf_red',163,294),
      ('w_wolf_white',163,263)
  )
  update rp_pixel_private.olimpo_spawns m
    set maxhp=a.novo,
        hp=case when m.hp is null then null
                else least(a.novo,greatest(1,round(m.hp*a.novo::numeric/a.antigo)::int)) end
    from ajuste a where m.kind=a.kind and m.maxhp=a.antigo;
  get diagnostics total = row_count;
  if total<>234 or (select count(*) from rp_pixel_private.olimpo_spawns)<>234 then
    raise exception 'Lista de criaturas incompatível';
  end if;
end
$ajuste$;
commit;
