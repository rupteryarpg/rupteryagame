-- O QUE ENFRAQUECE OS TRÊS CHEFES DE PESADELO na Ruptura Ativa (pedido do dono, 28/12/2026): "abrir um tonel que cai fogo para enfraquecer ele se nao
-- ele nao para de ficar soltando habiliade mais rapido, girar um timão pra deixar o algoz do lago mais fraco se nao ele fica andando mais rapido e dano
-- dano maior, coisas assim sabe?". Timão no lago, tonéis de fogo no Pesadelo, guincho com carga no matadouro.
--  1. o estado mora em dungeons.evento → mec e é o mesmo para o grupo inteiro: k (qual), n (a vez), o (peças, em px do andar), d (desde quando há alguém
--     em cada uma), c (peça pronta), t (quando a fúria começa a subir), f (até quando o chefe fica fraco), v (quando a próxima peça aparece);
--  2. quem decide é este servidor, dentro do passo que a ruptura já dá a cada sincronização: nenhum pedido novo, e só há gravação quando algo muda;
--  3. o jogo recebe `mec` junto com `ev`. Página antiga ignora; com esta função ausente a página nova não mostra nada;
--  4. dano, velocidade e ritmo do chefe são conta do jogo (mecanicas-pesadelos.js), como já eram. Vida, prêmio, ouro, XP e queda não mudam.
-- Aplique por último. Rodar de novo não muda nada. Nenhuma conta, personagem ou item é alterado. Volta: desfazer-mecanicas-pesadelos.sql.
-- Desligar sem publicar nada: update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{mecanicas,ligado}','false') where chave='rupturas';
-- Gerado por `node servidor/gerar-mecanicas-pesadelos.cjs` (as regras vêm de rupturas.json → mecanicas).
update rp_pixel_private.cat_config set valor=valor||$cfg${"mecanicas":{"ligado":true,"comeca":6,"folga":7,"passo":9,"dura":12,"pausa":7,"tonto":3,"perto":[44,46],"longe":9,"lago":{"k":"timao","segura":2.6,"quantos":[1],"lugares":[[8,41],[17,41],[26,41],[35,41],[44,41],[53,41]],"furia":{"veloz":16,"dano":9},"fraco":{"veloz":-30,"dano":-40,"espera":40}},"tear":{"k":"tonel","segura":0.8,"longe":12,"quantos":[1,2,3],"lugares":[[7,41],[14,44],[21,41],[28,44],[35,41],[42,44],[49,41],[56,44]],"furia":{"espera":-22,"veloz":10,"dano":8},"fraco":{"veloz":-15,"dano":-30,"espera":60}},"serra":{"k":"guincho","segura":0.5,"folga":11,"quantos":[1],"zona":[80,64],"gancho":3,"lugares":[[9,41],[18,42],[27,41],[36,42],[45,41],[54,42]],"furia":{"veloz":7,"dano":6,"espera":-7},"fraco":{"veloz":-30,"dano":-30,"espera":40}}}}$cfg$::jsonb where chave='rupturas';

