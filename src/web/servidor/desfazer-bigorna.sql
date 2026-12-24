-- Desfaz bigorna.sql: volta jogo_command, ficha_base e stellar_command guardadas em copia_bigorna antes da migração.
-- Com isso a forja volta a aceitar só peça vestida e a passiva volta a custar 10 de Poeira e a valer para sempre.
-- Fica como está: o tempo em marks[marca].resta e a coluna star_wallets.contado (as funções antigas não leem esses campos), e a
-- tabela 'imbuimento' em cat_config, a tabela 'encantamento', os quatro selos novos em cat_itens (quem já tem continua com eles;
-- sem as ops encantar_* o altar novo fica sem servidor, então a volta precisa vir junto com o deploy anterior) e o en/pe gravado nas peças
-- (a atributos_peca antiga não soma en). Imbuimento que acabou antes da volta perdeu a escolha e não volta sozinho.
do $desfazer$
declare r record;
begin
 if not exists(select from rp_pixel_private.copia_bigorna) then raise exception 'desfazer-bigorna: sem cópia'; end if;
 for r in select * from rp_pixel_private.copia_bigorna loop execute r.def; end loop;
 delete from rp_pixel_private.copia_bigorna;
end $desfazer$;
