-- Venda automática na caçada (pedido do dono, 29/12/2026): "Hoje a gente não tem como vender item quando tá na hunt [...] Ele decide o que quer vender
-- lá. Aí ele põe e o personagem vai vendendo automaticamente na hunt mesmo".
-- Operação nova `vender_caca`: a mesma conta e o mesmo preço de `vender_lote` (venda-de-tudo.sql), com `pecas` = [[posição, item, quantas], …], só que fora
-- da cidade. Quem escolhe o que vai é a tela (venda-caca.js); aqui se confere peça por peça e se paga o preço do catálogo, então uma página alterada não
-- ganha ouro a mais nem vende o que o jogador cuidou.
-- Nunca sai na caçada: trancado, com jóia encaixada, acima de Raro, forjado, encantado, com Pedra da Guarda, imbuído, peça de um preset, de chefe, de Eco,
-- de quest, poção, material de ofício, selo e pet. Se uma peça da lista for dessas, ou tiver mudado de lugar, nada é vendido.
-- Entra depois de defesas.sql. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-venda-na-caca.sql.
create or replace function rp_pixel_private.fica_na_caca(conta uuid,heroi text,c jsonb,bolsa jsonb,ids int[]) returns boolean language sql stable set search_path to '' as $$
  select exists(select from unnest(ids) z(pos)
    cross join lateral (select bolsa->z.pos->>0 item,bolsa->z.pos->>1 marca) v
    left join rp_pixel_private.cat_itens t on t.id=v.item
    where t.id is null or t.raridade>2 or t.premium or t.eco or t.eco_de is not null or t.fonte is not null or t.base is distinct from t.id or t.venda<1
      or t.slot is null and (t.grupo='Consumíveis' or t.id in('ferro-ritual','aco-estelar','nucleo-de-ruptura','pedra-da-guarda') or t.id like 'selo-%' or t.id like 'pet-%')
      or c->'joias'->v.marca ?| array['en','pe','g']
      or exists(select from rp_pixel_private.star_wallets w where w.owner_id=conta and w.hero=heroi and coalesce((w.marks->v.marca->>'resta')::numeric,0)>0)
      or exists(select from jsonb_array_elements(case when jsonb_typeof(c->'presets')='array' then c->'presets' else '[]' end) s,
        jsonb_each(case when jsonb_typeof(s.value->'e')='object' then s.value->'e' else '{}' end) e where e.value->>1=v.marca))
$$;
revoke all on function rp_pixel_private.fica_na_caca(uuid,text,jsonb,jsonb,int[]) from public,anon,authenticated;

do $migration$
declare src text; v text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('venda-na-caca.sql' in src)>0 then return; end if;
  foreach v slice 1 in array array[
    [$a$  elsif op='vender_lote' then$a$,$b$  elsif op in('vender_lote','vender_caca') then$b$],
    [$a$      elsif falhou then erro:='tem_joias';
      else
        b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(e.value order by e.o) filter(where not (e.o-1)::int=any(ids)),'[]')$a$,
     $b$      elsif falhou then erro:='tem_joias';
      elsif op='vender_caca' and rp_pixel_private.fica_na_caca(me,ch,c,b->'bolsa',ids) then erro:='fica'; -- venda-na-caca.sql
      else
        b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(e.value order by e.o) filter(where not (e.o-1)::int=any(ids)),'[]')$b$],
    [$a$  if erro is not null then null;
  elsif op='equipar' then$a$,$b$  if erro is null and op='vender_caca' and (a.user_id is null or a.y<1536) then erro:='fora_da_caca'; end if;
  if erro is not null then null;
  elsif op='equipar' then$b$],
    [$a$  if op in('vender','descartar','vender_lote') then
    recusas:=case when op='vender_lote' then$a$,$b$  if op in('vender','descartar','vender_lote','vender_caca') then
    recusas:=case when op in('vender_lote','vender_caca') then$b$]] loop
    if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'venda-na-caca: trecho mudou: %',left(v[1],70); end if;
    src:=replace(src,v[1],v[2]);
  end loop;
  execute src;
end $migration$;
