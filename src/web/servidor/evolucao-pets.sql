-- Após pets-hunts-chefes. Não substitui coleção, pet ativo, mochila ou mercado.
create or replace function rp_pixel_private.pet_nv(x numeric) returns int language sql immutable set search_path='' as $$
 select least(20,floor((1+sqrt(1+greatest(0,x)*2/3))/2)::int)
$$;
create or replace function rp_pixel_private.pet_escalar(e jsonb,k text,x numeric) returns jsonb language plpgsql immutable set search_path='' as $$
declare n int:=rp_pixel_private.pet_nv(x); trilha jsonb:=$dados${"gosma":{"ouro":3},"morcego":{"cura":1},"raposa":{"drop":2},"corvo":{"crit":1},"gato":{"esquiva":2},"lebre":{"vida":2},"mariposa":{"mana":1},"camaleao":{"adapta":1},"lobo":{"dano":2},"javali":{"reducao":4},"fogo":{"mana":3},"jabuti":{"escudo":4},"rato":{"espolio":6},"jacare":{"fraca":8},"ourico":{"perto":6},"fantasma":{"longe":6},"caranguejo":{"defesa":6},"tatu":{"aperto":10},"broto":{"manaabate":1.5},"escorpiao":{"penetra":4},"aranha":{"morte":20},"burrico":{"espacos":[3,5,8]},"foca":{"hpmax":4},"pombo":{"voltar":[2.5,2,1.5]},"castor":{"pocao":10},"sapo":{"males":25},"capivara":{"calmo":1.5},"panda":{"xpparty":3},"coruja":{"xp":4},"carneiro":{"ouro":10},"cervo":{"move":8,"crit":2},"serpente":{"verdadeiro":3},"olho":{"drop":6},"salamandra":{"fogo":6},"macaco":{"ritmo":4},"ossos":{"elite":6},"abelha":{"uso":1},"livro":{"habilidade":5},"cavalomarinho":{"custo":10},"gargula":{"firmeza":8},"escaravelho":{"recarga":5},"mamute":{"critdano":10},"mimico":{"cofre":[5,8,12]},"urubu":{"roubo":1},"arara":{"resist":5},"axolote":{"regen":0.4},"alien":{"chao":35},"cerbero":{"dano":4,"corta":40},"leao":{"reducao":8,"crit":2},"touro":{"verdadeiro":5,"escudo":6},"grifo":{"crit":4,"drop":6},"pegaso":{"move":10,"mana":8},"fenix":{"ressuscita":40,"cura":3},"dragao":{"verdadeiro":8,"dano":4},"quimera":{"ouro":15,"drop":12,"xp":8},"trex":{"sangra":10}}$dados$::jsonb->k; a numeric;b numeric;d numeric;r record;
begin
 for r in select * from jsonb_each(trilha) loop
  if jsonb_typeof(r.value)='array' then a:=(r.value->>0)::numeric;b:=(r.value->>1)::numeric;d:=(r.value->>2)::numeric;
  else d:=r.value::numeric;a:=d/2;b:=d*.75;end if;
  e:=jsonb_set(e,array[r.key],to_jsonb(round(case when n<=10 then a+(b-a)*(n-1)/9 else b+(d-b)*(n-10)/10 end,case when r.key in ('espacos','cofre') then 0 else 3 end)));
 end loop;
 return e||jsonb_build_object('nv',n);
