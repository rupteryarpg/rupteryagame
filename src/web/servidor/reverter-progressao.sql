-- Rupterya · Reversão de infraestrutura · Executar com o jogo em manutenção.
-- Não altera fichas salvas. Interrompe a transação se a função ou os spawns divergirem.
begin;
set local lock_timeout='5s';
select pg_advisory_xact_lock(89263452);
do $ajuste$
declare
  ddl text := pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  total integer;
begin
  if exists(select from rp_pixel_private.players where level>1000)
    or exists(select from rp_pixel_private.world_accounts a,
      lateral jsonb_each(a.data->'characters') as c(id,ficha) where (ficha->>'level')::integer>1000) then
    raise exception 'Há heróis acima de 1000. Mantenha a versão sem limite.';
  end if;
  if md5(ddl) <> 'ea8d93efdd858b81cc85fd00c0849304' then
    raise exception 'Versão de world_command inesperada';
  end if;
  ddl := replace(ddl,$a$return jsonb_build_object('mobs',mobs,'shares',shares,'agora',floor(extract(epoch from t)*1000)::bigint,'self',$a$,$b$return jsonb_build_object('mobs',mobs,'shares',shares,'self',$b$);
  ddl := replace(ddl,$a$return jsonb_build_object('state',stored,'ausencia',
     case when account.active=c and account.sid is not null and account.seq>0 and account.saved_at is not null
       then greatest(0,floor(extract(epoch from (t-account.saved_at))*1000)::bigint)
       else 0 end);$a$,$b$return jsonb_build_object('state',stored);$b$);
  ddl := replace(ddl,$a$data=stored,seq=0,last_batch=0,saved_at=t;$a$,$b$data=stored,seq=0,last_batch=0;$b$);
  ddl := replace(ddl,$a$lv:=greatest(1,coalesce((payload->>'level')::int,1));$a$,$b$lv:=greatest(1,least(1000,coalesce((payload->>'level')::int,1)));$b$);
  ddl := replace(ddl,$a$< 1$a$,$b$not between 1 and 1000$b$);
  if md5(ddl) <> 'ebdc5804618b45920183db5e88d588b4' then
    raise exception 'Falha ao preparar world_command';
  end if;
  execute ddl;
  alter table rp_pixel_private.players drop constraint players_level_check,
    add constraint players_level_check check (level between 1 and 1000);
  with ajuste(kind,antigo,novo) as (
    values
      ('blood',175,120),
      ('fly',176,135),
      ('hammer',195,148),
      ('kob',136,95),
      ('lance',155,108),
      ('liz',117,75),
      ('pal',175,132),
      ('tiny',155,100),
      ('w_centaur',1311,791),
      ('w_cerberus',2826,1720),
      ('w_cyclops',1514,1027),
      ('w_demon',7979,5236),
      ('w_dragon',6338,4155),
      ('w_drake',1958,1332),
      ('w_eye',830,556),
      ('w_gargoyle',951,640),
      ('w_goblin',136,73),
      ('w_golem',1065,640),
      ('w_gorgon1',1514,1027),
      ('w_gorgon2',1514,1027),
      ('w_gorgon3',1696,1027),
      ('w_gryphon',1040,645),
      ('w_harpy',312,197),
      ('w_imp',2523,1720),
      ('w_medusa',4881,3194),
      ('w_mimic',716,477),
      ('w_minotaur',3609,2353),
      ('w_orc',175,101),
      ('w_rider',1801,1154),
      ('w_satyr',993,669),
      ('w_satyr1',993,669),
      ('w_satyr2',993,669),
      ('w_satyr3',894,669),
      ('w_skeleton',421,273),
      ('w_skull',432,314),
      ('w_watcher',518,381),
      ('w_witch',215,146),
      ('w_wolf',263,163),
      ('w_wolf_black',294,163),
      ('w_wolf_red',294,163),
      ('w_wolf_white',263,163)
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
