-- Faixas das hunts do começo: Galerias do Esgoto 1–10, Bosque de Sylvaren 10–20 e Átrio do Sol 30–50.
--  1. cat_criaturas: novos níveis (mesma curva de vida, dano, ouro e XP das hunts): Slime 10, Lizardman 12, Kobold 18,
--     Lanceiro 32, Paladino 38, Martelo 44 e Sátiro do Átrio 48. Iguais a catalogo.sql (npm run catalogo).
--  2. cat_areas: Bosque nível 10 e Átrio nível 30.
--  3. As vagas desses monstros ficam com a vida nova; quem está vivo não passa da vida máxima.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare n int;
begin
  update rp_pixel_private.cat_criaturas c set nivel=v.nivel,xp=v.xp,ouro=v.ouro,unidades=v.unidades,vida=v.vida,def=v.def,mdef=v.mdef
  from (values ('hammer',44,506,92,1012,1265,45,35),('kob',18,220,40,438,548,21,17),('lance',32,374,68,748,935,34,26),
    ('liz',12,154,28,314,393,16,12),('pal',38,440,80,880,1100,39,31),('w_satyr_atrio',48,550,100,1100,1375,48,38),('w_slime',10,132,24,277,346,14,11))
    v(id,nivel,xp,ouro,unidades,vida,def,mdef)
  where c.id=v.id;
  get diagnostics n=row_count;
  if n<>7 then raise exception 'hunts-niveis: % de 7 criaturas encontradas',n; end if;
  update rp_pixel_private.cat_areas set nivel=case chave when 'bosque' then 10 when 'atrio' then 30 end where chave in('bosque','atrio');
  get diagnostics n=row_count;
  if n<>2 then raise exception 'hunts-niveis: % de 2 áreas encontradas',n; end if;
  update rp_pixel_private.olimpo_spawns s set maxhp=c.unidades,hp=case when s.hp is null then null else least(s.hp,c.unidades) end
  from rp_pixel_private.cat_criaturas c
  where c.id=s.kind and s.kind in('hammer','kob','lance','liz','pal','w_satyr_atrio','w_slime') and s.maxhp<>c.unidades;
  select count(*) into n from rp_pixel_private.olimpo_spawns s join rp_pixel_private.cat_criaturas c on c.id=s.kind
   where s.kind in('hammer','kob','lance','liz','pal','w_satyr_atrio','w_slime') and s.maxhp<>c.unidades;
  if n<>0 then raise exception 'hunts-niveis: % vagas sem a vida nova',n; end if;
end $migration$;
