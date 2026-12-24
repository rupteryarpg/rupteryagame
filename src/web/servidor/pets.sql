-- Pets (pedido do dono, 23/12/2026): 22 companheiros, do Comum ao Lendário, usados a partir do nível 20.
-- As regras (raridade, efeitos, onde caem e a chance) estão em pets.json, a mesma cópia que o jogo usa; aqui entram em cat_config 'pets'.
-- (npm run catalogo; servidor/teste/pets.cjs confere que são iguais). Aplique depois de bigorna.sql.
--  1. O pet cai como item (pet-<nome>) na mochila: dá para adotar, vender no Mercado ou guardar. Quem sorteia é o servidor, em premiar
--     (hunts, salas de chefe e Ecos) e dungeon_bau. Elite multiplica a chance ('elite'). Mochila cheia não perde o pet. Cada queda vai para o livro.
--  2. c.pets = {tem:[...], ativo:'fenix'}. Operações: pet_adotar (da mochila para a coleção), pet_chamar (troca, fora de combate) e
--     pet_guardar (volta para a mochila, para poder vender).
--  3. Efeitos decididos aqui, pela ficha (f.pet): ouro, xp, drop, dano, crítico, mana e dano verdadeiro (ignora defesa e resistência).
--     Os de vida (cura, escudo, esquiva, redução, latido e ressuscitar) e o de movimento ficam no jogo, como toda a vida do herói. Nada vale contra jogadores.
-- Só acrescenta: nenhuma conta, personagem ou item é alterado. Rodar de novo não muda nada, mas rode pets-missao.sql (os três pets de quest) depois. Volta: desfazer-pets.sql.
create table if not exists rp_pixel_private.copia_pets(nome text primary key, def text not null, quando timestamptz not null default clock_timestamp());
alter table rp_pixel_private.copia_pets enable row level security;
revoke all on rp_pixel_private.copia_pets from public,anon,authenticated;
insert into rp_pixel_private.copia_pets(nome,def)
select p.oid::regprocedure::text,pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='rp_pixel_private' and p.proname in('jogo_command','premiar','forca','dungeon_bau','fazer_ficha')
on conflict(nome) do nothing;

