-- Party no mapa, no painel e no auto farm.
-- O status da party passa a dizer, de cada membro: onde está (x, y), a vida e a mana em %,
-- e o monstro que ele está atacando (alvo, índice do spawn). Só quem está na mesma party recebe.
-- Cada membro manda o próprio alvo junto com o status: {"alvo": 123} ou {"alvo": null}.
-- O alvo vale por 4 segundos. Ele só orienta o auto farm de quem segue o líder: dano e recompensa
-- continuam sendo decididos pelo servidor como sempre.

alter table rp_pixel_private.party_members add column if not exists alvo integer,
  add column if not exists alvo_em timestamptz;

-- Preserva o corpo da versão instalada e troca só os trechos abaixo.
-- Se algum trecho não for encontrado, a função mudou: a transação inteira é revertida.
do $migration$
declare
 f regprocedure:='rp_pixel_private.party_command(text,jsonb)'::regprocedure;
 src text:=pg_get_functiondef(f); antes text;
begin
 if src like '%alvo_em%' then return; end if;

 antes:=src;
 src:=replace(src,$a$ if op='invite' then
  other:=(payload->>'target')::uuid;$a$,
 $b$ if op='status' and party is not null and payload ? 'alvo' then
  update rp_pixel_private.party_members
     set alvo=case when jsonb_typeof(payload->'alvo')='number' and (payload->>'alvo')::numeric between 0 and 1000000
                   then floor((payload->>'alvo')::numeric)::int end,
         alvo_em=t
   where user_id=me;
 end if;
 if op='invite' then
  other:=(payload->>'target')::uuid;$b$);
 if src=antes then raise exception 'party_revision_changed: alvo'; end if;

 antes:=src;
 src:=replace(src,$a$'leader',m.user_id=leader) order by (m.user_id=leader) desc,m.joined_at),'[]'::jsonb)
  into members from rp_pixel_private.party_members m left join rp_pixel_private.players p on p.user_id=m.user_id where m.party_id=party;$a$,
 $b$'leader',m.user_id=leader,
    'x',round(p.x),'y',round(p.y),
    'vida',round(100*least(1,greatest(0,(cb.estado->>'vida')::numeric/nullif((cb.ficha->>'hp')::numeric,0)))),
    'mana',round(100*least(1,greatest(0,(cb.estado->>'mp')::numeric/nullif((cb.ficha->>'mp')::numeric,0)))),
    'alvo',case when m.alvo_em>t-interval '4 seconds' then m.alvo end) order by (m.user_id=leader) desc,m.joined_at),'[]'::jsonb)
  into members from rp_pixel_private.party_members m left join rp_pixel_private.players p on p.user_id=m.user_id
   left join rp_pixel_private.combate cb on cb.user_id=m.user_id and cb.heroi=p.class_id
  where m.party_id=party;$b$);
 if src=antes then raise exception 'party_revision_changed: membros'; end if;

 execute src;
end $migration$;
