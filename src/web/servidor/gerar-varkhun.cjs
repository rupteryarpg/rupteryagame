// Põe varkhun.json dentro de servidor/varkhun.sql (a linha do cat_config). Rode depois de mudar o JSON: node servidor/gerar-varkhun.cjs
'use strict'
const fs=require('node:fs'),path=require('node:path'),A=path.join(__dirname,'varkhun.sql')
// Quanto cada tecla vale, para os bots da tela: a mesma lista do servidor (habilidades.json), só das classes da batalha.
const F=path.join(__dirname,'../varkhun-forca.json'),V=JSON.parse(fs.readFileSync(path.join(__dirname,'../varkhun.json'),'utf8')),H=JSON.parse(fs.readFileSync(path.join(__dirname,'habilidades.json'),'utf8'));
const forca=JSON.stringify(Object.fromEntries(Object.keys(V.classes).map(k=>[k,H[k]])))+'\n';
if(process.argv.includes('--confere')){if(fs.readFileSync(F,'utf8')!==forca)throw Error('varkhun-forca.json está diferente de habilidades.json: rode gerar-varkhun.cjs')}else fs.writeFileSync(F,forca)
const cfg=JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../varkhun.json'),'utf8')))
const antes=fs.readFileSync(A,'utf8'),depois=antes.replace(/values\('varkhun',\$cfg\$.*?\$cfg\$\)/,()=>"values('varkhun',$cfg$"+cfg+'$cfg$)')
if(!depois.includes(cfg))throw Error('varkhun.sql mudou de forma')
if(process.argv.includes('--confere')){if(antes!==depois)throw Error('varkhun.sql está diferente de varkhun.json: rode gerar-varkhun.cjs')}else fs.writeFileSync(A,depois)
