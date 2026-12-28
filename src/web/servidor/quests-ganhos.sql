-- XP, ouro e poções no prêmio das quests (28/12/2026, pedido do dono: "pode por exp e ouro na recompensa das missões. potion de mana e vida também pra
-- galera começar e não ficar tão mal no jogo"). Vêm a mais: as peças, os materiais e os pets de premios.sql continuam como estão.
--  · a tabela é `ganhos`, em premios.json: XP, ouro e poções de cada quest. O servidor paga junto com o resto, na última conversa, uma vez por herói
--  · o XP sobe de nível como na caçada (mesma conta de `premiar`), com mana cheia; o ouro é da conta e fica anotado no livro com o antes e o depois
--  · poção de vida pequena é o contador `pots` e não ocupa lugar; as outras vão para a mochila, depois para o depot. Sem lugar nenhum, nada é pago e o
--    prêmio inteiro espera pelo botão "Receber prêmio"
--  · quem já tinha recebido as peças antes disto recebe só o que faltou, uma vez, pelo mesmo botão (`resto` na resposta diz quais são)
-- Entra depois de premios.sql, e de novo se ele rodar. Rodar de novo não muda nada e não paga de novo (`xp` na coluna `premio` diz que já pagou); se um
-- trecho não bater, nada é aplicado. Nenhuma conta é alterada pelo script. Volta: desfazer-quests-ganhos.sql, antes de desfazer-premios.sql.
-- Só mudar um número: update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{ganhos,q001,ouro}','200') where chave='premios'; e o mesmo em premios.json.
begin;
-- [regras]
insert into rp_pixel_private.cat_config(chave,valor) values('premios',$cfg${"versao":1,"quests":{"q001":{"leva":[["ferro-ritual",5]]},"q005":{"leva":[["ferro-ritual",5],["selo-comum",2]]},"q010":{"itens":["lamina-do-rei-gosma","machado-do-rei-gosma","gemeo-do-rei-gosma","arco-do-rei-gosma","cajado-do-rei-gosma","maca-do-rei-gosma","bastao-do-rei-gosma"],"pets":["lebre","mariposa","camaleao"]},"q015":{"leva":[["ferro-ritual",5],["selo-incomum",2]]},"q020":{"itens":["elmo-do-colosso-partido","peitoral-do-colosso-partido","grevas-do-colosso-partido","manoplas-do-colosso-partido","sabatons-do-colosso-partido","capuz-da-cidade-de-pedra","manto-da-cidade-de-pedra","calcas-da-cidade-de-pedra","luvas-da-cidade-de-pedra","botas-da-cidade-de-pedra"]},"q025":{"leva":[["aco-estelar",3],["selo-incomum",2]]},"q030":{"itens":["anel-dos-chifres-de-asterio","anel-da-estrela-de-asterio","colar-do-fio-do-labirinto"]},"q035":{"leva":[["aco-estelar",4],["selo-raro",2]]},"q040":{"itens":["elmo-do-leviata-palido","peitoral-do-leviata-palido","grevas-do-leviata-palido","luvas-do-leviata-palido","botas-do-leviata-palido","capuz-do-mar-sem-fundo","manto-do-mar-sem-fundo","calcas-do-mar-sem-fundo","luvas-do-mar-sem-fundo","botas-do-mar-sem-fundo"]},"q045":{"leva":[["aco-estelar",5],["selo-arcano",2]]},"q050":{"itens":["elmo-da-guarda-do-grifo","peitoral-da-guarda-do-grifo","grevas-da-guarda-do-grifo","manoplas-da-guarda-do-grifo","botas-da-guarda-do-grifo","chapeu-da-pena-do-grifo","manto-da-pena-do-grifo","calcas-da-pena-do-grifo","luvas-da-pena-do-grifo","botas-da-pena-do-grifo"]}},"ganhos":{"q001":{"xp":200,"ouro":150,"pocoes":[["pocao-de-vida",30],["pocao-de-mana",10]]},"q005":{"xp":700,"ouro":300,"pocoes":[["pocao-de-vida",30],["pocao-de-mana",15]]},"q010":{"xp":1900,"ouro":500,"pocoes":[["pocao-de-vida",40],["pocao-de-mana",20]]},"q015":{"xp":4600,"ouro":750,"pocoes":[["pocao-de-vida",40],["pocao-de-mana",25]]},"q020":{"xp":8600,"ouro":1000,"pocoes":[["pocao-de-vida",50],["pocao-de-mana",30]]},"q025":{"xp":13800,"ouro":1250,"pocoes":[["pocao-de-vida-media",20],["pocao-de-mana-media",20]]},"q030":{"xp":20000,"ouro":1500,"pocoes":[["pocao-de-vida-media",20],["pocao-de-mana-media",20]]},"q035":{"xp":28000,"ouro":1750,"pocoes":[["pocao-de-vida-media",20],["pocao-de-mana-media",20]]},"q040":{"xp":37000,"ouro":2000,"pocoes":[["pocao-de-vida-grande",15],["pocao-de-mana-grande",15]]},"q045":{"xp":47000,"ouro":2250,"pocoes":[["pocao-de-vida-grande",15],["pocao-de-mana-grande",15]]},"q050":{"xp":59000,"ouro":2500,"pocoes":[["pocao-de-vida-grande",20],["pocao-de-mana-grande",20]]}}}$cfg$)
  on conflict(chave) do update set valor=excluded.valor;
-- [/regras]

-- Quests que este herói terminou e ainda têm algo a pagar: tudo, ou só os ganhos.
create or replace function rp_pixel_private.quest_a_receber(me uuid,ch text) returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(w.quest order by w.quest),'[]') from rp_pixel_private.quests w join rp_pixel_private.cat_config g on g.chave='premios' and g.valor->'quests' ? w.quest
    where w.user_id=me and w.heroi=ch and w.feita is not null and (w.premio is null or g.valor->'ganhos' ? w.quest and not w.premio ? 'xp')
