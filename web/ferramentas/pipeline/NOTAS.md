# Cemitério de terror: referências do SyntyDex e plano

Pedido: tiles de cemitério bem horror (ref. dex.syntystore.com), esqueletos saindo da cova, Mago e Cowboy com
4 habilidades (a 4ª suprema). Escolhas do usuário: kit estilo Synty (GLB/FBX/Blender) + página de teste jogável;
habilidades só para Mago e Cowboy.

## O que o SyntyDex mostra (packs: Horror Mansion, Horror Asylum, Pirate, Fantasy Kingdom, Samurai, Simple Fantasy)
- Lápides grossas e chanfradas: topo arredondado em poucos segmentos, base em degrau, musgo amarelo-oliva no pé;
  cruz celta com anel, cruz simples, obelisco/pilar, laje com sulcos gravados, cantos lascados, rachadas e tortas.
  Pedra cinza clara e arenito bege. Montes de terra marrom-rosado com borda de grama.
- Criptas: mausoléu de duas águas com frontão, colunas na frente, base em degraus; versão gótica com telhado de
  ardósia azul-acinzentada e pináculos; porta de grade de ferro, às vezes tapada com tábuas.
- Caixões hexagonais de madeira (bege e marrom-escuro), com cruz/friso dourado, quebrado aberto, cintado de ferro;
  sarcófago de pedra.
