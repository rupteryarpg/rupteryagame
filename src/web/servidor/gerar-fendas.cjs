// Rode após gerar-catalogo e gerar-passivas. Publicação incremental, sem limpar o catálogo.
const fs=require('node:fs'),read=f=>fs.readFileSync(__dirname+'/'+f,'utf8')
const cat=read('catalogo.sql').split('insert into rp_pixel_private.cat_itens').slice(1,3)
const [a,b,c]=cat[0].split('$itens$')
const insert='insert into itens_fenda'
const items=a+'$itens$'+b.split('\n').filter(x=>x.includes('|fenda:')).join('\n')+'$itens$'+c
const sql=insert+items+insert+cat[1].split("where g.id=i.id||'~1';")[0]+"where g.id=i.id||'~1';"
const cfg=JSON.parse(read('set-completo.sql').match(/set valor='(.+)' where chave='passivas'/)[1])
const myth=require('../ferramentas/confere-donos.cjs').D.entries.filter(i=>i.rank===5&&i.setId).map(i=>"'"+i.id+"'")
const pick=(g,f)=>JSON.stringify(Object.fromEntries(Object.entries(g).filter(([k])=>f(k))))
fs.writeFileSync(__dirname+'/fendas.sql',read('fendas.sql.in').replace('@CAT@',()=>sql.replaceAll('rp_pixel_private.cat_itens','itens_fenda')).replaceAll('@SETS@',myth.join(',')).replace('@GRUPOS@',pick(cfg.grupos,k=>['sam','cent'].includes(k))).replace('@CHEIOS@',pick(cfg.cheios,k=>k.startsWith('fenda-'))))
