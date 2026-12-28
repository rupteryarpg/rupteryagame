// Gera servidor/defesas.sql e a volta: defesa física ou mágica nas peças e nos monstros, Pedra da Guarda, poder mágico do Monge, presets e a regra de nível.
// Uso: npm run build && node servidor/gerar-defesas.cjs. Rode depois de npm run catalogo, se defesas.json, defesas.js, calibragem.json ou um monstro mudar.
'use strict'
const fs=require('node:fs'),path=require('node:path'),P='rp_pixel_private.',ler=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))
;(async()=>{
 const {leia,...C}=ler('defesas.json'),{leia:_,...K}=ler('calibragem.json'),n=await require('./teste/navegador.cjs').abrir()
 const d=await n.pagina.evaluate(()=>{const T=rupteryaRPG.monsterTypes,i=Armory.book.get(RPDefesas.C.pedra.id);return {eco:Object.fromEntries(Armory.entries.filter(i=>i.desperto).map(i=>[i.id,i.desperto])),bichos:Object.entries(T).filter(([id,t])=>MOB_TYPES[id]&&!MOB_TYPES[id].passive&&t.armadura).map(([id,t])=>[id,MOB_TYPES[id].boss?t.armadura.toUpperCase():t.armadura,t.def,t.mdef]).sort((a,b)=>a[0]<b[0]?-1:1),pedra:{nivel:i.level,raridade:i.rank,preco:i.price||0,venda:i.sellGold}}})
 await n.fechar()
 const {fisica,magica,...cfg}=C,q=o=>JSON.stringify(o)
 const T=fs.readFileSync(path.join(__dirname,'defesas.modelo.sql'),'utf8').split('-- [[VOLTA]]\n')
 const troca={ECO:q(d.eco),CONFIG:q(cfg),NIVEL:q(K.nivel),BICHOS:d.bichos.map(([id,g,a,b])=>`('${id}','${g}',${a},${b})`).join(','),SOMA:C.item.soma,SOMACLASSE:C.item.somaClasse,OUTRA:C.item.outra,PEDRA:C.pedra.outra,FORTE:C.monstro.forte,FRACA:C.monstro.fraca,CFORTE:C.monstro.chefe[0],CFRACA:C.monstro.chefe[1],
  CHI:`floor(${C.monge.base}+${C.monge.porNivel}*greatest(0,coalesce((c->>'level')::int,1)-1))`,ITEM:C.pedra.id,INIVEL:d.pedra.nivel,IRAR:d.pedra.raridade,IPRECO:d.pedra.preco,IVENDA:d.pedra.venda}
 const poe=t=>t.replace(/\[\[([A-Z]+)\]\]/g,(m,k)=>{if(!(k in troca))throw Error('falta '+k);return troca[k]})
 fs.writeFileSync(path.join(__dirname,'defesas.sql'),poe(T[0]));fs.writeFileSync(path.join(__dirname,'desfazer-defesas.sql'),poe(T[1]))
 console.log(d.bichos.length,'monstros')
})().catch(e=>{console.error(e);process.exitCode=1})
