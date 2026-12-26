-- Os três assassinos nas rupturas (pedido do dono, 26/12/2026): "os assassinos são da rupturas". Carrasco do Lago (Lago do Silêncio), Tecelão de Sonhos
-- (Tear do Avesso) e Açougueiro da Ruptura (Matadouro de Ferro). Gerado por servidor/gerar-rupturas-pesadelos.cjs. Não edite à mão.
-- Aplique junto com o site novo: o site antigo não conhece estes três chefes nem estes três mapas. Volta: desfazer-rupturas-pesadelos.sql.
--  1. cat_criaturas: os três chefes. O nível daqui é só o da ficha: na ruptura cada herói enfrenta no próprio nível, e o prêmio é o de chefe nesse nível;
--  2. cat_config 'rupturas': os três mundos entram no fim do rodízio, depois do T-Rex, e cada bicho deles com o peso de rupturas.json.
-- Horário, grupo, hordas e prêmio não mudam, nenhuma função muda e nada é pedido a mais ao banco. Ovo e itens Rúpnicos continuam só do T-Rex. As dungeons do
-- mapa não mudam. Nenhuma conta, personagem ou item é alterado, e nenhum item é criado. Rodar de novo não muda nada.
-- O rodízio conta os dias: trocar o tamanho dele muda o mundo das próximas aberturas. Aplique fora do horário das rupturas (10h, 15h e 20h de Brasília, 25 min).
insert into rp_pixel_private.cat_criaturas(id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco) values
  ('q_acougueiro',30,1162,214,false,15600,21840,37,29,'{"fire":25,"blunt":10,"ice":-20,"pierce":-10}',false),
  ('q_carrasco',30,1162,214,false,15600,21840,37,29,'{"ice":30,"dark":15,"fire":-20,"holy":-15}',false),
  ('q_tecelao',30,1162,214,false,15600,21840,37,29,'{"dark":35,"poison":10,"holy":-25,"fire":-10}',false)
  on conflict(id) do update set nivel=excluded.nivel,xp=excluded.xp,ouro=excluded.ouro,chefe=excluded.chefe,unidades=excluded.unidades,vida=excluded.vida,def=excluded.def,mdef=excluded.mdef,resist=excluded.resist,eco=excluded.eco;
update rp_pixel_private.cat_config set valor=jsonb_set(jsonb_set(jsonb_set(valor,'{mundos}',(valor->'mundos')||$cfg${"lago":{"mapa":908,"chefe":"q_carrasco","bichos":{"a":"w_wolf_fenda","b":"w_skeleton_fenda","c":"w_gorgon1_fenda"}},"tear":{"mapa":909,"chefe":"q_tecelao","bichos":{"a":"w_mimic_fenda","b":"w_satyr3_fenda","c":"w_harpy_fenda"}},"serra":{"mapa":910,"chefe":"q_acougueiro","bichos":{"a":"w_satyr_fenda","b":"w_orc_fenda","c":"w_cyclops_fenda"}}}$cfg$::jsonb),
  '{bichos}',(valor->'bichos')||$cfg${"q_acougueiro":{"vida":39.2,"xp":5,"ouro":5},"q_carrasco":{"vida":39.2,"xp":5,"ouro":5},"q_tecelao":{"vida":39.2,"xp":5,"ouro":5}}$cfg$::jsonb),'{rodizio}',$cfg$["gosma","ambar","pedra","opera","sol","mar","luas","dino","lago","tear","serra"]$cfg$::jsonb) where chave='rupturas';
