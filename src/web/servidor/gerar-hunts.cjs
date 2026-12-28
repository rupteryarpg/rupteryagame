// Gera hunts-novas.sql (55 ao 67) e hunts-60-a-100.sql, com as voltas: monstros, espólio, áreas, vagas, jóias, chegadas e passagens das hunts de hunts.json.
// As do 55 ao 67 ocupam andares vagos do começo do mundo; as do 60 ao 100, os andares 33 em diante, depois dos das dungeons (mundo.json, `andar`), e
// por isso o segundo script também ensina às funções que dungeon é só do 21 ao 32 (ANDARES_NOVOS, aqui embaixo).
// Uso: npm run catalogo && node servidor/gerar-hunts.cjs   (servidor/teste/hunts-novas.cjs confere que estão iguais e testa a ida e a volta)
// Hunt nova: depois dos dados, da arte e das vagas (lateral.js), é só rodar de novo. O SQL inteiro pode ser reaplicado: o que já está certo não muda.
'use strict'
const fs=require('node:fs'),path=require('node:path'),ler=(...f)=>fs.readFileSync(path.join(__dirname,...f),'utf8'),P='rp_pixel_private.'
const H=JSON.parse(ler('..','hunts.json')),MUNDO=JSON.parse(ler('..','mundo.json')),JOIAS=JSON.parse(ler('..','joias.json')),DE=33
const andarDe=k=>{const n=MUNDO.findIndex(m=>m.key===k);if(n<1)throw Error('mundo.json não tem '+k);return MUNDO[n].andar||n},nome=k=>MUNDO.find(m=>m.key===k)
// px do mundo: chegada na 1ª faixa (linha 8 + 2) e a ligação dos dois trechos pelas pontas. Os mesmos lugares de lateral.js → hunt.
const Y=(a,l)=>a*2048+(l+2)*32+16,grupo=arq=>{
 const alto=arq==='hunts-60-a-100',ANDARES=Object.keys(H.hunts).map(k=>({k,a:andarDe(k)})).filter(({a})=>a>=DE===alto).sort((a,b)=>a.a-b.a),IDS=ANDARES.map(x=>x.a)
 return {arq,alto,ANDARES,IDS,MONSTROS:Object.keys(H.monstros).filter(m=>ANDARES.some(({k})=>k===H.monstros[m].hunt)),CHEGADAS:IDS.map(a=>`(112,${Y(a,8)}),`).join(''),PASSAGENS:IDS.map(a=>`(2032,${Y(a,8)},80,${Y(a,32)}),(16,${Y(a,32)},1968,${Y(a,8)}),`).join('')}
}
// Andar 33 em diante é mapa como os do 1 ao 20. Cada trecho: função, como está, como fica, quantas vezes aparece. A volta troca ao contrário.
const F={world:'world_command',jogo:'jogo_command',dgc:'dungeon_command',dge:'dungeon_estado',dgt:'dungeon_teste',premiar:'premiar',quest:'quest_command',lugar:'lugar_de',segue:'seguir_lider',trava:'trava_mapas'}
const ANDARES_NOVOS=[
 [F.world,'yy>=0 and yy<67584 and mod','yy>=0 and yy<102400 and mod',1],
 [F.world,'if yy>=43008 and not exists','if yy>=43008 and yy<67584 and not exists',1],
 [F.world,'a.user_id is null or a.y>=43008 and floor','a.user_id is null or a.y>=43008 and a.y<67584 and floor',1],
 [F.world,'(a.y>=43008 and floor(yy/2048)=floor(a.y/2048)','(a.y>=43008 and a.y<67584 and floor(yy/2048)=floor(a.y/2048)',1],
 [F.world,'yy>=2048 and yy<43008 and','yy>=2048 and (yy<43008 or yy>=67584) and',1],
 [F.world,"a.y>=2048 and a.y<43008 and payload->>'hunt'","a.y>=2048 and (a.y<43008 or a.y>=67584) and payload->>'hunt'",1],
 [F.world,'or a.y>=43008 /* andares','or a.y>=43008 and a.y<67584 /* andares',1],
 [F.world,'when andar between 1 and 20 and','when (andar between 1 and 20 or andar>32) and',1],
 [F.jogo,'(n between 1 and 20 or golpe between 1 and 20)','(n between 1 and 20 or n>32 or golpe between 1 and 20 or golpe>32)',1],
 [F.jogo,'if a.y>=2048 and a.y<43008 then','if a.y>=2048 and (a.y<43008 or a.y>=67584) then',1],
 [F.jogo,'or a.y>=43008 and not exists','or a.y>=43008 and a.y<67584 and not exists',1],
 [F.jogo,'if a.y>=43008 then','if a.y>=43008 and a.y<67584 then',1],
 [F.dgc,'if area<21 then','if area not between 21 and 32 then',1],
 [F.dge,'if area>=21 then','if area between 21 and 32 then',1],
 [F.dgt,'if area>=21 or','if area between 21 and 32 or',1],
 [F.premiar,'area>=21','area between 21 and 32',4],
 [F.premiar,'area<21','area not between 21 and 32',1],
 [F.quest,'if area<21 then','if area not between 21 and 32 then',1],
 [F.lugar,'elsif area<21 then','elsif area not between 21 and 32 then',1],
 [F.segue,'a.y>=2048 and a.y<43008 and','a.y>=2048 and (a.y<43008 or a.y>=67584) and',1],
 [F.trava,'when a between 1 and 20 and c>0','when (a between 1 and 20 or a>32) and c>0',1]]
