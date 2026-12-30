// Página e sessão únicas. O cliente fornece o herói, o catálogo e o pintor de classes.
'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const local=p=>path.join(__dirname,p)
const read=p=>fs.readFileSync(local(p),'utf8')
const src=n=>read('src/'+n+'.js')
const json=p=>JSON.parse(read('recursos/'+p+'.json'))
module.exports=function instalar(html,publish){
 const files={}
 for(const [id,file] of Object.entries(json('imagens'))){
  files[id]=publish(path.extname(file).slice(1),fs.readFileSync(local('recursos/'+file)),'vk-'+id)
 }
 const model=publish('json',read('recursos/varkhun/field.json'),'vk-modelo')
 const data={files,model,defs:json('vfx/efeitos'),clips:json('criaturas/animacoes')}
 for(const id of [...Object.keys(data.defs),...Object.keys(data.clips)])if(!files[id])throw Error(id)
 const text=read('src/tela.html')
 const program=`/* ${read('creditos/CREDITOS-PVFX.txt')} */
;(()=>{
 'use strict'
 const asset=${JSON.stringify(data)}
 const host=document.createElement('dialog')
 host.id='rp-varkhun'
 host.style.cssText='position:fixed;inset:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;border:none;padding:0;overflow:hidden;background:#070815;color:#fff;z-index:2147483647'
 const inner=document.createElement('div')
 host.appendChild(inner)
 const root=inner.attachShadow({mode:'open'})
 root.innerHTML=${JSON.stringify(text)}
 inner.style.setProperty('--vk-gold','url('+asset.files.key+')')
 inner.style.setProperty('--vk-silver','url('+asset.files.silver+')')
 const screen=root.getElementById('arena')
 const classic=()=>window.RPGvg.abrir(true)
 const isSafe=()=>window.RPGvg.disponivel()
 ${['pintura','render','acao','boss','combate','arena','controle'].map(src).join('\n')}
 window.RPVarkhun={open,active:()=>visible,opened:()=>host.open}
 const btn=document.createElement('button')
 btn.id='vk-guest';btn.className='gate-tecla ouro';btn.type='button';btn.style.marginTop='8px'
 btn.textContent='GvG • Varkhun'
 btn.onclick=()=>open({online:false})
 document.getElementById('gate-jogar')?.after(btn)
 if(new URLSearchParams(location.search).get('gvg')==='varkhun'&&document.body.hasAttribute('data-cover'))btn.click()
})()
`
 new vm.Script(program)
 const url=publish('js',program,'varkhun')
 publish('txt',read('creditos/LICENCA-PVFX.txt'),'vk-creditos')
 return html.replace('</body>','<script src="'+url+'" defer></script></body>')
}
