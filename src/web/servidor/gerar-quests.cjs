// Copia de quests.json para servidor/quests.sql só o que o servidor precisa para decidir: nível, passos, bichos e mapas. Sem nomes nem falas.
// Uso: node servidor/gerar-quests.cjs   (servidor/teste/quests.cjs confere que os dois estão iguais)
'use strict'
const fs=require('node:fs'),path=require('node:path'),G=JSON.parse(fs.readFileSync(path.join(__dirname,'..','quests.json'),'utf8')),SQL=path.join(__dirname,'quests.sql')
// Passo que não dá para cumprir trava a quest: o item tem de cair do bicho, e o Premier tem de ser o da dungeon.
function confere(){
 const cat=fs.readFileSync(path.join(__dirname,'catalogo.sql'),'utf8'),D=JSON.parse(fs.readFileSync(path.join(__dirname,'..','dungeon.json'),'utf8'))
 for(const q of G.lista)for(const p of q.passos){
  if(p.t==='juntar'&&!(p.n>0&&cat.includes("('"+p.de+"','"+p.item+"',")))throw Error(q.id+': '+p.item+' não cai de '+p.de)
  if(p.t==='dungeon'){const m=D.mapas[p.dungeon];if(!m||m.premier!==p.premier||m.nome!==p.nome||q.nivel<D.nivelMin)throw Error(q.id+': dungeon '+p.dungeon+' não confere')}
 }
}
function regras(){
 confere()
 const lista={},mapas={}
 for(const q of G.lista)lista[q.id]={nivel:q.nivel,pronta:!!q.pronta,...(q.party?{party:true}:{}),passos:q.passos.map(p=>({t:p.t,...(p.alvos?{alvos:p.alvos}:{}),...(p.mapa?{mapa:p.mapa}:{}),...(p.preso?{preso:true}:{}),...(p.chefe?{chefe:p.chefe}:{}),...(p.item?{item:p.item,n:p.n}:{}),...(p.dungeon?{dungeon:p.dungeon,premier:p.premier}:{})}))}
 for(const [id,m] of Object.entries(G.mapas))mapas[id]={quest:m.quest,min:m.min,...(m.preso?{preso:[m.preso.x,m.preso.y,m.preso.n]}:{}),monstros:m.monstros}
 return {versao:G.versao,maximo:G.maximo,npc:[G.npc.x,21],lista,mapas}
}
// As criaturas que só existem nas rupturas, copiadas das linhas de catalogo.sql (rode npm run catalogo antes).
const SO=[...new Set(Object.values(G.mapas).flatMap(m=>m.monstros.map(q=>q[1])))].filter(id=>/_fenda$|^q_/.test(id)).sort()
function criaturas(){
 const cat=fs.readFileSync(path.join(__dirname,'catalogo.sql'),'utf8'),ids=SO,bloco=t=>cat.slice(cat.indexOf('insert into rp_pixel_private.'+t+'(')).split(';\n')[0].split('\n')
 const q=(t,colunas,chave,resto)=>{const l=bloco(t),v=l.slice(1).filter(x=>ids.some(id=>x.startsWith("('"+id+"',"))).map(x=>'  '+x.replace(/,$/,''));if(!v.length)return '';return l[0]+'\n'+v.join(',\n')+'\n  on conflict('+chave+') do update set '+resto.map(c=>c+'=excluded.'+c).join(',')+';\n'}
 return q('cat_criaturas','', 'id',['nivel','xp','ouro','chefe','unidades','vida','def','mdef','resist','eco'])+q('cat_espolio','','criatura,item',['chance'])
}
// O script de volta apaga as mesmas criaturas.
const DESFAZ=path.join(__dirname,'desfazer-quests.sql'),apaga=()=>{const l=SO.map(id=>"'"+id+"'").join(',');return 'delete from rp_pixel_private.cat_espolio where criatura in ('+l+');\ndelete from rp_pixel_private.cat_criaturas where id in ('+l+');\n'}
if(require.main===module){fs.writeFileSync(DESFAZ,fs.readFileSync(DESFAZ,'utf8').replace(/(-- \[so-das-rupturas\]\n)[\s\S]*?(-- \[\/so-das-rupturas\])/,(_,a,b)=>a+apaga()+b));const s=fs.readFileSync(SQL,'utf8'),n=s.replace(/\$cfg\$[\s\S]*?\$cfg\$/,()=>'$cfg$'+JSON.stringify(regras())+'$cfg$').replace(/(-- \[criaturas\]\n)[\s\S]*?(-- \[\/criaturas\])/,(_,a,b)=>a+criaturas()+b);fs.writeFileSync(SQL,n);console.log('quests.sql: '+G.lista.length+' quests, '+Object.keys(G.mapas).length+' mapa(s)')}
module.exports={regras,criaturas,apaga}
