import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { PERSONAGENS, FUNCOES, lerPerfis, gravarPerfis, validarNick, nomeRepetido } from './personagens.js';
import './lobby.css';
import './lobby-brisa.css';
import { ALTARES, criarEfeitosDoLobby } from './lobby-vfx.js';

// The reference illustration itself is used for the scenery: pixel-faithful trees,
// shadows, altar shapes, composition, and lighting. The interactive pieces below
// remain real HTML buttons and a genuine live Three.js character preview.
const safe = input => String(input ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const classe = name => PERSONAGENS.find(c => c.nome === name) || PERSONAGENS[0];
const slots = [0,1,2];

export function criarLobby({getModelo, habilidades, descricoes, entrar, onFechar}) {
  const root = document.createElement('section');
  root.id = 'rpLobby'; root.className='rp-fiel rp-brisa';
  root.setAttribute('role','dialog'); root.setAttribute('aria-label','Rupterya: escolha de personagem'); root.setAttribute('aria-modal','true');
  root.innerHTML = `
    <div class="rp-arte" id="rpArte" aria-label="Floresta mágica com três altares de pedra vazios">
      <div class="rp-arte-imagem"></div>
      <div class="rp-copa rp-copa-esquerda" aria-hidden="true"></div>
      <div class="rp-copa rp-copa-direita" aria-hidden="true"></div>
      <canvas class="rp-brisa-vfx" id="rpBrisaVfx" width="1254" height="706" aria-hidden="true"></canvas>
      <div class="rp-palco-modelo" id="rpPalcoModelo" hidden aria-hidden="true">
        <div class="rp-sombra-modelo"></div>
        <canvas id="rpPersonagemCanvas" aria-label="Personagem 3D sobre o altar"></canvas>
      </div>
      <div class="rp-altar-interacoes" id="rpAltares" aria-label="Altares da floresta">
        ${slots.map(i=>`<button type="button" class="rp-altar-alvo" data-altar="${i}" aria-label="Selecionar altar ${i+1}"></button>`).join('')}
      </div>
    </div>
    <aside class="rp-panel" id="rpPanel" hidden aria-label="Criar ou selecionar personagem">
      <button class="rp-close" id="rpVoltar" aria-label="Voltar aos altares">✕</button>
      <div class="rp-panel-head"><div class="rp-kicker">ALTAR <span id="rpNumero">01</span> <span class="rp-sep">/</span> <span id="rpEtapa">NOVO PERSONAGEM</span></div><h2 id="rpTitulo">Criar herói</h2><p id="rpResumo">Escolha a vocação que marcará sua jornada.</p></div>
      <p class="rp-modelo-status" id="rpModeloStatus" role="status" hidden></p>
      <div id="rpNovo"><div class="rp-field-title">VOCAÇÕES <span>5 ESTILOS</span></div><nav class="rp-filtros" id="rpFiltros" aria-label="Filtrar vocações"></nav>
        <div class="rp-field-title">ESCOLHA SEU HERÓI <span>7 OPÇÕES</span></div><div class="rp-classes" id="rpClasses"></div></div>
      <div class="rp-profile" id="rpProfile"><div class="rp-classlabel" id="rpFuncao">MAGO</div><h3 id="rpHeroiNome">Mago</h3><p id="rpDescricao"></p>
        <div class="rp-field-title">HABILIDADES <span>Q · W · E · R</span></div><div id="rpHabs" class="rp-habs"></div></div>
      <div class="rp-form"><label for="rpNick">NOME DO PERSONAGEM <span>(2 A 16 CARACTERES)</span></label><input id="rpNick" type="text" maxlength="16" spellcheck="false" autocomplete="off" placeholder="Como será conhecido?" /><p class="rp-erro" id="rpErro" role="status"></p>
        <button id="rpEntrar" class="rp-primary">CRIAR PERSONAGEM <span>→</span></button><p class="rp-note">Começa no nível 1, apenas com a arma comum. A troca de classes permanece livre em Testes.</p></div>
    </aside>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);
  let perfis=lerPerfis(), escolhido=-1, heroi='Mago', filtro='Todas', aberto=false, esperando=false;
  let token=0, frameId=0, last=0, mixer=null, currentModel=null;
  let renderer=null, scene=null, camera=null;
  const modeloCanvas=$('#rpPersonagemCanvas'), palco=$('#rpPalcoModelo'), status=$('#rpModeloStatus');
  let renderW=0, renderH=0;
  const PALCO_ALTURA=.30, PALCO_TOPO=.25, PISO=.510, ALTURA_HEROI=.188;
  const alturaCamera=2.48*PALCO_ALTURA/ALTURA_HEROI;
  const efeitos=criarEfeitosDoLobby($('#rpBrisaVfx'));

  function criarPrevia() {
    try {
      renderer = new THREE.WebGLRenderer({canvas:modeloCanvas, alpha:true, antialias:true, powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(1.6,window.devicePixelRatio||1));
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.2;
      renderer.setClearColor(0x000000,0);
      scene=new THREE.Scene();
      camera=new THREE.OrthographicCamera(-2,2,alturaCamera/2,-alturaCamera/2,.1,30);
      const pitch=.20, floorFraction=(PISO-PALCO_TOPO)/PALCO_ALTURA;
      const up=new THREE.Vector3(0,Math.cos(pitch),-Math.sin(pitch));
      const target=up.multiplyScalar((floorFraction-.5)*alturaCamera);
      camera.position.copy(target).add(new THREE.Vector3(0,8*Math.sin(pitch),8*Math.cos(pitch)));
      camera.lookAt(target);
      scene.add(new THREE.HemisphereLight('#fff1d0','#516354',2.4));
      const key=new THREE.DirectionalLight('#ffe6bf',3);key.position.set(-2,6,4);scene.add(key);
      const rim=new THREE.DirectionalLight('#9cb6c7',2);rim.position.set(3,4,-3);scene.add(rim);
      ajustarPrevia();
    } catch(error) {
      root.classList.add('rp-sem-preview');console.warn('WebGL da prévia não disponível',error);renderer=null;
    }
  }
  function ajustarPrevia(){
    if(!renderer || palco.hidden)return;
    const rect=palco.getBoundingClientRect();
    const w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));
    if(w===renderW&&h===renderH)return;
    renderW=w;renderH=h;renderer.setSize(w,h,false);
    const half=alturaCamera/2;
    camera.left=-half*w/h;camera.right=half*w/h;camera.top=half;camera.bottom=-half;
    camera.updateProjectionMatrix();
  }
  function limparModelo(){
    if(currentModel){mixer?.stopAllAction();mixer?.uncacheRoot(currentModel);scene.remove(currentModel);}
    mixer=null;currentModel=null;palco.hidden=true;delete palco.dataset.heroi;delete palco.dataset.altar;
    status.hidden=true;status.textContent='';
    if(renderer)renderer.clear();
  }
  function mostrarStatus(texto){status.textContent=texto;status.hidden=!texto;}
  async function mostrarPrevia(nome){
    const seq=++token, slot=escolhido;
    limparModelo();
    if(slot<0||!aberto)return;
    if(!scene||!renderer){mostrarStatus('Prévia 3D indisponível neste navegador.');return;}
    mostrarStatus('Carregando personagem...');
    try{
      const asset=await getModelo(nome);
      if(seq!==token||!aberto||heroi!==nome||escolhido!==slot)return;
      if(!asset?.scene)throw Error('Modelo não encontrado: '+nome);
      const obj=SkeletonUtils.clone(asset.scene);
      obj.rotation.y=.10;obj.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(obj);
      const size=new THREE.Vector3();bounds.getSize(size);
      const scale=2.48/Math.max(.8,size.y);
      const center=new THREE.Vector3();bounds.getCenter(center);
      obj.scale.setScalar(scale);
      obj.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
      obj.traverse(x=>{if(x.isMesh){x.frustumCulled=false;}});
      scene.add(obj);currentModel=obj;
      if(asset.clips?.length){
        const idle=asset.clips.find(c=>/idle/i.test(c.name));
        if(idle){mixer=new THREE.AnimationMixer(obj);mixer.clipAction(idle).play();}
      }
      palco.style.left=(ALTARES[slot]*100)+'%';palco.dataset.altar=String(slot);palco.dataset.heroi=nome;
      palco.hidden=false;mostrarStatus('');ajustarPrevia();renderer.render(scene,camera);
    } catch(error){if(seq===token&&aberto&&escolhido===slot){limparModelo();mostrarStatus('Não foi possível exibir o personagem.');}console.warn('Falha ao carregar a prévia 3D de '+nome,error);}
  }
  function quadro(t){
    if(!aberto)return;
    frameId=requestAnimationFrame(quadro);
    const dt=Math.min(.05,Math.max(0,(t-last)/1000||0));last=t;
    efeitos.quadro(dt);
    if(renderer && currentModel && escolhido>=0 && !palco.hidden){
      ajustarPrevia();
      mixer?.update(dt);renderer.render(scene,camera);
    }
  }
  function renderAltares(){
    $('#rpAltares').querySelectorAll('[data-altar]').forEach(btn=>{
      const i=Number(btn.dataset.altar), p=perfis[i];
      btn.setAttribute('aria-label', `Altar ${i+1}: ${p?`${p.nome}, ${p.heroi}`:'Disponível para criar personagem'}`);
      btn.setAttribute('aria-pressed',String(escolhido===i));
    });
    efeitos.selecionar(escolhido);
  }
  for(const b of $('#rpAltares').querySelectorAll('[data-altar]')){
    const i=Number(b.dataset.altar);
    b.addEventListener('click',()=>selecionar(i));
  }
  function listaHerois(){
    $('#rpFiltros').innerHTML=FUNCOES.map(f=>`<button type="button" class="${f.nome===filtro?'on':''}" data-filtro="${safe(f.nome)}">${safe(f.nome)}</button>`).join('');
    $('#rpFiltros').querySelectorAll('[data-filtro]').forEach(b=>b.addEventListener('click',()=>{filtro=b.dataset.filtro;listaHerois();}));
    $('#rpClasses').innerHTML=PERSONAGENS.filter(c=>filtro==='Todas'||c.funcao===filtro).map(c=>`<button type="button" data-heroi="${safe(c.nome)}" class="${heroi===c.nome?'on':''}" style="--cor:${c.cor}">
      <span class="rp-hero-symbol">${c.icone}</span><span><strong>${safe(c.nome)}</strong><small>${safe(c.funcao)}</small></span><span class="rp-check">${heroi===c.nome?'✓':'+'}</span></button>`).join('');
    $('#rpClasses').querySelectorAll('[data-heroi]').forEach(b=>b.addEventListener('click',()=>{heroi=b.dataset.heroi;mostrarDetalhe();listaHerois();mostrarPrevia(heroi);}));
  }
  function mostrarDetalhe(){
    const c=classe(heroi);
    $('#rpFuncao').textContent=c.funcao.toUpperCase();$('#rpHeroiNome').textContent=heroi;
    $('#rpHeroiNome').style.color=c.cor;$('#rpDescricao').textContent=c.descricao;
    $('#rpHabs').innerHTML=(habilidades[heroi]||[]).map((p,i)=>`<article class="rp-hab"><span class="rp-key">${'QWER'[i]}</span><div><b>${safe(p.nome)}</b><p>${safe(descricoes[heroi]?.[i]||'')}</p></div><small>${p.cd||0}s</small></article>`).join('');
    $('#rpErro').textContent='';
  }
  function selecionar(slot){
    if(!aberto||esperando||slot<0||slot>2)return;
    escolhido=slot;const p=perfis[slot];heroi=p?.heroi||'Mago';filtro='Todas';
    $('#rpPanel').hidden=false;root.classList.add('rp-escolhendo');
    $('#rpNumero').textContent='0'+(slot+1);$('#rpEtapa').textContent=p?'PERSONAGEM EXISTENTE':'NOVO PERSONAGEM';
    $('#rpTitulo').textContent=p?'Sua jornada continua':'Quem será seu herói?';
    $('#rpResumo').textContent=p?'Retorne ao mundo de Rupterya com seu personagem.':'Escolha sua função, veja as habilidades e dê um nome à sua lenda.';
    $('#rpNovo').hidden=!!p;$('#rpNick').value=p?.nome||'';$('#rpNick').readOnly=!!p;
    $('#rpEntrar').innerHTML=p?'ENTRAR NO MUNDO <span>→</span>':'CRIAR PERSONAGEM <span>→</span>';
    $('#rpEntrar').disabled=false;$('#rpErro').textContent='';
    renderAltares();listaHerois();mostrarDetalhe();
    mostrarPrevia(heroi);
    if(!p&&window.matchMedia('(pointer:fine)').matches)$('#rpNick').focus({preventScroll:true});
  }
  function voltar(){
    if(esperando)return;escolhido=-1;token++;limparModelo();root.classList.remove('rp-escolhendo');
    $('#rpPanel').hidden=true;$('#rpErro').textContent='';renderAltares();
  }
  $('#rpVoltar').addEventListener('click',voltar);
  $('#rpEntrar').addEventListener('click',async()=>{
    if(esperando||escolhido<0)return;
    const slot=escolhido;let p=perfis[slot],novo=!p;
    if(novo){
      const valido=validarNick($('#rpNick').value);
      if(!valido.ok){$('#rpErro').textContent=valido.erro;$('#rpNick').focus();return;}
      if(nomeRepetido(perfis,valido.nome)){$('#rpErro').textContent='Esse nome já pertence a outro altar.';return;}
      p={nome:valido.nome,heroi,funcao:classe(heroi).funcao,criadoEm:Date.now()};
    }
    esperando=true;$('#rpEntrar').disabled=true;$('#rpEntrar').textContent='ABRINDO OS PORTAIS...';
    try{
      await entrar(slot,p,novo);
      if(novo){perfis[slot]=p;gravarPerfis(perfis);}
      renderAltares();fechar();
    }catch(error){console.error('Falha ao entrar com o personagem',error);$('#rpErro').textContent='Não foi possível abrir o personagem. Tente novamente.';
      $('#rpEntrar').disabled=false;$('#rpEntrar').innerHTML=novo?'CRIAR PERSONAGEM <span>→</span>':'ENTRAR NO MUNDO <span>→</span>';
    }finally{esperando=false;}
  });
  function abrir(){
    if(aberto)return;
    perfis=lerPerfis();aberto=true;root.hidden=false;escolhido=-1;token++;limparModelo();
    $('#rpPanel').hidden=true;root.classList.remove('rp-escolhendo');renderAltares();
    last=performance.now();cancelAnimationFrame(frameId);frameId=requestAnimationFrame(quadro);
  }
  function fechar(){aberto=false;token++;limparModelo();root.hidden=true;cancelAnimationFrame(frameId);efeitos.limpar();onFechar?.();}
  document.addEventListener('keydown',e=>{
    if(!aberto)return;
    if(e.key==='Escape' && escolhido>=0){e.preventDefault();e.stopImmediatePropagation();voltar();return;}
    if(e.key==='Escape'||e.key==='Enter'&&e.target.tagName==='INPUT'){
      if(e.key==='Escape')e.preventDefault();e.stopImmediatePropagation();if(e.key==='Enter'&&e.target.id==='rpNick')$('#rpEntrar').click();return;
    }
    if(!['Tab','Shift'].includes(e.key))e.stopImmediatePropagation();
  },true);
  window.addEventListener('resize',ajustarPrevia);
  criarPrevia();root.hidden=true;
  return {abrir,fechar,visivel:()=>aberto,perfis:()=>perfis,selecionar};
}
