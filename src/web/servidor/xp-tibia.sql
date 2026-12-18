-- XP por nível na curva do Tibia: para passar do nível n ao n+1 são 50·n² − 150·n + 200 de XP
-- (100 no nível 1, 17 200 no 20, 485 200 no 100, 1 102 700 no 150). Antes era 100 + 55·(n − 1).
-- Quem já tem personagem fica no mesmo nível e com o mesmo XP dentro dele; só o que falta para o próximo aumenta.
create or replace function rp_pixel_private.proximo_nivel(nivel int) returns int
language sql immutable set search_path to '' as $$ select 50*nivel*nivel-150*nivel+200 $$;
