-- Volta de defesas.sql: as peças com as duas defesas de antes, os monstros com as defesas de antes e as funções como eram. Gerado por servidor/gerar-defesas.cjs.
-- Publique junto o site de antes. As marcas d e g das peças e os presets ficam guardados nas contas, sem efeito, e a Pedra da Guarda continua no catálogo do banco e em quem tem.
begin;
do $volta$
declare r record; src text; n int;
begin
  for r in select * from rp_pixel_private.defesas_trechos() order by ordem desc loop
    src:=pg_get_functiondef(r.fn::regprocedure);n:=(length(src)-length(replace(src,r.para,'')))/length(r.para);
    if n<>r.vezes then raise exception 'desfazer-defesas: o trecho % de % mudou (% de %)',r.ordem,r.fn,n,r.vezes; end if;
    execute replace(src,r.para,r.de);
  end loop;
end $volta$;
update rp_pixel_private.cat_itens i set atributos=k.valor from rp_pixel_private.copia_defesas k where k.tipo='item' and k.id=i.id;
update rp_pixel_private.cat_criaturas m set def=(k.valor->>0)::numeric,mdef=(k.valor->>1)::numeric from rp_pixel_private.copia_defesas k where k.tipo='bicho' and k.id=m.id;
update rp_pixel_private.cat_config c set valor=k.valor from rp_pixel_private.copia_defesas k where k.tipo='config' and k.id=c.chave and c.chave='eco';
update rp_pixel_private.cat_config c set valor=jsonb_set(c.valor,'{nivel}',k.valor->'nivel') from rp_pixel_private.copia_defesas k where k.tipo='config' and k.id=c.chave and c.chave='calibragem';
delete from rp_pixel_private.cat_config where chave='defesas';
drop function rp_pixel_private.defesas_trechos(),rp_pixel_private.preset_mexe(jsonb,jsonb,text,jsonb),rp_pixel_private.chi_ficha(jsonb,jsonb,text,numeric),rp_pixel_private.poder_ficha(jsonb,text,jsonb),rp_pixel_private.armadura_bicho(rp_pixel_private.cat_criaturas),
  rp_pixel_private.guarda_mexe(jsonb,jsonb,jsonb),rp_pixel_private.defesa_rolar(rp_pixel_private.cat_itens),rp_pixel_private.defesa_da_peca(jsonb,jsonb),rp_pixel_private.defesa_unica(jsonb,text[]);
alter table rp_pixel_private.cat_criaturas drop column if exists guarda;
drop table rp_pixel_private.copia_defesas;
update rp_pixel_private.combate set ficha_ate=now() where ficha_ate is null or ficha_ate>now();
commit;
