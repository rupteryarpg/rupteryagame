-- Jogando em party:
-- 1. O golpe de cada jogador leva o monstro que ele atacou (gesture.alvo, índice do spawn) e, no Anão, a direção (dx, dy).
--    Quem vê o aliado vira o personagem para o monstro e desenha o efeito nele, não no vento.
-- 2. Monstros de teste do menu Dev aparecem para quem está na mesma party: o status leva a lista de cada um (dev, até 20) e os
--    golpes dados nos monstros de teste dos outros (golpes, até 30); valem por 4 s e só a party recebe. Sem XP, ouro nem itens.
-- Não altera contas, personagens nem itens de ninguém. Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
alter table rp_pixel_private.party_members add column if not exists dev jsonb, add column if not exists dev_em timestamptz,
  add column if not exists golpes jsonb, add column if not exists golpes_em timestamptz;
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
 if position('gesture''->>''alvo''' in src)=0 then
  antes:=src;
  src:=replace(src,$a$gesture_input:=jsonb_build_object('k',payload->'gesture'->>'k','id',left(payload->'gesture'->>'id',50));$a$,
   $b$gesture_input:=jsonb_build_object('k',payload->'gesture'->>'k','id',left(payload->'gesture'->>'id',50))
       ||case when (payload->'gesture'->>'alvo') ~ '^[0-9]{1,6}$' then jsonb_build_object('alvo',(payload->'gesture'->>'alvo')::int) else '{}' end
       ||case when (payload->'gesture'->>'dx') ~ '^-?[01]$' and (payload->'gesture'->>'dy') ~ '^-?[01]$'
         then jsonb_build_object('dx',(payload->'gesture'->>'dx')::int,'dy',(payload->'gesture'->>'dy')::int) else '{}' end;$b$);
  if src=antes then raise exception 'party: gesto de world_command mudou'; end if;
  execute src;
 end if;
 src:=pg_get_functiondef('rp_pixel_private.party_command(text,jsonb)'::regprocedure);
 if position('golpes_em' in src)=0 then
  antes:=src;
  src:=replace(src,$a$         alvo_em=t
   where user_id=me;
 end if;$a$,$b$         alvo_em=t
   where user_id=me;
 end if;
 if op='status' and party is not null and (payload ? 'dev' or payload ? 'golpes') then
  update rp_pixel_private.party_members
     set dev=case when jsonb_typeof(payload->'dev')='array' and jsonb_array_length(payload->'dev')<=20 and octet_length((payload->'dev')::text)<=4000 then payload->'dev' else '[]' end,dev_em=t,
         golpes=case when jsonb_typeof(payload->'golpes')='array' and jsonb_array_length(payload->'golpes')<=30 and octet_length((payload->'golpes')::text)<=6000 then payload->'golpes' else '[]' end,golpes_em=t
   where user_id=me;
 end if;$b$);
  if src=antes then raise exception 'party: status mudou'; end if;
  antes:=src;
  src:=replace(src,$a$'alvo',case when m.alvo_em>t-interval '4 seconds' then m.alvo end)$a$,
   $b$'alvo',case when m.alvo_em>t-interval '4 seconds' then m.alvo end,
    'dev',case when m.dev_em>t-interval '4 seconds' then m.dev end,'golpes',case when m.golpes_em>t-interval '4 seconds' then m.golpes end)$b$);
  if src=antes then raise exception 'party: membros mudou'; end if;
  execute src;
 end if;
end $migration$;
