-- Bênção do Sacerdote da praça: com ela, a próxima morte não tira XP (antes tirava 2% do nível). Continua custando
-- 20 de ouro por nível (`abencoar`, só na vila) e sendo gasta na morte.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.custo_morte(jsonb)'::regprocedure);
 if position('then 0 else .10' in src)=0 then
  antes:=src;src:=replace(src,'then .02 else .10','then 0 else .10');
  if src=antes then raise exception 'bencao: custo_morte mudou'; end if;
  execute src;
 end if;
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('Bênção (Sacerdote da praça)' in src)=0 then
  antes:=src;src:=replace(src,'-- Bênção (Casa de Caça): 20 de ouro por nível. Reduz a perda da próxima morte de 10% para 2% e some ao morrer.',
   '-- Bênção (Sacerdote da praça): 20 de ouro por nível. A próxima morte não tira XP; a bênção some ao morrer.');
  if src=antes then raise exception 'bencao: comentário da bênção mudou'; end if;
  execute src;
 end if;
end $migration$;
