// O canal ao vivo cai no meio do jogo (cota, limite ou rede): a party continua se vendo pela consulta ao banco, sem erro nem travada, e o canal volta sozinho.
'use strict'
const assert=require('node:assert/strict'),{duo,analisa}=require('./duo.cjs'),zera=()=>{for(const k of ['pos','golpes','bichos','mon','dano'])__L[k].length=0;__L.quadros=0}
;(async()=>{
 const t=await duo({hunt:16,niveis:120,classes:['monk','mage']}),{v,o}=t,estado=()=>v.evaluate(()=>RPWorld.aoVivo())
 for(const g of [o,v])await g.evaluate(()=>RHUNT.ligar());await v.waitForTimeout(3000);assert((await estado()).ligado)
 t.vivo.queda(true);await v.waitForTimeout(12000);assert(!(await estado()).ligado,'caiu')// 10 s: a trilha volta para a consulta
 const vida=()=>o.evaluate(()=>[p.x,p.y,p.xp,p.kills]),a=await vida();for(const g of [v,o])await g.evaluate(zera);await v.waitForTimeout(14000)
 const [V,O]=await Promise.all([v,o].map(g=>g.evaluate(()=>__L))),r=analisa(V,O,14),b=await vida();console.log('sem canal',JSON.stringify(r))
 const [vistas,total]=r.magias.match(/\d+/g).map(Number);assert(total>3&&vistas>=total-3,'golpes pela consulta: '+r.magias);assert(r.atraso_movimento_ms<1100&&r.quadros_por_s.every(n=>n>25));assert.notDeepEqual(a.slice(0,2),b.slice(0,2),'segue jogando')
 t.vivo.queda(false);await v.waitForFunction(()=>RPWorld.aoVivo().ligado,null,{timeout:50000});const n=(await estado()).chegou;await v.waitForTimeout(6000);assert((await estado()).chegou>n,'voltou a receber')
 assert.deepEqual(t.erros,[]);console.log('Sem canal: OK, e voltou sozinho');await t.fechar();process.exit()
})().catch(e=>{console.error(e.message.slice(0,900));process.exit(1)})
