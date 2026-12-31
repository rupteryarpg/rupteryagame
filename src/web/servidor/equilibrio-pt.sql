-- Aplicar após saque-mapas e pets. Somente hunts. Nunca altera as fichas guardadas.
begin;
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{party}',(valor->'party')||
 '{"xp":[100,110,115],"ouro":[100,80,70],"equip":[100,80,70],"material":[100,85,75],"distancia":5}')
where chave='calibragem' and valor ? 'party';

-- Usa o herói atual da conta, inclusive quando o nível mudou no último pagamento.
create or replace function rp_pixel_private.pt_niveis(g uuid, candidato uuid)
returns boolean language sql stable set search_path='' as $$
 with membros as (select user_id from rp_pixel_private.party_members where party_id=g union select candidato),
 niveis as (select coalesce((w.data->'characters'->p.class_id->>'level')::int,p.level) lv from membros m
 left join rp_pixel_private.players p using(user_id) left join rp_pixel_private.world_accounts w using(user_id))
 select count(lv)=count(*) and max(lv)-min(lv)<=5 from niveis
$$;

-- Quando a faixa muda, os de baixo continuam na lista social, mas caçam em cópia própria.
create or replace function rp_pixel_private.pt_na_faixa(g uuid, jogador uuid)
returns boolean language sql stable set search_path='' as $$
 select max(p.level) filter(where m.user_id=jogador)>=max(p.level)-5
 from rp_pixel_private.party_members m join rp_pixel_private.players p using(user_id) where m.party_id=g
$$;
revoke all on function rp_pixel_private.pt_niveis(uuid,uuid),rp_pixel_private.pt_na_faixa(uuid,uuid) from public,anon,authenticated;

create or replace function rp_pixel_private.caca_paga(cal jsonb,vaga int,n int) returns jsonb language sql immutable set search_path='' as $$
 select case when vaga<20000 and cal ? 'party' then jsonb_build_object(
  'xpparty',coalesce((p->'xp'->>k)::numeric,100)/100,
  'ouroparty',coalesce((p->'ouro'->>k)::numeric,100)/100,
  'equip_pt',coalesce((p->'equip'->>k)::numeric,100)/100,
  'mat_pt',coalesce((p->'material'->>k)::numeric,100)/100) else '{}' end
 from (select cal->'party' p,least(3,greatest(1,n))-1 k) q
$$;

do $patch$
declare v text[];src text;
begin
 if not exists(select from rp_pixel_private.cat_config where chave='calibragem' and valor#>>'{party,distancia}'='5') then raise exception 'Falta calibragem da PT';end if;
 foreach v slice 1 in array array[
 ['party_command(text,jsonb)',$a$  if exists(select 1 from rp_pixel_private.party_invites i where i.invitee_id=other$a$,
 $b$  if not rp_pixel_private.pt_niveis(party,other) then raise exception 'party_level_gap';end if;
  if exists(select 1 from rp_pixel_private.party_invites i where i.invitee_id=other$b$],
 ['party_command(text,jsonb)',$a$  insert into rp_pixel_private.party_members(user_id,party_id) values(me,invitation.party_id);$a$,
 $b$  if not rp_pixel_private.pt_niveis(invitation.party_id,me) then raise exception 'party_level_gap';end if;
  insert into rp_pixel_private.party_members(user_id,party_id) values(me,invitation.party_id);$b$],
 ['copia_de(uuid)',$a$  quem:=coalesce(quem,me);$a$,
 $b$  if quem is not null and not rp_pixel_private.pt_na_faixa(quem,me) then quem:=null;end if;
  quem:=coalesce(quem,me);$b$],
 ['caca_junto(rp_pixel_private.players,jsonb,timestamptz)',$a$where m1.user_id=a.user_id and pl.joined_world$a$,
 $b$where m1.user_id=a.user_id and rp_pixel_private.pt_na_faixa(m1.party_id,a.user_id)
      and rp_pixel_private.pt_na_faixa(m1.party_id,pl.user_id) and pl.joined_world$b$],
 ['premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$declare m rp_pixel_private.cat_criaturas%rowtype;$a$,
 $b$declare mat_pt numeric:=1;equip_pt numeric:=1; m rp_pixel_private.cat_criaturas%rowtype;$b$],
 ['premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$  bonus:=coalesce(risco,false)$a$,
 $b$  if modo='caca' and not m.chefe and (area between 1 and 20 or area>32) then
    mat_pt:=coalesce((f->>'mat_pt')::numeric,1);
    equip_pt:=coalesce((f->>'equip_pt')::numeric,1);
  elsif f ? 'equip_pt' then
    f:=f-array['xpparty','ouroparty','mat_pt','equip_pt'];
  end if;
  bonus:=coalesce(risco,false)$b$],
 ['premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$if abates%5=0 then achado:='ferro-ritual';$a$,
 $b$if abates%5=0 and (mat_pt=1 or random()<mat_pt) then achado:='ferro-ritual';$b$],
 ['premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$random()<least(1,e.chance*taxa)$a$,$b$random()<least(1,e.chance*taxa)*mat_pt$b$],
 ['premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$random()<least(1,.4*taxa) then 'aco-estelar'$a$,$b$random()<least(1,.4*taxa)*mat_pt then 'aco-estelar'$b$],
 ['premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$random()<least(1,.15*taxa) then (array['selo-comum'$a$,$b$random()<least(1,.15*taxa)*mat_pt then (array['selo-comum'$b$],
 ['premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$*taxa then 'pedra-da-guarda'$a$,$b$*taxa*mat_pt then 'pedra-da-guarda'$b$],
 -- Preservar a rolagem original de épico. Redução somente na peça geral abaixo de épico.
 ['premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',$a$if found and achado=any(deixa) then deixados$a$,
 $b$if found and equip_pt<1 and exists(select from rp_pixel_private.cat_itens eq where eq.id=achado and eq.raridade<3) and random()>=equip_pt then null;
      elsif found and achado=any(deixa) then deixados$b$]
 ] loop
  src:=pg_get_functiondef(('rp_pixel_private.'||v[1])::regprocedure);
  if strpos(src,v[3])>0 then continue;end if;
  if array_length(string_to_array(src,v[2]),1) is distinct from 2 then raise exception 'Incompatível % %',v[1],v[2];end if;
  execute replace(src,v[2],v[3]);
 end loop;
end $patch$;
commit;