// As vagas em forma curta: por hunt, os três monstros, qual deles está em cada vaga e a linha da faixa em que ela fica. Para se a hunt fugir do desenho
// (18 vagas por faixa, de 3 em 3 casas a partir da 8; faixas nas linhas 8 e 32; uma vida por monstro; volta em 30 s).
function curto(vagas,ANDARES,P){
 const linhas=ANDARES.map(({k,a})=>{const v=vagas.filter(x=>Math.floor(x[3]/64)===a),de=v[0][0],m=[...new Set(v.map(x=>x[1]))],vida=m.map(id=>v.find(x=>x[1]===id)[4])
  if(v.length!==36||m.length!==3)throw Error(k+': 36 vagas e 3 monstros')
  const y=v.map(([i,,x,y,h,c],n)=>{const d=y-a*64-(n<18?8:32);if(i!==de+n||x!==8+3*(n%18)||d<0||d>4||c!==30||h!==vida[m.indexOf(v[n][1])])throw Error(k+': vaga fora do desenho '+i);return d}).join('')
  return `    (${de},${a},array[${m.map(x=>`'${x}'`).join(',')}],array[${vida}],'${v.map(x=>m.indexOf(x[1])+1).join('')}','${y}')`})
 return `  insert into ${P}olimpo_spawns(i,kind,hx,hy,maxhp,cooldown)
  select v.de+g.o,v.trio[substr(v.qual,g.o+1,1)::int],8+3*(g.o%18),v.andar*64+case when g.o<18 then 8 else 32 end+substr(v.linha,g.o+1,1)::int,v.vida[substr(v.qual,g.o+1,1)::int],30 from (values
${linhas.join(',\n')}) v(de,andar,trio,vida,qual,linha), generate_series(0,35) g(o)`
}
// O limite do mundo na tabela de jogadores: só o número muda, o resto da regra fica como está.
const limite=(a,b)=>`  select pg_get_constraintdef(oid) into src from pg_constraint where conrelid='${P}players'::regclass and conname='players_y_check';
  if position('${a}' in src)>0 then execute 'alter table ${P}players drop constraint players_y_check, add constraint players_y_check '||replace(src,'${a}','${b}');
  elsif src is null or position('${b}' in src)=0 then raise exception 'hunts-60-a-100: players_y_check mudou: %',src; end if;
`
const sq=t=>"'"+t.replace(/'/g,"''")+"'",troca=volta=>`  foreach par slice 1 in array array[
${ANDARES_NOVOS.map(([f,a,b,n])=>`   [${[f,...(volta?[b,a]:[a,b]),''+n].map(sq).join(',')}]`).join(',\n')}] loop
    select pg_get_functiondef(p.oid) into strict src from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=par[1];
    if position(par[3] in src)>0 and position(par[2] in src)=0 then continue; end if;
    if array_length(string_to_array(src,par[2]),1)-1 is distinct from par[4]::int then raise exception 'hunts-60-a-100: % mudou (%)',par[1],par[2]; end if;
    execute replace(src,par[2],par[3]);
  end loop;
