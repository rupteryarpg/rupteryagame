-- Conserto da raridade da dungeon (pedido do dono, 29/12/2026): "as dgs raras o bichoos eram pra vir vermelhos, eles vieram branco, deve ser corrigido."
-- Os 12 andares reservados servem à ruptura, às dungeons e às quests. O gatilho que escreve a raridade roda antes do que limpa o `evento` antigo
-- (ruptura_vaga), e por isso toda dungeon num andar que já tinha sido de uma ruptura nascia sem raridade: bichos brancos e baú Comum, com a porta dizendo
-- outra coisa. Agora só o mapa decide: abaixo de 100 é dungeon; quest (100 em diante) e ruptura (900 em diante) seguem sem raridade.
-- É a mesma função de dungeon-raridade.sql, que já traz o conserto: rode este só onde aquele rodou antes. Não mexe em corrida aberta, conta ou item.
-- Volta: desfazer-raridade-na-vaga.sql.
create or replace function rp_pixel_private.dungeon_raridade_nova() returns trigger language plpgsql set search_path='' as $$
begin
  -- Só o mapa decide: o andar que já serviu a uma ruptura ainda traz o `evento` dela aqui, e quem o limpa (ruptura_vaga) roda depois deste gatilho.
  new.raridade:=case when new.mapa<100 then rp_pixel_private.dungeon_sorteio(new.mapa,new.janela) end;
  return new;
end $$;
