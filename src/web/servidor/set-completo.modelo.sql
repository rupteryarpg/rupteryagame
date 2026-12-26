-- Efeito do conjunto completo (26/12/2026). Pedido do dono: "podia também criar passivas diferentes para sets diferentes nao precisava ser só dano [...]
-- o set de mago por exemplo equipando todo o set poderia da mais dano magico regen de mana ou um um escudo".
-- Gerado por servidor/gerar-passivas.cjs a partir de passivas.json (`cheios`): não editar à mão.
--  1. cat_config 'passivas' ganha `cheios`: quantas peças cada conjunto de classe pede, quanto vale no Poder e, em dois deles, o que muda na mana.
--  2. passiva_ficha diz na ficha qual conjunto está inteiro (`cheio`).
--  3. registrar_usos soma a mana por segundo (`fonte`) e tira do custo (`poupa`). No mapa PvP não vale, como o resto do efeito.
-- Vida, escudo e esquiva ficam no jogo de cada um, como os dos pets e das armaduras (a vida contra monstro não passa pelo servidor).
-- Roda depois de passiva-do-set.sql (e de novo se ele rodar de novo). Rodar de novo não muda nada. Nenhuma conta ou item é alterado. Volta: desfazer-set-completo.sql.
-- Desligar só estes efeitos: update rp_pixel_private.cat_config set valor=valor-'cheios' where chave='passivas'; (o jogo segue mostrando; o efeito local sai com a volta do site)
begin;
update rp_pixel_private.cat_config set valor=valor||jsonb_build_object('cheios','[[CHEIOS]]'::jsonb) where chave='passivas';
[[FICHA]]
do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure); t text[];
begin
  if position('set-completo' in src)=0 then
    foreach t slice 1 in array array[
[[TROCAS]]
    ] loop
      if (length(src)-length(replace(src,t[1],'')))<>length(t[1]) then raise exception 'set-completo: registrar_usos mudou em %',t[1]; end if;
      src:=replace(src,t[1],t[2]);
    end loop;
    execute src;
  end if;
end $migration$;
-- As fichas em uso são refeitas no próximo pedido de cada jogador.
update rp_pixel_private.combate set ficha_ate=now();
commit;
