// Copia de catalogo.sql e de teste/criaturas.json para servidor/inferno-e-praga.sql as linhas dos monstros, do que eles largam, das duas áreas e das vagas.
// Uso: npm run catalogo && node servidor/gerar-inferno.cjs   (servidor/teste/inferno.cjs confere que estão iguais)
'use strict'
const fs=require('node:fs'),path=require('node:path'),ler=(...f)=>fs.readFileSync(path.join(__dirname,...f),'utf8'),SQL=path.join(__dirname,'inferno-e-praga.sql'),P='rp_pixel_private.'
const NOVOS=['pg_mosca','pg_inchado','pg_varejeira','pg_putrido','inf_cabeca','inf_retorcido','inf_vela','inf_azul','inf_cranio_azul','inf_arvore','inf_mina','inf_krampus','inf_caldeirao','w_rainha'],MUDAM=['inf_olho','inf_anciao']
const PRIMEIRA=16100,ULTIMA=16299
function blocos(){
 const cat=ler('catalogo.sql'),tabela=t=>{const i=cat.indexOf('insert into '+P+t+'(');return cat.slice(cat.indexOf('values\n',i)+7,cat.indexOf(';\n',i)).split(/,?\n/)},id=l=>l.match(/^\('?(\w+)'?/)[1]
 const linhas=(t,ids)=>{const l=tabela(t).filter(l=>ids.includes(id(l)));if(new Set(l.map(id)).size!==ids.length)throw Error(t+': falta linha em catalogo.sql');return '    '+l.join(',\n    ')}
 const cols={cat_criaturas:'id,nivel,xp,ouro,chefe,unidades,vida,def,mdef,resist,eco'},muda=c=>c.split(',').slice(1).map(c=>c+'=excluded.'+c).join(',')
 const vagas=JSON.parse(ler('teste','criaturas.json')).filter(c=>c[0]>=PRIMEIRA&&c[0]<=ULTIMA)
 return {
  criaturas:'  insert into '+P+'cat_criaturas('+cols.cat_criaturas+') values\n'+linhas('cat_criaturas',[...NOVOS,...MUDAM])+'\n    on conflict(id) do update set '+muda(cols.cat_criaturas)+';\n',
  espolio:'  insert into '+P+'cat_espolio(criatura,item,chance) values\n'+linhas('cat_espolio',NOVOS)+'\n    on conflict(criatura,item) do update set chance=excluded.chance;\n',
  areas:'  update '+P+'cat_areas a set chave=v.chave,nivel=v.nivel,caca=v.caca,xp=v.xp,ouro=v.ouro from (values '+tabela('cat_areas').filter(l=>['7','8'].includes(id(l))).join(',')+') v(id,chave,nivel,caca,xp,ouro) where a.id=v.id;\n',
  vagas:'  insert into '+P+'olimpo_spawns(i,kind,hx,hy,maxhp,cooldown) values\n    '+vagas.map(([i,k,x,y,h,c])=>`(${i},'${k}',${x},${y},${h},${c})`).map((l,n)=>l+(n%6===5?',\n    ':',')).join('').replace(/,\s*$/,'')+'\n    on conflict(i) do update set kind=excluded.kind,hx=excluded.hx,hy=excluded.hy,maxhp=excluded.maxhp,cooldown=excluded.cooldown,hp=case when olimpo_spawns.kind=excluded.kind then olimpo_spawns.hp end;\n'
 }
}
const montar=s=>Object.entries(blocos()).reduce((s,[k,t])=>s.replace(new RegExp('( *-- \\['+k+'\\]\\n)[\\s\\S]*?( *-- \\[/'+k+'\\])'),(_,a,b)=>a+t+b),s)
if(require.main===module){fs.writeFileSync(SQL,montar(fs.readFileSync(SQL,'utf8')));console.log('inferno-e-praga.sql ·',NOVOS.length,'criaturas')}
module.exports={montar,NOVOS}
