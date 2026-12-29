// Todo monstro do jogo tem efeito próprio e todo efeito citado existe na lista (arte/efeitos-lista.mjs). Sem navegador.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),ler=f=>fs.readFileSync(__dirname+'/'+f,'utf8')
const EFEITOS=JSON.parse(ler('efeitos-meta.js').match(/const EFEITOS=(\{.*\});?/)[1]),QUESTFX=JSON.parse(ler('efeitos-quests.js').match(/const QUESTFX=(\{.*\});/)[1]),feras=ler('efeitos-feras.js'),jogo=ler('game.js')
const tabela=feras.slice(feras.indexOf('const FERA={'),feras.indexOf('\n};',feras.indexOf('const FERA={'))),tem=new Set([...tabela.matchAll(/(\w+):\{/g)].map(m=>m[1]))
// As hunts de dados trazem o efeito de cada monstro na própria ficha (hunts.json).
const HUNTS=JSON.parse(ler('hunts.json')).monstros;for(const [id,m] of Object.entries(HUNTS)){assert(m.efeito&&(m.efeito.bate||m.efeito.de&&m.efeito.boca),id+': monstro de hunts.json sem efeito');tem.add(id)}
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
// Erro de 28/12/2026: efeitos-pesadelos.js trouxe um `arco` com o nome do que já existia em efeitos-chefes.js. Os arquivos entram um dentro do outro, a função
// de baixo apaga a de cima sem avisar, e o golpe do Rei Gosma, do Maestro e do Baltor quebrava no aviso.
{const onde={};for(const f of ['efeitos.js','efeitos-feras.js','efeitos-chefes.js','efeitos-pesadelos.js'])for(const [,n] of ler(f).matchAll(/^(?:async )?function\*? ([\w$]+)/gm)){assert(!onde[n],'função `'+n+'` em '+onde[n]+' e em '+f+': uma apaga a outra');onde[n]=f}}
// Erro de 26/12/2026: o brilho da passiva do Dragão só sabia onde fica a arma dos magos; no Anão ele quebrava, e o F repetia o erro a cada pedido até
// a recarga acabar ("Reconectando"). Toda classe tem um ponto para o brilho, e um efeito que falha não segura a habilidade nem o envio.
{const fx=ler('efeitos.js'),linha=n=>fx.split('\n').find(l=>l.startsWith('const '+n)),on=ler('world-online.js')
 const ponto=new Function('RP_ESCALA','p','costumes',linha('ARMA=')+'\n'+linha('MAO=')+'\nreturn daArma')(new Proxy({},{get:()=>1}),{},{})
 for(const id of ['glad','viking','dwarf','monk','arch','mage','pyro','clerig','cent','sam']){const q=ponto({id});assert(q?.length===2&&q.every(Number.isFinite),'sem ponto da arma: '+id)}
 const corta=(de,ate)=>on.slice(on.indexOf(de),on.indexOf(ate,on.indexOf(de))),t={erros:0,usos:[],p:{cd:{f:0}}}
 const jogo=new Function('t',`const p=t.p,worldTime=10,online=true,usos=t.usos,gestos=[],gesto=()=>{},alvoGolpe=()=>null,apressa=()=>{},RPLuta={heroi(){}},window={RPPassivas:{uso(){throw Error('efeito')}}},RPRelato={erro(){t.erros++}};let fHero=null,fReady=0;${corta('function noteF()','function state()')}${corta('function used(k)','function connection(')}return noteF`)(t)
 jogo();t.p.cd.f=99;jogo();jogo();jogo();assert.deepEqual(t.usos.map(u=>u[0]),['f'],'o F tem de ser avisado uma vez só, mesmo com o efeito quebrado');assert.equal(t.erros,1)
 // Toda passiva da tabela tem o lampejo dela, e toda a que aparece no monstro tem a palavra.
 const T=JSON.parse(ler('passivas.json')),bloco=fx.slice(fx.indexOf('const PASSIVA={'),fx.indexOf('const passiva=('));for(const [k,g] of Object.entries({...T.chefes,...T.sets})){if(g.tipo!=='fura')assert(new RegExp('[{,\\s]'+k+':[mo]=>').test(bloco),'passiva sem lampejo: '+k);assert(['brasa','cura','fura'].includes(g.tipo)||g.sinal,'passiva sem palavra: '+k)}
 // Do conjunto completo, todo efeito que age num instante (escudo, cura, pele, volta) tem o desenho dele.
 for(const [id,g] of Object.entries(T.cheios))assert.equal(bloco.includes("'"+id+"':o=>"),!(['esquiva','fonte','fura','cura'].includes(g.tipo)||g.tipo==='firme'&&!g.abaixo),'conjunto completo e desenho: '+id)
 console.log('Passiva OK · dez classes com ponto da arma · efeito quebrado não segura o envio')}