- Árvores mortas: tronco retorcido com raízes à mostra, galhos finos que se dividem, cinza pálido ou marrom-cinza.
- Esqueletos: osso marfim (#e6dcc0) com manchas mais escuras, crânio grande e facetado, órbitas fundas escuras,
  costelas/coluna/bacia separadas, membros finos; tanga rasgada marrom, peças de armadura enferrujada.
- Crânios: facetados, pilhas de crânios, crânio em estaca.
- Cerca de cemitério: pilares de pedra com capitel + mureta + grade de ferro com pontas de lança e volutas;
  versões quebradas/tortas.
- Lanternas: lanterna sextavada de ferro com tampa cônica e vidro aceso, gancho de ferro curvo, esqueleto com lanterna.
- Teias brancas em linhas; anjo chorando de pedra.

## Regras do kit
- Unidade 1 m. Tiles de chão 2 x 2 m, topo em z = 0. Cercas e muros em módulos de 2 m ao longo de X.
- Frente das peças para -Y no Blender (vira +Z no three.js, igual aos personagens).
- Uma paleta (rampa com 4 tons por cor, como os personagens) + materiais de brilho (verde fantasma, vela, lanterna).
- Nomes no padrão Synty: SM_Env_*, SM_Prop_*, SM_Bld_*.
- Covas animadas são tiles inteiros (com o buraco), com esqueleto de ossos rígidos e clipe "Open".

## Colisão no jogo (regra fixa)
Só árvores, tocos, cripta, estátua do anjo, pedras e gaiola têm colisor. Covas, lápides, cruzes, lajes, caixões, velas,
crânios e lanternas são cenário (passa-se por cima); as covas só abrem e soltam esqueletos. A cerca é o limite do mapa.
Ver `RAIO` e a caixa da cripta em `mapa_cemiterio.py`.

## Regras para os mapas novos (pedido do jogador)

- **Sem neblina:** não colocar neblina de distância nem névoa rasteira em mapa nenhum.
- **Câmera:** o jogo olha sempre de cima e de longe (60 graus, 17 a 30 m); construções altas perto do sul do mapa
  tapam menos assim, mas vale evitar árvores grandes no meio do caminho do herói.
- **Luzes:** casas e construções não têm luz própria (`lights` no meta) nem janela acesa: janela é vidro comum (`glass`);
  só postes, fogo, velas e portais brilham.
- **Colisão:** só o que é grande bloqueia (casas, árvores, pedras, tendas, fogueiras); objetos pequenos são cenário.

## Tilesets de horror (catacumbakit.py, envkit.py e decorar_andares.py)

- **Masmorra não é castelo:** nada de tijolo certinho, cornija ou tampa lisa. Pedra bruta com bloco faltando, topo em
  rocha escura e irregular, lajes tortas. As cores de pedra são frias e médias (`stone`, `rock`, `floor`): mais
  escuro que isso some na luz do jogo.
- **Sangue e manchas:** polígonos rentes ao chão ou à parede, cada camada 3 mm acima da outra (`mancha(..., camada)`,
  `escorrido`); dois no mesmo plano piscam. Piso com sangue ou brasa é peça rara à parte (`Floor_Blood`, `Floor_Glow`),
  nunca uma variação comum, senão repete pelo mapa todo.
- **Chão de capim e terra:** cores `gramado` e `terra_chao` (materiais `M_Grama` e `M_Terra`, força 0 no `KGLOW`).
  O desenho é a textura do jogo, pela posição no mundo, então o chão tem de ser plano (`zn=0`) e sem saia (`skirt=0`):
  relevo marca os triângulos e a saia aparece como risco escuro na emenda. O tile é um quadrado só (`chao_liso`);
  manchas de terra e poças vão por cima com `leque_chao`. Não pintar triângulo de capim com cor da paleta.
- **Peças novas nos mapas:** entram pelo `decorar_andares.py` (marca `"h":1` no item; guarda em `decor` o que
  acrescentou e o que tirou, para desfazer na rodada seguinte). Peça de cena fica encostada na parede, com colisão.
- **Exportar só os kits mexidos:** `exportar_web.py kits <Kit...>` mantém o resto do `meta.json` e do `paletas.json`.

## Heróis Guerreiro, Arqueira e Druida (como foram feitos)

- Scripts: `char_guerreiro.py`, `char_arqueira.py`, `char_druida.py`; corpo feminino (Arqueira e Druida) em
  `feminino.py`; itens novos em `itens_herois.py` (entram no `PIECES` de `itenskit.py`).
- Poses por restrição (mão no cabo, escudo de frente, corda puxada até o queixo): `herois_pose.Poser` resolve e guarda
  o resultado em `cache/<herói>_poses.json` (chave = hash dos alvos). Mudou um alvo, só aquela pose é resolvida de novo.
- O ombro do rig tem só dois graus de liberdade: segurar o escudo pelo antebraço não fecha; por isso o escudo do
  Guerreiro tem alça no meio, presa na mão esquerda.
- Arma, escudo, arco, corda e cajado são ossos extras (filhos da mão); na morte eles caem (`drop_item`).
  A corda do arco é um osso filho do arco, puxado pela mão direita no Aim/Shoot.
- A Arqueira usa camadas no jogo, igual ao Cowboy: `Aim` e `Shoot` tocam só da cintura para cima e as pernas seguem
  andando.
- Os tempos de cada golpe (acerto, soltar a flecha, brotar as raízes) vão para `EVENTS` e chegam ao jogo em `meta.json`.

## Itens de classe (itens_classes.py)

- Arma, cabeça, peito, mão secundária, pernas e pés são de uma classe; anel, colar, capa, pet e montaria são de todos.
  Cada herói tem duas peças em cada espaço de classe; as 36 que faltavam estão em `itens_classes.py` (entram no
  `PIECES` de `itenskit.py`, depois de `itens_herois.py`).
- Para o jogo web, o export separa dois GLB: **ItensKit** (só pets e montarias, baixa ao abrir) e **SaqueKit** (tudo
  que cai no chão: equipamento, poções e materiais; baixa com o primeiro mapa de caça). Ícones de aba e moedas só
  viram ícone. As listas ficam em `SEMPRE` e `SO_ICONE`, em `itenskit.py`.
- Peças novas: até ~600 triângulos cada (toros com `sides=4` nas tiras finas); o atlas de ícones usa células de
  144 px, em WebP qualidade 80.
- Calças e roupas viram de frente para a câmera no ícone (`r='X', u='Z'`); argolas e guirlandas inclinam para mostrar o
  furo (`rot=(52, 0, -25)`).

## Ninja (char_ninja.py e itens_ninja.py)

- Corpo masculino das mesmas medidas do Monge. O capuz é uma casca em volta da cabeça (`hair_shell`) com grossura
  negativa só na faixa dos olhos (`capuz_t`): a pele e os olhos aparecem nesse buraco; não há nariz nem orelhas.
- Pegada das adagas: no repouso o polegar fica para -Y. O tantō (mão direita) tem a lâmina para -Y (pegada normal) e
  o kunai (mão esquerda) para +Y (pegada invertida, do lado do mindinho). As restrições do `Poser` usam esses eixos
  (`adR` e `adL`). A lâmina sai quase de lado do antebraço (o pulso do rig só desvia 40 graus): por isso o tantō da
  guarda aponta para fora e para baixo, e não para a frente.
- A lâmina é um material à parte, `M_LaminaNinja`, sem brilho no Blender (`GLOW` aceita uma terceira posição com a
  força da emissão). O jogo troca esse material por um verde que brilha quando o veneno está ativo, só naquele ninja.
- Vanish, Ambush e Emerge descem o corpo abaixo do chão com `lift` nos quadros-chave (o chão do mapa esconde o que está
  embaixo). O jogo esconde o herói no fim do Vanish, porque depois do clipe ele voltaria a ficar em pé.
- As sombras da suprema e os rastros da corrida são cópias do mesmo GLB do Ninja (`SkeletonUtils.clone`), com um
  material roxo próprio e o próprio mixer; ficam numa reserva (`SOMBRAS`) e são reaproveitadas.

## Catacumbas (catacumbakit.py, mapa_catacumba.py e char_mortos.py)

- Kit no estilo Synty dos outros: blocos de pedra grossos e chanfrados, rejunte fino, nichos (lóculos) com ossos e
  crânios, ossário de crânios, tochas e velas de ferro, grades, correntes, sarcófagos, colunas, altar e um círculo de
  runas (sem pentagrama). Os pisos alternam seis padrões de laje (`PADROES`) para não parecer quadriculado.
- Paredes com 2,2 m de altura (baixas, para a câmera de cima enxergar as salas) e 0,42 m de espessura: a face fica em
  y = 0 e o corpo vai para +Y. Cada célula de rocha vizinha de chão ganha uma tampa plana (`Top`, 12 triângulos) e
  as quinas convexas ganham `Quoin`. A tampa fica 1,2 cm abaixo do topo da parede para não brigar no z-buffer.
- O mapa é uma grade de 40 x 36 células de 2 m (`grade.s`: 0 chão, 1 rocha, 2 vão bloqueado na escada). O jogo usa a
  grade para colisão, linha de visão (DDA), caminhos (campo de distância de Dijkstra, 8 vizinhos, sem cortar quina) e
  para parar tiros, saltos e avanços na parede. O script confere por BFS que todo chão está ligado.
- Pontos de surgimento (`tocas`): cada um tem o tipo e a faixa de nível do monstro. O túmulo aberto (`Floor_Grave`) é
  dos zumbis, o buraco (`Floor_Hole`) dos carniçais; os necromantes surgem no Salão do Ritual (45 a 50) e na
  Biblioteca (40 a 45).
- Mortos: Zumbi e Carniçal usam o corpo humano com proporções próprias (`S_Z`, `S_C`); o Necromante usa o corpo do
  Mago (`wizard.S`) com manto fechado, gola e coroa de ferro com pontas, capa verde com bordas que brilham e o cajado
  de crânio. O cajado é um osso extra (`Staff`) com o soquete `StaffTip`, de onde sai o raio; na morte ele cai.
- Clipes: `Rise` sobe o corpo de baixo do chão com `lift` (o chão esconde o resto); o Carniçal tem `Run` e dois
  acertos no `Attack` (`hits_s`); o Necromante tem `Attack` (raio, `release_s`) e `Cast` (círculo, `cast_s`).
- Retratos: o enquadramento de cada um fica em `QUADRO`, em `itensbuild.py`.

## Ataques básicos (clipes Basic, Basic1 e Basic2)

- Cada herói tem o próprio clipe de ataque básico, separado das habilidades: Mago e Druida `Basic` (`wanims.keyed`; a
  Druida arremessa o espinho com a mão esquerda, o cajado fica na direita), Arqueira `Basic` (`pose_corda`: da flecha
  encaixada puxa, solta e busca a próxima na aljava), Cowboy `Basic` (ergue o revólver da cintura e atira) e Guerreiro,
  Monge e Ninja `Basic1` e `Basic2`, que o jogo alterna (poses novas resolvidas pelo `Poser`/`arms`, guardadas no cache).
- O instante do golpe vai em `EVENTS` (`hit_s` nos corpo a corpo, `release_s` nos de longe). O jogo acelera ou
  desacelera o clipe para esse instante cair no fim do preparo (windup) do ataque, que depende da velocidade de ataque.
- No jogo, `Basic` está na lista `CIMA`: no Cowboy e na Arqueira ele toca só da cintura para cima e as pernas andam.

## Bolsa de saque e conjuntos (itenskit.py e itens_conjuntos.py)

- O jogo só carrega dois modelos de saque: `SM_Prop_Bag_Loot_01` (bolsa de couro fechada, amarrada com cordão de ouro,
  uma moeda presa e moedas no pé) e `SM_Prop_Bag_Loot_Open_01` (a mesma bolsa aberta, vazia, com o cordão solto). Elas
  ficam em `SAQUE`, e o `SaqueKit_web.json` exporta só essas duas (13 KB depois do gltfpack). Os outros itens viram só
  ícone; `exportar_web.py` também só leva para o `meta.json` as peças que o jogo carrega (pets, montarias e a bolsa).
- Os conjuntos e os itens novos não têm modelo próprio: cada um é uma variante de uma peça que já existe
  (`CONJUNTOS` em `itens_conjuntos.py`), repintada por um tom (`TONS`). O tom puxa o matiz das cores para `h`
  (`mix`, `s`, `v`), dá um pouco do matiz aos neutros (`sn`, `vn`), troca o ouro pelo metal do conjunto (`ouro`) e os
  brilhos pela cor do conjunto (`brilho`). As cores novas entram na paleta como `<cor>__<tom>`.
- Com elas a paleta dos itens passou de 256 cores: o `BigRamp` agora é uma grade de 40 x 40 (400 cores, imagem de
  640 px). Para criar outro tom, acrescente em `TONS`; para outra peça, uma linha em `CONJUNTOS` e rode
  `itensbuild.py icons <nomes>` e `build_atlas.py`.

## Animações por texto com o Kimodo (kimodo.cpp)

O kimodo.cpp (github.com/localai-org/kimodo.cpp, modelo SOMA RP v1.1 da NVIDIA, uso comercial permitido) gera
movimento humano a partir de texto. No PC do dono está em Documentos\kimodo-ai (Vulkan na RX 6600).

- Gerar: `kmd-generate.exe MOTION.gguf Llama-3-Kimodo-Q8_0.gguf prompt.txt QUADROS 100 SEMENTE PASTA` grava
  `root_positions.f32` e `local_rotations_xyzw.f32` (30 juntas, 30 quadros/s). O `gerar-guerreiro.ps1` de lá faz os
  golpes do Guerreiro. **Não automatizar pelo demo da porta 8094 com fetch na página dele**: o `models.js` do demo
  troca o texto do pedido pelo que está na caixa da tela (todas as saídas saem iguais).
- `kimodo_glb_npz.py`: saída crua (`de_f32`) ou animation.glb do kimodo.cpp -> NPZ (posed_joints, global_rot_mats).
- `kimodo_retarget.py`: NPZ -> clipe no esqueleto do herói (rotação global de cada junta + alinhamento de descanso),
  no lugar; `girar='inicio'` para golpes e giros.
- `kimodo_bake.py Heroi.glb anims.glb Clipe=mov.npz ... --manter=ossos`: acha a janela do golpe pela velocidade da
  mão da arma e encaixa na duração do clipe atual; os ossos de `--manter` ficam na pose de guarda do Idle (braço do
  escudo e giro da mão da espada do Guerreiro). O `trocar.mjs` (gltf-transform) troca as animações no GLB do jogo
  sem mexer na malha; depois gltfpack com as opções do `scripts/modelos.mjs`.
- `kimodo_glb.py`/`kimodo_teste.py`: vídeos lado a lado (atual x Kimodo).
