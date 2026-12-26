// Todo monstro do jogo tem efeito próprio e todo efeito citado existe na lista (arte/efeitos-lista.mjs). Sem navegador.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),ler=f=>fs.readFileSync(__dirname+'/'+f,'utf8')
const EFEITOS=JSON.parse(ler('efeitos-meta.js').match(/const EFEITOS=(\{.*\});?/)[1]),QUESTFX=JSON.parse(ler('efeitos-quests.js').match(/const QUESTFX=(\{.*\});/)[1]),feras=ler('efeitos-feras.js'),jogo=ler('game.js')
const tabela=feras.slice(feras.indexOf('const FERA={'),feras.indexOf('\n};',feras.indexOf('const FERA={'))),tem=new Set([...tabela.matchAll(/(\w+):\{/g)].map(m=>m[1]))
const bloco=jogo.slice(jogo.indexOf('window.RP_VARIANTES={}')),base=Object.fromEntries([...bloco.slice(0,bloco.indexOf('])')).matchAll(/\['(\w+)','(\w+)'/g)].map(m=>[m[1],m[2]]))
const ids=new Set([...JSON.parse(ler('servidor/teste/criaturas.json')).map(c=>c[1]),...ler('dungeon.json').match(/"w?_?[a-z_]+_(?:cripta|[a-z]+)"/g).map(s=>s.slice(1,-1)).filter(s=>base[s]||tem.has(s)),'w_gryphon','w_rider','w_minotaur','w_medusa','w_dragon','w_demon','w_rainha'])
const sem=[...ids].filter(i=>!tem.has(i)&&!tem.has(base[i]));assert.deepEqual(sem,[],'monstro sem efeito: '+sem)
// Nome escrito entre aspas no formato de efeito precisa existir (variantes %cor, ~altura e @graus à parte).
const citados=new Set();for(const f of ['efeitos-feras.js','efeitos-chefes.js','efeitos.js'])for(const m of ler(f).matchAll(/(?:toca|preso|voa|gira)\('([a-z0-9-]+)'/g))citados.add(m[1])
for(const m of tabela.matchAll(/'((?:mb|bt|tr|ca|cai|de|dr|pyro)-[a-z-]+)(?:%[a-z]+)?'/g))citados.add(m[1])
for(const n of Object.keys(QUESTFX))EFEITOS['qx-'+n]=QUESTFX[n];
const faltam=[...citados].filter(n=>!EFEITOS[n]&&!Object.keys(EFEITOS).some(k=>n.endsWith('-')&&k.startsWith(n)));assert.deepEqual(faltam,[],'efeito que não está na lista: '+faltam)
console.log('Efeitos OK · '+ids.size+' monstros com efeito · '+citados.size+' nomes conferidos · '+Object.keys(EFEITOS).length+' na lista')
// As folhas dos chefes das quests são baixadas prontas: nenhuma pode ficar sem uso.
{const todos=ler('efeitos-feras.js')+ler('efeitos-chefes.js')+ler('chefes-golpes.js'),sobram=Object.keys(QUESTFX).filter(n=>!todos.includes('qx-'+n));assert.deepEqual(sobram,[],'folha de quest sem uso: '+sobram)}