$$;
-- As que já deram as peças e só devem os ganhos.
create or replace function rp_pixel_private.quest_resto(me uuid,ch text) returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(w.quest order by w.quest),'[]') from rp_pixel_private.quests w join rp_pixel_private.cat_config g on g.chave='premios' and g.valor->'ganhos' ? w.quest
    where w.user_id=me and w.heroi=ch and w.feita is not null and w.premio is not null and not w.premio ? 'xp'
$$;

-- Paga uma quest terminada: tudo ou nada. Quem chama grava o personagem que volta.
create or replace function rp_pixel_private.quest_premio(inout c jsonb,me uuid,ch text,p_quest text,p_espaco int,out premio jsonb) language plpgsql set search_path='' as $$
declare w rp_pixel_private.quests%rowtype; cfg jsonb; g jsonb; resto boolean; ids text[]:='{}'; q text; itens jsonb:='[]'; no_depot jsonb:='[]'; pet text; antes jsonb:=c;
  pots int:=0; lv int; lv0 int; xp bigint;
begin
  select * into w from rp_pixel_private.quests x where x.user_id=me and x.heroi=ch and x.quest=p_quest for update;
  select s.valor->'quests'->p_quest,s.valor->'ganhos'->p_quest into cfg,g from rp_pixel_private.cat_config s where s.chave='premios';
  if w.quest is null or w.feita is null or cfg is null then premio:='{"erro":"nao_agora"}';return; end if;
  resto:=w.premio is not null and g is not null and not w.premio ? 'xp'; -- recebeu as peças antes de haver XP, ouro e poções
  if w.premio is not null and not resto then premio:='{"erro":"ja_recebeu"}';return; end if;
  if not resto then
    ids:=array(select t.id from jsonb_array_elements_text(coalesce(cfg->'itens','[]')) with ordinality e(v,o) join rp_pixel_private.cat_itens t on t.id=e.v where t.classes is null or ch=any(t.classes) order by e.o)
      ||array(select e.v->>0 from jsonb_array_elements(coalesce(cfg->'leva','[]')) with ordinality e(v,o) cross join lateral generate_series(1,(e.v->>1)::int) order by e.o);
  end if;
  pots:=coalesce((select sum((e.value->>1)::int) from jsonb_array_elements(coalesce(g->'pocoes','[]')) e where e.value->>0='pocao-de-vida'),0);
  ids:=ids||array(select e.v->>0 from jsonb_array_elements(coalesce(g->'pocoes','[]')) with ordinality e(v,o) cross join lateral generate_series(1,(e.v->>1)::int) where e.v->>0<>'pocao-de-vida' order by e.o);
  begin
    foreach q in array ids loop
      if not rp_pixel_private.cheia(c->'bag',q,p_espaco) then c:=rp_pixel_private.guardar(c,q);itens:=itens||to_jsonb(q);
      elsif rp_pixel_private.sobra_no_depot(q) then no_depot:=no_depot||to_jsonb(q);
      else raise exception 'sem_lugar' using errcode='P0R01'; end if;
    end loop;
  exception when sqlstate 'P0R01' then c:=antes;premio:='{"erro":"sem_lugar"}';return; -- o que já tinha ido para o depot volta junto
  end;
  if not resto then
    select e.v into pet from jsonb_array_elements_text(coalesce(cfg->'pets','[]')) e(v) join rp_pixel_private.cat_config s on s.chave='pets' and s.valor->'pets' ? e.v
      where not coalesce(c->'pets'->'tem','[]') ? e.v order by random() limit 1;
    if pet is not null then c:=c||jsonb_build_object('pets',jsonb_build_object('tem',coalesce(c->'pets'->'tem','[]')||to_jsonb(pet),'ativo',coalesce(c->'pets'->>'ativo',pet))); end if;
  end if;
  premio:=jsonb_build_object('quest',p_quest,'itens',itens,'depot',no_depot)||case when pet is null then '{}' else jsonb_build_object('pet',pet) end;
  if g is not null then
    lv:=(c->>'level')::int; lv0:=lv; xp:=(c->>'xp')::bigint+(g->>'xp')::bigint;
    while lv<200 and xp>=rp_pixel_private.proximo_nivel(lv) loop xp:=xp-rp_pixel_private.proximo_nivel(lv);lv:=lv+1; end loop;
    if lv>=200 then xp:=least(xp,rp_pixel_private.proximo_nivel(lv)-1); end if;
    c:=c||jsonb_build_object('level',lv,'xp',xp,'gold',least(1000000000,(c->>'gold')::bigint+(g->>'ouro')::bigint),'pots',least(1000000,(c->>'pots')::int+pots));
    premio:=premio||jsonb_build_object('xp',(g->>'xp')::int,'ouro',(g->>'ouro')::int,'pots',pots,'niveis',lv-lv0);
  end if;
  update rp_pixel_private.quests x set premio=case when resto then w.premio||(quest_premio.premio-'itens'-'depot'-'quest')||jsonb_build_object('resto',itens||no_depot) else quest_premio.premio end
    where x.user_id=me and x.heroi=ch and x.quest=p_quest;
