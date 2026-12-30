-- Aplicar após forja-12.sql e ritmo-cais.sql. Só o servidor seleciona a arma equipada.
create or replace function rp_pixel_private.rupnica_id(c jsonb) returns int
language plpgsql immutable set search_path='' as $$
declare marca text:=c#>>'{starKeys,equipment,weapon}'; n text;
begin
 if coalesce(c#>>'{equipment,weapon}','') not like '%~12' or coalesce(marca,'') !~ '^[0-9a-f]{24}$' then return 0; end if;
 n:=c->'joias'->marca->>'r12';
 if n ~ '^[0-9]{1,2}$' and n::int between 1 and 40 then return n::int; end if;
 -- Marcas de peças já forjadas são aleatórias. Use o mesmo sufixo de 32 bits do cliente.
 return 1+(('x'||right(marca,8))::bit(32)::bigint%40)::int;
end $$;

create or replace function rp_pixel_private.rupnica_hit(inout estado jsonb,inout valor numeric,c jsonb,f jsonb,
 alvo text,pct numeric,vida numeric,chefe boolean,elite boolean,peso numeric,t numeric)
language plpgsql volatile set search_path='' as $$
declare
 n int:=rp_pixel_private.rupnica_id(c); marca text:=c#>>'{starKeys,equipment,weapon}';
 r jsonb:=estado->'r12'; anterior numeric; mesmo boolean; seq int; vezes int;
 mpmax numeric:=greatest(1,(f->>'mp')::numeric); mana numeric:=coalesce((estado->>'mp')::numeric,mpmax);
 bonus numeric:=0; rec numeric:=0; ativou boolean; base numeric:=valor;
begin
 if n=0 or valor<=0 or peso<=0 or alvo is null then return; end if;
 if coalesce((estado->>'r12ate')::numeric,0)>t then return; end if;
 if r->>'marca' is distinct from marca then r:='{}'; end if;
 anterior:=coalesce((r->>'t')::numeric,t-10);
 mesmo:=coalesce(r->>'alvo'=alvo and t-anterior<=4,false);
 seq:=case when mesmo then (r->>'seq')::int+1 else 1 end;
 vezes:=coalesce((r->>'vezes')::int,0)+1;

 case n
 when 1 then
   if pct<=10 then
    if chefe then bonus:=.15; else valor:=greatest(valor,ceil(vida)); end if;
   end if;
 when 2 then if pct>=100 then bonus:=.45; end if;
 when 3 then bonus:=.005*(100-pct);
 when 4 then if pct>50 and valor*pct>=vida*(pct-50) then bonus:=.65; end if;
 when 5 then if pct<=30 then bonus:=.50; end if;
 when 6 then if pct>80 then bonus:=.32; end if;
 when 7 then if pct between 35 and 65 then bonus:=.45; end if;
 when 8 then bonus:=case when elite or chefe then .35 else .08 end;
 when 9 then if vezes%3=0 then bonus:=.60; end if;
 when 10 then if vezes%5=0 then bonus:=1; end if;
 when 11 then if vezes%2=0 then bonus:=.35; end if;
 when 12 then bonus:=least(.40,.08*(seq-1));
 when 13 then if seq=2 then bonus:=.65; end if;
 when 14 then if t-anterior<=4 and alvo<>r->>'alvo' then bonus:=.30; end if;
 when 15 then if seq>=4 then bonus:=.40; end if;
 when 16 then if vezes%7=0 then bonus:=1.50; end if;
 when 17 then if random()<.25 then bonus:=.80; end if;
 when 18 then if random()<.10 then bonus:=2; end if;
 when 19 then bonus:=(5+floor(random()*31))::numeric/100;
 when 20 then if vezes>=5 or random()<.20 then bonus:=.70; vezes:=0; end if;
 when 21 then bonus:=.55;
 when 22 then bonus:=1.10;
 when 23 then if t-anterior>=3 then bonus:=.75;end if;
 when 24 then if floor(t/4)::bigint%2=0 then bonus:=.40;end if;
 when 25 then bonus:=least(.30,.025*coalesce((f->>'hp')::numeric,0)/valor);
 when 26 then bonus:=least(.35,.75*coalesce((f->>'def')::numeric,0)/valor);
 when 27 then bonus:=least(.35,.65*coalesce((f->>'mdef')::numeric,0)/valor);
 when 28 then bonus:=least(.32,least((f->>'def')::numeric,(f->>'mdef')::numeric)/valor);
 when 29 then bonus:=least(.30,.05*mpmax/valor);
 when 30 then bonus:=.4*greatest(0,1-mana/mpmax);
 when 31 then bonus:=case when mana>.75*mpmax then .28 else .08 end;
 when 32 then bonus:=.30;rec:=.06;
 when 33 then bonus:=least(.35,.04*coalesce((f->>'roubo')::numeric,0));
 when 34 then bonus:=least(.32,.02*coalesce((f->>'crit')::numeric,0));
 when 35 then if peso>=1.5 then bonus:=.30;end if;
 when 36 then if peso<=1 then bonus:=.25;end if;
 when 37 then if t-anterior<=4 and (r->>'peso')::numeric>=1.5 then bonus:=.45;end if;
 when 38 then if pct<=25 then bonus:=.40;rec:=.08;end if;
 when 39 then if pct>=75 or pct<=25 then bonus:=.35;end if;
 when 40 then if mesmo then bonus:=least(.5,.25*(r->>'base')::numeric/valor);end if;
 end case;
 -- Uma ativação por herói, mesmo com troca de arma ou ataque em área.
 ativou:=bonus>0 or rec>0 or (n=1 and pct<=10);
 if ativou then estado:=(estado-'r12'-'r12cd')||jsonb_build_object('r12ate',t+60,'r12id',n);end if;
 if rec>0 then estado:=estado||jsonb_build_object('mp',least(mpmax,mana+floor(mpmax*rec)));end if;
 if chefe then bonus:=least(.15,bonus);end if;
 valor:=valor*(1+greatest(0,bonus));
 if ativou then return;end if;
 estado:=estado||jsonb_build_object('r12',jsonb_build_object('marca',marca,'alvo',alvo,'t',t,'vezes',vezes,'seq',seq,'peso',peso,'base',base));
end $$;
revoke all on function rp_pixel_private.rupnica_id(jsonb),rp_pixel_private.rupnica_hit(jsonb,numeric,jsonb,jsonb,text,numeric,numeric,boolean,boolean,numeric,numeric) from public,anon,authenticated;

-- Apenas golpes PvE validados, depois de crítico e runa. Mantém o limitador do Cais.
do $mig$
declare src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure); par text[];
begin
 if position('/* rupnica12 */' in src)>0 then return;end if;
 foreach par slice 1 in array array[
  [$a$jo:=jo-'e';$a$,$b$jo:=jo-'e';
        if grau=12 and i.slot='weapon' then jo:=jo||jsonb_build_object('r12',1+floor(random()*40)::int);end if; /* rupnica12 */$b$],
  [$a$'encaixe',coalesce((jo->>'s')::int,0)>golpe);$a$,$b$'encaixe',coalesce((jo->>'s')::int,0)>golpe);
      if not falhou and grau=12 and i.slot='weapon' then detalhe:=detalhe||jsonb_build_object('r12',jo->'r12');end if;$b$],
  [$a$        golpe:=floor(greatest(1,round(dano))*mob.maxhp/total+random()::numeric);$a$,$b$        if aceito>0 and c#>>'{equipment,weapon}' like '%~12' then
          select rr.estado,rr.valor into st,dano from rp_pixel_private.rupnica_hit(st,dano,c,f,
           'mapa:'||a.copia||':'||mob.i||':'||mob.generation,100.0*coalesce(mob.hp,mob.maxhp)/mob.maxhp,total*coalesce(mob.hp,mob.maxhp)/mob.maxhp,
           mob.i>=20000 and mob.i%100=75,grau>0,aceito,agora) rr;
        end if;
        golpe:=floor(greatest(1,round(dano))*mob.maxhp/total+random()::numeric);$b$],
  [$a$        vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-greatest(1,round(dano)))));$a$,$b$        if c#>>'{equipment,weapon}' like '%~12' then
          select rr.estado,rr.valor into st,dano from rp_pixel_private.rupnica_hit(st,dano,c,f,'eco:'||(vivo->>'id'),
           100.0*(vivo->>'hp')::numeric/greatest(1,(vivo->>'max')::numeric),(vivo->>'hp')::numeric,true,true,aceito,agora) rr;
        end if;
        vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-greatest(1,round(dano)))));$b$],
  [$a$        dano:=dano+greatest(1,round(total));$a$,$b$        if c#>>'{equipment,weapon}' like '%~12' then
          select rr.estado,rr.valor into st,total from rp_pixel_private.rupnica_hit(st,total,c,f,'sala:'||(payload->>'run'),
           coalesce((select 100.0*br.health/greatest(1,br.maxhp) from rp_pixel_private.boss_rooms br where br.run=(payload->>'run')::uuid),100),
           coalesce((select br.health from rp_pixel_private.boss_rooms br where br.run=(payload->>'run')::uuid),1),true,true,aceito,agora) rr;
        end if;
        dano:=dano+greatest(1,round(total));$b$]
 ] loop
  -- A sala publicada conserva dano zero em alvos imunes.
  if btrim(par[1])='dano:=dano+greatest(1,round(total));' and strpos(src,par[1])=0 then
    par[2]:=replace(par[2],par[1],'        dano:=dano+case when total>0 then greatest(1,round(total)) else 0 end;');
    par[1]:='        dano:=dano+case when total>0 then greatest(1,round(total)) else 0 end;';
  end if;
  if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'rupnicas: operação divergente em %',left(par[1],60);end if;
  src:=replace(src,par[1],par[2]);
 end loop;
 execute src;
end $mig$;
