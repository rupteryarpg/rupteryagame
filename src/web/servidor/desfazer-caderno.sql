-- Tira o Caderno de Caça: jogo_command, forca, fazer_ficha, excluir_personagem, copiar_dia e devolver_conta voltam palavra por palavra ao que eram.
-- As páginas dos jogadores ficam guardadas na tabela caderno (ninguém mais a lê): se caderno.sql entrar de novo, elas voltam com ele.
-- Para apagá-las também, depois deste script: drop table rp_pixel_private.caderno;
begin;
do $migracao$
declare src text; k int; pares text[][]; f text; alvo record;
begin
  for alvo in select * from (values
    ('rp_pixel_private.fazer_ficha(uuid,text,jsonb)',array[[$a$select rp_pixel_private.caderno_ficha(rp_pixel_private.passiva_ficha(rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c),c),conta,heroi)$a$,$b$select rp_pixel_private.passiva_ficha(rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c),c)$b$]]),
    ('rp_pixel_private.forca(jsonb,rp_pixel_private.cat_criaturas)',array[[$a$  select (1+coalesce((f->'cad'->>m.id)::numeric,0)/100) /* caderno */*(sum(v*100/$a$,$b$  select sum(v*100/$b$],
      [$a$*coalesce((f->>'verdadeiro')::numeric,0)) from partes$a$,$b$*coalesce((f->>'verdadeiro')::numeric,0) from partes$b$]]),
    ('rp_pixel_private.jogo_command(text,jsonb)',array[
      [$a$  missoes jsonb; cad jsonb; /* caderno */ pend record;$a$,$b$  missoes jsonb; pend record;$b$],
      [$a$    if premios<>'[]' then perform rp_pixel_private.caderno_contar(me,ch,premios);f:=rp_pixel_private.fazer_ficha(me,ch,c);perform$a$,$b$    if premios<>'[]' then f:=rp_pixel_private.fazer_ficha(me,ch,c);perform$b$],
      [$a$'premios',premios,'mp',st->'mp','caderno',rp_pixel_private.caderno_ver(me,ch));
  end if;$a$,$b$'premios',premios,'mp',st->'mp');
  end if;$b$],
      [$a$    if premios<>'[]' then cad:=rp_pixel_private.caderno_contar(me,ch,premios); end if;
    if acertou then st:=st||jsonb_build_object('caca_ate',agora+8); end if;$a$,$b$    if acertou then st:=st||jsonb_build_object('caca_ate',agora+8); end if;$b$],
      [$a$    if (c->>'level')::int<>(c0->>'level')::int or comb.ficha_ate<=t or cad ? 'g' then f:=$a$,$b$    if (c->>'level')::int<>(c0->>'level')::int or comb.ficha_ate<=t then f:=$b$],
      [$a$||rp_pixel_private.dungeon_estado(me,ch,area,t)||case when cad is null then '{}' else jsonb_build_object('caderno',cad) end||case when missoes is null$a$,$b$||rp_pixel_private.dungeon_estado(me,ch,area,t)||case when missoes is null$b$],
      [$a$    if coalesce((payload->>'rev')::bigint,-1)<>conta.rev then res:=res||jsonb_build_object('heroi',conta.data->'characters'->ch,'ficha',f-'cad'); end if;
    if acabou$a$,$b$    if coalesce((payload->>'rev')::bigint,-1)<>conta.rev then res:=res||jsonb_build_object('heroi',conta.data->'characters'->ch,'ficha',f); end if;
    if acabou$b$],
      [$a$      cad:=rp_pixel_private.caderno_contar(me,ch,premios);
      perform rp_pixel_private.anotar(me,ch,'ruptura',$a$,$b$      perform rp_pixel_private.anotar(me,ch,'ruptura',$b$],
      [$a$'heroi',conta.data->'characters'->ch,'ficha',f,'caderno',cad)||case when missoes is null$a$,$b$'heroi',conta.data->'characters'->ch,'ficha',f)||case when missoes is null$b$],
      [$a$premio||jsonb_build_object('i','sala'));cad:=rp_pixel_private.caderno_contar(me,ch,premios);missoes:=$a$,$b$premio||jsonb_build_object('i','sala'));missoes:=$b$],
      [$a$'mp',st->'mp','rev',conta.rev)||case when cad is null then '{}' else jsonb_build_object('caderno',cad) end||case when missoes is null$a$,$b$'mp',st->'mp','rev',conta.rev)||case when missoes is null$b$],
      [$a$      delete from rp_pixel_private.caderno q where q.user_id=me and q.heroi=ch;
      c:=jsonb_build_object('level',1,'xp',0,'gold',c0->'gold'$a$,$b$      c:=jsonb_build_object('level',1,'xp',0,'gold',c0->'gold'$b$]]),
    ('rp_pixel_private.excluir_personagem(uuid,text)',array[[$a$  delete from rp_pixel_private.quests where user_id=me and heroi=ch;
  delete from rp_pixel_private.caderno where user_id=me and heroi=ch;$a$,$b$  delete from rp_pixel_private.quests where user_id=me and heroi=ch;$b$]]),
    ('rp_pixel_private.copiar_dia(boolean)',array[[$a$('quests','user_id,heroi,quest'),('caderno_paginas','user_id,heroi'),$a$,$b$('quests','user_id,heroi,quest'),$b$]]),
    ('rp_pixel_private.devolver_conta(date,uuid)',array[[$a$  if exists(select from rp_pixel_private.copia_diaria c where c.dia=quando and c.tabela='caderno_paginas') then
    delete from rp_pixel_private.caderno q where q.user_id=quem;
    insert into rp_pixel_private.caderno select quem,c.linha->>'heroi',e.key,e.value::int from rp_pixel_private.copia_diaria c,jsonb_each_text(c.linha->'paginas') e where c.dia=quando and c.tabela='caderno_paginas' and c.linha->>'user_id'=quem::text;
  end if;
  update rp_pixel_private.combate b set ficha_ate=$a$,$b$  update rp_pixel_private.combate b set ficha_ate=$b$]])) v(nome,trocas) loop
    f:=alvo.nome; if to_regprocedure(f) is null then continue; end if;
    src:=pg_get_functiondef(f::regprocedure); pares:=alvo.trocas;
    if position('caderno' in src)=0 then continue; end if;
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'desfazer caderno: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end loop;
end $migracao$;
update rp_pixel_private.combate set ficha=ficha-'cad' where ficha ? 'cad';
drop function if exists rp_pixel_private.caderno_ficha(jsonb,uuid,text),rp_pixel_private.caderno_ver(uuid,text),rp_pixel_private.caderno_contar(uuid,text,jsonb),rp_pixel_private.caderno_tipos();
drop view if exists rp_pixel_private.caderno_paginas;
delete from rp_pixel_private.cat_config where chave='caderno';
commit;
