-- Mecânicas dos chefes de sala (pedido do dono, 24/12/2026: "eu quero que cada boss seja unico a sua maneira").
-- Cada chefe tem uma mecânica que só ele faz, e quem conta o tempo e diz se deu certo é o servidor. Assim ela aparece igual em todas as
-- telas, continua se quem move o chefe sair ou cair, e não depende do que cada jogo diz que aconteceu.
--   ovos     Grifo Real            três ovos; o que não for quebrado a tempo vira uma harpia
--   almas    Cavaleiro sem Cabeça  almas andam até ele (jogadores + 2); quem encosta solta a alma, a que chega cura o Cavaleiro
--   touro    Minotauro             investe contra um jogador (uma vez por jogador, até 3); com uma coluna no caminho, bate nela e fica tonto
--   gorgona  Medusa                um espelho a cada 3 jogadores; com alguém em cada um, o olhar volta para ela
--   meteoro  Dragão Ancião         um círculo; o meteoro divide a força entre todos os que estiverem dentro
--   pilares  Senhor do Abismo      um pilar por jogador vivo; todos cheios ao mesmo tempo por 3 s
-- Deu certo: o chefe fica tonto e leva mais dano (tonto, vulneravel). Errou: cada jogo tira do próprio herói a parte da vida que está em
-- chefes.json (dor), como já é com todo golpe de monstro; cura do chefe e harpias são daqui.
-- Os números estão em chefes.json, a mesma cópia que o jogo usa. Para mudar sem migração: cat_config 'chefes' entra por cima
-- (ex.: {"ligado":false} desliga as mecânicas).
-- Só começa se todos na sala estiverem no jogo novo (boss_members.versao). Quem ainda está com a página antiga aberta luta como antes.
-- Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-chefes-mecanicas.sql.
alter table rp_pixel_private.boss_rooms add column if not exists mec jsonb,add column if not exists maxhp int;
alter table rp_pixel_private.boss_members add column if not exists versao int not null default 1;

create or replace function rp_pixel_private.chefe_regras() returns jsonb language sql stable set search_path to '' as $$
  select $cfg${"versao":1,"ligado":true,"primeira":14,"espera":30,"esperaFuria":22,"tonto":5,"vulneravel":30,"centro":[1040,784],
 "w_gryphon":{"k":"ovos","seg":15,"n":3,"forca":4,"harpia":7,"max":6},
 "w_rider":{"k":"almas","mais":2,"passo":52,"longe":480,"toque":110,"cura":3,"dor":6},
 "w_minotaur":{"k":"touro","seg":6,"vezes":3,"dor":[55,35]},
 "w_medusa":{"k":"gorgona","seg":7.5,"por":3,"alcance":54,"dor":35,"pedra":2.5},
 "w_dragon":{"k":"meteoro","seg":9,"rx":88,"ry":66,"dor":[12,50]},
 "w_demon":{"k":"pilares","seg":13,"segura":3,"alcance":30,"cura":4,"dor":50}}$cfg$::jsonb||coalesce((select valor from rp_pixel_private.cat_config where chave='chefes'),'{}')
$$;

-- Um passo da mecânica, dentro do pedido `fight` (a linha da sala já está travada). dano: o golpe de quem pediu no chefe.
-- mec: {n: quantas já houve, prox: quando começa a próxima, k, t0, fim, o: peças, alvo, tonto: até quando, mobs: harpias, res: como acabou a última}
-- Posições em px da sala (x de 384 a 1664, y de 560 a 1008), como em boss_members. Tempos em ms, no relógio do servidor.
create or replace function rp_pixel_private.chefe_mec(r rp_pixel_private.boss_rooms,me uuid,payload jsonb,dano int,t timestamptz) returns rp_pixel_private.boss_rooms
language plpgsql volatile set search_path to '' as $$
declare
  ms bigint:=floor(extract(epoch from t)*1000); q jsonb:=coalesce(r.mec,'{}'); g jsonb:=rp_pixel_private.chefe_regras(); b jsonb; gente jsonb; vivos int; todos boolean;
  k text; o jsonb; e jsonb; novo jsonb:='[]'; res jsonb; n int; i int; s int; falta int; u numeric; x numeric; cx numeric; cy numeric; px numeric; py numeric; d numeric; a numeric;
  pos int[]; fecha boolean:=false; ok boolean:=false; col jsonb; quem jsonb;
