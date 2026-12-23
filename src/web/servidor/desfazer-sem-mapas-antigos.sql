-- Volta de sem-mapas-antigos.sql: devolve as vagas de monstro e o cadastro das áreas dos mapas antigos, como estavam.
-- Rodar de novo não muda nada.
do $migration$
begin
 if to_regclass('rp_pixel_private.copia_mapas_antigos') is null then return; end if;
 insert into rp_pixel_private.olimpo_spawns select (jsonb_populate_record(null::rp_pixel_private.olimpo_spawns,c.linha)).* from rp_pixel_private.copia_mapas_antigos c where c.tipo='vaga' on conflict do nothing;
 update rp_pixel_private.cat_areas a set chave=c.linha->>'chave',nivel=(c.linha->>'nivel')::int,caca=(c.linha->>'caca')::boolean from rp_pixel_private.copia_mapas_antigos c where c.tipo='area' and c.id=a.id;
 drop table rp_pixel_private.copia_mapas_antigos;
end $migration$;
