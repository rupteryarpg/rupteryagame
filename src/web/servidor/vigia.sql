-- Vigia da vida (24/12/2026): anota quem vence sem perder vida.
-- A vida contra monstro ainda é contada no jogo de cada um (ARCHITECTURE.md, "Regra principal"). Enquanto a luta não passa para um servidor
-- em tempo real, o servidor não sabe se um golpe de monstro acertou. O que ele já recebe é a vida do herói a cada pedido. Aqui essa vida vira
-- uma conta por caçada: quantos abates, quanta vida foi perdida (1 = uma barra inteira) e o ponto mais baixo. Vencer dezenas de monstros sem
-- perder quase nada é o sinal de que alguém mexeu na vida.
-- Só anota. Não bloqueia, não tira prêmio e não muda nenhuma função do jogo: são gatilhos, então combina em qualquer ordem com as outras migrações.
-- A soma da caçada fica em combate.estado->'vigia', na mesma gravação que o pedido já faz. A tabela recebe uma linha quando a caçada fecha
-- (fechar_caca: a cada 10 min, ao sair e ao trocar de herói) ou quando um chefe de sala cai para um jogador sozinho.
-- Limite: pega quem deixa a vida cheia. Quem fizer a vida subir e descer de mentira passa; isso só o servidor em tempo real resolve.
-- Rodar de novo não muda nada. Volta: desfazer-vigia.sql.
begin;
create table if not exists rp_pixel_private.vigia(
  id bigint generated always as identity primary key,quando timestamptz not null default clock_timestamp(),
  user_id uuid not null references auth.users(id) on delete cascade,heroi text not null,nivel int,area int,chefe text,
  em_party boolean not null,abates int not null,perda numeric not null,menor int not null);
create index if not exists vigia_quando on rp_pixel_private.vigia(quando);
alter table rp_pixel_private.vigia enable row level security;
revoke all on rp_pixel_private.vigia from public,anon,authenticated,service_role;

create or replace function rp_pixel_private.vigia_caca() returns trigger
language plpgsql security definer set search_path to '' as $$
declare v jsonb:=coalesce(old.estado->'vigia','{"a":0,"p":0,"m":100}'); cheia numeric:=(new.ficha->>'hp')::numeric; antes numeric; agora numeric; n int;
begin
  if new.heroi<>old.heroi then new.estado:=new.estado-'vigia'; return new; end if;
  antes:=(old.estado->>'vida')::numeric; agora:=(new.estado->>'vida')::numeric;
  if antes>agora and cheia>0 then
    v:=v||jsonb_build_object('p',round((v->>'p')::numeric+(antes-agora)/cheia,3),'m',least((v->>'m')::int,ceil(100*agora/cheia)::int));
  end if;
  if new.estado ? 'ganho' then
    n:=(new.estado->'ganho'->>'abates')::int-case when old.estado ? 'ganho' then (old.estado->'ganho'->>'abates')::int else 0 end;
    if n>0 then v:=v||jsonb_build_object('a',(v->>'a')::int+n); end if;
  elsif old.estado ? 'ganho' then
    if (v->>'a')::int>=10 then
      insert into rp_pixel_private.vigia(user_id,heroi,nivel,area,em_party,abates,perda,menor)
        select new.user_id,new.heroi,(w.data->'characters'->new.heroi->>'level')::int,(select floor(p.y/2048)::int from rp_pixel_private.players p where p.user_id=new.user_id),
          exists(select from rp_pixel_private.party_members m where m.user_id=new.user_id),(v->>'a')::int,(v->>'p')::numeric,(v->>'m')::int
        from rp_pixel_private.world_accounts w where w.user_id=new.user_id;
    end if;
    v:='{"a":0,"p":0,"m":100}';
  end if;
  new.estado:=new.estado||jsonb_build_object('vigia',v);
  return new;
end $$;
drop trigger if exists vigia_caca on rp_pixel_private.combate;
create trigger vigia_caca before update on rp_pixel_private.combate for each row execute function rp_pixel_private.vigia_caca();

-- Sala de chefe: o ponto mais baixo da vida na luta e a soma do que caiu. Só entra quem venceu sozinho: em grupo, é normal um não apanhar.
alter table rp_pixel_private.boss_members add column if not exists menor int not null default 100;
alter table rp_pixel_private.boss_members add column if not exists caiu int not null default 0;
create or replace function rp_pixel_private.vigia_sala() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.run<>old.run or new.seq=0 then new.menor:=100;new.caiu:=0;
  elsif new.life<old.life then new.menor:=least(old.menor,new.life);new.caiu:=old.caiu+old.life-new.life; end if;
  return new;
end $$;
drop trigger if exists vigia_sala on rp_pixel_private.boss_members;
create trigger vigia_sala before update on rp_pixel_private.boss_members for each row execute function rp_pixel_private.vigia_sala();

create or replace function rp_pixel_private.vigia_vitoria() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if tg_op='UPDATE' and new.run=old.run then return null; end if;
  insert into rp_pixel_private.vigia(user_id,heroi,nivel,chefe,em_party,abates,perda,menor)
    select new.player,new.hero,(w.data->'characters'->new.hero->>'level')::int,new.boss,false,1,b.caiu/100.0,b.menor
    from rp_pixel_private.boss_members b join rp_pixel_private.world_accounts w on w.user_id=b.player
    where b.player=new.player and b.run=new.run and not exists(select from rp_pixel_private.boss_members o where o.run=new.run and o.player<>new.player);
  return null;
end $$;
drop trigger if exists vigia_vitoria on rp_pixel_private.boss_wins;
create trigger vigia_vitoria after insert or update of run on rp_pixel_private.boss_wins for each row execute function rp_pixel_private.vigia_vitoria();

-- Quem olhar primeiro: menos vida perdida por abate. `suspeito` pede caçada sem party, no nível da área e com 40 abates ou mais.
-- O corte de 1% da barra por abate é provisório: acertar com os números dos primeiros dias de teste.
create or replace function rp_pixel_private.vigia_resumo(dias int default 7)
returns table(nick text,heroi text,nivel int,onde text,abates bigint,barras_perdidas numeric,perda_por_abate numeric,menor_vida int,suspeito boolean)
language sql stable security definer set search_path to '' as $$
  select w.data->'characters'->v.heroi->>'nick',v.heroi,max(v.nivel),coalesce(v.chefe,ar.chave),sum(v.abates),round(sum(v.perda),2),round(100*sum(v.perda)/sum(v.abates),2),min(v.menor),
    case when v.chefe is not null then sum(v.perda)=0 else sum(v.abates)>=40 and not bool_or(v.em_party) and max(v.nivel)<=max(ar.nivel)+20 and sum(v.perda)/sum(v.abates)<.01 end
  from rp_pixel_private.vigia v join rp_pixel_private.world_accounts w on w.user_id=v.user_id left join rp_pixel_private.cat_areas ar on ar.id=v.area
  where v.quando>now()-make_interval(days=>dias) group by v.user_id,w.data,v.heroi,v.chefe,ar.chave order by 9 desc nulls last,7
$$;
revoke all on function rp_pixel_private.vigia_caca(),rp_pixel_private.vigia_sala(),rp_pixel_private.vigia_vitoria(),rp_pixel_private.vigia_resumo(int) from public,anon,authenticated,service_role;
commit;
