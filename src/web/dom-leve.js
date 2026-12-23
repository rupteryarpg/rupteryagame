// O DOM só é escrito quando o valor muda. Vários painéis regravam o mesmo texto e o mesmo atributo várias vezes por segundo, e cada
// regravação obriga o navegador a refazer estilo e layout da página: no celular isso tirava quadros da caça.
(()=>{
 const E=Element.prototype,texto=Object.getOwnPropertyDescriptor(Node.prototype,'textContent'),grava=E.setAttribute;
 Object.defineProperty(E,'textContent',{configurable:true,enumerable:true,get(){return texto.get.call(this)},
  set(v){v=v==null?'':String(v);const f=this.firstChild;if(f?f.nodeType===3&&!f.nextSibling&&f.data===v:!v)return;texto.set.call(this,v)}});
 E.setAttribute=function(nome,v){v=String(v);if(this.getAttribute(nome)!==v)grava.call(this,nome,v)};
 const soSeMudar=(proto,nome)=>{const d=Object.getOwnPropertyDescriptor(proto,nome);if(d?.set)Object.defineProperty(proto,nome,{...d,set(v){if(d.get.call(this)!==v)d.set.call(this,v)}})};
 for(const n of ['hidden','title'])soSeMudar(HTMLElement.prototype,n);
 soSeMudar(E,'className');soSeMudar(HTMLButtonElement.prototype,'disabled');
})();
