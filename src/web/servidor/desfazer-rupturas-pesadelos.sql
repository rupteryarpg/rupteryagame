-- Desfaz rupturas-pesadelos.sql: o rodízio volta aos oito mundos de antes. Rode junto com a volta do site. Quem estiver numa ruptura dos três mapas volta
-- para a praça. Nenhuma conta ou item muda; quem venceu um dos três e ainda não recebeu o prêmio perde esse prêmio.
update rp_pixel_private.dungeons set fecha=clock_timestamp() where mapa in (908,909,910) and fecha>clock_timestamp();
update rp_pixel_private.olimpo_spawns set hp=null,wakes=clock_timestamp()+interval '1 day',generation=generation+1 where i between 20000 and 21199 and kind in ('q_acougueiro','q_carrasco','q_tecelao');
delete from rp_pixel_private.dungeon_visitas where mapa in (908,909,910);
update rp_pixel_private.cat_config set valor=jsonb_set(jsonb_set(jsonb_set(valor,'{mundos}',(valor->'mundos')-'lago'-'tear'-'serra'),
  '{bichos}',(valor->'bichos')-'q_acougueiro'-'q_carrasco'-'q_tecelao'),'{rodizio}',$cfg$["gosma","ambar","pedra","opera","sol","mar","luas","dino"]$cfg$::jsonb) where chave='rupturas';
delete from rp_pixel_private.cat_criaturas where id in ('q_acougueiro','q_carrasco','q_tecelao');
