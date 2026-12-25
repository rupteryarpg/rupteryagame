-- Desfaz quests.sql: as funções voltam ao que eram e a operação 'quest' some, com as rupturas abertas, os bichos delas, as criaturas que só existem nelas
-- e a coluna `solto`. Só a tabela de quests fica, porque guarda o que cada herói já fez: para apagar também, só com autorização,
-- `drop table rp_pixel_private.quests`. Quem estiver dentro de uma ruptura volta para a cidade.
delete from rp_pixel_private.olimpo_spawns o using rp_pixel_private.dungeons d where d.mapa>=100 and o.i between 20000+d.vaga*100 and 20099+d.vaga*100;
update rp_pixel_private.players p set x=1040,y=784,moving=false from rp_pixel_private.dungeons d where d.mapa>=100 and floor(p.y/2048)=21+d.vaga;
delete from rp_pixel_private.dungeon_visitas where mapa>=100;
delete from rp_pixel_private.dungeons where mapa>=100;
do $migration$
declare src text; nome text; troca text[][]; k int;
begin
  foreach nome in array array['jogo_command(text,jsonb)','elite_grade(int,int)','dungeon_estado(uuid,text,int,timestamptz)','excluir_personagem(uuid,text)','dungeon_command(uuid,text,jsonb)','world_command(text,jsonb)'] loop
    src:=pg_get_functiondef(('rp_pixel_private.'||nome)::regprocedure);
    if position('quest' in src)=0 then continue; end if;
    troca:=case split_part(nome,'(',1)
     when 'jogo_command' then array[
      ['missoes jsonb; pend record; recebidos jsonb','pend record; recebidos jsonb'],
      [' or op=''quest'' and payload->>''acao'' in(''entrar'',''soltar'') then perform',' then perform'],
      ['f:=rp_pixel_private.fazer_ficha(me,ch,c);perform rp_pixel_private.quest_contar(me,ch,premios); end if;','f:=rp_pixel_private.fazer_ficha(me,ch,c); end if;'],
      ['
    if premios<>''[]'' then missoes:=rp_pixel_private.quest_contar(me,ch,premios); end if;',''],
      ['||rp_pixel_private.dungeon_estado(me,ch,area,t)||case when missoes is null then ''{}'' else jsonb_build_object(''quests'',missoes) end;','||rp_pixel_private.dungeon_estado(me,ch,area,t);'],
      ['jsonb_build_object(''i'',''sala''));missoes:=rp_pixel_private.quest_contar(me,ch,premios);','jsonb_build_object(''i'',''sala''));'],
      ['''rev'',conta.rev)||case when missoes is null then ''{}'' else jsonb_build_object(''quests'',missoes) end;','''rev'',conta.rev);'],
      ['  if op=''quest'' then return rp_pixel_private.quest_command(me,ch,(c->>''level'')::int,payload); end if;
',''],
      ['floor(a.y/2048)<>mob.hy/64
          or a.y>=43008 and not exists(select from rp_pixel_private.dungeons z join rp_pixel_private.dungeon_visitas w on w.corrida=z.corrida where z.vaga=mob.hy/64-21 and z.fecha>t and w.user_id=me and w.heroi=ch)
          or greatest(','floor(a.y/2048)<>mob.hy/64
          or greatest(']]
     when 'elite_grade' then array[[' when exists(select from rp_pixel_private.dungeons d where d.vaga=(spawn_id-20000)/100 and d.mapa>=100) then 0 /* quest */','']]
     when 'dungeon_estado' then array[['''solto'',case when d.mapa>=100 then rp_pixel_private.quest_solto(me,ch,d.mapa,d.solto) else d.solto end /* quest */,','']]
     when 'dungeon_command' then array[[' or d.mapa>=100 /* quest */','']]
     when 'world_command' then array[['
   if yy>=43008 and not exists(select from rp_pixel_private.dungeons z join rp_pixel_private.dungeon_visitas w on w.corrida=z.corrida where z.vaga=floor(yy/2048)::int-21 and z.fecha>t and w.user_id=me and w.heroi=account.active) then -- quest
     if a.user_id is null or a.y>=43008 and floor(a.y/2048)<>floor(yy/2048) then xx:=1040; yy:=784; else xx:=a.x; yy:=a.y; end if;
   end if;','']]
     else array[['
  delete from rp_pixel_private.quests where user_id=me and heroi=ch;','']] end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'desfazer-quests: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
drop function if exists rp_pixel_private.quest_command(uuid,text,int,jsonb),rp_pixel_private.quest_contar(uuid,text,jsonb),rp_pixel_private.quest_grava(uuid,text,text,int,jsonb,jsonb),
  rp_pixel_private.quest_povoar(int,jsonb,timestamptz),rp_pixel_private.quest_solto(uuid,text,int,boolean),rp_pixel_private.quest_estado(uuid,text);
alter table rp_pixel_private.dungeons drop column if exists solto;
-- [so-das-rupturas]
delete from rp_pixel_private.cat_espolio where criatura in ('q_campeao','q_colosso','q_fera','q_gosma','q_leviata','q_maestro','q_olho','q_tirano','w_centaur_fenda','w_cyclops_fenda','w_dilo_fenda','w_eye_fenda','w_gorgon1_fenda','w_harpy_fenda','w_mimic_fenda','w_orc_fenda','w_raptor_fenda','w_rat_fenda','w_ratazana_fenda','w_satyr3_fenda','w_satyr_fenda','w_skeleton_fenda','w_slime_fenda','w_wolf_fenda');
delete from rp_pixel_private.cat_criaturas where id in ('q_campeao','q_colosso','q_fera','q_gosma','q_leviata','q_maestro','q_olho','q_tirano','w_centaur_fenda','w_cyclops_fenda','w_dilo_fenda','w_eye_fenda','w_gorgon1_fenda','w_harpy_fenda','w_mimic_fenda','w_orc_fenda','w_raptor_fenda','w_rat_fenda','w_ratazana_fenda','w_satyr3_fenda','w_satyr_fenda','w_skeleton_fenda','w_slime_fenda','w_wolf_fenda');
-- [/so-das-rupturas]
delete from rp_pixel_private.cat_config where chave='quests';
