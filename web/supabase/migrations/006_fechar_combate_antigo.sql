-- O combate antigo (public.rp_combat_join, rp_combat_tick e rp_combat_pending) aceitava o dano que o navegador
-- mandava. O jogo não usa mais essas funções: o progresso passa pela Edge Function rp-jogo e pelo motor do servidor.
-- Elas continuavam abertas para qualquer conta logada; aqui ninguém de fora chama mais. Nada é apagado: para voltar,
-- basta dar o grant de novo.
revoke execute on function public.rp_combat_join(text, boolean, text, text) from public, anon, authenticated;
revoke execute on function public.rp_combat_tick(uuid, text, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.rp_combat_pending(text) from public, anon, authenticated;
revoke execute on function rp_combat_private.join_room(text, boolean, text, text) from public, anon, authenticated;
revoke execute on function rp_combat_private.tick(uuid, text, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function rp_combat_private.pending(text) from public, anon, authenticated;