insert into rp_pixel_private.cat_config(chave,valor) values('pets',$cfg${"versao":1,"nivel":20,"elite":[1,2,3,5,10],"venda":[300,1000,4000,12000,40000],"pets":{"gosma":{"nome":"Gosma do Esgoto","rank":0,"voa":0,"passiva":"Moeda engolida","ef":{"ouro":3},"quedas":[["esgotos",1500]]},"morcego":{"nome":"Morcego das Galerias","rank":0,"voa":1,"passiva":"Sede miúda","ef":{"cura":1,"espera":6},"quedas":[["esgotos",1500]]},"raposa":{"nome":"Raposa de Sylvaren","rank":0,"voa":0,"passiva":"Faro fino","ef":{"drop":3},"quedas":[["bosque",1500]]},"corvo":{"nome":"Corvo de Altheon","rank":0,"voa":1,"passiva":"Olho no alvo","ef":{"crit":1.5},"quedas":[["olimpo",1500]]},"gato":{"nome":"Gato de Cnossos","rank":0,"voa":0,"passiva":"Sete vidas","ef":{"esquiva":3},"quedas":[["templo",1500]]},"lobo":{"nome":"Lobo de Sylvaren","rank":1,"voa":0,"passiva":"Instinto de caça","ef":{"dano":3},"quedas":[["bosque",4000]]},"javali":{"nome":"Javali de Erimanto","rank":1,"voa":0,"passiva":"Couro grosso","ef":{"reducao":4},"quedas":[["templo",4000],["atrio",4000]]},"fogo":{"nome":"Fogo-fátuo","rank":1,"voa":1,"passiva":"Chama serena","ef":{"mana":2},"quedas":[["estige",4000]]},"jabuti":{"nome":"Jabuti do Éter","rank":1,"voa":0,"passiva":"Casco emprestado","ef":{"escudo":4,"espera_escudo":15},"quedas":[["ceu",4000]]},"coruja":{"nome":"Coruja de Atena","rank":2,"voa":1,"passiva":"Sabedoria","ef":{"xp":6},"quedas":[["olimpo",12000],["atrio",10000]]},"carneiro":{"nome":"Carneiro de Ouro","rank":2,"voa":0,"passiva":"Velocino","ef":{"ouro":10},"quedas":[["templo",12000],["w_rider",30]]},"cervo":{"nome":"Cervo de Cerínia","rank":2,"voa":0,"passiva":"Passo leve","ef":{"move":6,"crit":1},"quedas":[["ceu",10000]]},"serpente":{"nome":"Serpente da Medusa","rank":2,"voa":0,"passiva":"Presa fatal","ef":{"verdadeiro":3},"quedas":[["w_medusa",30],["estige",12000]]},"olho":{"nome":"Olho Errante","rank":2,"voa":1,"passiva":"Tudo vê","ef":{"drop":8},"quedas":[["harpias",10000]]},"cerbero":{"nome":"Cria do Cérbero","rank":3,"voa":0,"passiva":"Latido de Guarda","ef":{"corta":40,"espera_corta":8,"dano":3},"quedas":[["hades",30000],["estige",40000]]},"leao":{"nome":"Leão de Nemeia","rank":3,"voa":0,"passiva":"Pele impenetrável","ef":{"reducao":8,"crit":2},"quedas":[["muralhas",30000]]},"touro":{"nome":"Touro de Bronze","rank":3,"voa":0,"passiva":"Carga de bronze","ef":{"verdadeiro":5,"escudo":4,"espera_escudo":15},"quedas":[["w_minotaur",80],["templo",40000]]},"grifo":{"nome":"Filhote de Grifo","rank":3,"voa":1,"passiva":"Garra real","ef":{"crit":4,"drop":6},"quedas":[["w_gryphon",80],["coroa",30000]]},"pegaso":{"nome":"Potro de Pégaso","rank":3,"voa":1,"passiva":"Vento do Éter","ef":{"move":8,"mana":3},"quedas":[["harpias",30000],["ceu",40000]]},"fenix":{"nome":"Fênix","rank":4,"voa":1,"passiva":"Renascer das cinzas","ef":{"ressuscita":40,"espera_ressuscita":600,"cura":3,"espera":6},"quedas":[["bau",250],["eco",250]]},"dragao":{"nome":"Dragãozinho Rubro","rank":4,"voa":1,"passiva":"Fogo verdadeiro","ef":{"verdadeiro":8,"dano":4},"quedas":[["w_dragon",250],["hades",150000]]},"quimera":{"nome":"Quimera","rank":4,"voa":0,"passiva":"Três fomes","ef":{"ouro":15,"drop":12,"xp":8},"quedas":[["w_demon",250],["coroa",150000]]}}}$cfg$::jsonb)
 on conflict(chave) do update set valor=excluded.valor;
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select v.id,v.id,null,20,f.classes,0,true,false,false,null,null,null,v.r,null,null,0,v.venda,null,null,null,'{}'::jsonb
from (select classes from rp_pixel_private.cat_itens where id like 'joia-%' order by id limit 1) f,(values
 ('pet-gosma',0,300),
 ('pet-morcego',0,300),
 ('pet-raposa',0,300),
 ('pet-corvo',0,300),
 ('pet-gato',0,300),
 ('pet-lobo',1,1000),
 ('pet-javali',1,1000),
 ('pet-fogo',1,1000),
 ('pet-jabuti',1,1000),
 ('pet-coruja',2,4000),
 ('pet-carneiro',2,4000),
 ('pet-cervo',2,4000),
 ('pet-serpente',2,4000),
 ('pet-olho',2,4000),
 ('pet-cerbero',3,12000),
 ('pet-leao',3,12000),
 ('pet-touro',3,12000),
 ('pet-grifo',3,12000),
 ('pet-pegaso',3,12000),
 ('pet-fenix',4,40000),
 ('pet-dragao',4,40000),
 ('pet-quimera',4,40000)) v(id,r,venda)
on conflict(id) do update set raridade=excluded.raridade,venda=excluded.venda,nivel=excluded.nivel,classes=excluded.classes;

