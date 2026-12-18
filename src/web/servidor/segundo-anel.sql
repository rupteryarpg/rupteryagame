-- Segundo anel (ring2): o servidor passa a aceitar um anel comum no segundo espaço.
--   abrir_bolsa: um anel guardado na chave ring2 fica equipado (antes voltava para a mochila).
--   jogo_command, op 'equipar': quando o jogo manda slot='ring2' com um anel, equipa no segundo espaço.
-- Nada é apagado e nenhum save muda sozinho. Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
-- Fica de fora: inscrever estrela no segundo anel (stellar_command usa o espaço do item).
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.abrir_bolsa(jsonb,text,integer)'::regprocedure);
 if position('ring2' in src)=0 then
  antes:=src;src:=replace(src,$a$    if i.slot is distinct from k or rp_pixel_private.motivo(i,heroi,nivel,eq) is not null then$a$,$b$    -- O segundo anel guarda um anel comum na chave ring2.
    if (i.slot is distinct from k and not (k='ring2' and i.slot='ring')) or rp_pixel_private.motivo(i,heroi,nivel,eq) is not null then$b$);
  if src=antes then raise exception 'segundo anel: abrir_bolsa mudou'; end if;
  execute src;
 end if;
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('ring2' in src)=0 then
  antes:=src;src:=replace(src,$a$    erro:=rp_pixel_private.motivo(i,ch,(c->>'level')::int,b->'eq');
    if erro is null then
      if b->'eq' ? i.slot then b:=jsonb_set(b,array['bolsa',n::text],b->'eq'->i.slot); else b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n); end if;
      b:=jsonb_set(b,array['eq',i.slot],x);$a$,$b$    erro:=rp_pixel_private.motivo(i,ch,(c->>'level')::int,b->'eq');
    -- Anel vai para o segundo espaço quando o jogo pede ring2.
    k:=case when i.slot='ring' and payload->>'slot'='ring2' then 'ring2' else i.slot end;
    if erro is null then
      if b->'eq' ? k then b:=jsonb_set(b,array['bolsa',n::text],b->'eq'->k); else b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n); end if;
      b:=jsonb_set(b,array['eq',k],x);$b$);
  if src=antes then raise exception 'segundo anel: equipar mudou'; end if;
  execute src;
 end if;
end $migration$;
