-- Desfaz oficios.sql: volta as funções e a tabela das jóias guardadas em copia_oficios antes da migração.
-- Fica como está: as linhas próprias das peças, a energia e os selos em c.joias (as funções antigas não leem esses campos),
-- os itens novos do catálogo e a conversão das jóias antigas para as cores (a Prismática não tem volta exata; com a tabela
-- antiga, jóias das cores novas param de valer até a migração ser aplicada de novo).
do $desfazer$
declare r record;
begin
 if not exists(select from rp_pixel_private.copia_oficios) then raise exception 'desfazer-oficios: sem cópia'; end if;
 for r in select * from rp_pixel_private.copia_oficios where nome not like 'cat_config:%' loop execute r.def; end loop;
 update rp_pixel_private.cat_config c set valor=o.def::jsonb from rp_pixel_private.copia_oficios o where o.nome='cat_config:joias' and c.chave='joias';
 delete from rp_pixel_private.copia_oficios;
end $desfazer$;
