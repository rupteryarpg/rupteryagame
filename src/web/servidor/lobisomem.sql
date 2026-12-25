-- Lobisomem de volta como monstro (pedido do dono, 25/12/2026): no fundo do Bosque de Sylvaren (10–20), no lugar de sete dos dezoito kobolds
-- do segundo trecho. Vira o mais forte do Bosque, no nível 20, com o espólio dele. As outras vagas ficam como estão.
-- As cópias do Bosque (mapas-copias.sql) são apagadas e renascem do mapa novo. Nenhuma conta, personagem ou item é alterado.
-- Se uma vaga não for a esperada, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-lobisomem.sql.
do $migration$
declare v int[]:=array[15126,15128,15130,15131,15132,15133,15135];
begin
  if (select count(*) from rp_pixel_private.olimpo_spawns where i=any(v) and kind in('kob','w_wolf') and hy/64=12)<>7 then raise exception 'lobisomem: as vagas do Bosque mudaram'; end if;
  if not exists(select from rp_pixel_private.cat_criaturas where id='w_wolf') then raise exception 'lobisomem: falta a ficha dele'; end if;
  update rp_pixel_private.cat_criaturas set nivel=20,xp=242,ouro=44,unidades=484,vida=605,def=23,mdef=18 where id='w_wolf';
  delete from rp_pixel_private.cat_espolio where criatura='w_wolf';
  insert into rp_pixel_private.cat_espolio(criatura,item,chance) values('w_wolf','pele-de-cervo',0.3),('w_wolf','barra-de-prata',0.04);
  if exists(select from rp_pixel_private.olimpo_spawns where i=any(v) and kind<>'w_wolf') then
    update rp_pixel_private.olimpo_spawns set kind='w_wolf',maxhp=484,hp=null,x=null,y=null,wakes=null,generation=generation+1 where i=any(v);
    delete from rp_pixel_private.olimpo_spawns where i>=100000 and hy/64=12;
  end if;
end $migration$;