`
const lista=l=>l.map(x=>typeof x==='number'?x:`'${x}'`).join(',')
function montar(arq='hunts-novas'){
 const {alto,ANDARES,IDS,MONSTROS,CHEGADAS,PASSAGENS}=grupo(arq)
 const cat=ler('catalogo.sql'),tabela=t=>{const i=cat.indexOf('insert into '+P+t+'(');return cat.slice(cat.indexOf('values\n',i)+7,cat.indexOf(';\n',i)).split(/,?\n/)},id=l=>l.match(/^\('?(\w+)'?/)[1]
 const linhas=(t,ids)=>{const l=tabela(t).filter(l=>ids.includes(id(l)));if(new Set(l.map(id)).size!==ids.length)throw Error(t+': falta linha em catalogo.sql');return '    '+l.join(',\n    ')}
 const cols='id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco',vagas=JSON.parse(ler('teste','criaturas.json')).filter(c=>IDS.includes(c[3]>>6)),de=Math.min(...vagas.map(v=>v[0])),ate=Math.max(...vagas.map(v=>v[0]))
 const areas=Object.fromEntries(ANDARES.map(({k})=>[k,H.hunts[k].joias])),regioes=Object.fromEntries([...new Set(Object.values(areas))].map(r=>[r,JOIAS.regioes[r]]))
 // Cada grupo entra de um lado da mesma âncora, para rodar qualquer um dos dois de novo não mudar nada.
 const chega=alto?'(112,14672),(112,16720),'+CHEGADAS:CHEGADAS+'(112,14672),(112,16720),',passa=alto?PASSAGENS+'(16,17488,1968,17104),':'(16,17488,1968,17104),'+PASSAGENS
 const linhasArea=tabela('cat_areas').filter(l=>IDS.includes(+id(l))).join(',');if(linhasArea.split('(').length-1!==IDS.length)throw Error('cat_areas: falta andar em catalogo.sql')
 for(const r in regioes)if(!regioes[r])throw Error('joias.json sem a região '+r)
 const nomes=ANDARES.map(({k,a})=>`${a} (${k}, nível ${parseInt(nome(k).level,10)})`).join(', ')
 return {ida:`-- Hunts de dados (hunts.json): ${ANDARES.map(({k})=>nome(k).name).join(', ')}. Gerado por servidor/gerar-hunts.cjs. Não edite à mão.
-- Muda no servidor:
--  1. cat_criaturas e cat_espolio: ${MONSTROS.length} monstros, com fraqueza ${H.regra.fraqueza}, resistência ${H.regra.resistencia} e imunidade ${H.regra.imunidade}, e o que cada um larga.
--  2. cat_areas ${nomes} e as vagas dos monstros (olimpo_spawns ${de} a ${ate}).
--  3. cat_config 'joias': a região de cada hunt.
--  4. world_command: a chegada e a ligação dos dois trechos; chegada_hunt: as chegadas entram na lista (mapa normal ou PvP).
${alto?`--  5. Os andares 33 a ${IDS.at(-1)} passam a valer: o limite do mundo (players_y_check e world_command) sobe para o andar 49, e dungeon volta a ser só do 21 ao 32 em ${new Set(ANDARES_NOVOS.map(x=>x[0])).size} funções.\n`:''}-- Não mexe em contas nem itens. Roda depois de ${alto?'runas.sql, por último, e de novo se um script recriar uma dessas funções':'inferno-e-praga.sql'}. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada.${alto?' Só acrescenta: não apaga linha nenhuma.':''} Volta: desfazer-${arq}.sql.
do $migration$
declare src text; par text[]; n int;
begin
${alto?`  -- Os andares das dungeons continuam 21 a 32; do 33 em diante é caçada.
${troca()}${limite('67584','102400')}`:''}  if exists(select from ${P}cat_areas where id in(${lista(IDS)}) and chave not like 'vago%' and (id,chave) not in(${ANDARES.map(({k,a})=>`(${a},'${k}')`).join(',')})) ${alto?'':`or (select count(*) from ${P}cat_areas where id in(${lista(IDS)}))<>${IDS.length} `}then
    raise exception '${arq}: um dos andares já tem outro mapa'; end if;
  if exists(select from ${P}olimpo_spawns where i between ${de} and ${ate} and hy/64 not in(${lista(IDS)})) or exists(select from ${P}olimpo_spawns where i<100000 and i not between ${de} and ${ate} and hy/64 in(${lista(IDS)})) then
    raise exception '${arq}: as vagas ${de} a ${ate} ou os andares já têm outro uso'; end if;
  insert into ${P}cat_criaturas(${cols}) values
${linhas('cat_criaturas',MONSTROS)}
    on conflict(id) do update set ${cols.split(',').slice(1).map(c=>c+'=excluded.'+c).join(',')};
