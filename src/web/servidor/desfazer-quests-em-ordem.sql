-- Desfaz quests-em-ordem.sql: cada quest volta a abrir só pelo nível. Ninguém perde quest feita, prêmio nem contagem. A marca `party` fica em
-- cat_config 'quests' (é a de quests.json) e sem esta função ninguém a lê. Rode antes de desfazer-quests.sql.
begin;
do $migracao$
declare src text:=pg_get_functiondef('rp_pixel_private.quest_command(uuid,text,int,jsonb)'::regprocedure);
  mais text:=$t$    if rp_pixel_private.quest_antes(me,ch,id) is not null then return jsonb_build_object('erro','anterior','falta',rp_pixel_private.quest_antes(me,ch,id)); end if; -- quests-em-ordem.sql
$t$;
begin
  if position('quest_antes(' in src)=0 then return; end if;
  if array_length(string_to_array(src,mais),1) is distinct from 2 then raise exception 'desfazer-quests-em-ordem: quest_command mudou'; end if;
  execute replace(src,mais,'');
end $migracao$;
drop function if exists rp_pixel_private.quest_antes(uuid,text,text);
commit;
