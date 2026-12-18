-- Resetar personagem: operação nova `recomecar`. O herói ativo volta ao nível 1, sem ouro, sem equipamento e com a mochila vazia.
-- Só na vila e com a palavra de confirmação. Aplique depois de casa-de-caca.sql. Se os trechos não baterem, nada é aplicado.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('recomecar' in src)=0 then
  antes:=src;src:=replace(src,$a$'comprar_pocao','forjar') and not na_vila$a$,$b$'comprar_pocao','forjar','recomecar') and not na_vila$b$);
  if src=antes then raise exception 'resetar: lista da vila mudou'; end if;
  antes:=src;src:=replace(src,$a$  elsif op='renascer' then$a$,$b$  elsif op='recomecar' then
    -- Resetar personagem: este herói volta ao nível 1, sem ouro, sem equipamento e com a mochila vazia. Só na vila e com a palavra de confirmação.
    if payload->>'confirma' is distinct from 'RESETAR' then erro:='sem_confirmacao'; else
      c:=jsonb_build_object('level',1,'xp',0,'gold',0,'kills',0,'pots',5,'equipment','{}'::jsonb,'bag','[]'::jsonb);
      b:=rp_pixel_private.abrir_bolsa(c,ch,1);f:=rp_pixel_private.fazer_ficha(me,ch,c);st:=(st-'eco')||jsonb_build_object('mp',f->'mp');
      detalhe:=jsonb_build_object('antes',jsonb_build_object('level',c0->'level','gold',c0->'gold'));
    end if;
  elsif op='renascer' then$b$);
  if src=antes then raise exception 'resetar: trecho mudou'; end if;
  execute src;
 end if;
end $migration$;
