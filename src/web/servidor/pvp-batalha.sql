-- Chegada e batalha no PvP (pedido do dono, 23/12/2026).
--  1. Zona protegida só em casa. Saem as áreas de 2 SQMs em volta das chegadas antigas (olimpo_safe): nos mapas de lado elas tinham ficado
--     no meio do trecho.
--  2. Imune por 5 s só para quem chega a uma hunt com o PvP ligado: vindo de casa, de outra hunt ou subindo de uma dungeon. Entrar na dungeon,
--     trocar de andar e passar de trecho não dão. Acaba no primeiro golpe em monstro, Eco ou jogador (morte-e-portal.sql). Depois de ganhar,
--     a próxima só em 1 min 30 s (players.imune_ganho), mesmo que tenha durado menos de 5 s.
--  3. Batalha: quem bate ou apanha fica 20 s sem poder ir para casa. Contra monstro quem segura é o jogo (p.batalhaEm); entre jogadores o
--     servidor também recusa a volta (last_hit e last_hurt). Quem morre volta sem esperar.
--  A resposta leva self.imune = [instante em que ganhou, quanto falta em ms], e o jogo só mostra o que veio daqui.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-pvp-batalha.sql.

alter table rp_pixel_private.players add column if not exists imune_ganho timestamptz;

-- Cópia da zona protegida de antes, para desfazer-pvp-batalha.sql (só na primeira vez).
create table if not exists rp_pixel_private.copia_batalha(nome text primary key, def text not null, quando timestamptz not null default clock_timestamp());
alter table rp_pixel_private.copia_batalha enable row level security;
revoke all on rp_pixel_private.copia_batalha from public,anon,authenticated;
insert into rp_pixel_private.copia_batalha(nome,def)
select 'olimpo_safe',pg_get_functiondef('rp_pixel_private.olimpo_safe(double precision,double precision)'::regprocedure)
on conflict(nome) do nothing;

create or replace function rp_pixel_private.olimpo_safe(px double precision,py double precision) returns boolean
language sql immutable strict set search_path to '' as $$ select py<2048 $$;

-- Chegar a uma hunt com PvP dá imunidade? Só com o PvP ligado e 1 min 30 s depois da última.
create or replace function rp_pixel_private.ganha_imune(a rp_pixel_private.players,t timestamptz) returns boolean
language sql stable set search_path to '' as $$ select a.hunt_pvp and a.team<>'none' and a.level>=50 and coalesce(a.imune_ganho<t-interval '90 seconds',true) $$;
revoke all on function rp_pixel_private.ganha_imune(rp_pixel_private.players,timestamptz) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('imune_ganho' in src)=0 then
    antes:=src;src:=replace(src,$a$      -- Chegou a uma hunt por portal ou estrada (salto aceito): 5 s sem PvP. Acaba antes se atacar.
      imune_ate=case when (dist>allowed_dist or floor(yy/2048)<>floor(a.y/2048)) and (xx<>a.x or yy<>a.y)
        and yy>=2048 and a.updated_at>t-interval '15 seconds' then t+interval '5 seconds' else imune_ate end$a$,$b$      -- Chegou a outra hunt com o PvP ligado: 5 s imune, e a próxima só 1 min 30 s depois. Trecho, andar e dungeon não dão.
      (imune_ate,imune_ganho)=(select case when ganhou then t+interval '5 seconds' else a.imune_ate end,case when ganhou then t else a.imune_ganho end
        from (select floor(yy/2048)<>floor(a.y/2048) and yy>=2048 and yy<43008 and a.updated_at>t-interval '15 seconds' and rp_pixel_private.ganha_imune(a,t)) as q(ganhou))$b$);
    if src=antes then raise exception 'pvp-batalha: trecho da chegada mudou'; end if;

    antes:=src;src:=replace(src,$a$     ) then xx:=a.x; yy:=a.y; end if;
$a$,$b$     ) then xx:=a.x; yy:=a.y; end if;
     -- Batalha: quem bateu em outro jogador ou apanhou dele espera 20 s para ir para casa (aqui com 2 s de folga). Morrer libera.
     if yy<2048 and a.y>=2048 and a.hp>0 and greatest(a.last_hit,a.last_hurt)>t-interval '18 seconds' and not exists(select from rp_pixel_private.combate cb
       where cb.user_id=me and (cb.estado->'morte'->>'em')::numeric>extract(epoch from t)-60) then xx:=a.x; yy:=a.y; end if;
$b$);
    if src=antes then raise exception 'pvp-batalha: trecho do salto mudou'; end if;

    antes:=src;src:=replace(src,$a$    'hp',a.hp,'kills',a.kills,'deaths',a.deaths,$a$,$b$    'imune',case when a.imune_ate>t then jsonb_build_array(round(extract(epoch from a.imune_ganho)*1000),round(extract(epoch from a.imune_ate-t)*1000)) end,
    'hp',a.hp,'kills',a.kills,'deaths',a.deaths,$b$);
    if src=antes then raise exception 'pvp-batalha: trecho da resposta mudou'; end if;
    execute src;
  end if;

  src:=pg_get_functiondef('rp_pixel_private.dungeon_command(uuid,text,jsonb)'::regprocedure);
  if position('imune_ganho' in src)=0 then
    antes:=src;src:=replace(src,$a$y=(21+d.vaga)*2048+112,moving=false,updated_at=t,imune_ate=t+interval '5 seconds' where user_id=me;$a$,
      $b$y=(21+d.vaga)*2048+112,moving=false,updated_at=t,imune_ate=null where user_id=me;$b$);
    if src=antes then raise exception 'pvp-batalha: trecho da entrada da dungeon mudou'; end if;
    antes:=src;src:=replace(src,$a$moving=false,updated_at=t,imune_ate=t+interval '5 seconds' where user_id=me returning * into a;$a$,
      $b$moving=false,updated_at=t,
      -- Subiu para a hunt com o PvP ligado: imune, se já passou 1 min 30 s da última. Voltar para casa não precisa.
      (imune_ate,imune_ganho)=(select case when ganhou then t+interval '5 seconds' end,case when ganhou then t else a.imune_ganho end from (select d.saida_y>=2048 and rp_pixel_private.ganha_imune(a,t)) as q(ganhou))
      where user_id=me returning * into a;$b$);
    if src=antes then raise exception 'pvp-batalha: trecho da saída da dungeon mudou'; end if;
    execute src;
  end if;
end $migration$;
