import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { PERSONAGENS, FUNCOES, lerPerfis, gravarPerfis, validarNick, nomeRepetido } from './personagens.js';
import './lobby.css';

const escapar = valor => String(valor ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const detalhe = nome => PERSONAGENS.find(c => c.nome === nome) || PERSONAGENS[0];

export function criarLobby({getModelo, habilidades, descricoes, entrar, onFechar}) {
  const root = document.createElement('section');
  root.id = 'rpLobby';
  root.setAttribute('role','dialog');
  root.setAttribute('aria-modal','true');
  root.setAttribute('aria-label','Seleção de personagens de Rupterya');
  root.innerHTML = `
    <div class="rp-world"><canvas id="rpCanvas" aria-label="Três altares diante de uma floresta"></canvas><div class="rp-world-shade"></div></div>
    <header class="rp-bar"><div class="rp-brand"><span class="rp-mark">✦</span><span>RUPTERYA<small>REINO DOS HERÓIS</small></span></div><div class="rp-meta">AMBIENTE DE TESTES <span class="rp-status-dot"></span> <strong>3 VAGAS DE PERSONAGEM</strong></div></header>
    <div class="rp-intro"><div class="rp-kicker"><span></span> O INÍCIO DE UMA LENDA <span></span></div><h2>Escolha seu destino.</h2><p>Três altares. Três histórias. Um mundo para conquistar.</p></div>
    <div class="rp-slots" id="rpSlots" aria-label="Altares dos personagens"></div>
    <footer class="rp-foot"><span>✧ Escolha um altar para criar ou continuar uma aventura</span><span>Arte original · Modo de testes</span></footer>
    <aside class="rp-panel" id="rpPanel" hidden aria-label="Criar ou selecionar personagem">
      <button class="rp-close" id="rpVoltar" aria-label="Voltar aos altares">✕</button>
      <div class="rp-panel-head"><div class="rp-kicker">ALTAR <span id="rpNumero">01</span> <span class="rp-sep">/</span> <span id="rpEtapa">NOVO PERSONAGEM</span></div><h2 id="rpTitulo">Criar herói</h2><p id="rpResumo">Escolha a vocação que marcará sua jornada.</p></div>
      <div id="rpNovo"><div class="rp-field-title">VOCAÇÕES <span>5 ESTILOS</span></div><nav class="rp-filtros" id="rpFiltros" aria-label="Filtrar vocações"></nav>
        <div class="rp-field-title">ESCOLHA SEU HERÓI <span>7 OPÇÕES</span></div><div class="rp-classes" id="rpClasses"></div></div>
      <div class="rp-profile" id="rpProfile"><div class="rp-classlabel" id="rpFuncao">MAGO</div><h3 id="rpHeroiNome">Mago</h3><p id="rpDescricao"></p>
        <div class="rp-field-title">HABILIDADES <span>Q · W · E · R</span></div><div id="rpHabs" class="rp-habs"></div></div>
      <div class="rp-form"><label for="rpNick">NOME DO PERSONAGEM <span>(2 A 16 CARACTERES)</span></label><input id="rpNick" type="text" maxlength="16" spellcheck="false" autocomplete="off" placeholder="Como será conhecido?" /><p class="rp-erro" id="rpErro" role="status"></p>
        <button id="rpEntrar" class="rp-primary">CRIAR PERSONAGEM <span>→</span></button><p class="rp-note">Começa no nível 1, apenas com a arma comum. A troca de classes permanece livre em Testes.</p></div>
    </aside>`;
  document.body.append(root);
  const $ = sel => root.querySelector(sel);
  let perfis = lerPerfis(), escolhido = -1, heroi = 'Mago', filtro = 'Todas', aberto = false, esperando = false;
  let animacao = 0, previewToken = 0, ultimo = 0, alvoCamera = 0;
  const modelos = new Map(), mixers = new Map(), plataformas = [], cristais = [], raios = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let renderer = null, cena = null, camera = null;
  const canvas = $('#rpCanvas');
  const cores = ['#7fc8b3','#e7bd75','#b4a3df'], posicoes = [-4.2,0,4.2];

  function montarCenario() {
    try { renderer = new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); }
    catch (e) {root.classList.add('rp-sem3d'); console.warn('Lobby 3D não pôde iniciar:',e); return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    cena = new THREE.Scene(); cena.background = new THREE.Color('#162a27'); cena.fog = new THREE.FogExp2('#172d29',.029);
    camera = new THREE.PerspectiveCamera(35,1,.1,90); camera.position.set(0,7,18);camera.lookAt(0,1.4,0);
    cena.add(new THREE.HemisphereLight('#e4eedb','#20251e',2.1));
    const sol = new THREE.DirectionalLight('#ffe3ac',2.35);sol.position.set(-8,12,8);cena.add(sol);
    const contra = new THREE.DirectionalLight('#8ecfbd',1.5);contra.position.set(7,6,-5);cena.add(contra);
    const solo = new THREE.Mesh(new THREE.PlaneGeometry(110,110),new THREE.MeshStandardMaterial({color:'#2d3f33',roughness:1}));
    solo.rotation.x=-Math.PI/2;solo.position.y=-.075;cena.add(solo);
    const terra = new THREE.MeshStandardMaterial({color:'#303b31',roughness:1});
    const pedra = new THREE.MeshStandardMaterial({color:'#677973',roughness:.9,flatShading:true});
    const pedraLuz = new THREE.MeshStandardMaterial({color:'#a6b9a6',roughness:.86,flatShading:true});
    const tronco = new THREE.MeshStandardMaterial({color:'#5f5340',roughness:1,flatShading:true});
    const folhas = ['#315344','#3d6048','#476b4a','#527253','#28493d','#597348'].map(color=>new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true}));
    const cascalho = new THREE.MeshStandardMaterial({color:'#a19272',roughness:1,flatShading:true});
    const seed = {value:341};const rand = () => {seed.value = (1664525*seed.value+1013904223)>>>0;return seed.value/4294967296;};
    // Mata low-poly ao fundo e nas laterais; a faixa dos altares fica aberta e legível.
    for(let i=0;i<115;i++) {
      const x=rand()*64-32,z=rand()*38-26;
      if(Math.abs(x)<8.6 && z>-8 && z<10)continue;
      if(Math.hypot(x,z)>33)continue;
      const alt=2+rand()*3.8,copa=1.1+rand()*1.25;
      const g=new THREE.Group();g.position.set(x,0,z);
      const t=new THREE.Mesh(new THREE.CylinderGeometry(.20,.30,alt*.53,6),tronco);t.position.y=alt*.265;g.add(t);
      for(let j=0;j<3;j++){
        const m=new THREE.Mesh(new THREE.ConeGeometry(copa*(1-j*.16),alt*.73,7),folhas[(i+j)%folhas.length]);
        m.position.y=alt*(.55+j*.23);g.add(m);
      }
      cena.add(g);
      if(i%7===0){const rock=new THREE.Mesh(new THREE.IcosahedronGeometry(.4+rand()*.5,0),pedra);
        rock.position.set(x+1,.15,z+.7);rock.scale.set(1.5,.55,.8);cena.add(rock);}
    }
    for(let i=0;i<85;i++){
      const x=rand()*21-10.5,z=rand()*15-7.5;
      if(posicoes.some(px=>Math.abs(x-px)<1.8 && Math.abs(z)<1.7))continue;
      const r=.025+rand()*.09;
      const rock=new THREE.Mesh(new THREE.IcosahedronGeometry(r,0),i%3?terra:cascalho);
      rock.position.set(x,.01,z);rock.scale.set(1,.4,1);cena.add(rock);
    }
    const parede=new THREE.Mesh(new THREE.BoxGeometry(31,.32,1.1),pedra);parede.position.set(0,.07,-4.15);cena.add(parede);
    for(let i=0;i<3;i++){
      const x=posicoes[i],cor=cores[i];const grupo=new THREE.Group();grupo.position.set(x,0,0);
      const degrau=new THREE.Mesh(new THREE.CylinderGeometry(1.68,1.88,.27,10),pedra);degrau.position.y=.13;grupo.add(degrau);
      const corpo=new THREE.Mesh(new THREE.CylinderGeometry(1.43,1.57,.32,10),pedraLuz);corpo.position.y=.4;grupo.add(corpo);
      const tampo=new THREE.Mesh(new THREE.CylinderGeometry(1.37,1.42,.10,10),pedra);tampo.position.y=.61;grupo.add(tampo);
      const aro=new THREE.Mesh(new THREE.RingGeometry(1.12,1.26,42),new THREE.MeshBasicMaterial({color:cor,transparent:true,opacity:.62,side:THREE.DoubleSide}));
      aro.rotation.x=-Math.PI/2;aro.position.y=.666;grupo.add(aro);
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3,p=new THREE.Mesh(new THREE.BoxGeometry(.24,.52,.22),pedraLuz);
        p.position.set(Math.cos(a)*1.2,.84,Math.sin(a)*1.2);p.rotation.y=a;grupo.add(p);
        const brilho=new THREE.Mesh(new THREE.BoxGeometry(.15,.036,.07),new THREE.MeshBasicMaterial({color:cor}));
        brilho.position.set(Math.cos(a)*1.2,1.118,Math.sin(a)*1.2);brilho.rotation.y=a;grupo.add(brilho);
      }
      const baseCristal=new THREE.Group();baseCristal.position.y=1.52;grupo.add(baseCristal);
      baseCristal.add(new THREE.Mesh(new THREE.OctahedronGeometry(.33,0),new THREE.MeshStandardMaterial({color:cor,emissive:cor,emissiveIntensity:.45,roughness:.28,metalness:.1,transparent:true,opacity:.95})));
      cristais.push(baseCristal);
      const luz=new THREE.PointLight(cor,2.9,5.2,2);luz.position.y=1.18;grupo.add(luz);
      grupo.traverse(n=>n.userData.slot=i);plataformas.push(grupo);cena.add(grupo);
    }
    for(let i=0;i<44;i++){
      const p=new THREE.Mesh(new THREE.IcosahedronGeometry(.024+rand()*.04,0),new THREE.MeshBasicMaterial({color:i%3?'#ffe6a5':'#b5fff0',transparent:true,opacity:.5}));
      p.position.set(rand()*23-11,rand()*5+.8,rand()*13-7);cena.add(p);
    }
    ajustarTamanho();
  }
  function ajustarTamanho(){
    if(!renderer)return;
    const w=canvas.clientWidth||window.innerWidth,h=canvas.clientHeight||window.innerHeight;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  window.addEventListener('resize',ajustarTamanho);
  async function colocarModelo(slot,nome){
    if(!cena||!nome)return;
    const token=++previewToken;
    try{
      const asset=await getModelo(nome);
      if(!aberto||token!==previewToken||escolhido!==slot)return;
      const p=plataformas[slot],anterior=modelos.get(slot);
      if(anterior){p.remove(anterior.root);mixers.get(slot)?.stopAllAction();modelos.delete(slot);mixers.delete(slot);}
      montarModelo(slot,nome,asset);
    }catch(e){console.warn('Prévia de personagem indisponível:',e);}
  }
  function montarModelo(slot,nome,asset){
    if(modelos.get(slot)?.nome===nome)return;
    const model=SkeletonUtils.clone(asset.scene),bounds=new THREE.Box3().setFromObject(model),size=new THREE.Vector3();bounds.getSize(size);
    const scale=2.15/Math.max(.8,size.y);
    model.scale.setScalar(scale);
    model.position.set(-(bounds.min.x+bounds.max.x)/2*scale,.66-bounds.min.y*scale,-(bounds.min.z+bounds.max.z)/2*scale);
    model.rotation.y=0;model.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});
    plataformas[slot].add(model);modelos.set(slot,{root:model,nome});
    const anim=new THREE.AnimationMixer(model),idle=asset.clips.find(c=>c.name==='Idle');
    if(idle){anim.clipAction(idle).play();mixers.set(slot,anim);}cristais[slot].visible=false;
  }
  function atualizarAltars(){
    const cont=$('#rpSlots');
    cont.innerHTML=perfis.map((p,i)=>`<button type="button" class="rp-slot ${escolhido===i?'selecionado':''} ${p?'ocupado':''}" data-altar="${i}" aria-label="Altar ${i+1}: ${p?`${escapar(p.nome)}, ${escapar(p.heroi)}`:'Vazio, criar personagem'}">
      <span class="rp-slot-number">0${i+1} <span class="rp-line"></span> ${p?'PERSONAGEM':'ALTAR DISPONÍVEL'}</span>
      <span class="rp-slot-name">${p?escapar(p.nome):'Criar personagem'}</span>
      <span class="rp-slot-description">${p?`${escapar(p.heroi)} · ${escapar(p.funcao)}`:'Uma nova história espera por você'}</span>
      <span class="rp-slot-action">${p?'CONTINUAR AVENTURA':'ESCOLHER ESTE ALTAR'} <b>↗</b></span>
    </button>`).join('');
    cont.querySelectorAll('[data-altar]').forEach(btn=>btn.addEventListener('click',()=>selecionar(+btn.dataset.altar)));
  }
  function listaHerois(){
    $('#rpFiltros').innerHTML=FUNCOES.map(f=>`<button type="button" class="${f.nome===filtro?'on':''}" data-filtro="${escapar(f.nome)}">${escapar(f.nome)}</button>`).join('');
    $('#rpFiltros').querySelectorAll('[data-filtro]').forEach(b=>b.addEventListener('click',()=>{filtro=b.dataset.filtro;listaHerois();}));
    $('#rpClasses').innerHTML=PERSONAGENS.filter(c=>filtro==='Todas'||c.funcao===filtro).map(c=>`<button type="button" data-heroi="${escapar(c.nome)}" class="${heroi===c.nome?'on':''}" style="--cor:${c.cor}">
      <span class="rp-hero-symbol">${c.icone}</span><span><strong>${escapar(c.nome)}</strong><small>${escapar(c.funcao)}</small></span><span class="rp-check">${heroi===c.nome?'✓':'+'}</span></button>`).join('');
    $('#rpClasses').querySelectorAll('[data-heroi]').forEach(b=>b.addEventListener('click',()=>{
      heroi=b.dataset.heroi;renderDetalhe();listaHerois();colocarModelo(escolhido,heroi);
    }));
  }
  function renderDetalhe(){
    const c=detalhe(heroi);$('#rpFuncao').textContent=c.funcao.toUpperCase();$('#rpHeroiNome').textContent=heroi;
    $('#rpHeroiNome').style.color=c.cor;$('#rpDescricao').textContent=c.descricao;
    $('#rpHabs').innerHTML=(habilidades[heroi]||[]).map((p,i)=>`<article class="rp-hab"><span class="rp-key">${'QWER'[i]}</span><div><b>${escapar(p.nome)}</b><p>${escapar(descricoes[heroi]?.[i]||'')}</p></div><small>${p.cd||0}s</small></article>`).join('');
    $('#rpErro').textContent='';
  }
  function selecionar(slot){
    if(esperando||slot<0||slot>2)return;
    escolhido=slot;const p=perfis[slot];heroi=p?.heroi||'Mago';filtro='Todas';alvoCamera=posicoes[slot]*.32;
    $('#rpPanel').hidden=false;root.classList.add('rp-escolhendo');
    $('#rpNumero').textContent='0'+(slot+1);$('#rpEtapa').textContent=p?'PERSONAGEM EXISTENTE':'NOVO PERSONAGEM';
    $('#rpTitulo').textContent=p?'Sua jornada continua':'Quem será seu herói?';
    $('#rpResumo').textContent=p?'Retorne ao mundo de Rupterya com seu personagem.':'Escolha sua função, explore as habilidades e dê um nome à sua lenda.';
    $('#rpNovo').hidden=!!p;$('#rpNick').value=p?.nome||'';$('#rpNick').readOnly=!!p;
    $('#rpEntrar').innerHTML=p?'ENTRAR NO MUNDO <span>→</span>':'CRIAR PERSONAGEM <span>→</span>';
    $('#rpEntrar').disabled=false;$('#rpErro').textContent='';atualizarAltars();listaHerois();renderDetalhe();
    colocarModelo(slot,heroi);if(!p)$('#rpNick').focus({preventScroll:true});
  }
  function voltar(){
    if(esperando)return;escolhido=-1;alvoCamera=0;root.classList.remove('rp-escolhendo');
    $('#rpPanel').hidden=true;$('#rpErro').textContent='';atualizarAltars();
  }
  $('#rpVoltar').addEventListener('click',voltar);
  $('#rpEntrar').addEventListener('click',async()=>{
    if(esperando||escolhido<0)return;
    const slot=escolhido;let pessoa=perfis[slot],novo=!pessoa;
    if(novo){
      const valida=validarNick($('#rpNick').value);
      if(!valida.ok){$('#rpErro').textContent=valida.erro;$('#rpNick').focus();return;}
      if(nomeRepetido(perfis,valida.nome)){ $('#rpErro').textContent='Esse nome já pertence a outro altar.';return; }
      pessoa={nome:valida.nome,heroi,funcao:detalhe(heroi).funcao,criadoEm:Date.now()};
    }
    esperando=true;$('#rpEntrar').disabled=true;$('#rpEntrar').textContent='ABRINDO OS PORTAIS...';$('#rpErro').textContent='';
    try{
      await entrar(slot,pessoa,novo);
      if(novo){perfis[slot]=pessoa;gravarPerfis(perfis);}
      atualizarAltars();fechar();
    }catch(e){console.error('Não foi possível entrar:',e);$('#rpErro').textContent='Não foi possível abrir o personagem. Tente novamente.';
      $('#rpEntrar').disabled=false;$('#rpEntrar').innerHTML=novo?'CRIAR PERSONAGEM <span>→</span>':'ENTRAR NO MUNDO <span>→</span>';}
    finally{esperando=false;}
  });
  canvas.addEventListener('pointerup',e=>{
    if(!renderer||!aberto||esperando)return;
    const rect=canvas.getBoundingClientRect();mouse.x=(e.clientX-rect.left)/rect.width*2-1;mouse.y=-(e.clientY-rect.top)/rect.height*2+1;
    raios.setFromCamera(mouse,camera);const hits=raios.intersectObjects(plataformas,true);
    if(hits.length){const slot=hits[0].object.userData.slot;if(Number.isInteger(slot))selecionar(slot);}
  });
  canvas.addEventListener('pointermove',e=>{
    if(!renderer||!aberto)return;const rect=canvas.getBoundingClientRect();
    mouse.x=(e.clientX-rect.left)/rect.width*2-1;mouse.y=-(e.clientY-rect.top)/rect.height*2+1;
    raios.setFromCamera(mouse,camera);canvas.style.cursor=raios.intersectObjects(plataformas,true).length?'pointer':'default';
  });
  function frame(t){
    if(!aberto)return;animacao=requestAnimationFrame(frame);
    const dt=Math.min(.05,Math.max(0,(t-ultimo)/1000||0));ultimo=t;
    if(renderer){
      const foco=root.classList.contains('rp-escolhendo')?alvoCamera:0;
      camera.position.x+=(foco-camera.position.x)*Math.min(1,dt*3);camera.lookAt(camera.position.x*.45,1.35,0);
      for(let i=0;i<cristais.length;i++){cristais[i].rotation.y+=dt*.7;cristais[i].position.y=1.52+Math.sin(t*.0018+i)*.085;}
      for(const mixer of mixers.values())mixer.update(dt);renderer.render(cena,camera);
    }
  }
  function abrir(){
    if(aberto)return;perfis=lerPerfis();aberto=true;root.hidden=false;escolhido=-1;alvoCamera=0;
    $('#rpPanel').hidden=true;root.classList.remove('rp-escolhendo');atualizarAltars();
    for(let i=0;i<3;i++)if(perfis[i]){
      const nome=perfis[i].heroi;
      getModelo(nome).then(asset=>{
        if(!aberto||!cena||modelos.get(i)?.nome===nome)return;
        const anterior=modelos.get(i);if(anterior){plataformas[i].remove(anterior.root);mixers.get(i)?.stopAllAction();modelos.delete(i);mixers.delete(i);}
        montarModelo(i,nome,asset);
      }).catch(()=>{});
    }
    ajustarTamanho();ultimo=performance.now();cancelAnimationFrame(animacao);animacao=requestAnimationFrame(frame);
  }
  function fechar(){aberto=false;root.hidden=true;cancelAnimationFrame(animacao);onFechar?.();}
  document.addEventListener('keydown',e=>{
    if(!aberto)return;
    if(e.key==='Escape'&&escolhido>=0){e.preventDefault();e.stopImmediatePropagation();voltar();return;}
    if(e.key==='Escape'||e.key==='Enter'&&e.target.tagName==='INPUT'){
      if(e.key==='Escape')e.preventDefault();e.stopImmediatePropagation();if(e.key==='Enter'&&e.target.id==='rpNick')$('#rpEntrar').click();return;
    }
    if(!['Tab','Shift'].includes(e.key))e.stopImmediatePropagation();
  },true);
  montarCenario();root.hidden=true;
  return {abrir,fechar,visivel:()=>aberto,perfis:()=>perfis,selecionar};
}
