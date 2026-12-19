-- Pontos de habilidade e XP pela diferença de nível (ideias do Ragnarok).
-- Pontos: 1 a cada 5 níveis. Q, E, R e F vão do grau 1 ao 10 (E, R e F só depois de liberadas: nível 5, 15 e 20).
--   Guardados no personagem em `graus` ({"q":3,...}). Cada grau a mais soma 6% ao que a habilidade faz (dano, cura ou duração);
--   aqui o servidor aumenta o teto de força aceito daquela habilidade na mesma proporção.
--   Refazer (`refazer_graus`): na vila; a primeira vez é grátis, depois 100 de ouro por nível.
-- XP pela diferença de nível: monstro acima de você dá +2% por nível (até +20%); até 10 níveis abaixo, 100%;
--   de 11 a 30 abaixo, cai 3,5% por nível (até 30%); mais de 30 abaixo, 10%. Só na caça: ouro, itens, Ecos e salas de chefe não mudam.
-- Não altera contas, personagens nem itens. Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
create or replace function rp_pixel_private.xp_por_nivel(heroi int,monstro int) returns numeric language sql immutable set search_path='' as $f$
  select case when monstro>heroi then 1+least(10,monstro-heroi)*.02
              when heroi-monstro<=10 then 1
              when heroi-monstro<=30 then 1-(heroi-monstro-10)*.035
              else .1 end::numeric
$f$;
revoke all on function rp_pixel_private.xp_por_nivel(int,int) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
 -- 1. Teto de força da habilidade cresce com o grau.
 src:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure);
 if position($a$f->'graus'$a$ in src)=0 then
  antes:=src;
  src:=replace(src,$a$espera:=h.recarga;forca:=h.por_alvo;$a$,$b$espera:=h.recarga;forca:=h.por_alvo*(1+.06*(least(10,greatest(1,coalesce((f->'graus'->>k)::int,1)))-1));$b$);
  if src=antes then raise exception 'graus: registrar_usos mudou'; end if;
  execute src;
 end if;

 -- 2. jogo_command: passa os graus junto da ficha; ops aprender e refazer_graus.
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position($a$op='aprender'$a$ in src)=0 then
  antes:=src;
  src:=replace(src,$a$registrar_usos(st,ch,f||jsonb_build_object('nivel',(c->>'level')::int),$a$,
                   $b$registrar_usos(st,ch,f||jsonb_build_object('nivel',(c->>'level')::int,'graus',coalesce(c->'graus','{}'::jsonb)),$b$);
  if src=antes then raise exception 'graus: chamada de registrar_usos mudou'; end if;
  antes:=src;
  src:=replace(src,$a$  elsif op='ecos' then
$a$,$b$  elsif op='aprender' then
    -- Ponto de habilidade: 1 a cada 5 níveis; cada tecla vai até o grau 10 e só sobe depois de liberada.
    k:=payload->>'tecla';
    if k is null or k not in('q','e','r','f') then erro:='tecla_invalida';
    elsif (c->>'level')::int<(case k when 'e' then 5 when 'r' then 15 when 'f' then 20 else 1 end) then erro:='nivel_baixo';
    elsif least(10,greatest(1,coalesce((c->'graus'->>k)::int,1)))>=10 then erro:='grau_maximo';
    elsif (c->>'level')::int/5-(select coalesce(sum(least(10,greatest(1,e.value::int))-1),0) from jsonb_each_text(coalesce(c->'graus','{}')) e where e.key in('q','e','r','f'))<1 then erro:='sem_pontos';
    else c:=jsonb_set(c,'{graus}',coalesce(c->'graus','{}')||jsonb_build_object(k,least(10,greatest(1,coalesce((c->'graus'->>k)::int,1)))+1));
      detalhe:=jsonb_build_object('tecla',k,'grau',(c->'graus'->>k)::int);
    end if;
  elsif op='refazer_graus' then
    -- Devolve todos os pontos. Na vila; a primeira vez é grátis, depois 100 de ouro por nível.
    golpe:=case when coalesce((c->>'refez')::int,0)=0 then 0 else 100*(c->>'level')::int end;
    if not na_vila then erro:='longe_da_vila';
    elsif (c->>'gold')::bigint<golpe then erro:='sem_ouro';
    else c:=(c-'graus')||jsonb_build_object('gold',(c->>'gold')::bigint-golpe,'refez',coalesce((c->>'refez')::int,0)+1);detalhe:=jsonb_build_object('custo',golpe);
    end if;
  elsif op='ecos' then
$b$);
  if src=antes then raise exception 'graus: jogo_command mudou'; end if;
  execute src;
 end if;

 -- 3. premiar: XP pela diferença de nível entre o herói e o monstro (só na caça).
 src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,int,int,int,boolean,text,int)'::regprocedure);
 if position('xp_por_nivel' in src)=0 then
  antes:=src;
  src:=replace(src,$a$  ganho_xp:=round(greatest(1,floor(greatest(1,round(base_xp*z.xp*taxa))/partes))*(1+least(20,(serie-1)*4)/100.0));$a$,
                   $b$  ganho_xp:=round(greatest(1,floor(greatest(1,round(base_xp*z.xp*taxa))/partes))*(1+least(20,(serie-1)*4)/100.0));
  if modo='caca' then ganho_xp:=greatest(1,round(ganho_xp*rp_pixel_private.xp_por_nivel(lv,greatest(1,m.nivel)))); end if;$b$);
  if src=antes then raise exception 'graus: premiar mudou'; end if;
  execute src;
 end if;
end $migration$;