end $$;
revoke all on function rp_pixel_private.quest_a_receber(uuid,text),rp_pixel_private.quest_resto(uuid,text),rp_pixel_private.quest_premio(jsonb,uuid,text,text,int) from public,anon,authenticated;

-- A operação 'quest' passa a gravar o ouro no livro, a mana cheia de quem subiu de nível e a lista `resto`. Cada troca confere que o trecho aparece uma vez só.
do $migracao$
declare src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure); v text[];
begin
  if position('quest_resto(' in src)>0 then return; end if;
  foreach v slice 1 in array array[[$t$        perform rp_pixel_private.anotar(me,ch,'quest',(c->>'gold')::bigint,(c->>'gold')::bigint,premio);
$t$,$t$        if c->'gold' is distinct from c0->'gold' then st:=rp_pixel_private.fechar_caca(st,me,ch,(c0->>'gold')::bigint); end if; -- quests-ganhos.sql
        perform rp_pixel_private.anotar(me,ch,'quest',(c0->>'gold')::bigint,(c->>'gold')::bigint,premio);
$t$],
   [$t$        f:=rp_pixel_private.fazer_ficha(me,ch,c);update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz where user_id=me;
        res:=res||jsonb_build_object('premio',premio,'rev',conta.rev,'heroi',c,'ficha',f);
$t$,$t$        f:=rp_pixel_private.fazer_ficha(me,ch,c);if (premio->>'niveis')::int>0 then st:=st||jsonb_build_object('mp',f->'mp'); end if;
        update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st where user_id=me;
        res:=res||jsonb_build_object('premio',premio,'rev',conta.rev,'heroi',c,'ficha',f)||case when (premio->>'niveis')::int>0 then jsonb_build_object('mp',st->'mp') else '{}' end;
$t$],
   [$t$res||jsonb_build_object('receber',rp_pixel_private.quest_a_receber(me,ch)) else res end;$t$,$t$res||jsonb_build_object('receber',rp_pixel_private.quest_a_receber(me,ch),'resto',rp_pixel_private.quest_resto(me,ch)) else res end;$t$]] loop
    if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'quests-ganhos: jogo_command mudou: %',v[1]; end if;
    src:=replace(src,v[1],v[2]);
  end loop;
  execute src;
end $migracao$;
commit;
