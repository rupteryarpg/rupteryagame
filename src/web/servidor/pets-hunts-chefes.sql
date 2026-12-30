-- Depois de pets-ecos-faixas. Apenas os pesos das origens abaixo.
do $m$
declare c jsonb; r record; pos int; k text[];
begin
 select valor into strict c from rp_pixel_private.cat_config where chave='pets' for update;
 for r in select * from (values
    ('gosma', 'esgotos', 1500, 2000),
    ('morcego', 'esgotos', 1500, 2000),
    ('raposa', 'bosque', 1500, 2000),
    ('corvo', 'olimpo', 1500, 2000),
    ('gato', 'templo', 1500, 2000),
    ('lobo', 'bosque', 4000, 6666.666666666667),
    ('javali', 'templo', 4000, 6666.666666666667),
    ('javali', 'atrio', 4000, 6666.666666666667),
    ('fogo', 'estige', 4000, 6666.666666666667),
    ('jabuti', 'ceu', 4000, 6666.666666666667),
    ('coruja', 'olimpo', 12000, 20000),
    ('coruja', 'atrio', 10000, 20000),
    ('carneiro', 'templo', 12000, 20000),
    ('carneiro', 'w_rider', 30, 200),
    ('cervo', 'ceu', 10000, 20000),
    ('serpente', 'w_medusa', 30, 200),
    ('serpente', 'estige', 12000, 20000),
    ('olho', 'harpias', 10000, 20000),
    ('cerbero', 'hades', 150000, 200000),
    ('cerbero', 'hades2', 150000, 200000),
    ('cerbero', 'estige', 150000, 200000),
    ('leao', 'muralhas', 150000, 200000),
    ('touro', 'w_minotaur', 500, 1000),
    ('touro', 'templo', 150000, 200000),
    ('grifo', 'w_gryphon', 500, 1000),
    ('grifo', 'coroa', 150000, 200000),
    ('pegaso', 'harpias', 150000, 200000),
    ('pegaso', 'ceu', 150000, 200000),
    ('dragao', 'w_dragon', 2000, 4000),
    ('quimera', 'w_demon', 2000, 4000),
    ('trex', 'd_rex', 500, 4000),
    ('rato', 'legacy', 4000, 6666.666666666667),
    ('jacare', 'esgotos', 4000, 6666.666666666667),
    ('ourico', 'bosque', 4000, 6666.666666666667),
    ('fantasma', 'estige', 4000, 6666.666666666667),
    ('caranguejo', 'cais', 4000, 6666.666666666667),
    ('tatu', 'fundicao', 4000, 6666.666666666667),
    ('broto', 'pomar', 4000, 6666.666666666667),
    ('escorpiao', 'salinas', 4000, 6666.666666666667),
    ('aranha', 'mosteiro', 4000, 6666.666666666667),
    ('burrico', 'caravana', 4000, 6666.666666666667),
    ('foca', 'geleira', 4000, 6666.666666666667),
    ('pombo', 'estacao', 4000, 6666.666666666667),
    ('castor', 'barragem', 4000, 6666.666666666667),
    ('sapo', 'mangueolhos', 4000, 6666.666666666667),
    ('salamandra', 'piche', 10000, 20000),
    ('macaco', 'teatro', 10000, 20000),
    ('ossos', 'jardimossos', 10000, 20000),
    ('abelha', 'enxame', 10000, 20000),
    ('livro', 'arquivo', 10000, 20000),
    ('cavalomarinho', 'recife', 10000, 20000),
    ('gargula', 'invertida', 10000, 20000),
    ('escaravelho', 'poco', 10000, 20000),
    ('mamute', 'ossario', 10000, 20000),
    ('mimico', 'bazar', 10000, 20000),
    ('urubu', 'plague', 10000, 20000),
    ('arara', 'muralhas', 10000, 20000)
 ) as metas(id,origem,antes,depois) loop
   select ord-1 into strict pos from jsonb_array_elements(c->'pets'->r.id->'quedas') with ordinality t(v,ord) where v->>0=r.origem;
   k:=array['pets',r.id,'quedas',pos::text,'1'];
   if (c#>>k)::numeric not in (r.antes,r.depois) then raise exception 'Rever origem % de %',r.origem,r.id;end if;
   c:=jsonb_set(c,k,to_jsonb(r.depois),false);
 end loop;
 update rp_pixel_private.cat_config set valor=c where chave='pets' and valor<>c;
end $m$;
