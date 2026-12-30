-- Depois de rupnicas.sql. Somente peças recém-criadas recebem forjaNova.
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{volta}','60') where chave='runas';
create or replace function rp_pixel_private.runa_ficha(f jsonb,c jsonb) returns jsonb language plpgsql stable set search_path to '' as $f$
declare g jsonb; r jsonb; k text; v numeric; bate jsonb:='[]'; pet jsonb; media numeric:=0;
begin
  if f is null then return f; end if;
  f:=f-'runas'; if jsonb_typeof(c->'runas'->'usa') is distinct from 'array' or c->'runas'->'usa'='[]' then return f; end if;
  select s.valor into g from rp_pixel_private.cat_config s where s.chave='runas'; if g is null then return f; end if;
  pet:=coalesce(f->'pet','{}');
  for k in select distinct u.value from (select x.value from jsonb_array_elements_text(c->'runas'->'usa') x limit jsonb_array_length(g->'vagas')) u loop
    r:=g->'runas'->k; v:=(r->'v'->>((c->'runas'->'tem'->>k)::int-1))::numeric; if v is null then continue; end if;
    if r ? 'el' then bate:=bate||jsonb_build_array(jsonb_build_object('k',k,'el',r->'el','v',v,'volta',greatest(60,(g->>'volta')::numeric))); media:=media+v/(2*greatest(60,(g->>'volta')::numeric));
    elsif r->>'ef'='crit' then f:=f||jsonb_build_object('crit',least(100,coalesce((f->>'crit')::numeric,0)+v));
    elsif r->>'ef'='mana' then f:=f||jsonb_build_object('regen',round((f->>'regen')::numeric+(f->>'mp')::numeric*v/1000,3));
    elsif r->>'ef' in('ouro','xp') then pet:=pet||jsonb_build_object(r->>'ef',coalesce((pet->>(r->>'ef'))::numeric,0)+v); end if;
  end loop;
  if pet<>'{}' then f:=f||jsonb_build_object('pet',pet); end if;
  return case when bate='[]' then f else f||jsonb_build_object('runas',bate,'passiva',coalesce((f->>'passiva')::numeric,0)+media) end;
end $f$;
-- Um golpe que o servidor aceitou: a runa que está pronta há mais tempo bate junto. Uma por vez, com um segundo entre duas; a que não fere este monstro (imune)
-- espera o próximo. `vale`: quanto o golpe perde pela diferença de nível (hunts-party.sql).
create or replace function rp_pixel_private.runa_golpe(inout st jsonb,f jsonb,m rp_pixel_private.cat_criaturas,vale numeric,agora numeric,out extra numeric,out qual text) returns record language plpgsql immutable set search_path to '' as $f$
declare s jsonb:=coalesce(st->'run','{}'); g jsonb; v numeric;
begin
  extra:=0; if coalesce((s->>'u')::numeric,0)>agora then return; end if;
  for g in select e.value from jsonb_array_elements(f->'runas') e where coalesce((s->>(e.value->>'k'))::numeric,0)<=agora order by coalesce((s->>(e.value->>'k'))::numeric,0),e.value->>'k' loop
    v:=round(rp_pixel_private.forca(jsonb_build_object('atk',f->'atk','poder',(f->>'poder')::numeric*(g->>'v')::numeric/100,'kind',g->'el','pen',f->'pen','penetra',f->'penetra'),m)*vale);
    if v>=1 then extra:=v; qual:=g->>'k'; st:=st||jsonb_build_object('run',s||jsonb_build_object(qual,agora+greatest(60,(g->>'volta')::numeric),'u',round(agora+1,2))); return; end if;
  end loop;
end $f$;

create or replace function rp_pixel_private.afixo_grau(j jsonb,g int,nivel int) returns jsonb
language plpgsql volatile set search_path to '' as $f$
declare k text; v int; z numeric:=random(); r int; l int:=least(100,greatest(1,nivel));
begin
 if g not in(2,4,6,8) or not j?'forjaNova' or jsonb_array_length(j->'forjaNova')<>g/2-1 then return j;end if;
 r:=case when z<.45 then 0 when z<.75 then 1 when z<.90 then 2 when z<.98 then 3 else 4 end;
 select x into strict k from unnest(array['hp','mp','cura','move','crit','haste','roubo']) x
 where not (j->'a' ? x) and (x in('hp','mp','cura','move') or
 (select count(*) from jsonb_object_keys(j->'a') t where t in('crit','haste','roubo'))<2)
 order by random() limit 1;
 v:=case k when 'hp' then round((8+l*.55)*(1+r*.25)) when 'mp' then round((6+l*.42)*(1+r*.25))
 when 'cura' then round((4+l*.12)*(1+r*.25)) else 1+r end;
 return j||jsonb_build_object('a',(j->'a')||jsonb_build_object(k,v),
 'forjaNova',(j->'forjaNova')||jsonb_build_object('k',k,'g',g,'r',r,'v',v));
end $f$;

create or replace function rp_pixel_private.relogio(st jsonb,t numeric) returns jsonb
language sql immutable set search_path to '' as $f$
 select jsonb_build_object('relogio',jsonb_build_object('t',t,'p',st->'r12ate','id',st->'r12id',
 'r',coalesce((select jsonb_object_agg(k,v) from jsonb_each_text(st->'run') a(k,v) where k<>'u' and v::numeric>t),'{}')))
