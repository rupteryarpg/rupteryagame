-- Condado das Colinas: andar 13 (y de 26624 a 28160), chegada pelo portal da Estrada Leste nos Arredores.
-- Abre o andar 13 para a posição dos jogadores, aceita a chegada na casa (5,23) do Condado
-- e troca o nome da área 13 (antes "plain", o Mapa livre, que passa para o andar 14 e não é visitável).
-- A volta é pelo arco do oeste, que leva à praça da cidade (já aceita pelo servidor).
do $migration$
declare d text; n text;
begin
  alter table rp_pixel_private.players drop constraint if exists players_y_check;
  alter table rp_pixel_private.players add constraint players_y_check check (
    ((y >= 0) and ((y < 3360) or (y >= 4480 and y < 6016) or (y >= 7040 and y < 8576) or (y >= 9600 and y < 11136)))
    or ((y >= 0) and (y < 28160) and (mod(floor(y)::integer, 2048) < 1536)));

  select pg_get_functiondef('rp_pixel_private.world_command'::regproc) into d;
  n := replace(d, 'yy>=0 and yy<26112 and', 'yy>=0 and yy<28160 and');
  n := replace(n, '(1040,25360),', '(1040,25360),(176,27376),');
  if n = d or position('(176,27376)' in n) = 0 or position('yy<28160' in n) = 0 then
    raise exception 'world_command mudou: confira os trechos antes de aplicar';
  end if;
  execute n;

  insert into rp_pixel_private.cat_areas(id,chave,nivel,caca,xp,ouro) values
    (13,'condado',1,false,1,1),(14,'plain',1,false,1,1)
  on conflict (id) do update set chave=excluded.chave,nivel=excluded.nivel,caca=excluded.caca,xp=excluded.xp,ouro=excluded.ouro;
end $migration$;
