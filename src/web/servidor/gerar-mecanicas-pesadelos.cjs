// Monta servidor/mecanicas-pesadelos.sql e servidor/desfazer-mecanicas-pesadelos.sql: as regras de rupturas.json → mecanicas e as trocas em
// ruptura_tica e ruptura_resumo. Uso: node servidor/gerar-mecanicas-pesadelos.cjs. servidor/teste/mecanicas-pesadelos.cjs confere que estão em dia.
'use strict'
const fs=require('node:fs'),path=require('node:path'),aqui=f=>path.join(__dirname,f),{leia,...REGRAS}=JSON.parse(fs.readFileSync(aqui('../rupturas.json'),'utf8')).mecanicas
const M='/* mecanicas-pesadelos */'
const TROCAS={
 ruptura_tica:[['\n  if e is distinct from d.evento then','\n  e:=rp_pixel_private.ruptura_mecanica(g,d.mapa,e,p_vaga,t); '+M+'\n  if e is distinct from d.evento then']],
 ruptura_resumo:[["jsonb_build_object('ev',","jsonb_build_object('mec',d.evento->'mec' "+M+",'ev',"]]
}
const trocas=volta=>Object.entries(TROCAS).map(([f,l])=>`     when '${f}' then array[\n`+l.map(([a,b])=>'      ['+(volta?[b,a]:[a,b]).map(x=>'$t$'+x+'$t$').join(',')+']').join(',\n')+']').join('\n')+'\n'
const entre=(s,m,corpo)=>{const a='-- ['+m+']\n',b='-- [/'+m+']';if(s.split(a).length!==2||s.split(b).length!==2)throw Error('Marca '+m);return s.slice(0,s.indexOf(a)+a.length)+corpo+s.slice(s.indexOf(b))}
function montar(){
 const ida=fs.readFileSync(aqui('mecanicas-pesadelos.sql'),'utf8').replace(/set valor=valor\|\|\$cfg\$[\s\S]*?\$cfg\$::jsonb/,()=>'set valor=valor||$cfg$'+JSON.stringify({mecanicas:REGRAS})+'$cfg$::jsonb')
 return {'mecanicas-pesadelos.sql':entre(ida,'trocas',trocas(false)),'desfazer-mecanicas-pesadelos.sql':entre(fs.readFileSync(aqui('desfazer-mecanicas-pesadelos.sql'),'utf8'),'trocas',trocas(true))}
}
if(require.main===module){for(const [f,s] of Object.entries(montar()))fs.writeFileSync(aqui(f),s);console.log('mecanicas-pesadelos.sql e desfazer-mecanicas-pesadelos.sql em dia')}
module.exports={montar,REGRAS}