end $$;
create or replace function rp_pixel_private.pet_ganhar(c jsonb,minutos int) returns jsonb language plpgsql immutable set search_path='' as $$
declare k text:=c#>>'{pets,ativo}'; x int;
begin
 if minutos<=0 or k is null or not coalesce((c#>'{pets,tem}')?k,false) then return c;end if;
 x:=coalesce((c->'petXP'->>k)::int,0);
 return c||jsonb_build_object('petXP',coalesce(c->'petXP','{}')||jsonb_build_object(k,least(2280,x+minutos)));
end $$;
-- Os segundos ainda incompletos ficam no estado de combate por herói e espécie.
create or replace function rp_pixel_private.pet_tempo(inout c jsonb,inout st jsonb,agora numeric,passou numeric,hit boolean)
language plpgsql immutable set search_path='' as $$
declare k text:=c#>>'{pets,ativo}'; s numeric; ate numeric:=coalesce((st->>'petCombate')::numeric,0);
begin
 if k is null or not coalesce((c#>'{pets,tem}')?k,false) or coalesce((c->'petXP'->>k)::int,0)>=2280 then return;end if;
 if hit then st:=st||jsonb_build_object('petCombate',agora+5);end if;
 if ate<agora or passou<=0 or passou>6 then return;end if;
 s:=coalesce((st->'petSeg'->>k)::numeric,0)+passou;
 if s>=60 then c:=rp_pixel_private.pet_ganhar(c,1);s:=s-60;end if;
 st:=st||jsonb_build_object('petSeg',coalesce(st->'petSeg','{}')||jsonb_build_object(k,s));
end $$;
create or replace function rp_pixel_private.pet_disparo(st jsonb,k text,t numeric) returns jsonb language sql immutable set search_path='' as $$
 select st||jsonb_build_object('pet20',jsonb_build_object('id',k,'cd',t+((cfg->k)->>2)::int,'fim',t+((cfg->k)->>6)::int))
 from (select $d${"cerbero":["Guarda do Estige","Ao cair para 35% de vida ou menos, recebe um escudo de 15% da vida máxima por 6 s.",90,"vida","escudo",15,6],"leao":["Rugido de Nemeia","Ao sofrer um golpe de pelo menos 12% da vida máxima, reduz os próximos danos em 20% por 5 s.",75,"golpe","reducao",20,5],"touro":["Baluarte de bronze","Quando um golpe rompe o escudo, absorve mais 10% da vida máxima por 5 s.",60,"quebra","escudo",10,5],"grifo":["Olhar real","O primeiro crítico contra elite, Eco ou chefe concede +20% de dano crítico por 8 s.",60,"critico","critdano",20,8],"pegaso":["Segundo fôlego","Ao gastar mana e ficar com 25% ou menos, restaura 20% da mana máxima.",60,"mana","mana",20,0],"fenix":["Brasa vital","Ao cair para 25% de vida ou menos, recupera 20% da vida máxima ao longo de 5 s. Não evita um golpe fatal.",120,"vida","cura",20,5],"dragao":["Sopro rubro","Ao acertar uma habilidade, causa mais 120% do ataque em dano verdadeiro ao alvo. Contra chefes e Ecos, 60%.",75,"habilidade","verdadeiro",120,0],"quimera":["Banquete da sorte","Ao abater um elite, Eco ou chefe, recebe +20% de ouro e +10% de XP de monstros por 15 s.",90,"abate","farm",20,15],"trex":["Frenesi ancestral","Ao causar sangramento, ganha +15% de velocidade de ataque por 8 s. Contra chefes e Ecos, +8%.",60,"sangra","ritmo",15,8]}$d$::jsonb cfg) x
$$;
create or replace function rp_pixel_private.pet_hit(inout st jsonb,f jsonb,agora numeric,crit boolean,sangrou boolean,especial boolean,chefe boolean,out extra numeric)
language plpgsql immutable set search_path='' as $$
declare k text:=f#>>'{pet,id}';
begin
 extra:=0;
 if coalesce(f#>>'{pet,nv}','0')<>'20' or coalesce((st#>>'{pet20,cd}')::numeric,0)>agora then return;end if;
 if k='dragao' and (st->>'petMagia')::numeric>=agora then
   extra:=coalesce((f->>'atk')::numeric,0)*coalesce((f->>'poder')::numeric,1)*case when chefe then .6 else 1.2 end;
   st:=rp_pixel_private.pet_disparo(st-'petMagia',k,agora);
 elsif k='grifo' and crit and especial then st:=rp_pixel_private.pet_disparo(st,k,agora);
 elsif k='trex' and sangrou then st:=rp_pixel_private.pet_disparo(st,k,agora)||jsonb_build_object('petRitmo',case when chefe then 8 else 15 end);
 end if;
end $$;
revoke all on function rp_pixel_private.pet_nv(numeric),rp_pixel_private.pet_escalar(jsonb,text,numeric),rp_pixel_private.pet_ganhar(jsonb,int),rp_pixel_private.pet_tempo(jsonb,jsonb,numeric,numeric,boolean),rp_pixel_private.pet_disparo(jsonb,text,numeric),rp_pixel_private.pet_hit(jsonb,jsonb,numeric,boolean,boolean,boolean,boolean) from public,anon,authenticated;

-- Patch pontual e transacional. Interromper se o código tiver divergido.
do $mig$
declare src text; a text[]; pares text[][]:=array[
 ['pet_ficha',$old$if e is null or coalesce((c->>'level')::int,1)<coalesce((p->>'nivel')::int,(g->>'nivel')::int) then return f; end if;$old$,$new$if e is null or coalesce((c->>'level')::int,1)<coalesce((p->>'nivel')::int,(g->>'nivel')::int) then return f; end if;
  e:=rp_pixel_private.pet_escalar(e,k,coalesce((c->'petXP'->>k)::numeric,0));$new$],
 ['custo_morte',$old$(s.valor->'pets'->(c->'pets'->>'ativo')->'ef'->>'morte')::numeric$old$,$new$(rp_pixel_private.pet_ficha('{}',c)#>>'{pet,morte}')::numeric$new$],
 ['troca_recargas',$old$'r12id',st->'r12id'$old$,$new$'r12id',st->'r12id','petSeg',st->'petSeg','pet20',st->'pet20','petRitmo',st->'petRitmo'$new$],
 ['relogio',$old$'t',t,'p',st->'r12ate'$old$,$new$'t',t,'pet20',st->'pet20','petRitmo',st->'petRitmo','p',st->'r12ate'$new$],
 ['offline_pagar',$old$  -- 6. Gravar: herói, livro, Poeira, Caderno, quests e estamina.$old$,$new$  -- XP apenas pelo tempo de combate pago, já descontadas as pausas.
  if mortos>0 then c:=rp_pixel_private.pet_ganhar(c,floor(dura/60)::int);end if;$new$],
 ['registrar_usos',$old$espera:=(f->>'ritmo')::numeric;$old$,$new$espera:=(f->>'ritmo')::numeric;
      if f#>>'{pet,id}'='trex' and st#>>'{pet20,id}'='trex' and (st#>>'{pet20,fim}')::numeric>agora then
        espera:=greatest(.45,espera/(1+coalesce((st->>'petRitmo')::numeric,0)/100));
      end if;$new$],
 ['registrar_usos',$old$mp:=greatest(0,mp-custo);$old$,$new$mp:=greatest(0,mp-custo);
    if k<>'a' and f#>>'{pet,nv}'='20' and coalesce((st#>>'{pet20,cd}')::numeric,0)<=agora then
      if f#>>'{pet,id}'='dragao' and h.por_alvo>0 then st:=st||jsonb_build_object('petMagia',agora+2);
      elsif f#>>'{pet,id}'='pegaso' and custo>0 and mp<=maximo*.25 then
        mp:=least(maximo,mp+maximo*.20); st:=rp_pixel_private.pet_disparo(st,'pegaso',agora);
      end if;
    end if;$new$],
 ['premiar',$old$select * into strict m from rp_pixel_private.cat_criaturas where id=criatura;$old$,$new$select * into strict m from rp_pixel_private.cat_criaturas where id=criatura;
  if f#>>'{pet,id}'='quimera' and f#>>'{pet,nv}'='20' then
    if st#>>'{pet20,id}'='quimera' and (st#>>'{pet20,fim}')::numeric>agora then
      f:=jsonb_set(f,'{pet}',(f->'pet')||jsonb_build_object('ouro',(f#>>'{pet,ouro}')::numeric+20,'xp',(f#>>'{pet,xp}')::numeric+10));
    elsif (grau>0 or m.chefe or modo in ('sala','eco')) and coalesce((st#>>'{pet20,cd}')::numeric,0)<=agora then
      st:=rp_pixel_private.pet_disparo(st,'quimera',agora);
    end if;
  end if;$new$],
 ['jogo_command',$old$acertou boolean:=false;$old$,$new$petCrit boolean; petExtra numeric; petAcerto boolean:=false; acertou boolean:=false;$new$],
 ['jogo_command',$old$st:=comb.estado; f:=comb.ficha;$old$,$new$st:=comb.estado; f:=comb.ficha;
  if f ? 'pet' and not (f->'pet' ? 'nv') then f:=rp_pixel_private.fazer_ficha(me,ch,c);end if;
  -- Vida e escudo são calculados pelo cliente como na passiva original. Aqui só se registra a recarga.
  if op in ('sync','sala') and payload->>'petDef'=f#>>'{pet,id}' and f#>>'{pet,nv}'='20'
    and payload->>'petDef' in ('cerbero','fenix','leao','touro') and coalesce((st#>>'{pet20,cd}')::numeric,0)<=agora then
    st:=rp_pixel_private.pet_disparo(st,payload->>'petDef',agora);
  end if;$new$],
 ['jogo_command',$old$        if aceito>0 and random()*100<least(100,coalesce((f->>'crit')::numeric,0)+case when ch='monk' and agora<coalesce((st->>'chiAte')::numeric,0) then 15 else 0 end) then criticos:=criticos||jsonb_build_array(jsonb_build_array(mob.i,round(dano*(.5+coalesce((f->>'critdano')::numeric,0)/100))));dano:=dano*(1.5+coalesce((f->>'critdano')::numeric,0)/100); end if;
        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*vale;$old$,$new$        petAcerto:=petAcerto or aceito>0;
        petCrit:=aceito>0 and random()*100<least(100,coalesce((f->>'crit')::numeric,0)+case when ch='monk' and agora<coalesce((st->>'chiAte')::numeric,0) then 15 else 0 end);
        if petCrit then criticos:=criticos||jsonb_build_array(jsonb_build_array(mob.i,round(dano*(.5+(coalesce((f->>'critdano')::numeric,0)+case when f#>>'{pet,id}'='grifo' and st#>>'{pet20,id}'='grifo' and (st#>>'{pet20,fim}')::numeric>agora then 20 else 0 end)/100))));dano:=dano*(1.5+(coalesce((f->>'critdano')::numeric,0)+case when f#>>'{pet,id}'='grifo' and st#>>'{pet20,id}'='grifo' and (st#>>'{pet20,fim}')::numeric>agora then 20 else 0 end)/100); end if;
        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*vale;
        if aceito>0 and f#>>'{pet,nv}'='20' then
          select rr.st,rr.extra into st,petExtra from rp_pixel_private.pet_hit(st,f,agora,petCrit,verd>0,(grau>0 or m.chefe),m.chefe) rr;
          dano:=dano+petExtra;
        end if;$new$],
 ['jogo_command',$old$        if random()*100<least(100,coalesce((f->>'crit')::numeric,0)+case when ch='monk' and agora<coalesce((st->>'chiAte')::numeric,0) then 15 else 0 end) then criticos:=criticos||jsonb_build_array(jsonb_build_array('eco',round(dano*(.5+coalesce((f->>'critdano')::numeric,0)/100))));dano:=dano*(1.5+coalesce((f->>'critdano')::numeric,0)/100); end if;
        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*(1+coalesce((f->>'elite')::numeric,0)/100);$old$,$new$        petAcerto:=petAcerto or aceito>0;
        petCrit:=random()*100<least(100,coalesce((f->>'crit')::numeric,0)+case when ch='monk' and agora<coalesce((st->>'chiAte')::numeric,0) then 15 else 0 end);
        if petCrit then criticos:=criticos||jsonb_build_array(jsonb_build_array('eco',round(dano*(.5+(coalesce((f->>'critdano')::numeric,0)+case when f#>>'{pet,id}'='grifo' and st#>>'{pet20,id}'='grifo' and (st#>>'{pet20,fim}')::numeric>agora then 20 else 0 end)/100))));dano:=dano*(1.5+(coalesce((f->>'critdano')::numeric,0)+case when f#>>'{pet,id}'='grifo' and st#>>'{pet20,id}'='grifo' and (st#>>'{pet20,fim}')::numeric>agora then 20 else 0 end)/100); end if;
        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*(1+coalesce((f->>'elite')::numeric,0)/100);
        if aceito>0 and f#>>'{pet,nv}'='20' then
          select rr.st,rr.extra into st,petExtra from rp_pixel_private.pet_hit(st,f,agora,petCrit,verd>0,true,true) rr;
          dano:=dano+petExtra;
        end if;$new$],
 ['jogo_command',$old$        if random()*100<least(100,coalesce((f->>'crit')::numeric,0)+case when ch='monk' and agora<coalesce((st->>'chiAte')::numeric,0) then 15 else 0 end) then criticos:=criticos||jsonb_build_array(jsonb_build_array('sala',round(total*(.5+coalesce((f->>'critdano')::numeric,0)/100))));total:=total*(1.5+coalesce((f->>'critdano')::numeric,0)/100); end if;
        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*(1+coalesce((f->>'elite')::numeric,0)/100);$old$,$new$        petAcerto:=petAcerto or aceito>0;
        petCrit:=random()*100<least(100,coalesce((f->>'crit')::numeric,0)+case when ch='monk' and agora<coalesce((st->>'chiAte')::numeric,0) then 15 else 0 end);
        if petCrit then criticos:=criticos||jsonb_build_array(jsonb_build_array('sala',round(total*(.5+(coalesce((f->>'critdano')::numeric,0)+case when f#>>'{pet,id}'='grifo' and st#>>'{pet20,id}'='grifo' and (st#>>'{pet20,fim}')::numeric>agora then 20 else 0 end)/100))));total:=total*(1.5+(coalesce((f->>'critdano')::numeric,0)+case when f#>>'{pet,id}'='grifo' and st#>>'{pet20,id}'='grifo' and (st#>>'{pet20,fim}')::numeric>agora then 20 else 0 end)/100); end if;
        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*(1+coalesce((f->>'elite')::numeric,0)/100);
        if aceito>0 and f#>>'{pet,nv}'='20' then
          select rr.st,rr.extra into st,petExtra from rp_pixel_private.pet_hit(st,f,agora,petCrit,verd>0,true,true) rr;
          total:=total+petExtra;
        end if;$new$],
 ['jogo_command',$old$    if c is distinct from c0 then$old$,$new$    if f ? 'pet' then
      select pt.c,pt.st into c,st from rp_pixel_private.pet_tempo(c,st,agora,passou,petAcerto) pt;
      if c->'petXP' is distinct from c0->'petXP' then f:=rp_pixel_private.fazer_ficha(me,ch,c);end if;
    end if;
    if c is distinct from c0 then$new$],
 ['jogo_command',$old$st:=st||jsonb_build_object('sobra',dano-golpe);$old$,$new$st:=st||jsonb_build_object('sobra',dano-golpe);
    if f ? 'pet' then
      select pt.c,pt.st into c,st from rp_pixel_private.pet_tempo(c,st,agora,passou,petAcerto) pt;
      if c->'petXP' is distinct from c0->'petXP' then f:=rp_pixel_private.fazer_ficha(me,ch,c);end if;
    end if;
    if c->'petXP' is distinct from c0->'petXP' and not coalesce((res->>'won')::boolean,false) then
      update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',ch],c),rev=rev+1,saved_at=t where user_id=me returning * into conta;
    end if;$new$],
 ['jogo_command',$old$  elsif op in('pet_chamar','pet_guardar') then$old$,$new$  elsif op in('pet_chamar','pet_guardar') then
    st:=st-'petMagia'-'petCombate';$new$]
];
begin
 foreach a slice 1 in array pares loop
  select pg_get_functiondef(oid) into strict src from pg_proc where pronamespace='rp_pixel_private'::regnamespace and proname=a[1];
  if strpos(src,a[3])>0 then continue; end if;
  if cardinality(string_to_array(src,a[2]))<>2 then raise exception 'Rever trecho % de %',left(a[2],80),a[1];end if;
  execute replace(src,a[2],a[3]);
 end loop;
end $mig$;

-- Crédito único aos pets já adotados. Mantém XP previamente registrado e todos os demais campos.
do $seed$
declare linha record; antigo jsonb; novo jsonb; c record; xp jsonb;
begin
 insert into rp_pixel_private.cat_config(chave,valor) values('pets20_inicio','{"xp":540}'::jsonb) on conflict do nothing;
 if not found then return;end if;
 for linha in select user_id,data from rp_pixel_private.world_accounts where jsonb_typeof(data->'characters')='object'
  and jsonb_path_exists(data,'$.characters.*.pets.tem[*]') order by user_id for update loop
  antigo:=linha.data;novo:=antigo;
  for c in select * from jsonb_each(antigo->'characters') loop
   if jsonb_typeof(c.value#>'{pets,tem}') is distinct from 'array' then continue;end if;
   select jsonb_object_agg(p.id,540) into xp from jsonb_array_elements_text(c.value#>'{pets,tem}') p(id) where p.id is not null;
   if xp is not null then
    novo:=jsonb_set(novo,array['characters',c.key,'petXP'],xp||coalesce(c.value->'petXP','{}'));
    if novo#>array['characters',c.key,'pets'] is distinct from c.value->'pets' then raise exception 'Coleção divergente';end if;
   end if;
  end loop;
  if novo is distinct from antigo then
   update rp_pixel_private.world_accounts set data=novo,rev=rev+1 where user_id=linha.user_id;
  end if;
 end loop;
end $seed$;
