-- Morte com perda de XP e bênção.
--  renascer: acima do nível 10, perde 10% do XP do nível atual (2% com bênção, que é gasta); pode descer de nível, nunca abaixo do 10.
--  abencoar: 20 de ouro por nível, só na vila.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('abencoar' in src)=0 then
  antes:=src;src:=replace(src,$a$'forjar','recomecar','encantar') and not na_vila$a$,$b$'forjar','recomecar','encantar','abencoar') and not na_vila$b$);
  if src=antes then raise exception 'morte: lista da vila mudou'; end if;
  antes:=src;src:=replace(src,$a$  elsif op='renascer' then
    -- Volta à cidade com mana cheia. A próxima posição aceita é a da praça.
    st:=(st-'eco')||jsonb_build_object('mp',f->'mp');$a$,$b$  elsif op='renascer' then
    -- Volta à cidade com mana cheia. A próxima posição aceita é a da praça.
    st:=(st-'eco')||jsonb_build_object('mp',f->'mp');
    -- Morte custa XP: acima do nível 10, 10% do XP do nível atual (2% com bênção, que é gasta). Pode descer de nível, nunca abaixo do 10.
    grau:=(c->>'level')::int;
    if grau>10 then
      golpe:=ceil(rp_pixel_private.proximo_nivel(grau)*case when coalesce((c->>'bencao')::boolean,false) then .02 else .10 end);
      total:=(c->>'xp')::numeric-golpe;
      while total<0 and grau>10 loop grau:=grau-1;total:=total+rp_pixel_private.proximo_nivel(grau); end loop;
      detalhe:=jsonb_build_object('perdeu',golpe,'bencao',coalesce((c->>'bencao')::boolean,false),'nivel',grau);
      c:=(c-'bencao')||jsonb_build_object('level',grau,'xp',greatest(0,total)::bigint);
      if grau<>(c0->>'level')::int then f:=rp_pixel_private.fazer_ficha(me,ch,c);st:=st||jsonb_build_object('mp',f->'mp'); end if;
    end if;
  elsif op='abencoar' then
    -- Bênção (Casa de Caça): 20 de ouro por nível. Reduz a perda da próxima morte de 10% para 2% e some ao morrer.
    golpe:=20*(c->>'level')::int;
    if coalesce((c->>'bencao')::boolean,false) then erro:='ja_abencoado';
    elsif (c->>'gold')::bigint<golpe then erro:='sem_ouro';
    else c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe,'bencao',true);detalhe:=jsonb_build_object('custo',golpe);
    end if;$b$);
  if src=antes then raise exception 'morte: trecho mudou'; end if;
  execute src;
 end if;
end $migration$;
