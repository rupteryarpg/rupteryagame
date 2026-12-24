// Selo do agente revisor: nenhuma quest abre no jogo sem todas as peças dela aprovadas (pedido do dono, 24/12/2026: "nada pode passar sem que ele aprove").
//   node ferramentas/selo.cjs                          em que pé está cada peça
//   node ferramentas/selo.cjs lista <peça>             os itens que o revisor precisa responder
//   node ferramentas/selo.cjs aprova <peça> <laudo.json>   grava o selo; recusa se faltar item, prova ou se algo não passou
// laudo.json: {"itens":{"pixel":{"r":"passou","prova":"..."},"regua":{"r":"passou com motivo","prova":"...","motivo":"..."}}}
//   respostas: passou · passou com motivo · não se aplica (com motivo) · não passou · não deu para conferir
// O selo guarda a impressão digital da peça. Mudou a arte, o código ou o texto dela, o selo cai: build.cjs fecha a quest e o teste avisa.
'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),WEB=path.join(__dirname,'..'),DOCS=path.join(WEB,'../../docs')
const LISTA=path.join(DOCS,'checklist-quests.json'),SELOS=path.join(DOCS,'aprovacoes.json'),le=f=>JSON.parse(fs.readFileSync(f,'utf8')),existe=()=>fs.existsSync(LISTA)&&fs.existsSync(SELOS)
// Fontes: 'arquivo' · 'arquivo.json#caminho' (na lista, pelo id) · 'arquivo.js>nome' (uma pessoa da folha) · 'arquivo.js[trecho]' (entre // [selo x] e // [/selo x])
function conteudo(f){
 let m=/^([^#>\[]+)(?:#(.+)|>(.+)|\[(.+)\])?$/.exec(f),t=fs.readFileSync(path.join(WEB,m[1]),'utf8')
 if(m[2]){let v=JSON.parse(t);for(const k of m[2].split('/'))v=Array.isArray(v)?v.find(x=>x.id===k):v?.[k];if(!v)throw Error('selo: '+f+' não existe');return JSON.stringify(v)}
 if(m[3]){const kit=JSON.parse(t.slice(t.indexOf('=')+1).replace(/;\s*$/,''));if(!kit.gente[m[3]])throw Error('selo: '+f+' não existe');return JSON.stringify(kit.gente[m[3]])}
 if(m[4]){const a=t.indexOf('// [selo '+m[4]+']'),b=t.indexOf('// [/selo '+m[4]+']');if(a<0||b<a)throw Error('selo: trecho '+f+' não existe');return t.slice(a,b)}
 return t
}
const impressao=p=>{const h=crypto.createHash('sha256');for(const f of le(LISTA).pecas[p].fontes)h.update(f+'\n'+conteudo(f)+'\n');return h.digest('hex').slice(0,24)}
const itens=p=>{const L=le(LISTA),q=L.pecas[p];if(!q)throw Error('peça desconhecida: '+p);return [...(q.so?L.todas.filter(i=>i[0]==='historia'):L.todas),...q.tipos.flatMap(t=>L[t])]}
function estado(p){const s=le(SELOS).selos[p];return !s?'sem selo':s.impressao===impressao(p)?'aprovada':'mudou depois do selo'}
const confere=()=>Object.fromEntries(Object.keys(le(LISTA).pecas).map(p=>[p,estado(p)]))
// O que falta para cada quest pronta abrir. Fora do repositório (cópia só de src/web) não há como conferir: devolve null.
function faltas(G){
 if(!existe())return null;const L=le(LISTA),e=confere(),r={}
 for(const q of G.lista)if(q.pronta){const usa=L.usa[q.id];r[q.id]=usa?usa.filter(p=>e[p]!=='aprovada').map(p=>p+' ('+e[p]+')'):['sem lista de peças em checklist-quests.json']}
 return r
}
// build.cjs: a quest sem selo sai fechada.
function fecha(texto,avisa=console.warn){const G=JSON.parse(texto),f=faltas(G);if(f)for(const q of G.lista)if(f[q.id]?.length){q.pronta=false;avisa('Quest '+q.id+' fechada, falta o selo do revisor: '+f[q.id].join(', '))}return JSON.stringify(G)}
function aprova(p,arq){
 const L=le(arq),q=L.itens||{},ruim=[],S=le(SELOS),faixa=itens(p)
 for(const [id,texto] of faixa){const a=q[id];if(!a){ruim.push(id+': sem resposta ('+texto+')');continue}
  if(!['passou','passou com motivo','não se aplica'].includes(a.r))ruim.push(id+': '+a.r);else if(String(a.prova||'').length<12&&a.r!=='não se aplica')ruim.push(id+': falta a prova');else if(a.r!=='passou'&&String(a.motivo||'').length<12)ruim.push(id+': falta o motivo')}
 if(ruim.length){console.log('SELO NEGADO · '+p+'\n  '+ruim.join('\n  '));return 1}
 S.selos[p]={impressao:impressao(p),revisor:'revisor-do-padrao',em:new Date().toISOString().slice(0,10),itens:faixa.length,motivos:Object.fromEntries(faixa.filter(([id])=>q[id].r!=='passou').map(([id])=>[id,q[id].r+': '+q[id].motivo]))}
 S.selos=Object.fromEntries(Object.entries(S.selos).sort(([a],[b])=>a<b?-1:1));fs.writeFileSync(SELOS,JSON.stringify(S,null,1)+'\n');console.log('SELO DADO · '+p+' · '+faixa.length+' itens');return 0
}
module.exports={faltas,fecha,confere,itens,impressao,existe}
if(require.main===module){const [,,modo,p,arq]=process.argv
 if(modo==='lista'){for(const [id,t,c] of itens(p))console.log('- '+id+': '+t+'\n    como: '+c)}
 else if(modo==='aprova')process.exitCode=aprova(p,arq)
 else for(const [k,v] of Object.entries(confere()))console.log(v.padEnd(22),k)}
