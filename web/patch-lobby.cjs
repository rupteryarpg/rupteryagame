const fs = require('node:fs');
const path = 'src/main.js';
let src = fs.readFileSync(path, 'utf8');
function mudar(nome, busca, substituicao) {
  let encontrados=0;
  src=src.replace(busca, ()=>{encontrados++;return substituicao;});
  if(encontrados!==1)throw Error(`Patch Lobby '${nome}': esperados 1, encontrados ${encontrados}`);
  console.log('[Rupterya Lobby] '+nome+' OK');
}
mudar('importar lobby original', /import '\.\/estilo\.css';/,
  "import './estilo.css';\nimport {criarLobby} from './lobby/lobby.js';\nimport {ARMAS_INICIAIS,chaveSave,novoSaveLimpo,lerPerfis,gravarPerfis,validarNick,nomeRepetido} from './lobby/personagens.js';");
mudar('adicionar arma comum a cada classe', /const CUSTO = \{/,
  `// Somente as armas iniciais: qualidade comum, sem bônus e fora das tabelas de saque.\nfor(const [classe,id] of Object.entries(ARMAS_INICIAIS)) {\n  ITENS['inicial_'+classe] = {...ITENS[id], nome:'Arma comum · '+classe, rar:'comum', st:{}, txt:'Arma básica recebida ao criar o personagem. Sem atributos extras.'};\n}\nconst CUSTO = {`);
mudar('selecionar save por altar', /const SAVE_K = 'cemiterio-esqueletos-v1';/,
  "let PERFIL_ATUAL = null;\nlet SAVE_K = 'cemiterio-esqueletos-v1';");
mudar('nick no HUD de jogador', /\$\('#nome'\)\.textContent = n;/,
  "$('#nome').textContent = PERFIL_ATUAL === null ? n : EU.nome;");
mudar('classe visível sob o nick no HUD', /\$\('#sub'\)\.textContent = SUB\[n\];/,
  "$('#sub').textContent = PERFIL_ATUAL === null ? SUB[n] : n + ' · ' + SUB[n];");
mudar('etiqueta de nome local', /const ONLINE = \{/,
  `const NOME_LOCAL = document.createElement('div');\nNOME_LOCAL.id = 'nomeLocal'; NOME_LOCAL.innerHTML = '<b></b><small></small>';\ndocument.body.appendChild(NOME_LOCAL);\nconst ONLINE = {`);
mudar('projetar nick acima do herói sem deslocamento', /  composer\.render\(dt\);/,
  `  composer.render(dt);\n  if(PERFIL_ATUAL !== null) {\n    tmp.copy(H.pos);tmp.y += 2.47;tmp.project(camera);\n    const vis = H.vivo && tmp.z < 1 && Math.abs(tmp.x) < 1 && Math.abs(tmp.y) < .96;\n    NOME_LOCAL.style.display = vis ? 'block' : 'none';\n    if(vis){\n      NOME_LOCAL.style.left = ((tmp.x+1)*.5*canvas.clientWidth)+'px';\n      NOME_LOCAL.style.top = ((1-tmp.y)*.5*canvas.clientHeight)+'px';\n      if(NOME_LOCAL.firstChild.textContent!==EU.nome)NOME_LOCAL.firstChild.textContent=EU.nome;\n      const subtitulo = 'Nv '+SAVE.nivel[heroi.nome].lv+' · '+heroi.nome;\n      if(NOME_LOCAL.lastChild.textContent!==subtitulo)NOME_LOCAL.lastChild.textContent=subtitulo;\n    }\n  } else NOME_LOCAL.style.display = 'none';`);
const entrada = `
// ---------------------------------------------------------------- lobby de tres altares e saves de personagem
let lobbyPersonagens = null;
async function iniciarPersonagemDoAltar(slot, perfil, novo) {
  if (slot < 0 || slot > 2) throw new Error('Altar inválido');
  if (ONLINE.sala) await sairDaSala(false);
  // O mundo anterior pertence ao personagem anterior. Não entregue seu saque ao proximo.
  if (PERFIL_ATUAL !== null) {
    recolherSaque();
    gravar();
  }
  for (let i = drops.length - 1; i >= 0; i--) tirarDrop(i);
  if (montado) montar(false);
  if (AUTO.on) alternarAuto(false);
  limparOrdem(); cancelarBasico();
  const chave = chaveSave(slot);
  let salvo = null;
  if (!novo) {
    try {
      const raw = JSON.parse(localStorage.getItem(chave) || 'null');
      if (raw?.v === 1 && Array.isArray(raw.mochila) && raw.equip && raw.nivel) salvo = raw;
    }catch(e){console.warn('Save corrompido no altar', slot+1,e);}
  }
  SAVE = salvo || novoSaveLimpo(saveNovo, HEROIS);
  if (!salvo) SAVE.heroi = perfil.heroi;
  if (!HEROIS.includes(SAVE.heroi)) SAVE.heroi = perfil.heroi;
  SAVE.durabilidade ||= {};
  SAVE_K = chave;
  PERFIL_ATUAL = slot;
  ajustarRegras();
  EU.nome = perfil.nome;
  try {localStorage.setItem('rupterya-nome',EU.nome);}catch(e){}
  $('#meuNome').value = EU.nome;
  const destino = MAPAS[SAVE.mapa] ? SAVE.mapa : 'cidade';
  if (MAPA_ID !== destino) await abrirMapa(destino);
  if (!tpl[SAVE.heroi]) await carregar([SAVE.heroi]);
  H.vivo = true;
  await trocar(SAVE.heroi);
  if (heroi) {
    heroi.anim.soltar();heroi.anim.setLoco('Idle');heroi.anim.cortar();
    hudHeroi();recalcular();
  }
  H.vida=H.vidaMax;H.mana=H.manaMax;H.iframes=0;
  $('#morto').style.display='none';
  atualizarPet(0);
  chegar(null);
  marcarInv();gravar();
  avisarLobby();renderGrupo();
}
function abrirLobbyDePersonagens() {
  if (!lobbyPersonagens || lobbyPersonagens.visivel() || VIAGEM.ativa) return;
  if (PERFIL_ATUAL !== null) gravar();
  if (AUTO.on) alternarAuto(false);
  congelado = true;
  lobbyPersonagens.abrir();
}
function sincronizarNomeDoPerfil() {
  if (PERFIL_ATUAL === null) return;
  const todos=lerPerfis(), anterior=todos[PERFIL_ATUAL];
  if (!anterior) return;
  const valor=validarNick(EU.nome);
  if (!valor.ok || nomeRepetido(todos,valor.nome,PERFIL_ATUAL)) {
    EU.nome=anterior.nome;$('#meuNome').value=EU.nome;
    mensagem('Nome inválido ou já usado em outro altar',2);
    return;
  }
  anterior.nome=valor.nome;EU.nome=valor.nome;
  gravarPerfis(todos);
  try {localStorage.setItem('rupterya-nome',EU.nome);}catch(e){}
  hudHeroi();avisarLobby();
}
`;
mudar('ligar três altares ao início do jogo', /\(async \(\) => \{\n  const inicial = MAPAS\[SAVE\.mapa\]/,
  entrada + "\n(async () => {\n  const inicial = MAPAS[SAVE.mapa]");
mudar('abrir lobby e manter o jogo congelado atrás', /  ultimoPasso = performance\.now\(\); laco\(\); seguirEmSegundoPlano\(\);/,
  `  ultimoPasso = performance.now(); laco(); seguirEmSegundoPlano();
  congelado = true;
  lobbyPersonagens = criarLobby({
    getModelo: async n => {await carregar([n]);return tpl[n];},
    habilidades:HAB, descricoes:DESC, entrar:iniciarPersonagemDoAltar,
    onFechar:()=>{congelado=false;ultimoPasso=performance.now();canvas.focus();}
  });
  const btLobby=document.createElement('button');
  btLobby.id='abrirLobbyBtn';btLobby.textContent='Personagens';btLobby.title='Voltar ao lobby dos 3 altares';
  $('#modos').appendChild(btLobby);btLobby.addEventListener('click',abrirLobbyDePersonagens);
  $('#meuNome').addEventListener('change',sincronizarNomeDoPerfil);
  lobbyPersonagens.abrir();`);
mudar('expor controle de lobby para testes', /    renderer, scene, camera, lento:/,
  "    lobby:()=>lobbyPersonagens, abrirLobby:abrirLobbyDePersonagens, perfilAtual:()=>PERFIL_ATUAL,\n    renderer, scene, camera, lento:");
fs.writeFileSync(path,src);
console.log('[Rupterya Lobby] Todas as 10 integrações prontas.');