-- Efeitos do pet que está com o herói, somados à ficha.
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
-- Sorteio: quais pets caem de `onde` (chave da hunt, chefe da sala, 'eco' ou 'bau'), com a chance vezes `vezes`.
create or replace function rp_pixel_private.pet_sorteio(onde text,vezes numeric) returns text[] language sql volatile set search_path to '' as $$
  select coalesce(array_agg('pet-'||q.id),'{}') from (select p.key id,(e.value->>1)::numeric um_em from rp_pixel_private.cat_config s
    cross join lateral jsonb_each(s.valor->'pets') p cross join lateral jsonb_array_elements(p.value->'quedas') e where s.chave='pets' and e.value->>0=onde) q
  where random()*q.um_em<vezes
$$;
revoke all on function rp_pixel_private.pet_ficha(jsonb,jsonb),rp_pixel_private.pet_sorteio(text,numeric) from public,anon,authenticated;

do $migration$
declare src text; troca text[][]; k int;
begin
  -- 1. Ficha.
  if to_regprocedure('rp_pixel_private.ficha_v2(uuid,text,jsonb)') is null then
    alter function rp_pixel_private.fazer_ficha(uuid,text,jsonb) rename to ficha_v2;
    execute $f$create function rp_pixel_private.fazer_ficha(conta uuid,heroi text,c jsonb) returns jsonb
     language sql stable set search_path to '' as $b$ select rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c) $b$$f$;
    revoke all on function rp_pixel_private.fazer_ficha(uuid,text,jsonb),rp_pixel_private.ficha_v2(uuid,text,jsonb) from public,anon,authenticated;
  end if;

  -- 2. Dano verdadeiro: uma parte do ataque que não passa por defesa nem resistência.
  src:=pg_get_functiondef('rp_pixel_private.forca(jsonb,rp_pixel_private.cat_criaturas)'::regprocedure);
  if position('verdadeiro' in src)=0 then
    troca:=array[['/100)) from partes',$b$/100))+coalesce((f->'pet'->>'verdadeiro')::numeric,0)/100*(f->>'atk')::numeric*(f->>'poder')::numeric from partes$b$]];
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1)<>2 then raise exception 'pets: trecho % de forca mudou',k; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end if;

  -- 3. Recompensa: ouro, XP e saque do pet, e a queda de pets.
  src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
  if position('pet_sorteio' in src)=0 then
    troca:=array[
     ['  ganho_ouro:=greatest(1,floor(ganho_ouro::numeric/partes));',$b$  ganho_ouro:=greatest(1,floor(ganho_ouro::numeric/partes));
  -- Pet: a fração vira sorteio, então a média fica exata até nos ganhos pequenos.
  ganho_ouro:=floor(ganho_ouro*(1+coalesce((f->'pet'->>'ouro')::numeric,0)/100)+case when f->'pet' ? 'ouro' then random()::numeric else 0 end);$b$],
     ['  abates:=abates+1;ouro:=least(1000000000,ouro+ganho_ouro);xp:=xp+ganho_xp;',$b$  ganho_xp:=floor(ganho_xp*(1+coalesce((f->'pet'->>'xp')::numeric,0)/100)+case when f->'pet' ? 'xp' then random()::numeric else 0 end);
  taxa:=taxa*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100);
  abates:=abates+1;ouro:=least(1000000000,ouro+ganho_ouro);xp:=xp+ganho_xp;$b$],
     ['  c:=c||jsonb_build_object(''level'',lv,''xp'',xp,''gold'',ouro,''kills'',abates,''pots'',pocoes);',$b$  -- Pets: raros, com chance maior em Elite. Mochila cheia não perde o pet. Fica no livro.
  foreach achado in array rp_pixel_private.pet_sorteio(case modo when 'caca' then z.chave when 'eco' then 'eco' else criatura end,
      taxa*(select (s.valor->'elite'->>greatest(0,least(4,coalesce(grau,0))))::numeric from rp_pixel_private.cat_config s where s.chave='pets')) loop
    c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(achado));itens:=itens||to_jsonb(achado);
    if auth.uid() is not null then perform rp_pixel_private.anotar(auth.uid(),heroi,'pet_caiu',ouro,ouro,jsonb_build_object('item',achado,'criatura',criatura,'modo',modo,'grau',grau)); end if;
  end loop;
  c:=c||jsonb_build_object('level',lv,'xp',xp,'gold',ouro,'kills',abates,'pots',pocoes);$b$]];
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1)<>2 then raise exception 'pets: trecho % de premiar mudou',k; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end if;

  -- 3b. O bônus de drop do pet também vale para o equipamento dos chefes (24/12/2026). Volta: desfazer-pets-chefes.sql.
  src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
  if position('then .20*(1+' in src)=0 then
    troca:=array[
     ['t.fonte=criatura and t.base=t.id and random()<t.chance loop',$b$t.fonte=criatura and t.base=t.id and random()<least(1,t.chance*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100)) loop$b$],
     ['random()<(case when m.chefe then .20 else',$b$random()<(case when m.chefe then .20*(1+coalesce((f->'pet'->>'drop')::numeric,0)/100) else$b$]];
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1)<>2 then raise exception 'pets: trecho % do saque de chefe mudou',k; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end if;

  -- 4. Baú do Premier.
  src:=pg_get_functiondef('rp_pixel_private.dungeon_bau(jsonb,text,jsonb,integer,integer)'::regprocedure);
  if position('pet_sorteio' in src)=0 then
    troca:=array[['  c:=c||jsonb_build_object(''gold'',least(1000000000,(c->>''gold'')::bigint+ouro));',$b$  foreach q in array rp_pixel_private.pet_sorteio('bau',1+coalesce((f->'pet'->>'drop')::numeric,0)/100) loop
    c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(q));itens:=itens||to_jsonb(q);
  end loop;
  c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+ouro));$b$]];
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1)<>2 then raise exception 'pets: trecho % de dungeon_bau mudou',k; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end if;

  -- 5. Operações do jogador.
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('pet_adotar' in src)=0 then
    src:=replace(src,$a$ and t.id not like 'joia-%'$a$,$b$ and t.id not like 'joia-%' and t.id not like 'pet-%'$b$);
    if array_length(string_to_array(src,$a$t.id not like 'pet-%'$a$),1)<>3 then raise exception 'pets: venda de espólio mudou'; end if;
    troca:=array[
     [$a$if op in('equipar','vender','usar','descartar') then$a$,$b$if op in('equipar','vender','usar','descartar','pet_adotar') then$b$],
     [$a$op in('equipar','retirar','auto_equipar','forjar') and agora-$a$,$b$op in('equipar','retirar','auto_equipar','forjar','pet_adotar','pet_chamar','pet_guardar') and agora-$b$],
     [$a$'infundir','encantar_rolar','encantar_escolher') then
    f:=$a$,$b$'infundir','encantar_rolar','encantar_escolher','pet_adotar','pet_chamar','pet_guardar') then
    f:=$b$],
     [$a$  elsif op='vender_espolio' then$a$,$b$  elsif op='pet_adotar' then
    -- Da mochila para a coleção do herói. O primeiro já vem junto.
    k:=substr(i.id,5);
    if i.id not like 'pet-%' then erro:='mudou';
    elsif (c->>'level')::int<coalesce((select (s.valor->>'nivel')::int from rp_pixel_private.cat_config s where s.chave='pets'),20) then erro:='pet_nivel';
    elsif coalesce(c->'pets'->'tem','[]') ? k then erro:='pet_repetido';
    else
      b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n);
      c:=c||jsonb_build_object('pets',jsonb_build_object('tem',coalesce(c->'pets'->'tem','[]')||to_jsonb(k),'ativo',coalesce(c->'pets'->>'ativo',k)));
      detalhe:=jsonb_build_object('pet',k);
    end if;
  elsif op in('pet_chamar','pet_guardar') then
    k:=nullif(payload->>'pet','');
    if k is not null and not coalesce(c->'pets'->'tem','[]') ? k or k is null and op='pet_guardar' then erro:='sem_pet';
    elsif op='pet_chamar' then c:=c||jsonb_build_object('pets',jsonb_build_object('tem',coalesce(c->'pets'->'tem','[]'),'ativo',k));detalhe:=jsonb_build_object('pet',k);
    elsif rp_pixel_private.cheia(rp_pixel_private.ids(b->'bolsa'),'pet-'||k,(f->>'espacos')::int) then erro:='cheia';
    else
      b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array('pet-'||k,null)));
      c:=c||jsonb_build_object('pets',jsonb_build_object('tem',(c->'pets'->'tem')-k,'ativo',nullif(c->'pets'->>'ativo',k)));
      detalhe:=jsonb_build_object('pet',k);
    end if;
  elsif op='vender_espolio' then$b$]];
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1)<>2 then raise exception 'pets: trecho % de jogo_command mudou',k; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end if;
end $migration$;
