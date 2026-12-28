// Monta servidor/rupturas-mundos.sql e servidor/desfazer-rupturas-mundos.sql: as regras de rupturas.json, os mundos que visitam as dungeons
// (dungeon.json → visita) e as trocas nas funções que já existem. Uso: node servidor/gerar-rupturas.cjs
// servidor/teste/rupturas.cjs confere que os arquivos estão iguais ao que sai daqui. rupturas.sql é a primeira versão, só do T-Rex, já aplicada: não muda mais.
'use strict'
const fs=require('node:fs'),path=require('node:path'),aqui=f=>path.join(__dirname,f),G=JSON.parse(fs.readFileSync(aqui('../rupturas.json'),'utf8')),D=JSON.parse(fs.readFileSync(aqui('../dungeon.json'),'utf8'))
const CHEFES=new Set(Object.values(G.mundos).map(m=>m.chefe))
// O servidor não precisa de nome, cena, aviso nem golpe: o dano no herói é conta do jogo. Chefe tem 1,4 vez a vida da ficha, e os outros 1,25 (gerar-catalogo.cjs).
function regras(){
 const {avisos,mundos,bichos,mecanicas,...r}=G // mecanicas entra por mecanicas-pesadelos.sql; luz, cabeca, nome e cenas ficam só no jogo
 return {...r,mundos:Object.fromEntries(Object.entries(mundos).map(([k,m])=>[k,{mapa:m.mapa,chefe:m.chefe,bichos:m.bichos}])),
  bichos:Object.fromEntries(Object.entries(bichos).map(([k,b])=>[k,{vida:+(b.vida*(CHEFES.has(k)?1.4/1.25:1)).toFixed(3),...(b.xp?{xp:b.xp}:{}),...(b.ouro?{ouro:b.ouro}:{})}]))}
}
const P='rp_pixel_private.',M='/* rupturas-mundos */'
// [função, trechos]. Cada trecho: [como está, como fica].
const TROCAS={
 jogo_command:[
  ["        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);\n        rup:=mob.i between 20000 and 21199 and mob.cooldown<86400;if rup then total:=round(total*mob.cooldown/100); end if;","        rup:=mob.i between 20000 and 21199 and mob.cooldown<86400;if rup then m:="+P+"ruptura_bicho(m); end if; "+M+"\n        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);if rup then total:=round(total*mob.cooldown/100); end if;"],
  ["            where not(rup and mob.i%100=75) and (pl.user_id=me","            where not(rup and (mob.i%100=75 or exists(select from "+P+"dungeons z where z.vaga=(mob.i-20000)/100 and z.evento ? 'teste'))) and (pl.user_id=me"],
  [P+"premiar(c,st,ch,f,'d_rex',-1,0,1,false,'sala',(res->>'pagar')::int) p;",P+"premiar(c,st,ch,f,res->>'chefe',-1,0,1,false,'sala',(res->>'pagar')::int) p;"],
  ["      res:=(res-'pagar')||jsonb_build_object('premios',premios,'mp',st->'mp','rev',conta.rev,'heroi',conta.data->'characters'->ch,'ficha',f)||case when missoes is null then '{}' else jsonb_build_object('quests',missoes) end;\n    end if;\n    return res;","      res:=(res-'pagar'-'chefe')||jsonb_build_object('premios',premios,'mp',st->'mp','rev',conta.rev,'heroi',conta.data->'characters'->ch,'ficha',f)||case when missoes is null then '{}' else jsonb_build_object('quests',missoes) end;\n    end if;\n    return res;"]],
 world_command:[
  ["<case when kind like 'd\\_%' then 2048 else 1024 end /* rupturas.sql: no vale, o andar inteiro */","<case when i between 20000 and 21199 and cooldown<86400 then 2048 else 1024 end /* rupturas.sql e rupturas-mundos: na ruptura, o andar inteiro */"]],
 premiar:[
  ["  if (modo='caca' or criatura='d_rex') /* rupturas.sql */ and nivel_eco is not null then m:="+P+"bicho_no_nivel(m,nivel_eco); end if;","  if modo in('caca','sala') /* rupturas.sql */ and nivel_eco is not null then m:="+P+"bicho_no_nivel(m,nivel_eco);\n    if modo='sala' or area>=21 and exists(select from "+P+"dungeons q where q.vaga=area-21 and q.evento is not null) then m:="+P+"ruptura_bicho(m); "+M+" end if; end if;"]],
 dungeon_estado:[
  ["return jsonb_build_object('dg',"+P+"ruptura_resumo(d,v) /* rupturas.sql */||","return jsonb_build_object('dg',"+P+"ruptura_resumo(d,v) /* rupturas.sql */||case when d.mapa<100 then "+P+"dungeon_visita(d.vaga) "+M+" else '{}' end||"],
  ["  return jsonb_build_object('dg',jsonb_build_object('j',e.janela,","  return jsonb_build_object('dg',jsonb_build_object('w',"+P+"dungeon_mundo(area,e.janela),'j',e.janela,"]],
 dungeon_command:[
  ["    return jsonb_build_object('ok',true,'dungeon',jsonb_build_object('nv',","    return jsonb_build_object('ok',true,'dungeon',"+P+"dungeon_visita(d.vaga) "+M+"||jsonb_build_object('nv',"]],
 dungeon_povoar:[
  ["  z:=g->'mapas'->p_mapa::text;","  z:=coalesce(g->'visita'->'mundos'->"+P+"dungeon_mundo(p_mapa,(select q.janela from "+P+"dungeons q where q.vaga=p_vaga and q.mapa=p_mapa)),g->'mapas'->p_mapa::text); -- rupturas-mundos"]],
 quest_contar:[
  ["where p->>'criatura'=s->>'premier' and p->>'modo'='caca')","where (p->>'criatura'=s->>'premier' or p->>'i' ~ '^2[01][0-9]75$') "+M+" and p->>'modo'='caca')"],
  ["    elsif s ? 'chefe' and exists(select from jsonb_array_elements(p_premios) p where p->>'criatura'=s->>'chefe')","    elsif s ? 'chefe' and exists(select from jsonb_array_elements(p_premios) p where p->>'criatura'=s->>'chefe'\n      -- O chefe do mundo da quest também aparece na Ruptura Ativa e nas dungeons do mapa: lá ele não conta para a história.\n      and (s->>'t'<>'ruptura' or p->>'modo'='caca' and not exists(select from "+P+"dungeons d where p->>'i' ~ '^2[01][0-9]{3}$' and d.vaga=((p->>'i')::int-20000)/100 and d.mapa<100)))"]],
 bicho_no_nivel:[
  [/  if m\.id like 'd\\_%' then -- rupturas\.sql:[^\n]*\n[^\n]*\n  end if;\n  return m;\n/,"  return m; -- rupturas.sql e rupturas-mundos: o peso de cada bicho da ruptura está em ruptura_bicho\n"]]
}
// O trecho antigo de bicho_no_nivel vem do próprio rupturas.sql, já aplicado.
{const s=fs.readFileSync(aqui('rupturas.sql'),'utf8'),t=TROCAS.bicho_no_nivel[0];t[0]=s.match(t[0])[0]}
const trocas=volta=>Object.entries(TROCAS).map(([f,l])=>`     when '${f}' then array[\n`+l.map(([a,b])=>'      ['+(volta?[b,a]:[a,b]).map(x=>'$t$'+x+'$t$').join(',')+']').join(',\n')+']').join('\n')+'\n'
const entre=(s,m,corpo)=>{const a='-- ['+m+']\n',b='-- [/'+m+']';if(s.split(a).length!==2||s.split(b).length!==2)throw Error('Marca '+m);return s.slice(0,s.indexOf(a)+a.length)+corpo+s.slice(s.indexOf(b))}
// A config e as quatro funções da ruptura como estavam em rupturas.sql.
function antes(){
 const s=fs.readFileSync(aqui('rupturas.sql'),'utf8'),f=n=>{const i=s.indexOf('create or replace function '+P+n+'('),j=s.indexOf('\nend $$;',i)>0&&!s.slice(i,s.indexOf('$$;',i)).includes('language sql')?s.indexOf('\nend $$;',i)+9:s.indexOf('\n$$;',i)+5;return s.slice(i,j)}
 const c=s.match(/insert into rp_pixel_private\.cat_config\(chave,valor\) values\('rupturas',[^\n]*\n[^\n]*\n/)[0]
 return c+['ruptura_tica','ruptura_resumo','ruptura_command','ruptura_vaga'].map(f).join('')
}
function montar(){
 let s=fs.readFileSync(aqui('rupturas-mundos.sql'),'utf8')
 s=s.replace(/values\('rupturas',\$cfg\$[\s\S]*?\$cfg\$/,()=>"values('rupturas',$cfg$"+JSON.stringify(regras())+'$cfg$').replace(/set valor=valor\|\|\$cfg\$[\s\S]*?\$cfg\$::jsonb where chave='dungeons'/,()=>'set valor=valor||$cfg$'+JSON.stringify({visita:D.visita})+"$cfg$::jsonb where chave='dungeons'")
 s=entre(s,'trocas',trocas(false));let v=fs.readFileSync(aqui('desfazer-rupturas-mundos.sql'),'utf8');v=entre(entre(v,'trocas',trocas(true)),'antes',antes())
 return {'rupturas-mundos.sql':s,'desfazer-rupturas-mundos.sql':v}
}
if(require.main===module){for(const [f,s] of Object.entries(montar()))fs.writeFileSync(aqui(f),s);console.log('rupturas-mundos.sql e desfazer-rupturas-mundos.sql: '+Object.keys(G.mundos).length+' mundos, '+Object.keys(G.bichos).length+' criaturas, '+G.hordas.length+' hordas')}
module.exports={montar,regras,G}
