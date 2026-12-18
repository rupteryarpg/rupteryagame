-- Magias liberadas por nível: Q no 1, E no 5, R no 15 e F no 20. O ataque básico vale sempre.
-- O jogo já trava a tecla antes do nível (niveis.js). Aqui o servidor recusa o uso, e sem uso aceito
-- o dano daquela magia também não vale.
-- Preserva as funções instaladas e troca só os trechos abaixo. Se um trecho não for encontrado,
-- a função mudou: a transação inteira é revertida.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure);
 if position($a$f->>'nivel'$a$ in src)=0 then
  antes:=src;
  src:=replace(src,$a$    if not found then continue; end if;
    tc:=agora-$a$,$b$    if not found then continue; end if;
    -- Magia ainda não liberada para o nível do personagem.
    if coalesce((f->>'nivel')::int,1000)<(case k when 'e' then 5 when 'r' then 15 when 'f' then 20 else 1 end) then recusas:=recusas||to_jsonb(k);continue; end if;
    tc:=agora-$b$);
  if src=antes then raise exception 'niveis: registrar_usos mudou'; end if;
  execute src;
 end if;

 -- Quem chama passa o nível do personagem junto da ficha.
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('registrar_usos(st,ch,f||' in src)=0 then
  antes:=src;
  src:=replace(src,'rp_pixel_private.registrar_usos(st,ch,f,',$b$rp_pixel_private.registrar_usos(st,ch,f||jsonb_build_object('nivel',(c->>'level')::int),$b$);
  if src=antes then raise exception 'niveis: jogo_command mudou'; end if;
  execute src;
 end if;
end $migration$;