$f$;
create or replace function rp_pixel_private.troca_recargas(st jsonb,anterior text,ch text) returns jsonb
language plpgsql immutable set search_path to '' as $f$
declare mapa jsonb:=coalesce(st->'porHeroi','{}');
begin
 if anterior is null then return '{}';end if;
 if anterior=ch then return st-'eco';end if;
 mapa:=mapa||jsonb_build_object(anterior,jsonb_strip_nulls(jsonb_build_object('run',st->'run','r12ate',st->'r12ate','r12id',st->'r12id')));
 return coalesce(mapa->ch,'{}')||jsonb_build_object('porHeroi',mapa-ch);
end $f$;
revoke all on function rp_pixel_private.afixo_grau(jsonb,int,int),rp_pixel_private.relogio(jsonb,numeric),rp_pixel_private.troca_recargas(jsonb,text,text) from public,anon,authenticated;

do $m$
declare src text; p text[]; alvo text; cura text:=$x$
    if exists(select from jsonb_array_elements(premios) e where e.value?'i')
      and (c#>'{runas,usa}')?'vida' and (c#>>'{runas,tem,vida}')::int between 1 and 3
      and coalesce((st#>>'{run,vida}')::numeric,0)<=agora
      and coalesce((payload->>'vida')::numeric,1)>0 and coalesce((payload->>'vida')::numeric,1)<(f->>'hp')::numeric then
      st:=st||jsonb_build_object('run',coalesce(st->'run','{}')||jsonb_build_object('vida',agora+60));
      res:=res||jsonb_build_object('curaRuna',true);
    end if;
    res:=res||rp_pixel_private.relogio(st,agora);
    $x$;
begin
 foreach alvo in array array['guardar(jsonb,text)','atributos_peca(rp_pixel_private.cat_itens,jsonb)','jogo_command(text,jsonb)'] loop
 src:=pg_get_functiondef(('rp_pixel_private.'||alvo)::regprocedure);
 if strpos(src,'forjaNova')>0 then continue;end if;
 if alvo like 'guardar%' then
 src:=replace(src,'afx:=rp_pixel_private.afixos_rolar(i);',$x$afx:=case when i.slot='weapon' and i.forja is not null and not coalesce(i.eco,false) then '{}'::jsonb else rp_pixel_private.afixos_rolar(i) end;$x$);
 src:=replace(src,$x$case when afx is not null then jsonb_build_object('a',afx)$x$,$x$case when i.slot='weapon' and afx='{}' then '{"a":{},"forjaNova":[]}'::jsonb when afx is not null then jsonb_build_object('a',afx)$x$);
 if strpos(src,'afx:=case')=0 then raise exception 'guardar incompatível';end if;
 elsif alvo like 'atributos%' then
 src:=replace(src,$x$if a ? 'afixos' and$x$,$x$if not coalesce(jo?'forjaNova',false) and a ? 'afixos' and$x$);
 src:=replace(src,$x$base:=rp_pixel_private.afixos_mapa()->coalesce(i.base,i.id);$x$,$x$base:=rp_pixel_private.afixos_mapa()->coalesce(i.base,i.id);
    if jo?'forjaNova' and not a?'afixos' then base:='{}';end if;$x$);
 else
 foreach p slice 1 in array array[
 array[$x$st:=case when comb.heroi=ch then comb.estado-'eco' else '{}' end;$x$,$x$st:=rp_pixel_private.troca_recargas(comb.estado,comb.heroi,ch);$x$],
 array[$x$return jsonb_build_object('state',conta.data,'calibragem'$x$,$x$return rp_pixel_private.relogio(st,agora)||jsonb_build_object('state',conta.data,'calibragem'$x$],
 array['if f is distinct from comb.ficha then update rp_pixel_private.combate set ficha=f',cura||'if f is distinct from comb.ficha then update rp_pixel_private.combate set ficha=f'],
 array[$x$update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st,quando=t where user_id=me;
    res:=res||jsonb_build_object('premios'$x$,cura||$x$update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st,quando=t where user_id=me;
    res:=res||jsonb_build_object('premios'$x$],
 array[$x$if grau=12 and i.slot='weapon' then jo:=$x$,$x$if i.slot='weapon' and jo?'forjaNova' then jo:=rp_pixel_private.afixo_grau(jo,grau,i.nivel);end if;
        if grau=12 and i.slot='weapon' then jo:=$x$],
 array[$x$elsif op<>'infundir' and (g is null$x$,$x$elsif op<>'infundir' and (c->'joias'->(x->>1))?'forjaNova' then erro:='nao_encanta';
    elsif op<>'infundir' and (g is null$x$],
 array[$x$else b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||(select jsonb_agg(jsonb_build_array(i.id,null)) from generate_series(1,n)));$x$,$x$else
      if i.slot='weapon' and i.forja is not null and not i.premium then
        c:=rp_pixel_private.guardar(rp_pixel_private.fechar_bolsa(c,b),i.id);
        b:=rp_pixel_private.abrir_bolsa(c,ch,(c->>'level')::int);
      else b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||(select jsonb_agg(jsonb_build_array(i.id,null)) from generate_series(1,n)));end if;$x$]
 ] loop
 if strpos(src,p[1])=0 then raise exception 'Trecho ausente %',p[1];end if;
 src:=replace(src,p[1],p[2]);
 end loop;
 end if;
 if strpos(src,'forjaNova')=0 then raise exception 'Versão incompatível %',alvo;end if;
 execute src;
 end loop;
end $m$;
