// Tira do jogo os ciclos de cada personagem e monstro (parado, andando, ataque) em PNG, com um índice, para a régua medir.
// node ferramentas/tira-sprites.cjs [pasta]   (padrão: pasta temporária "sprites-rupterya", onde leitura.py procura)
const fs=require('fs'),path=require('path'),{abrir}=require('../servidor/teste/navegador.cjs')
;(async()=>{const n=await abrir(),p=n.pagina,O=(process.argv[2]||path.join(require('os').tmpdir(),'sprites-rupterya'))+'/';fs.mkdirSync(O,{recursive:true})
 await p.waitForFunction(()=>typeof RAW==='object'&&Object.keys(RAW).length>40);await p.waitForTimeout(2500)
 const ids=await p.evaluate(()=>Object.keys(RAW));const out={}
 for(const id of ids){const r=await p.evaluate(async id=>{const a=RAW[id],o={};for(const k of ['idle','walk','attack']){const an=a.anims[k];if(!an||!an.src||an.w<4)continue
   const im=new Image();im.src=an.src;try{await im.decode()}catch{continue}
   const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);o[k]={n:an.n,w:an.w,h:an.h,iw:im.width,ih:im.height,fps:an.fps||an.rate||null,png:c.toDataURL('image/png').split(',')[1]}}
   return {scale:a.scale,o}},id).catch(()=>null)
  if(!r)continue;for(const [k,v] of Object.entries(r.o)){fs.writeFileSync(O+id+'-'+k+'.png',Buffer.from(v.png,'base64'));delete v.png;(out[id]??={scale:r.scale})[k]=v}}
 fs.writeFileSync(O+'indice.json',JSON.stringify(out));console.log(Object.keys(out).length,'criaturas em',O);await n.fechar()})().catch(e=>{console.error(e);process.exit(1)})
