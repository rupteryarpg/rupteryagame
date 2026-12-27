// Carta do herói (pedido do dono, 27/12/2026: "imagem com set, pet e Poder para postar"; "com as cartinhas quando clicasse"). Incluída em armory.js.
//  · Abre ao tocar num nome do ranking (ranking.js) ou em Minha carta. Os dados vêm do servidor, um pedido por carta (guilda_command → carta), e ficam
//    guardados por 2 minutos: só o que é do personagem, nunca da conta.
//  · É um desenho só, em canvas, na grade de 270 × 336 pixels de arte: na tela sai no maior tamanho inteiro que cabe; a imagem salva sai em 4× (1080 × 1344).
//  · Moldura, medalhas e o lugar de cada classe (em meio tamanho, desenhado em dobro): carta-arte.js (arte/ui/carta.py e ferramentas/cenas-da-carta.cjs). Peças, herói, pet e o ícone da
//    classe são os do jogo, no tamanho do jogo em dobro. O navegador só baixa a arte da carta quando a primeira abre.
// @include carta-arte.js
const RPCarta=window.RPCarta=(()=>{
 const W=270,H=336,CX=135,PE=244,LUGAR=['helmet','chest','hands','legs','boots','weapon','offhand','neck','ring','ring2'],CASA=LUGAR.map((k,n)=>[k,n<5?12:216,48+n%5*44]);
 const COR=['#fff1cf','#9fe989','#89caff','#c9a2ff','#ffadcb','#ffb36e','#62efd3','#f29cff','#ff897e','#ffda65'],ARCO=['#ff9996','#ffda7b','#bef18b','#74efda','#88caff','#caadff','#ff9ad1'];// as mesmas faixas de .pw-valor (oficina.css)
 const SITE='rupteryagame.vercel.app',imagens=new Map(),pega=src=>{let v=imagens.get(src);if(!v){const i=new Image();i.src=src;imagens.set(src,v=i.decode().then(()=>i,()=>{imagens.delete(src);return null}))}return v};
 const classe=id=>classes.find(c=>c.id===id),nomeDe=id=>window.RPClasseNome?.(id)||classe(id)?.name||id,visual=d=>{const c=classe(d.classe),l=c?skinList(c).map(v=>v[0]):[];return l.includes(d.visual)?d.visual:l[0]||d.classe};
 const pecaDe=id=>id&&(book.get(id)||book.get(String(id).split('~')[0]))||null,ehPet=id=>!!id&&typeof petsKit!=='undefined'&&Object.hasOwn(petsKit,id);
 async function arte(d){
  const v=visual(d),info=RAW[v],an=info?.anims?.idle,kit=ehPet(d.pet)?petsKit[d.pet]:null;
  const cor=kit?.anims.parado_m&&!RPCombate.fisico(RPCombate.papel(d.classe).elemento||'physical')?'_m':'',nomePet=kit&&(kit.voa?(kit.anims.voo_m&&cor?'voo_m':'voo'):'parado'+cor),pa=kit?.anims[nomePet];
  const fontes=['16px Jersey','16px Jacquard'].map(f=>document.fonts?.load(f,'Aa1').catch(()=>{}));
  const marca=window.RPArte?.tecla(d.classe,'space'),golpe=marca&&new Promise(ok=>{marca.addEventListener('pronto',()=>ok(marca),{once:true});setTimeout(()=>ok(null),2500)});
  const [moldura,medalhas,raridades,cena,folha,heroi,pet]=await Promise.all([CARTA_ARTE.moldura,CARTA_ARTE.medalhas,CARTA_ARTE.raridades,CARTA_ARTE.cenas[d.classe]||CARTA_ARTE.cenas.cent,base.src,an?.src,pa?.src].map(s=>s?pega(s):null).concat(fontes));
  return {d,moldura,medalhas,raridades,cena,folha,golpe:await golpe,...lugar(an&&heroi?{im:heroi,info,an,vira:info.mirror??drawnFacingLeft.has(v)}:null,pet?{im:pet,kit,an:pa}:null)}
 }
 // Onde ficam o herói e o pet: a silhueta de todos os quadros cabe entre as colunas de peças. Pet de chão espera ao lado; o que voa, acima do ombro.
 function lugar(h,q){
  const E=59,D=211,Z=2;let hw=0,alto=PE-90;
  if(h){const z=h.z=h.info.scale*Z,[l,t,w]=limites(h.im,h.info.w,h.an.h,h.an.n),a=(l-h.info.ax)*z,b=(l+w-h.info.ax)*z;h.e=h.vira?-b:a;hw=w*z;alto=PE+(t-h.info.foot)*z;h.x=Math.round((q?.kit.voa?Math.max(E,CX-hw/2-15):CX-hw/2)-h.e)}
  if(q){const z=q.z=q.kit.scale*Z,[l,t,w,k]=limites(q.im,q.an.w,q.an.h,q.an.n),pw=w*z,ph=k*z,poe=(x,y)=>{q.x=Math.round(x-l*z);q.y=Math.round(y-t*z)};
   if(q.kit.voa)poe(Math.max(E,Math.min(D-pw,CX+30-pw/2)),Math.max(54,alto-ph-1));
   else{const tudo=hw+pw-12,x0=Math.max(E,CX-tudo/2);if(h)h.x=Math.round(x0-h.e);poe(Math.min(D-pw,x0+hw-12),PE-6-ph)}
   q.meio=q.x+(l+w/2)*z}
  return {heroi:h,pet:q}
 }
 const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 // Texto da carta: letra do jogo, contorno escuro e o tamanho que couber em `larg`.
 function escreve(g,txt,x,y,{px=12,cor='#ffefd4',larg=999,cru=false,letra='Jersey',onde='center',contorno=2}={}){
  g.cru=cru;g.textAlign=onde;g.textBaseline='alphabetic';g.lineJoin='round';g.font=px+'px '+letra+',monospace';
  const w=g.measureText(txt).width;if(w>larg){px=Math.max(6,px*larg/w);g.font=px+'px '+letra+',monospace'}
  if(contorno){g.strokeStyle='#0a0710';g.lineWidth=contorno;g.strokeText(txt,x,y)}
  g.fillStyle=cor;g.fillText(txt,x,y);const fim=g.measureText(txt).width;g.cru=false;return fim
 }
 // O que não se mexe, na frente da cena: moldura, peças, textos. `g` já está em pixels de arte.
 function frente(g,A){
  const {d}=A;g.drawImage(A.moldura,0,0);
  for(const [k,x,y] of CASA){
   const i=pecaDe(d.equipamento?.[k]);if(!i)continue;const r=rankOf(i),q=sheet[i.baseId||i.id];
   g.drawImage(A.raridades,0,42*r,42,42,x,y,42,42);if(q&&A.folha)g.drawImage(A.folha,32*q[0],32*q[1],32,32,x+5,y+5,32,32);
   const jo=d.joias?.[k];for(let n=0;n<Math.min(3,jo?.s||0);n++){const cx=x+21-(jo.s-1)*4+n*8,cy=y+37;const gema=(R,cor)=>{g.fillStyle=cor;for(let j=-R;j<=R;j++)g.fillRect(cx-(R-Math.abs(j)),cy+j,2*(R-Math.abs(j))+1,1)};gema(3,'#0a0710');gema(2,jo.p?.[n]?RPJoias.ler(jo.p[n])?.t.cor||'#ffdb8a':'#39323f');if(jo.p?.[n]){g.fillStyle='#fff8';g.fillRect(cx-1,cy-1,1,1)}}
   if(i.tier)escreve(g,'+'+i.tier,x+38,y+13,{px:12,cor:'#ffe9a8',onde:'right',cru:true})
  }
  // Medalhões: nível e o golpe da classe.
  escreve(g,String(d.nivel),27.5,35,{px:20,cor:'#ffe2a1',larg:26,cru:true});escreve(g,'Nv.',27.5,20.5,{px:10,cor:'#e2caac',larg:20,contorno:0});
  if(A.golpe){g.save();g.beginPath();g.arc(241.5,26.5,14.2,0,7);g.clip();g.drawImage(A.golpe,224.5,9.5,34,34);g.restore()}
  escreve(g,d.nick,CX,27,{px:22,letra:'Jacquard',cor:'#ffe2a1',larg:126,cru:true});
  // Classe e guilda na mesma linha: a classe muda com a língua, a guilda não.
  g.font='10px Jersey,monospace';const c=nomeDe(d.classe),gd=d.guilda?' · '+d.guilda:'';g.textAlign='left';const a=g.measureText(c).width;g.cru=true;const b=g.measureText(gd).width;g.cru=false;const z=Math.min(1,126/(a+b)),x0=CX-(a+b)*z/2;
  escreve(g,c,x0,38,{px:10*z,cor:'#e2caac',onde:'left',contorno:0});if(gd)escreve(g,gd,x0+a*z,38,{px:10*z,cor:'#ffd98c',onde:'left',cru:true,contorno:0});
  // Poder, com a cor da faixa dele.
  const valor=fmt(escalaPoder(d.poder)),n=escalaPoder(d.poder),faixa=Math.min(10,Math.floor(n/10000));let cor=COR[faixa];
  g.font='22px Jersey,monospace';g.cru=true;const wv=g.measureText(window.RPIdioma?.T(valor)??valor).width;g.cru=false;g.font='11px Jersey,monospace';const wp=g.measureText('PODER').width,larg=wp+6+wv,e=CX-larg/2;
  if(faixa===10){cor=g.createLinearGradient(e+wp+6,0,e+larg,0);ARCO.forEach((v,j)=>cor.addColorStop(j/(ARCO.length-1),v))}
  escreve(g,'PODER',e,277,{px:11,cor:'#e2caac',onde:'left',contorno:0});escreve(g,valor,e+wp+6,279,{px:22,cor,onde:'left'});
  // Posições nos dois rankings; os três primeiros levam a medalha.
  for(const [x,k,t] of [[16,'nivel','em nível'],[137,'poder','em Poder']]){const v=d.pos?.[k];if(!v)continue;const txt='#'+v+' '+t,top=v<=3;
   g.font='15px Jersey,monospace';const w=Math.min(g.measureText(txt).width,top?84:108),tot=w+(top?27:0),x1=x+58.5-tot/2;if(top)g.drawImage(A.medalhas,24*(v-1),0,24,20,Math.round(x1),291,24,20);
   escreve(g,txt,x1+(top?27:0),306,{px:15,cor:top?'#ffe2a1':'#e2caac',onde:'left',larg:w+.1})}
  escreve(g,'Rupterya',CX-49,323,{px:15,letra:'Jacquard',cor:'#ffe2a1',cru:true});escreve(g,SITE,CX+30,322,{px:10,cor:'#e2caac',cru:true,contorno:0})
 }
 // O que se mexe: herói e pet respirando na frente da cena, no tamanho do jogo em dobro.
 function vivos(g,A,t){
  const Z=2,som=(x,y,rx,ry)=>{g.fillStyle='#07060c77';for(let j=-ry;j<=ry;j++){const l=Math.round(rx*Math.sqrt(1-(j/(ry+.5))**2));g.fillRect(x-l,y+j,2*l,1)}};
  const P=A.pet,h=A.heroi;
  if(P){const {im,kit,an,z}=P,f=Math.floor(t*(kit.voa?15:7))%an.n;if(!kit.voa)som(Math.round(P.meio),PE-5,20,3);g.drawImage(im,f*an.w,0,an.w,an.h,P.x,P.y+(kit.voa?Math.round(Math.sin(t*1.7)*2):0),an.w*z,an.h*z)}
  if(h){const {im,info,an,z}=h,f=Math.floor(t*6)%an.n;som(h.x,PE+1,24,4);g.save();g.translate(h.x,PE);if(h.vira)g.scale(-1,1);g.drawImage(im,f*info.w,0,info.w,an.h,-info.ax*z,-info.foot*z,info.w*z,an.h*z);g.restore()}
 }
 const prepara=(c,k)=>{const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.setTransform(k,0,0,k,0,0);return g};
 function fundo(g,A){g.fillStyle='#14111c';g.fillRect(8,44,W-16,228);if(A.cena)g.drawImage(A.cena,11,47,248,222);const s=g.createLinearGradient(0,47,0,268);s.addColorStop(0,'#0a071066');s.addColorStop(.25,'#0a071000');s.addColorStop(.75,'#0a071000');s.addColorStop(1,'#0a071099');g.fillStyle=s;g.fillRect(11,47,248,221)}
 // A carta inteira, parada, no tamanho pedido. É a imagem que se salva.
 function inteira(A,k=4,t=0){const c=tela(W*k,H*k),g=prepara(c,k);fundo(g,A);vivos(g,A,t);frente(g,A);return c}
 // Na tela: duas camadas prontas e, entre elas, só o herói e o pet a cada quadro.
 function viva(c,A){
  // O maior tamanho que cabe na tela. Se um número inteiro de pixels por pixel de arte fica perto dele, usa esse, que sai mais nítido; senão desenha maior e reduz.
  const beira=e=>{const s=getComputedStyle(e);return parseFloat(s.paddingLeft)+parseFloat(s.paddingRight)+parseFloat(s.borderLeftWidth)+parseFloat(s.borderRightWidth)},cabe=()=>{const q=window.devicePixelRatio||1,j=c.closest('dialog'),resto=j.offsetHeight-c.offsetHeight,lado=innerHeight<=480,z=Math.min((innerWidth*.96-beira(j)-beira(j.querySelector('.ca-corpo'))-(lado?182:0))/W,Math.max(lado?240:300,innerHeight*.94-(lado?104:resto)-2)/H,2.4),n=Math.floor(z*q);return n>=2&&n/q>z*.86?[n,n/q,true]:[Math.min(5,Math.ceil(z*q)+1),z,false]};
  let k=0,tras,topo;const monta=()=>{const [n,z,certo]=cabe();c.style.width=W*z+'px';c.style.height=H*z+'px';c.style.imageRendering=certo?'pixelated':'auto';if(n===k)return;k=n;c.width=W*k;c.height=H*k;tras=tela(c.width,c.height);fundo(prepara(tras,k),A);topo=tela(c.width,c.height);frente(prepara(topo,k),A);ultimo=-1};
  let ultimo=-1;const quieta=()=>document.documentElement.dataset.rpAnimar==='nao';monta();
  const anda=()=>{if(!c.isConnected)return;requestAnimationFrame(anda);if(document.hidden)return;const t=quieta()?0:performance.now()/1000,q=Math.floor(t*15);if(q===ultimo)return;ultimo=q;const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.drawImage(tras,0,0);vivos(prepara(c,k),A,t);g.setTransform(1,0,0,1,0,0);g.drawImage(topo,0,0)};
  anda();return ()=>{monta();ultimo=-1}
 }
 // ── Janela ──
 const guarda=new Map(),VALE=120e3;let janela,atual=0,refaz=null;
 async function dados(codigo){
  const v=guarda.get(codigo||'');if(v&&performance.now()-v.em<VALE&&codigo)return v.d;
  const d=(await RPWorld.api('rp_guilda','carta',codigo?{codigo}:{})).carta;if(guarda.size>60)guarda.clear();guarda.set(d.codigo,{d,em:performance.now()});return d
 }
 const ERRO={carta_sumiu:'Este herói saiu do ranking.',rapido_demais:'Muitos pedidos seguidos. Aguarde.',enter_online_first:'Entre no mundo primeiro.',invalid_operation:'A carta ainda não chegou a este servidor.'};
 const arquivo=d=>'rupterya-'+d.nick.normalize('NFD').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase()+'.png';
 const imagem=A=>new Promise((ok,erro)=>inteira(A).toBlob(b=>b?ok(new File([b],arquivo(A.d),{type:'image/png'})):erro(Error('imagem')),'image/png'));
 async function salva(A){const f=await imagem(A),a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20e3);return f}
 function abrir(codigo,depois){
  if(!window.RPWorld?.live()){notify('Entre no mundo primeiro.');return}
  if(!janela){janela=el('dialog','gd-win of-toca-fora');janela.id='rp-carta';janela.setAttribute('aria-label','Carta do herói');janela.addEventListener('keydown',e=>e.stopPropagation());janela.addEventListener('close',()=>{if(janela.open)return;atual++;refaz=null;janela.replaceChildren()});document.body.append(janela);addEventListener('resize',()=>refaz?.())}
  const vez=++atual,topo=el('header'),x=button('×',()=>janela.close());x.dataset.fechar='';x.setAttribute('aria-label','Fechar');topo.append(el('b','','Carta do herói'),x);
  const corpo=el('div','ca-corpo');corpo.append(el('p','ca-espera','Carregando…'));janela.replaceChildren(topo,corpo);if(!janela.open)janela.showModal();
  dados(codigo).then(async d=>{const A=await arte(d);if(vez!==atual||!janela.open)return;depois?.(d);mostra(corpo,A)}).catch(e=>{if(!ERRO[e?.message])console.error('Carta',e);if(vez===atual)corpo.replaceChildren(el('p','ca-espera',ERRO[e?.message]||'Não deu certo agora.'))})
 }
 function mostra(corpo,A){
  const {d}=A,palco=el('div','ca-palco'),folha=el('div','ca-folha'),c=el('canvas'),nota=el('p','ca-nota','Toque numa peça para ver o que é.'),pe=el('div','gd-acoes ca-acoes');
  c.setAttribute('role','img');c.setAttribute('aria-label',d.nick+' · '+nomeDe(d.classe)+' · Nível '+d.nivel+' · Poder '+fmt(escalaPoder(d.poder)));folha.append(c);palco.append(folha);
  for(const [k,x,y] of CASA){
   const i=pecaDe(d.equipamento?.[k]),b=button('',()=>{for(const o of folha.querySelectorAll('[aria-pressed=true]'))o.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');nota.replaceChildren(...diz())},'ca-casa'),jo=i&&RPJoias.resumo(d.joias?.[k]);
   const diz=()=>{if(!i)return [slotName(k,null)+' · vazio'];const n=el('b','',i.name);n.style.color=rarities[rankOf(i)]?.color||'';return [n,' · '+rarities[rankOf(i)]?.name+(i.level>1?' · Nível '+i.level:''),...(jo?[' · Jóias '+jo]:[])]};
   b.setAttribute('aria-pressed','false');b.setAttribute('aria-label',i?i.name+' · '+rarities[rankOf(i)]?.name:slotName(k,null)+' · vazio');b.title=b.getAttribute('aria-label');Object.assign(b.style,{left:x/W*100+'%',top:y/H*100+'%',width:42/W*100+'%',height:42/H*100+'%'});folha.append(b)
  }
  if(A.pet){const L=RPPets.LISTA[d.pet],b=button('',()=>{for(const o of folha.querySelectorAll('[aria-pressed=true]'))o.setAttribute('aria-pressed','false');nota.replaceChildren(el('b','',L.nome),' · '+L.passiva)},'ca-casa ca-pet');b.setAttribute('aria-label','Pet · '+L.nome);b.title=L.nome;Object.assign(b.style,{left:152/W*100+'%',top:A.pet.kit.voa?'17%':'56%',width:52/W*100+'%',height:58/H*100+'%'});folha.append(b)}
  // Só a própria carta se salva. No celular, Compartilhar abre a folha do aparelho, que também guarda nas fotos.
  if(d.eu){
   const ocupado=(b,f)=>async()=>{b.disabled=true;try{await f()}catch(e){if(e?.name!=='AbortError')notify('Não deu para fazer a imagem agora.')}finally{b.disabled=false}};
   const s=button('Salvar imagem',null,'gd-ok');s.onclick=ocupado(s,async()=>{const f=await salva(A);notify('Imagem salva: '+f.name)});pe.append(s);
   let pode=false;try{pode=!!navigator.canShare?.({files:[new File(['x'],'x.png',{type:'image/png'})]})}catch{}
   if(pode){const q=button('Compartilhar',null);q.onclick=ocupado(q,async()=>navigator.share({files:[await imagem(A)]}));pe.append(q)}
  }
  // Celular deitado: a carta sai pequena, então o que ela diz vai também em letra de leitura, ao lado.
  const ficha=el('div','ca-ficha'),nick=el('bdi','',d.nick),casa=el('p','',nomeDe(d.classe));nick.translate=false;if(d.guilda){const g=el('bdi','',d.guilda);g.translate=false;casa.append(' · ',g)}
  ficha.append(nick,casa,el('p','','Nível '+d.nivel),...(d.pos?[el('p','','#'+d.pos.nivel+' em nível'),el('p','','#'+d.pos.poder+' em Poder')]:[]));
  const lado=el('div','ca-lado');lado.append(ficha,nota,...(pe.childNodes.length?[pe]:[]));c.width=c.height=1;c.style.height='1px';corpo.replaceChildren(palco,lado);refaz=viva(c,A)
 }
 return {abrir,arte,inteira,dados,W,H}
})();