create or replace function rp_pixel_private.ruptura_mecanica(g jsonb,p_mapa int,e jsonb,p_vaga int,t timestamptz) returns jsonb language plpgsql set search_path='' as $$
declare r jsonb:=g->'mecanicas'; m jsonb:=e->'mec'; c jsonb; k text; agora bigint:=round(extract(epoch from t)*1000); y0 int:=(21+p_vaga)*2048; q int; cx numeric; px int; py int; ox int; oy int; gx int; gy int; n int; i int; tem boolean; d jsonb; feito jsonb;
begin
  if (e->>'h')::int<=jsonb_array_length(g->'hordas') or e ? 'fim' or r is null or not coalesce((r->>'ligado')::boolean,true) then return e-'mec'; end if;
  -- Nada a fazer: chefe enfraquecido, ou a próxima peça ainda não apareceu.
  if m ? 'f' and agora<(m->>'f')::bigint or m ? 'v' and agora<(m->>'v')::bigint then return e; end if;
  if m ? 'f' then return e||jsonb_build_object('mec',jsonb_build_object('k',m->'k','n',(m->>'n')::int+1,'v',agora+(r->>'pausa')::numeric*1000)); end if;
  select x.key into k from jsonb_each(g->'mundos') x where (x.value->>'mapa')::int=p_mapa;
  c:=r->k; if c is null then return e-'mec'; end if;
  -- O chefe nasce caído e acorda 4 segundos depois: a contagem é a partir daí.
  if m is null then return e||jsonb_build_object('mec',jsonb_build_object('k',c->'k','n',1,'v',agora+(4+(r->>'comeca')::numeric)*1000)); end if;
  -- Ninguém de pé na arena (caiu e está voltando pelos andares): a peça some e a fúria não sobe; quem chega encontra uma nova, com a folga inteira.
  if not exists(select from rp_pixel_private.players pl where floor(pl.y/2048)=21+p_vaga and pl.y-y0>=(g->'chegada'->3->>1)::int*32-96 and pl.hp>0 and pl.updated_at>t-interval '20 seconds') then
    return case when m ? 'v' then e else e||jsonb_build_object('mec',jsonb_build_object('k',c->'k','n',m->'n','v',agora)) end;
  end if;
  if m ? 'v' then
    -- Onde nascem: as casas da lista que ficam a uns `longe` passos do meio do grupo, uma longe da outra. Empate: muda a cada vez.
    select avg(pl.x)/32 into cx from rp_pixel_private.players pl where floor(pl.y/2048)=21+p_vaga and pl.y-y0>=(g->'chegada'->3->>1)::int*32-96 and pl.hp>0 and pl.updated_at>t-interval '20 seconds';
    q:=(c->'quantos'->>(least((e->>'n')::int,jsonb_array_length(c->'quantos'))-1))::int;
    select jsonb_agg(jsonb_build_array((l.v->>0)::int*32+16,(l.v->>1)::int*32+16) order by l.o) into d from (
      select v.value v,row_number() over(order by abs(abs((v.value->>0)::numeric-coalesce(cx,36))-(r->>'longe')::numeric),(v.o+(m->>'n')::int)%2,v.o) o from jsonb_array_elements(c->'lugares') with ordinality v(value,o)) l where l.o<=q;
    return e||jsonb_build_object('mec',jsonb_build_object('k',c->'k','n',m->'n','o',d,'d',(select jsonb_agg(0) from generate_series(1,q)),'c',(select jsonb_agg(0) from generate_series(1,q)),'t',agora+coalesce(c->>'folga',r->>'folga')::numeric*1000));
  end if;
  d:=m->'d'; feito:=m->'c'; n:=jsonb_array_length(m->'o'); px:=(r->'perto'->>0)::int; py:=(r->'perto'->>1)::int;
  for i in 0..n-1 loop
    if (feito->>i)::int=1 then continue; end if;
    ox:=(m->'o'->i->>0)::int; oy:=(m->'o'->i->>1)::int;
    tem:=exists(select from rp_pixel_private.players pl where floor(pl.y/2048)=21+p_vaga and pl.hp>0 and pl.updated_at>t-interval '4 seconds' and abs(pl.x-ox)<=px and abs(pl.y-y0-oy)<=py);
    -- Guincho: só puxa com o chefe embaixo da carga, que pende do lado de dentro da arena.
    if tem and c ? 'zona' then
      select coalesce(s.x,s.hx*32+16),coalesce(s.y,s.hy*32+16)-y0 into gx,gy from rp_pixel_private.olimpo_spawns s where s.i=20075+p_vaga*100;
      tem:=abs(gx-ox-(case when ox<1024 then 1 else -1 end)*(c->>'gancho')::int*32)<=(c->'zona'->>0)::int and abs(gy-oy)<=(c->'zona'->>1)::int;
    end if;
    if not tem then if (d->>i)::bigint>0 then d:=jsonb_set(d,array[i::text],'0'); end if;
    elsif (d->>i)::bigint=0 then d:=jsonb_set(d,array[i::text],to_jsonb(agora));
    elsif agora-(d->>i)::bigint>=(c->>'segura')::numeric*1000 then feito:=jsonb_set(feito,array[i::text],'1'); end if;
  end loop;
  if d=m->'d' and feito=m->'c' then return e; end if;
  m:=m||jsonb_build_object('d',d,'c',feito);
  if not feito @> '[0]' then m:=m||jsonb_build_object('f',agora+(r->>'dura')::numeric*1000); end if;
  return e||jsonb_build_object('mec',m);
end $$;
revoke all on function rp_pixel_private.ruptura_mecanica(jsonb,int,jsonb,int,timestamptz) from public,anon,authenticated;

do $do$
declare nome text; src text; par text[]; pares text[];
begin
  foreach nome in array array['ruptura_tica','ruptura_resumo'] loop
    select pg_get_functiondef(p.oid) into strict src from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    pares:=case nome
-- [trocas]
     when 'ruptura_tica' then array[
      [$t$
  if e is distinct from d.evento then$t$,$t$
  e:=rp_pixel_private.ruptura_mecanica(g,d.mapa,e,p_vaga,t); /* mecanicas-pesadelos */
  if e is distinct from d.evento then$t$]]
     when 'ruptura_resumo' then array[
      [$t$jsonb_build_object('ev',$t$,$t$jsonb_build_object('mec',d.evento->'mec' /* mecanicas-pesadelos */,'ev',$t$]]
-- [/trocas]
    end;
    foreach par slice 1 in array pares loop
      if position(par[2] in src)>0 then continue; end if;
      if position(par[1] in src)=0 then raise exception 'mecanicas-pesadelos: trecho não encontrado em %: %',nome,left(par[1],80); end if;
      src:=replace(src,par[1],par[2]);
    end loop;
    execute src;
  end loop;
end $do$;