begin
  b:=g->r.boss;
  if coalesce((q->>'tonto')::bigint,0)>ms then dano:=round(dano*(1+(g->>'vulneravel')::numeric/100)); end if;
  r.health:=greatest(0,r.health-dano);
  if r.health=0 or b is null or not coalesce((g->>'ligado')::boolean,true) then r.mec:=null; return r; end if;
  select count(*),coalesce(bool_and(m.versao>=2),false),coalesce(jsonb_agg(jsonb_build_object('id',m.player,'x',m.x,'y',m.y,'anda',m.walking) order by m.player),'[]') into vivos,todos,gente
    from rp_pixel_private.boss_members m where m.run=r.run and m.life>0 and m.seen>t-interval '3 seconds';

  -- Harpias já nascidas: o golpe tira vida; quem move o chefe diz onde elas estão.
  if jsonb_array_length(coalesce(q->'mobs','[]'))>0 then
    for e in select value from jsonb_array_elements(q->'mobs') loop
      select (e->>'h')::numeric-coalesce(sum((z->>1)::numeric),0) into u from jsonb_array_elements(coalesce(payload->'pecas','[]')) z where z->>0=e->>'i';
      if u<=0 then continue; end if;
      if me=r.driver and jsonb_typeof(payload->'bando')='array' then
        select z into col from jsonb_array_elements(payload->'bando') z where z->>0=e->>'i' limit 1;
        if found then e:=e||jsonb_build_object('x',greatest(384,least(1664,(col->>1)::int)),'y',greatest(560,least(1008,(col->>2)::int)),'f',coalesce((col->>3)::boolean,false)); end if;
      end if;
      novo:=novo||jsonb_build_array(e||jsonb_build_object('h',round(u)));
    end loop;
    q:=q||jsonb_build_object('mobs',novo);
  end if;

  k:=q->>'k';
  if k is null then
    -- ───── Hora da próxima ─────
    -- Conta a partir do primeiro golpe no chefe. Depois, um intervalo entre o fim de uma e o começo da outra, menor abaixo de metade da vida.
    if q->'prox' is null and r.health<coalesce(r.maxhp,r.health+1) then q:=q||jsonb_build_object('n',0,'e',0,'mobs','[]'::jsonb,'prox',ms+round((g->>'primeira')::numeric*1000)); end if;
    if not todos or vivos=0 or coalesce((q->>'prox')::bigint,ms+1)>ms then r.mec:=nullif(q,'{}'); return r; end if;
    k:=b->>'k';n:=(q->>'n')::int+1;o:='[]';s:=case when random()<.5 then -1 else 1 end;
    q:=q||jsonb_build_object('n',n,'k',k,'t0',ms,'fim',ms+round(coalesce((b->>'seg')::numeric,12)*1000));
    cx:=(g->'centro'->>0)::numeric;cy:=(g->'centro'->>1)::numeric;
    -- Fora os ovos, o chefe volta para o meio da sala e só faz isso até acabar.
    if k<>'ovos' then r.pose:=jsonb_build_array(cx,cy,false,null); end if;
    if k='ovos' then
      -- A vida dos ovos e das harpias acompanha a força de todos os que estão na luta (u: um golpe comum de cada um, somados).
      select greatest(1,coalesce(sum(greatest(1,rp_pixel_private.forca(c.ficha,cr))),1)) into u from rp_pixel_private.boss_members m
        join rp_pixel_private.combate c on c.user_id=m.player join rp_pixel_private.cat_criaturas cr on cr.id=r.boss
        where m.run=r.run and m.life>0 and m.seen>t-interval '3 seconds' and c.ficha is not null;
      i:=greatest(20,least(43,floor(coalesce((r.pose->>0)::numeric,cx)/32)::int));u:=round(u);a:=round(u*(b->>'forca')::numeric);
      select jsonb_agg(jsonb_build_object('i',n*10+z,'x',(i+(array[-5,1,6])[z]*s)*32+16,'y',(array[23,26,24])[z]*32+16,'h',a,'m',a)) into o from generate_series(1,(b->>'n')::int) z;
      q:=q||jsonb_build_object('u',u);
    elsif k='almas' then
      -- Chegam dos dois lados, uma atrás da outra. t: quando começa a andar.
      select jsonb_agg(jsonb_build_object('i',n*10+z,'x',cx+(b->>'longe')::int*s*(case when z%2=1 then -1 else 1 end),'y',(22+(z*2+n)%5)*32+16,
        's',s*(case when z%2=1 then -1 else 1 end),'t',ms+800+((z-1)/2)*1700+(z%2)*500)) into o from generate_series(1,vivos+(b->>'mais')::int) z;
      select q||jsonb_build_object('fim',max((z->>'t')::bigint)+round((b->>'longe')::numeric/(b->>'passo')::numeric*1000)) into q from jsonb_array_elements(o) z;
    elsif k='touro' then
      falta:=least(vivos,(b->>'vezes')::int);
      select jsonb_agg(jsonb_build_object('i',n*10+z,'x',(32+(array[-6,6,-12,12])[z]*s)*32+16,'y',(23+floor(random()*3)::int)*32+16)) into o from generate_series(1,falta+1) z;
      q:=q||jsonb_build_object('vez',1,'de',falta,'b',jsonb_build_array(cx,cy),'alvo',gente->(floor(random()*vivos)::int)->>'id');
    elsif k='gorgona' then
      select jsonb_agg(jsonb_build_object('i',n*10+z,'x',(32+s*(case z when 1 then 7 else -7 end))*32+16,'y',(23+floor(random()*3)::int)*32+16,'c',false)) into o
        from generate_series(1,least(2,ceil(vivos/(b->>'por')::numeric)::int)) z;
    elsif k='meteoro' then
      o:=jsonb_build_array(jsonb_build_object('i',n*10+1,'x',(32+s*(7+floor(random()*3)::int))*32+16,'y',24*32+16));q:=q||'{"c":0}';
    else
      -- Um pilar por jogador, longe um do outro: ninguém enche dois.
      n:=least(5,vivos);pos:=case n when 1 then array[6] when 2 then array[-6,6] when 3 then array[-10,-4,7] when 4 then array[-12,-5,5,12] else array[-13,-7,-2,6,13] end;
      select jsonb_agg(jsonb_build_object('i',(q->>'n')::int*10+z,'x',(32+s*pos[z])*32+16,'y',(case when abs(pos[z])<4 then 26 else 22+floor(random()*5)::int end)*32+16,'c',false)) into o from generate_series(1,n) z;
      q:=q||jsonb_build_object('c',0,'ult',ms);
    end if;
    r.mec:=q||jsonb_build_object('o',o);return r;
  end if;

  -- ───── Em andamento ─────
  o:=q->'o';novo:='[]';
  if k='ovos' then
    falta:=0;
    for e in select value from jsonb_array_elements(o) loop
      select greatest(0,(e->>'h')::numeric-coalesce(sum((z->>1)::numeric),0)) into u from jsonb_array_elements(coalesce(payload->'pecas','[]')) z where z->>0=e->>'i';
      if u>0 then falta:=falta+1; end if;
      novo:=novo||jsonb_build_array(e||jsonb_build_object('h',round(u)));
    end loop;
    if falta=0 or ms>=(q->>'fim')::bigint then
      fecha:=true;ok:=falta=0;res:=jsonb_build_object('falta',falta);u:=round((q->>'u')::numeric*(b->>'harpia')::numeric);col:=coalesce(q->'mobs','[]');
      -- Cada ovo inteiro vira uma harpia no lugar dele, até o limite da sala.
      for e in select value from jsonb_array_elements(novo) where (value->>'h')::numeric>0 loop
        if jsonb_array_length(col)<(b->>'max')::int then col:=col||jsonb_build_array(jsonb_build_object('i',e->'i','x',e->'x','y',e->'y','f',false,'h',u,'m',u)); end if;
      end loop;
      q:=q||jsonb_build_object('mobs',col);
    end if;
  elsif k='almas' then
    -- a: solta (1) ou chegou nele (0). Sem a, ainda está andando. Quem encosta avisa (toca), e aqui se confere se estava mesmo perto dela.
    falta:=0;select z.value into quem from jsonb_array_elements(gente) z where z.value->>'id'=me::text;
    for e in select value from jsonb_array_elements(o) loop
      if e->'a' is null then
        x:=(e->>'x')::numeric-(e->>'s')::numeric*greatest(0,ms-(e->>'t')::bigint)*(b->>'passo')::numeric/1000;
        if coalesce(payload->'toca','[]') @> jsonb_build_array(e->'i') and abs((quem->>'x')::numeric-x)<=(b->>'toque')::numeric
          and abs((quem->>'y')::numeric-(e->>'y')::numeric)<=(b->>'toque')::numeric*.6 then e:=e||'{"a":1}';
        elsif ms>=(e->>'t')::bigint+(b->>'longe')::numeric/(b->>'passo')::numeric*1000+350 then
          e:=e||'{"a":0}';r.health:=least(coalesce(r.maxhp,r.health),r.health+round(coalesce(r.maxhp,r.health)*(b->>'cura')::numeric/100));
        else falta:=falta+1; end if;
      end if;
      novo:=novo||jsonb_build_array(e);
    end loop;
    if falta=0 then fecha:=true;select count(*) into falta from jsonb_array_elements(novo) z where z->>'a'='0';ok:=falta=0;res:=jsonb_build_object('falta',falta); end if;
  elsif k='touro' then
    novo:=o;cx:=(q->'b'->>0)::numeric;cy:=(q->'b'->>1)::numeric;
    select z.value into quem from jsonb_array_elements(gente) z where z.value->>'id'=q->>'alvo';
    if q->'pausa' is not null then
      if ms>=(q->>'pausa')::bigint then
        if (q->>'vez')::int>=(q->>'de')::int then fecha:=true;
        else
          -- Próxima investida, de onde ele parou, contra outro jogador.
          select coalesce((select z->>'id' from jsonb_array_elements(gente) z where z->>'id'<>q->>'alvo' order by random() limit 1),q->>'alvo') into k;
          q:=(q-'pausa')||jsonb_build_object('vez',(q->>'vez')::int+1,'alvo',k,'t0',ms,'fim',ms+4800);
        end if;
      end if;
    elsif quem is null then
      -- Quem ele mirava caiu ou saiu: mira outro e dá tempo de reagir.
      if vivos>0 then q:=q||jsonb_build_object('alvo',gente->(floor(random()*vivos)::int)->>'id','fim',greatest((q->>'fim')::bigint,ms+3500)); end if;
    elsif ms>=(q->>'fim')::bigint then
      px:=(quem->>'x')::numeric-cx;py:=(quem->>'y')::numeric-cy;d:=greatest(1,sqrt(px*px+py*py));px:=px/d;py:=py/d;
      -- A primeira coluna inteira entre ele e o jogador, na linha da investida.
      select z.value,((z.value->>'x')::numeric-cx)*px+((z.value->>'y')::numeric-cy)*py into e,a from jsonb_array_elements(o) z
        where z.value->'a' is null and abs(((z.value->>'x')::numeric-cx)*py-((z.value->>'y')::numeric-cy)*px)<=36
          and ((z.value->>'x')::numeric-cx)*px+((z.value->>'y')::numeric-cy)*py between 20 and d+10 order by 2 limit 1;
      ok:=found;
      if ok then
        a:=greatest(0,a-34);select jsonb_agg(case when z->'i'=e->'i' then z||'{"a":1}' else z end order by ord) into novo from jsonb_array_elements(o) with ordinality w(z,ord);
        q:=q||jsonb_build_object('tonto',ms+round((g->>'tonto')::numeric*1000),'pausa',ms+round((g->>'tonto')::numeric*1000)+300);
      else a:=d+110;q:=q||jsonb_build_object('pausa',ms+2300); end if;
      px:=round(greatest(400,least(1648,cx+px*a)));py:=round(greatest(720,least(848,cy+py*a)));
      q:=q||jsonb_build_object('b',jsonb_build_array(px,py),'e',(q->>'e')::int+1,'res',jsonb_build_object('k','touro','ok',ok,'t',ms,'alvo',q->'alvo','de',jsonb_build_array(cx,cy),'ate',jsonb_build_array(px,py),'col',case when ok then e->'i' end));
    end if;
    k:='touro';ok:=false;
  elsif k='gorgona' then
    col:='[]';
    for e in select value from jsonb_array_elements(o) loop
      select z.value->'id' into quem from jsonb_array_elements(gente) z where abs((z.value->>'x')::numeric-(e->>'x')::numeric)<=(b->>'alcance')::numeric
        and abs((z.value->>'y')::numeric-(e->>'y')::numeric)<=(b->>'alcance')::numeric*.7 and not col @> jsonb_build_array(z.value->'id') limit 1;
      if found then col:=col||jsonb_build_array(quem); end if;
      novo:=novo||jsonb_build_array(e||jsonb_build_object('c',found));
    end loop;
    if ms>=(q->>'fim')::bigint then fecha:=true;ok:=jsonb_array_length(col)>=jsonb_array_length(o);res:=jsonb_build_object('quem',col); end if;
  elsif k='meteoro' then
    e:=o->0;novo:=o;
    select coalesce(jsonb_agg(z->'id'),'[]') into col from jsonb_array_elements(gente) z where power(((z->>'x')::numeric-(e->>'x')::numeric)/(b->>'rx')::numeric,2)+power(((z->>'y')::numeric-(e->>'y')::numeric)/(b->>'ry')::numeric,2)<=1;
    n:=jsonb_array_length(col);q:=q||jsonb_build_object('c',n);
    if ms>=(q->>'fim')::bigint then
      -- A força é a mesma para o grupo todo: quanto menos gente dentro, mais cada um leva. Quem ficou fora leva o tanto cheio.
      fecha:=true;ok:=n>0 and n>=vivos;
      res:=jsonb_build_object('quem',col,'dentro',least((b->'dor'->>1)::numeric,ceil((b->'dor'->>0)::numeric*vivos/greatest(1,n))),'fora',b->'dor'->1);
    end if;
  else
    -- Cheio: alguém vivo e parado em cima. Os pilares de quem caiu somem.
    n:=0;falta:=greatest(1,vivos);
    for e in select value from jsonb_array_elements(o) loop
      select true into ok from jsonb_array_elements(gente) z where not (z->>'anda')::boolean and abs((z->>'x')::numeric-(e->>'x')::numeric)<=(b->>'alcance')::numeric
        and abs((z->>'y')::numeric-(e->>'y')::numeric)<=(b->>'alcance')::numeric limit 1;
      ok:=coalesce(ok,false);if ok then n:=n+1; end if;novo:=novo||jsonb_build_array(e||jsonb_build_object('c',ok));
    end loop;
    if jsonb_array_length(novo)>falta then
      select jsonb_agg(z.v order by z.ord) into novo from (select w.v,w.ord from jsonb_array_elements(novo) with ordinality w(v,ord) order by (w.v->>'c')::boolean desc,w.ord limit falta) z; end if;
    d:=least(400,ms-coalesce((q->>'ult')::bigint,ms));a:=coalesce((q->>'c')::numeric,0);
    a:=case when n>=jsonb_array_length(novo) then a+d else greatest(0,a-d) end;ok:=a>=(b->>'segura')::numeric*1000;
    q:=q||jsonb_build_object('c',a,'ult',ms);
    if ok or ms>=(q->>'fim')::bigint then
      fecha:=true;res:=jsonb_build_object('falta',jsonb_array_length(novo)-n);
      if not ok then r.health:=least(coalesce(r.maxhp,r.health),r.health+round(coalesce(r.maxhp,r.health)*(b->>'cura')::numeric/100)); end if;
    end if;
  end if;
  if k<>'ovos' then r.pose:=case when k='touro' then jsonb_build_array(q->'b'->0,q->'b'->1,false,null) else jsonb_build_array(g->'centro'->0,g->'centro'->1,false,null) end; end if;
  if not fecha then r.mec:=q||jsonb_build_object('o',novo);return r; end if;
  if res is not null then
    -- Como acabou. e conta os fins: cada tela toca cada um uma vez só.
    q:=q||jsonb_build_object('e',(q->>'e')::int+1,'res',res||jsonb_build_object('k',k,'ok',ok,'t',ms,'n',q->'n'));
    if ok then q:=q||jsonb_build_object('tonto',ms+round((g->>'tonto')::numeric*1000)); end if;
  end if;
  r.mec:=(q-'k'-'o'-'c'-'ult'-'t0'-'fim'-'vez'-'de'-'b'-'alvo'-'pausa'-'u')
    ||jsonb_build_object('prox',ms+round((g->>(case when r.health*2<coalesce(r.maxhp,0) then 'esperaFuria' else 'espera' end))::numeric*1000));
  return r;
