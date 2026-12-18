-- Libera o Monge (monk) no mundo online: aceita a classe ao entrar e na tabela de jogadores.
-- Os números do herói, das habilidades e os itens que ele pode usar vêm do catálogo (rodar catalogo.sql em seguida).
-- Não altera contas, personagens nem itens. Se o trecho não bater, nada é aplicado. Rodar de novo não muda nada.
alter table rp_pixel_private.players drop constraint players_class_id_check;
alter table rp_pixel_private.players add constraint players_class_id_check
  check (class_id = any (array['glad','cent','arch','hammer','lance','pal','sam','mage','pyro','viking','dwarf','clerig','monk']));
do $migra$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
 if position('''clerig'',''monk''' in src)=0 then
  antes:=src;src:=replace(src,$a$not in ('glad','cent','arch','dwarf','viking','pyro','mage','sam','clerig')$a$,$b$not in ('glad','cent','arch','dwarf','viking','pyro','mage','sam','clerig','monk')$b$);
  if src=antes then raise exception 'monge: lista de classes mudou'; end if;
  execute src;
 end if;
end $migra$;
