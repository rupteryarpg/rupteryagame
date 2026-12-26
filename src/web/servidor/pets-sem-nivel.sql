-- Pet sem nível de uso: quem pegou já pode adotar e levar com ele (pedido do dono, 25/12/2026). Só muda números; nenhuma função é trocada.
-- Roda depois de pets-missao.sql. Pode rodar de novo sem efeito. Volta: desfazer-pets-sem-nivel.sql.
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{nivel}','1')||jsonb_build_object('pets',(select jsonb_object_agg(e.k,e.v-'nivel') from jsonb_each(valor->'pets') e(k,v))) where chave='pets';
update rp_pixel_private.cat_itens set nivel=1 where id like 'pet-%' and nivel<>1;
