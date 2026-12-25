-- Desfaz pets-missao.sql: tira os três pets de quest da tabela, a função que os dá, o nível por pet e a trava de venda. Os outros 22 continuam.
-- Fica como está: os itens pet-lebre, pet-mariposa e pet-camaleao em cat_itens e o que os personagens já têm (sem efeito; aplicar de novo devolve).
do $desfazer$
declare src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure); troca text[][]; k int;
begin
  if position('pet_missao' in src)=0 then raise exception 'desfazer-pets-missao: nada a desfazer'; end if;
  troca:=array[
   [$a$(select coalesce(s.valor->'pets'->k->>'nivel',s.valor->>'nivel')::int from$a$,$b$(select (s.valor->>'nivel')::int from$b$],
   [$a$    elsif op='vender' and i.id like 'pet-%' and i.venda=0 then erro:='pet_missao';
$a$,''],
   [$a$      elsif i.id like 'pet-%' and i.venda=0 then erro:='pet_missao';
$a$,'']];
  for k in 1..array_length(troca,1) loop
    if array_length(string_to_array(src,troca[k][1]),1)<>2 then raise exception 'desfazer-pets-missao: trecho % de jogo_command mudou',k; end if;
    src:=replace(src,troca[k][1],troca[k][2]);
  end loop;
  execute src;
end $desfazer$;
drop function if exists rp_pixel_private.pet_missao_dar(jsonb);
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{pets}',(valor->'pets')-'lebre'-'mariposa'-'camaleao') where chave='pets';
create or replace function rp_pixel_private.pet_ficha(f jsonb,c jsonb) returns jsonb language plpgsql stable set search_path to '' as $$
declare g jsonb; e jsonb; k text:=c->'pets'->>'ativo';
begin
  if f is null or k is null or jsonb_typeof(c->'pets'->'tem') is distinct from 'array' or not (c->'pets'->'tem') ? k then return f; end if;
  select valor into g from rp_pixel_private.cat_config where chave='pets';
  e:=g->'pets'->k->'ef';
  if e is null or coalesce((c->>'level')::int,1)<(g->>'nivel')::int then return f; end if;
  return f||jsonb_build_object('pet',e||jsonb_build_object('id',k),
    'crit',least(100,coalesce((f->>'crit')::numeric,0)+coalesce((e->>'crit')::numeric,0)),
    'poder',(f->>'poder')::numeric*(1+coalesce((e->>'dano')::numeric,0)/100),
    'regen',(f->>'regen')::numeric+coalesce((e->>'mana')::numeric,0));
end $$;
