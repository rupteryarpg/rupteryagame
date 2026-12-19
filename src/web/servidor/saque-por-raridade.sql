-- Saque de equipamento pela raridade: primeiro sorteia a raridade (Comum 50%, Incomum 28%, Raro 13%, Épico 6%,
-- Lendário 2,5%, Mítico 0,5%), depois a peça da raridade mais alta que houver até a sorteada, até o nível do monstro + 3,
-- de qualquer classe (quem não usa vende ou troca no Mercado), de preferência perto do nível. A chance de cair alguma peça por abate não muda.
-- Não altera contas, personagens nem itens de ninguém. Se o trecho não bater, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
 if position('when sorte<.005 then 5' in src)=0 then
  antes:=src;
  src:=replace(src,$a$      raros:=random()<.22;
      select t.id into achado from rp_pixel_private.cat_itens t
        where t.kit and t.base=t.id and t.fonte is null and t.slot is not null and not t.premium and t.nivel<=limite and heroi=any(t.classes)
        order by (t.nivel>=greatest(5,lv-10))=raros desc,random() limit 1;$a$,$b$      -- Primeiro a raridade (Comum 50%, Incomum 28%, Raro 13%, Épico 6%, Lendário 2,5%, Mítico 0,5%), depois a peça:
      -- a mais rara que houver até a sorteada (até o nível do monstro + 3, de qualquer classe: quem não usa vende ou troca no
      -- Mercado), de preferência perto do nível.
      sorte:=random();
      select t.id into achado from rp_pixel_private.cat_itens t
        where t.kit and t.base=t.id and t.fonte is null and t.slot is not null and not t.premium and t.nivel<=limite
          and t.raridade<=case when sorte<.005 then 5 when sorte<.03 then 4 when sorte<.09 then 3 when sorte<.22 then 2 when sorte<.5 then 1 else 0 end
        order by t.raridade desc,(t.nivel>=limite-30) desc,random() limit 1;$b$);
  if src=antes then raise exception 'saque: premiar mudou'; end if;
  execute src;
 end if;
end $migration$;
