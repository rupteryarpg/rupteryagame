// A mesma lista de IDs alimenta o cliente, a prévia e o servidor.
const fs=require('node:fs'),path=require('node:path')
const catalogo=require('../saque-mapas.json')
const sql=fs.readFileSync(path.join(__dirname,'saque-mapas.sql.in'),'utf8')
fs.writeFileSync(path.join(__dirname,'saque-mapas.sql'),sql.replace('@catalogo@',()=>JSON.stringify(catalogo)))
