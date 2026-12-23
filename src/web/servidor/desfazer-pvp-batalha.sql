-- Volta de pvp-batalha.sql: devolve a zona protegida em volta das chegadas, os 5 s de imunidade em toda chegada e o caminho para casa sem
-- conferir batalha. Só depois de voltar o jogo para a versão anterior. Não mexe em contas, personagens nem itens.
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('imune_ganho' in src)>0 then
    antes:=src;src:=replace(src,$b$      -- Chegou a outra hunt com o PvP ligado: 5 s imune, e a próxima só 1 min 30 s depois. Trecho, andar e dungeon não dão.
      (imune_ate,imune_ganho)=(select case when ganhou then t+interval '5 seconds' else a.imune_ate end,case when ganhou then t else a.imune_ganho end
        from (select floor(yy/2048)<>floor(a.y/2048) and yy>=2048 and yy<43008 and a.updated_at>t-interval '15 seconds' and rp_pixel_private.ganha_imune(a,t)) as q(ganhou))$b$,$a$      -- Chegou a uma hunt por portal ou estrada (salto aceito): 5 s sem PvP. Acaba antes se atacar.
      imune_ate=case when (dist>allowed_dist or floor(yy/2048)<>floor(a.y/2048)) and (xx<>a.x or yy<>a.y)
        and yy>=2048 and a.updated_at>t-interval '15 seconds' then t+interval '5 seconds' else imune_ate end$a$);
    if src=antes then raise exception 'desfazer-pvp-batalha: trecho da chegada mudou'; end if;
    antes:=src;src:=replace(src,$b$     -- Batalha: quem bateu em outro jogador ou apanhou dele espera 20 s para ir para casa (aqui com 2 s de folga). Morrer libera.
     if yy<2048 and a.y>=2048 and a.hp>0 and greatest(a.last_hit,a.last_hurt)>t-interval '18 seconds' and not exists(select from rp_pixel_private.combate cb
       where cb.user_id=me and (cb.estado->'morte'->>'em')::numeric>extract(epoch from t)-60) then xx:=a.x; yy:=a.y; end if;
$b$,'');
    if src=antes then raise exception 'desfazer-pvp-batalha: trecho do salto mudou'; end if;
    antes:=src;src:=replace(src,$b$    'imune',case when a.imune_ate>t then jsonb_build_array(round(extract(epoch from a.imune_ganho)*1000),round(extract(epoch from a.imune_ate-t)*1000)) end,
$b$,'');
    if src=antes then raise exception 'desfazer-pvp-batalha: trecho da resposta mudou'; end if;
    execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.dungeon_command(uuid,text,jsonb)'::regprocedure);
  if position('imune_ganho' in src)>0 then
    src:=replace(src,$b$y=(21+d.vaga)*2048+112,moving=false,updated_at=t,imune_ate=null where user_id=me;$b$,$a$y=(21+d.vaga)*2048+112,moving=false,updated_at=t,imune_ate=t+interval '5 seconds' where user_id=me;$a$);
    antes:=src;src:=replace(src,$b$moving=false,updated_at=t,
      -- Subiu para a hunt com o PvP ligado: imune, se já passou 1 min 30 s da última. Voltar para casa não precisa.
      (imune_ate,imune_ganho)=(select case when ganhou then t+interval '5 seconds' end,case when ganhou then t else a.imune_ganho end from (select d.saida_y>=2048 and rp_pixel_private.ganha_imune(a,t)) as q(ganhou))
      where user_id=me returning * into a;$b$,$a$moving=false,updated_at=t,imune_ate=t+interval '5 seconds' where user_id=me returning * into a;$a$);
    if src=antes then raise exception 'desfazer-pvp-batalha: trecho da saída da dungeon mudou'; end if;
    execute src;
  end if;
  if to_regclass('rp_pixel_private.copia_batalha') is not null then
    select def into src from rp_pixel_private.copia_batalha where nome='olimpo_safe';
    if src is not null then execute src; end if;
  end if;
end $migration$;
drop function if exists rp_pixel_private.ganha_imune(rp_pixel_private.players,timestamptz);
drop table if exists rp_pixel_private.copia_batalha;
alter table rp_pixel_private.players drop column if exists imune_ganho;