end $$;
revoke all on function rp_pixel_private.chefe_regras(),rp_pixel_private.chefe_mec(rp_pixel_private.boss_rooms,uuid,jsonb,int,timestamptz) from public,anon,authenticated;

do $migration$
declare src text; par text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.boss_room_command(text,jsonb)'::regprocedure);
  if position('chefe_mec(' in src)=0 then
    foreach par slice 1 in array array[
     [$t$insert into rp_pixel_private.boss_rooms(room_key,boss,party_id,health) values(k,b,g,mx) returning * into r;$t$,
      $t$insert into rp_pixel_private.boss_rooms(room_key,boss,party_id,health,maxhp) values(k,b,g,mx,mx) returning * into r;$t$],
     [$t$insert into rp_pixel_private.boss_members(player,hero,run,lease) values(me,ch,r.run,tab)$t$,
      $t$insert into rp_pixel_private.boss_members(player,hero,run,lease,versao) values(me,ch,r.run,tab,case when payload->>'v'='2' then 2 else 1 end)$t$],
     [$t$do update set hero=ch,lease=tab,run=r.run,seen=t,$t$,$t$do update set hero=ch,lease=tab,run=r.run,seen=t,versao=excluded.versao,$t$],
     [$t$r.health:=greatest(0,r.health-power);
      update rp_pixel_private.boss_rooms set health=r.health,driver=r.driver,pose=r.pose,seen=t where run=rid;$t$,
      $t$r:=rp_pixel_private.chefe_mec(r,me,payload,power,t);
      update rp_pixel_private.boss_rooms set health=r.health,driver=r.driver,pose=r.pose,mec=r.mec,seen=t where run=rid;$t$],
     [$t$'pose',r.pose,'won',won$t$,$t$'pose',r.pose,'mec',r.mec,'won',won$t$]
    ] loop
      if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'chefes-mecanicas: boss_room_command mudou (%)',left(par[1],60); end if;
      src:=replace(src,par[1],par[2]);
    end loop;
    execute src;
  end if;
  -- Golpe em ovo e em harpia: a mesma conta do golpe no chefe (gastar, forca, crítico), com o limite de cada alvo. Só entram as peças que
  -- estão na sala agora; o número que o jogo manda é a força do golpe, nunca o dano.
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('''sala:''' in src)=0 then
    foreach par slice 1 in array array[
     [$t$        dano:=dano+greatest(1,round(total));
      end if;
    end if;
    golpe:=least(5000,dano);$t$,
      $t$        dano:=dano+greatest(1,round(total));
      end if;
      if jsonb_typeof(payload->'pecas')='array' then
        for g in select p.value from jsonb_array_elements(payload->'pecas') p join rp_pixel_private.boss_rooms br on br.run=(payload->>'run')::uuid
          where jsonb_typeof(p.value)='array' and (coalesce(br.mec->'mobs','[]')||case when br.mec->>'k'='ovos' then br.mec->'o' else '[]' end) @> jsonb_build_array(jsonb_build_object('i',p.value->0)) limit 9 loop
          select r.st,r.aceito into st,aceito from rp_pixel_private.gastar(st,'sala:'||(g->>0),(g->>1)::numeric) r;
          if aceito>0 then
            total:=aceito*rp_pixel_private.forca(f,m)*(1+coalesce((f->>'elite')::numeric,0)/100);
            if random()*100<(f->>'crit')::numeric then criticos:=criticos||jsonb_build_array(jsonb_build_array('sala:'||(g->>0),round(total*(.5+coalesce((f->>'critdano')::numeric,0)/100))));total:=total*(1.5+coalesce((f->>'critdano')::numeric,0)/100); end if;
            unidade:=unidade||jsonb_build_object(g->>0,greatest(1,round(total)));
          end if;
        end loop;
      end if;
    end if;
    golpe:=least(5000,dano);$t$],
     [$t$(payload-'op'-'usos'-'golpe')||jsonb_build_object('damage',golpe));
    st:=st||$t$,$t$(payload-'op'-'usos'-'golpe'-'pecas')||jsonb_build_object('damage',golpe,'pecas',(select coalesce(jsonb_agg(jsonb_build_array(z.key::int,z.value)),'[]') from jsonb_each(unidade) z)));
    st:=st||$t$]
    ] loop
      if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'chefes-mecanicas: jogo_command mudou (%)',left(par[1],60); end if;
      src:=replace(src,par[1],par[2]);
    end loop;
    execute src;
  end if;
end $migration$;
