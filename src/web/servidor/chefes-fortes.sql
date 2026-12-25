-- Chefes mais fortes (23/12/2026): nas salas, a vida do chefe passa de 5× para 7× a do monstro e o dano de 1,25× para 1,5× (salas.json).
-- Só muda a configuração 'salas'. Não mexe em contas, itens, horários nem prêmios. Uma luta em andamento termina com a vida que começou.
-- Rodar de novo não muda nada. Volta: desfazer-chefes-fortes.sql.
do $migration$
declare v jsonb;
begin
 select valor into v from rp_pixel_private.cat_config where chave='salas' for update;
 if v is null then raise exception 'chefes-fortes: falta a configuração salas (aplique salas-horarios.sql antes)'; end if;
 if v ? 'forca' then return; end if; -- o catálogo já traz os números de chefes-dificeis.sql (25/12/2026), que vieram depois
 if (v->>'vidaX')::numeric not in (5,7) or (v->>'danoX')::numeric not in (1.25,1.5) then
  raise exception 'chefes-fortes: os números das salas mudaram (vida %, dano %)',v->>'vidaX',v->>'danoX'; end if;
 update rp_pixel_private.cat_config set valor=v||'{"vidaX":7,"danoX":1.5}'::jsonb where chave='salas';
end $migration$;
