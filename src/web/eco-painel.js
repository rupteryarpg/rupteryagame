// Controle por personagem na janela móvel do analisador.
;(()=>{
 const bloco=document.createElement('section')
 bloco.id='rp-eco-panel'
 bloco.innerHTML='<div><b>Ecos da hunt</b><span id="rp-eco-nivel"></span></div><select id="rp-eco-modo" aria-label="Aparição de chefes"><option value="off">Não aparecer boss</option><option value="on">Aparecer boss</option></select><small id="rp-eco-aviso" role="status"></small>'
 const css=document.createElement('style')
 css.textContent=`
 #rp-eco-panel{margin:0 0 6px;padding:6px 5px;color:#dfcfac;border:1px solid #735d3a;background:#201f1a;font:11px system-ui}
 #rp-eco-panel div{display:flex;justify-content:space-between;align-items:center;gap:2px}
 #rp-eco-panel b{color:#ffd57f;font:700 11px system-ui}
 #rp-eco-nivel{font:600 10px monospace;color:#d4c6a5}
 #rp-eco-panel select{display:block;box-sizing:border-box;width:100%;border:1px solid #59775c;color:#ceebbf;background:#1a3026;font:600 11px system-ui;margin:5px 0;padding:4px 0;cursor:pointer}
 #rp-eco-panel select:disabled{opacity:1;cursor:default}
 #rp-eco-panel[data-ativo="1"] select{border-color:#9073af;background:#291f38;color:#edd8ff}
 #rp-eco-panel small{display:block;font:10px/1.3 system-ui;color:#c6ba9f}
 #rp-eco-panel select:focus-visible{outline:2px solid #f1ca7d}
 `
 document.head.append(css)
 const modo=bloco.querySelector('select'),aviso=bloco.querySelector('small'),nivel=bloco.querySelector('span')
 let previous=''
 function paint(){
   if(!p)return
   const info=Ecos.status(),tag=[p.level,info.on,info.hint,Frontier.huntAt(p)?.key,HuntRules.pvp(),p.guardHunt].join('/')
   if(previous===tag)return
   previous=tag;modo.value=info.on?'on':'off'
   modo.disabled=!info.optional;bloco.dataset.ativo=info.on?'1':'0'
   nivel.textContent='Nv. '+p.level
   const z=Frontier.huntAt(p)
   aviso.textContent=info.hint+(z?.id&&!z.room?' '+z.name+' · Nv. '+z.level+' · '+HuntRules.description(z,HuntRules.pvp())+(HuntRules.pvp()?' · PvP · Revide '+(p.guardHunt?'ligado':'desligado'):' · PvE'):'')
 }
 modo.onchange=()=>{Ecos.choose(modo.value==='on');previous='';paint();modo.blur()}
 modo.onkeydown=e=>e.stopPropagation()
 document.addEventListener('DOMContentLoaded',()=>{
   const root=$('rp-hunt-body')
   if(!root)return
   const ver=document.createElement('button')
   ver.textContent='Ecos e drops'
   ver.type='button';ver.style.cssText='width:100%;margin-top:5px;padding:4px;font-size:11px;color:#e9cf91'
   ver.onclick=()=>Salas.open(undefined,true)
   const risk=document.createElement('small')
   risk.textContent='⚠ Elites sempre podem surgir. O Premier tem aura dourada e causa 160% a mais de dano.'
   risk.style.cssText='margin-top:6px;color:#efbf93'
   bloco.append(ver,risk);root.prepend(bloco)
   const panel=$('rp-hunt')
   new MutationObserver(()=>{if(!panel.hidden)paint()}).observe(panel,{attributes:true,attributeFilter:['hidden']})
   setInterval(()=>{if(!panel.hidden)paint()},500)
   paint()
 })
})()
