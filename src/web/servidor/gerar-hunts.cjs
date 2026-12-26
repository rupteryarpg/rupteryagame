// Gera hunts-novas.sql e desfazer-hunts-novas.sql: monstros, espólio, áreas, vagas, jóias, chegadas e passagens das hunts de hunts.json.
// Uso: npm run catalogo && node servidor/gerar-hunts.cjs   (servidor/teste/hunts-novas.cjs confere que estão iguais e testa a ida e a volta)
// Hunt nova: depois dos dados, da arte e das vagas (lateral.js), é só rodar de novo. O SQL inteiro pode ser reaplicado: o que já está certo não muda.
'use strict'
const fs=require('node:fs'),path=require('node:path'),ler=(...f)=>fs.readFileSync(path.join(__dirname,...f),'utf8'),P='rp_pixel_private.'
const H=JSON.parse(ler('..','hunts.json')),MUNDO=JSON.parse(ler('..','mundo.json')),JOIAS=JSON.parse(ler('..','joias.json')),MONSTROS=Object.keys(H.monstros)
const ANDARES=Object.keys(H.hunts).map(k=>{const a=MUNDO.findIndex(m=>m.key===k);if(a<1)throw Error('mundo.json não tem '+k);return {k,a}}).sort((a,b)=>a.a-b.a),IDS=ANDARES.map(x=>x.a)
// px do mundo: chegada na 1ª faixa (linha 8 + 2) e a ligação dos dois trechos pelas pontas. Os mesmos lugares de lateral.js → hunt.
const Y=(a,l)=>a*2048+(l+2)*32+16,CHEGADAS=IDS.map(a=>`(112,${Y(a,8)}),`).join(''),PASSAGENS=IDS.map(a=>`(2032,${Y(a,8)},80,${Y(a,32)}),(16,${Y(a,32)},1968,${Y(a,8)}),`).join('')
const lista=l=>l.map(x=>typeof x==='number'?x:`'${x}'`).join(',')
function montar(){
 const cat=ler('catalogo.sql'),tabela=t=>{const i=cat.indexOf('insert into '+P+t+'(');return cat.slice(cat.indexOf('values\n',i)+7,cat.indexOf(';\n',i)).split(/,?\n/)},id=l=>l.match(/^\('?(\w+)'?/)[1]
 const linhas=(t,ids)=>{const l=tabela(t).filter(l=>ids.includes(id(l)));if(new Set(l.map(id)).size!==ids.length)throw Error(t+': falta linha em catalogo.sql');return '    '+l.join(',\n    ')}
 const cols='id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco',vagas=JSON.parse(ler('teste','criaturas.json')).filter(c=>IDS.includes(c[3]>>6)),de=Math.min(...vagas.map(v=>v[0])),ate=Math.max(...vagas.map(v=>v[0]))
 const areas=Object.fromEntries(ANDARES.map(({k})=>[k,H.hunts[k].joias])),regioes=Object.fromEntries([...new Set(Object.values(areas))].map(r=>[r,JOIAS.regioes[r]]))
 for(const r in regioes)if(!regioes[r])throw Error('joias.json sem a região '+r)
 const nomes=ANDARES.map(({k,a})=>`${a} (${k}, nível ${parseInt(MUNDO[a].level,10)})`).join(', ')
 return {ida:`-- Hunts de dados (hunts.json): ${ANDARES.map(({a})=>MUNDO[a].name).join(', ')}. Gerado por servidor/gerar-hunts.cjs. Não edite à mão.
-- Muda no servidor:
--  1. cat_criaturas e cat_espolio: ${MONSTROS.length} monstros, com fraqueza ${H.regra.fraqueza}, resistência ${H.regra.resistencia} e imunidade ${H.regra.imunidade}, e o que cada um larga.
--  2. cat_areas ${nomes} e as vagas dos monstros (olimpo_spawns ${de} a ${ate}).
--  3. cat_config 'joias': a região de cada hunt.
--  4. world_command: a chegada e a ligação dos dois trechos; chegada_hunt: as chegadas entram na lista (mapa normal ou PvP).
-- Não mexe em contas nem itens. Roda depois de inferno-e-praga.sql. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-hunts-novas.sql.
do $migration$
declare src text; par text[]; n int;
begin
  if exists(select from ${P}cat_areas where id in(${lista(IDS)}) and chave not like 'vago%' and (id,chave) not in(${ANDARES.map(({k,a})=>`(${a},'${k}')`).join(',')})) or (select count(*) from ${P}cat_areas where id in(${lista(IDS)}))<>${IDS.length} then
    raise exception 'hunts-novas: um dos andares já tem outro mapa'; end if;
  if exists(select from ${P}olimpo_spawns where i between ${de} and ${ate} and hy/64 not in(${lista(IDS)})) or exists(select from ${P}olimpo_spawns where i<100000 and i not between ${de} and ${ate} and hy/64 in(${lista(IDS)})) then
    raise exception 'hunts-novas: as vagas ${de} a ${ate} ou os andares já têm outro uso'; end if;
  insert into ${P}cat_criaturas(${cols}) values
${linhas('cat_criaturas',MONSTROS)}
    on conflict(id) do update set ${cols.split(',').slice(1).map(c=>c+'=excluded.'+c).join(',')};
  delete from ${P}cat_espolio where criatura in(${lista(MONSTROS)});
  insert into ${P}cat_espolio(criatura,item,chance) values
${linhas('cat_espolio',MONSTROS)};
  update ${P}cat_areas a set chave=v.chave,nivel=v.nivel,caca=v.caca,xp=v.xp,ouro=v.ouro from (values ${tabela('cat_areas').filter(l=>IDS.includes(+id(l))).join(',')}) v(id,chave,nivel,caca,xp,ouro) where a.id=v.id;
  insert into ${P}olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values
    ${vagas.map(([i,k,x,y,h,c],n)=>`(${i},'${k}',${x},${y},${h},${c})`+(n===vagas.length-1?'':n%6===5?',\n    ':',')).join('')}
    on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown,hp=case when olimpo_spawns.kind=excluded.kind then olimpo_spawns.hp end;
  update ${P}cat_config set valor=jsonb_set(jsonb_set(valor,'{areas}',(valor->'areas')||'${JSON.stringify(areas)}'),'{regioes}',(valor->'regioes')||'${JSON.stringify(regioes)}') where chave='joias';

  -- Chegada (x,y) e passagens (de x, de y, para x, para y), em px do mundo.
  src:=pg_get_functiondef('${P}world_command(text,jsonb)'::regprocedure);
  foreach par slice 1 in array array[
   ['(112,14672),(112,16720),','(112,14672),(112,16720),${CHEGADAS}'],
   ['(16,17488,1968,17104),','(16,17488,1968,17104),${PASSAGENS}']] loop
    if position(par[2] in src)>0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'hunts-novas: world_command mudou (%)',par[1]; end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
  src:=pg_get_functiondef('${P}chegada_hunt(double precision,double precision)'::regprocedure);
  if position('(112,14672),(112,16720),${CHEGADAS}' in src)=0 then
    if array_length(string_to_array(src,'(112,14672),(112,16720),'),1)<>2 then raise exception 'hunts-novas: chegada_hunt mudou'; end if;
    execute replace(src,'(112,14672),(112,16720),','(112,14672),(112,16720),${CHEGADAS}');
  end if;
end $migration$;
`,volta:`-- Volta de hunts-novas.sql: os andares ${lista(IDS)} ficam vazios, os ${MONSTROS.length} monstros saem do catálogo e as funções voltam ao que eram. Gerado por servidor/gerar-hunts.cjs.
-- Não apaga nada de conta. Quem estiver num desses andares volta para a praça. Rodar de novo não muda nada. Use junto com a volta do jogo na Vercel.
do $migration$
declare src text;
begin
  src:=pg_get_functiondef('${P}world_command(text,jsonb)'::regprocedure);
  execute replace(replace(src,'${CHEGADAS}',''),'${PASSAGENS}','');
  src:=pg_get_functiondef('${P}chegada_hunt(double precision,double precision)'::regprocedure);
  execute replace(src,'${CHEGADAS}','');
  update ${P}players set x=1040,y=784 where floor(y/2048) in(${lista(IDS)});
  delete from ${P}olimpo_spawns where i<100000 and hy/64 in(${lista(IDS)});
  update ${P}cat_areas set chave='vago'||id,nivel=1,caca=false,xp=1,ouro=1 where id in(${lista(IDS)});
  delete from ${P}cat_espolio where criatura in(${lista(MONSTROS)});
  delete from ${P}cat_criaturas where id in(${lista(MONSTROS)});
  update ${P}cat_config set valor=valor${ANDARES.map(({k})=>`#-'{areas,${k}}'`).join('')}${Object.keys(regioes).filter(r=>!['ceus','descida','ruinas','bosque'].includes(r)).map(r=>`#-'{regioes,${r}}'`).join('')} where chave='joias';
end $migration$;
`}
}
if(require.main===module){const m=montar();fs.writeFileSync(path.join(__dirname,'hunts-novas.sql'),m.ida);fs.writeFileSync(path.join(__dirname,'desfazer-hunts-novas.sql'),m.volta);console.log('hunts-novas.sql ·',MONSTROS.length,'monstros ·',IDS.length,'andares')}
module.exports={montar,MONSTROS,IDS,CHEGADAS,PASSAGENS}
