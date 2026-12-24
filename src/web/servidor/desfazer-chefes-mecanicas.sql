-- Desfaz chefes-mecanicas.sql: as salas voltam a ser só chefe contra jogadores. As colunas novas ficam (o código antigo não lê).
-- Para voltar também o encantamento (desfazer-encantos.sql), rodar este antes: os dois mexem em jogo_command.
-- O jogo novo funciona sem a migração: sem `mec` na resposta, ele não mostra mecânica nenhuma.
do $desfazer$
declare src text; ini int; fim int; par text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.boss_room_command(text,jsonb)'::regprocedure);
  if position('chefe_mec(' in src)>0 then
    foreach par slice 1 in array array[
     ['(room_key,boss,party_id,health,maxhp) values(k,b,g,mx,mx)','(room_key,boss,party_id,health) values(k,b,g,mx)'],
     [$t$(player,hero,run,lease,versao) values(me,ch,r.run,tab,case when payload->>'v'='2' then 2 else 1 end)$t$,'(player,hero,run,lease) values(me,ch,r.run,tab)'],
     ['seen=t,versao=excluded.versao,','seen=t,'],
     ['r:=rp_pixel_private.chefe_mec(r,me,payload,power,t);','r.health:=greatest(0,r.health-power);'],
     ['pose=r.pose,mec=r.mec,seen=t','pose=r.pose,seen=t'],
     [$t$'mec',r.mec,$t$,'']
    ] loop
      if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'desfazer-chefes-mecanicas: boss_room_command mudou (%)',left(par[1],60); end if;
      src:=replace(src,par[1],par[2]);
    end loop;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('''sala:''' in src)>0 then
    ini:=position($t$      if jsonb_typeof(payload->'pecas')='array' then$t$ in src);fim:=position($t$    golpe:=least(5000,dano);$t$ in src);
    if ini=0 or fim<ini then raise exception 'desfazer-chefes-mecanicas: jogo_command mudou'; end if;
    src:=left(src,ini-1)||$t$    end if;
$t$||substr(src,fim);
    src:=replace(src,$t$-'golpe'-'pecas')||jsonb_build_object('damage',golpe,'pecas',(select coalesce(jsonb_agg(jsonb_build_array(z.key::int,z.value)),'[]') from jsonb_each(unidade) z)));$t$,$t$-'golpe')||jsonb_build_object('damage',golpe));$t$);
    if position('''sala:''' in src)>0 then raise exception 'desfazer-chefes-mecanicas: jogo_command mudou'; end if;
    execute src;
  end if;
  drop function if exists rp_pixel_private.chefe_mec(rp_pixel_private.boss_rooms,uuid,jsonb,int,timestamptz);
  drop function if exists rp_pixel_private.chefe_regras();
end $desfazer$;