${alto?'':`  delete from ${P}cat_espolio where criatura in(${lista(MONSTROS)});\n`}  insert into ${P}cat_espolio(criatura,item,chance) values
${linhas('cat_espolio',MONSTROS)}${alto?'\n    on conflict(criatura,item) do update set chance=excluded.chance':''};
${alto?`  insert into ${P}cat_areas(id,chave,nivel,caca,xp,ouro) values ${linhasArea}\n    on conflict(id) do update set chave=excluded.chave,nivel=excluded.nivel,caca=excluded.caca,xp=excluded.xp,ouro=excluded.ouro;`
:`  update ${P}cat_areas a set chave=v.chave,nivel=v.nivel,caca=v.caca,xp=v.xp,ouro=v.ouro from (values ${linhasArea}) v(id,chave,nivel,caca,xp,ouro) where a.id=v.id;`}
${alto?curto(vagas,ANDARES,P):`  insert into ${P}olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values
    ${vagas.map(([i,k,x,y,h,c],n)=>`(${i},'${k}',${x},${y},${h},${c})`+(n===vagas.length-1?'':n%6===5?',\n    ':',')).join('')}`}
    on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown,hp=case when olimpo_spawns.kind=excluded.kind then olimpo_spawns.hp end;
  update ${P}cat_config set valor=jsonb_set(jsonb_set(valor,'{areas}',(valor->'areas')||'${JSON.stringify(areas)}'),'{regioes}',(valor->'regioes')||'${JSON.stringify(regioes)}') where chave='joias';

  -- Chegada (x,y) e passagens (de x, de y, para x, para y), em px do mundo.
  src:=pg_get_functiondef('${P}world_command(text,jsonb)'::regprocedure);
  foreach par slice 1 in array array[
   ['(112,14672),(112,16720),','${chega}'],
   ['(16,17488,1968,17104),','${passa}']] loop
    if position(par[2] in src)>0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception '${arq}: world_command mudou (%)',par[1]; end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
  src:=pg_get_functiondef('${P}chegada_hunt(double precision,double precision)'::regprocedure);
  if position('${chega}' in src)=0 then
    if array_length(string_to_array(src,'(112,14672),(112,16720),'),1)<>2 then raise exception '${arq}: chegada_hunt mudou'; end if;
    execute replace(src,'(112,14672),(112,16720),','${chega}');
  end if;
end $migration$;
`,volta:`-- Volta de ${arq}.sql: os andares ${lista(IDS)} ficam vazios, os ${MONSTROS.length} monstros saem do catálogo e as funções voltam ao que eram. Gerado por servidor/gerar-hunts.cjs.
-- Não apaga nada de conta. Quem estiver num desses andares volta para a praça. Rodar de novo não muda nada. Use junto com a volta do jogo na Vercel.${alto?' Vem antes de qualquer outra volta.':''}
do $migration$
declare src text;${alto?' par text[];':''}
begin
  src:=pg_get_functiondef('${P}world_command(text,jsonb)'::regprocedure);
  execute replace(replace(src,'${CHEGADAS}',''),'${PASSAGENS}','');
  src:=pg_get_functiondef('${P}chegada_hunt(double precision,double precision)'::regprocedure);
  execute replace(src,'${CHEGADAS}','');
  update ${P}players set x=1040,y=784 where floor(y/2048) in(${lista(IDS)});
  delete from ${P}olimpo_spawns where hy/64 in(${lista(IDS)});
  ${alto?`delete from ${P}cat_areas where id in(${lista(IDS)})`:`update ${P}cat_areas set chave='vago'||id,nivel=1,caca=false,xp=1,ouro=1 where id in(${lista(IDS)})`};
  delete from ${P}cat_espolio where criatura in(${lista(MONSTROS)});
  delete from ${P}cat_criaturas where id in(${lista(MONSTROS)});
  update ${P}cat_config set valor=valor${ANDARES.map(({k})=>`#-'{areas,${k}}'`).join('')}${Object.keys(regioes).filter(r=>!alto&&!['ceus','descida','ruinas','bosque'].includes(r)).map(r=>`#-'{regioes,${r}}'`).join('')} where chave='joias';
${alto?limite('102400','67584')+troca(true):''}end $migration$;
`}
}
if(require.main===module)for(const arq of ['hunts-novas','hunts-60-a-100']){const m=montar(arq),g=grupo(arq);fs.writeFileSync(path.join(__dirname,arq+'.sql'),m.ida);fs.writeFileSync(path.join(__dirname,'desfazer-'+arq+'.sql'),m.volta);console.log(arq+'.sql ·',g.MONSTROS.length,'monstros ·',g.IDS.length,'andares')}
module.exports={montar,grupo,ANDARES_NOVOS,...grupo('hunts-novas')}
