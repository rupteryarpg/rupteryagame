-- Desfaz quests.sql: as funções voltam ao que eram e a operação 'quest' some. A tabela de quests fica guardada (o que cada herói já fez):
-- para apagar também, só com autorização, `drop table rp_pixel_private.quests`. Rode com ninguém dentro de uma ruptura.
delete from rp_pixel_private.dungeons where mapa>=100;
do $migration$
declare src text; nome text; troca text[][]; k int;
begin
  foreach nome in array array['jogo_command(text,jsonb)','elite_grade(int,int)','dungeon_estado(uuid,text,int,timestamptz)','excluir_personagem(uuid,text)'] loop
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
','']]
     when 'elite_grade' then array[[' when exists(select from rp_pixel_private.dungeons d where d.vaga=(spawn_id-20000)/100 and d.mapa>=100) then 0 /* quest */','']]
     when 'dungeon_estado' then array[['''solto'',d.solto /* quest */,','']]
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
  rp_pixel_private.quest_povoar(int,jsonb,timestamptz),rp_pixel_private.quest_estado(uuid,text);
delete from rp_pixel_private.cat_config where chave='quests';
