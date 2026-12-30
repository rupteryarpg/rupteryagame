-- Volta a força dos imbuimentos: Impacto 5% por peça e Fonte arcana 4 de mana por segundo por peça (30/12/2026).
-- Desfaz equilibrio-imbuimentos.sql. Vale na próxima ficha de cada herói; nenhuma conta é tocada.
do $equilibrio$
declare
  src text:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  antigo text:=$a$'poder',1+.05*s.power,'regen',3.4+4*s.mana$a$;
  novo text:=$b$'poder',1+.03*s.power,'regen',3.4+case s.mana when 0 then 0 when 1 then 4 when 2 then 6 else 7 end$b$;
begin
  if position(antigo in src)>0 then return; end if;
  if array_length(string_to_array(src,novo),1)<>2 then raise exception 'desfazer-equilibrio-imbuimentos: confira a versão de ficha_base'; end if;
  execute replace(src,novo,antigo);
end $equilibrio$;
