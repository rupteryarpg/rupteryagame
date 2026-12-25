-- Volta de lobisomem.sql: os sete kobolds voltam ao fundo do Bosque e a ficha do Lobisomem volta ao nível 8, sem espólio nem mapa.
-- Rode só depois de voltar o jogo para a versão anterior. O que os jogadores ganharam fica com eles.
do $migration$
declare v int[]:=array[15126,15128,15130,15131,15132,15133,15135];
begin
  update rp_pixel_private.cat_criaturas set nivel=8,xp=110,ouro=20,unidades=243,vida=304,def=12,mdef=10 where id='w_wolf';
  delete from rp_pixel_private.cat_espolio where criatura='w_wolf';
  update rp_pixel_private.olimpo_spawns set kind='kob',maxhp=438,hp=null,x=null,y=null,wakes=null,generation=generation+1 where i=any(v) and kind='w_wolf';
  delete from rp_pixel_private.olimpo_spawns where i>=100000 and hy/64=12;
end $migration$;
