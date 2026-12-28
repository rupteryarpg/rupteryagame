-- Quests em ordem (28/12/2026, pedido do dono: "só deve ser possivel fazer uam missão na cartografa quando a missão anterior foi feita, se nao, prcisa
-- ser feita"). Só se aceita uma quest com todas as anteriores já feitas pelo mesmo herói. A recusa diz qual é a primeira que falta.
--  · quem já tinha aceitado uma quest mais alta continua nela até o fim, com a contagem que tem: a regra olha só na hora de aceitar
--  · quem já terminou uma quest continua com ela feita e com o prêmio; para aceitar a próxima, faz antes as que pulou
--  · quest marcada `party` em quests.json (só dá para vencer em grupo: a do nível 50) não segura a fila: quem joga sozinho pode seguir sem ela
--  · quem está na party entra para ajudar na ruptura do outro como antes, também sem ter a quest; para ele não conta
-- Entra depois de quests.sql, e de novo se ele ou outro script recriar quest_command. Rodar de novo não muda nada; se um trecho não bater, nada é aplicado.
-- Nenhuma conta, personagem ou quest em andamento é alterada. Volta: desfazer-quests-em-ordem.sql.
begin;
-- [party]
update rp_pixel_private.cat_config set valor=jsonb_set(jsonb_set(valor,'{lista,q050,party}','true'),'{lista,q200,party}','true') where chave='quests';
-- [/party]
-- A primeira quest aberta ao público que este herói ainda não fez, entre as de nível mais baixo que p_quest. Nulo: pode aceitar.
create or replace function rp_pixel_private.quest_antes(me uuid,ch text,p_quest text) returns text language sql stable set search_path='' as $$
  select e.key from rp_pixel_private.cat_config g cross join lateral jsonb_each(g.valor->'lista') e
   where g.chave='quests' and (e.value->>'pronta')::boolean and not coalesce((e.value->>'party')::boolean,false)
     and (e.value->>'nivel')::int<(g.valor->'lista'->p_quest->>'nivel')::int
     and not exists(select from rp_pixel_private.quests w where w.user_id=me and w.heroi=ch and w.quest=e.key and w.feita is not null)
   order by (e.value->>'nivel')::int limit 1
$$;
revoke all on function rp_pixel_private.quest_antes(uuid,text,text) from public,anon,authenticated;
do $migracao$
declare src text:=pg_get_functiondef('rp_pixel_private.quest_command(uuid,text,int,jsonb)'::regprocedure);
  de text:=$t$return '{"erro":"nivel"}'; end if;
$t$; mais text:=$t$    if rp_pixel_private.quest_antes(me,ch,id) is not null then return jsonb_build_object('erro','anterior','falta',rp_pixel_private.quest_antes(me,ch,id)); end if; -- quests-em-ordem.sql
$t$;
begin
  if position('quest_antes(' in src)>0 then return; end if;
  if array_length(string_to_array(src,de),1) is distinct from 2 then raise exception 'quests-em-ordem: quest_command mudou'; end if;
  execute replace(src,de,de||mais);
end $migracao$;
commit;
