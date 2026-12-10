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

## Monge e Arqueira feitos no Meshy (meshy_prep.py e meshy_heroi.py)

- Os dois heróis saem da arte do jogador: cada figura da imagem de referência virou 3D no Meshy (imagem → 3D, modelo
  Meshy 6 Lite com textura; no plano grátis só esse modelo pode ser baixado). Licença do plano grátis: CC BY 4.0 (pode
  usar comercialmente, dando crédito ao Meshy). Os GLB originais ficam em `meshy/fonte/` (fora do git, ~10 MB cada).
- `python3 meshy_prep.py <Nome>` lê `meshy/<Nome>.json` (altura, triângulos, juntas medidas na pose do Meshy, torção dos
  punhos, arco) e grava `meshy/<Nome>_base.glb` (malha baixa já no repouso do jogo, UV novo e a cor do original assada
  numa textura 1024, JPEG dentro do GLB) e `meshy/<Nome>_ajuste.json` (o esqueleto S medido; na Arqueira, o cabo, as
  pontas, o meio da corda e o apoio da flecha).
- Repouso: um esqueleto temporário nas juntas da pose do Meshy recebe pesos automáticos (heat) e é posado no repouso do
  jogo (braços em T com a palma para baixo, pernas retas, pés para a frente só girando em volta do eixo vertical); a malha
  deformada vira a malha de repouso. A torção do punho (`torcao`) põe a palma para baixo.
- Arqueira: a corda que o Meshy fez (da ponta de cima até a frente do peito) sai; o arco vira peça solta (osso `Arco`),
  girado para o padrão do jogo (ponta de cima para -Y, corda para -X); o toco do cabo dentro do punho sai e os furos
  fecham; a corda nova é reta entre as pontas, com o meio no osso `Corda`. A corda do Meshy passa rente ao cabo (~2,5 cm),
  então o jogo esconde a flecha na mão quando a corda está solta (`flechaNaMao`).
- `charbuild.py`: módulo com `MESHY` usa `meshy_heroi.montar` (pesos heat no esqueleto do jogo; capa como as saias dos
  heróis feitos por código; arco e corda nos ossos extras; no máximo 4 ossos por vértice). O esqueleto aceita `arm_y`,
  `leg_y`, `ball_z` e `toe_z` (ombros e quadris fora do eixo da coluna).
- Os alvos das poses (IK) foram pensados para os bonecos antigos: `_alvo()` (em `char_monge.py` e `char_arqueira.py`)
  leva cada alvo em volta do meio dos ombros na proporção do alcance. No Monge o S entra no hash das poses.
- Jogo: o GLB leva a textura (JPEG 512) e sai sem normais (os vértices só se dividem nas costuras da UV); o jogo usa
  `flatShading` e não há paleta no `paletas.json`. ~245 KB cada depois do gltfpack.
- Exportar: `exportar_herois.py Monge --portraits --download` e `exportar_herois.py Arqueira --portraits` (heróis com
  "meshy" no json do charbuild saem sem paleta). Os retratos centram na própria cabeça (`itensbuild.py portraits`).
  Comprima só os GLB que mudaram (o `npm run modelos` refaz todos os que estão em `modelos_fonte/`).
- `verificar-herois.mjs` troca as imagens dos GLB por texturas vazias (no Node não há como decodificar o JPEG).

## Laboratório de animações (animacoes_meshy.py e arte/laboratorio.html)

- Biblioteca por classe em `web/public/animacoes/<categoria>/<variante>/`: um GLB por clipe, só ossos e animação,
  no esqueleto do jogo (base: Monge). `catalogo.json` traz as classes, as variantes e os clipes.
- Origem: biblioteca de animações do Meshy, baixada em glb com o esqueleto Mixamo e "Tudo Adicionado". O Meshy só
  libera o download quando há no máximo 20 animações adicionadas no personagem (as duas padrão contam).
- Retarget em numpy (sem Blender): para cada osso, a rotação no mundo em relação ao repouso do Meshy é aplicada
  sobre o repouso do jogo, depois de alinhar a direção de cada osso nos dois repousos (braço caído, pé aberto). O
  quadril leva a translação escalada pela altura do quadril. Os joelhos e os pés saem iguais aos do Meshy.
- Rotações em SHORT normalizado (8 bytes por chave), tempo e quadril em float, 30 quadros/s.
- O laboratório toca qualquer clipe em qualquer personagem: q = q_repouso_alvo · q_repouso_origem⁻¹ · q_clipe,
  então também mostra os clipes dos próprios modelos do jogo em outros personagens. "Esconder a arma" zera a
  escala dos ossos de arma (Staff, Espada, Escudo, Adagas, Arco, Corda, Weapon).
- Os feitiços do Meshy não têm cajado; a variante "com cajado" mostra os clipes do Mago, da Druida e do Necromante.

## Mago feito no Meshy em alta qualidade (meshy_prep.py, meshy_heroi.py e char_mago.py)

- Fonte: Meshy 7.5 no plano pago (alto detalhe, textura 2K, licença Privado), a partir da arte, em pose T e sem o
  cajado (882 mil triângulos, 31 MB); o cajado foi gerado à parte (132 mil triângulos). Os dois ficam em `meshy/fonte/`
  (fora do git): `Mago_meshy.glb` e `Cajado_Mago_meshy.glb`.
- Testes de redução (render com faces chapadas): com 16 a 30 mil triângulos o boneco fica praticamente igual ao original,
  porque o estilo é facetado; com 8 mil o rosto e a barba começam a perder forma. Ficou 18 mil + 1,6 mil do cajado.
- `meshy/Mago.json` tem as opções novas do `meshy_prep.py` (as antigas continuam iguais para o Monge e a Arqueira):
  - `arma`: modelo separado. Fica de pé longe do corpo (`LONGE`) durante a assadura, entra na mesma malha e na mesma
    textura, não se mexe no repouso e depois vai para a mão (pegada a `pegada` m do pé, ponta para -Y). O
    `_ajuste.json` guarda os vértices dela, a pegada, o cristal (`orb`), o pé e a ponta.
  - `punho`: o jogo não tem ossos de dedo; depois dos nós, os dedos da mão direita dobram num arco em volta do cabo.
  - `mangas`: no T o pano das mangas largas pende ~30 cm abaixo do antebraço e, com o braço abaixado, virava uma aba
    dura para o lado; a parte de baixo da manga sobe para perto do braço (`k` da altura).
  - `brilho`: faces do cristal do cajado e da pedra do cinto (cor e caixa) ganham o material `M_CristalArcano`, que o
    jogo e o laboratório trocam pelo material que brilha.
  - `uv: xatlas`: ilhas maiores (73% da textura usada contra ~40% do smart_project) e menos vértices nas costuras.
- A assadura agora não limpa a textura nem usa a margem do Blender: o fundo começa magenta (`VAZIO`) e `preencher()`
  pinta cada pixel vazio com a cor da ilha mais perto. Com mipmaps, de longe, o fundo preto vazava nas bordas.
- Pesos (`MESHY_PESOS = {'manto': {}}` em `meshy_heroi.pesos_manto`): chapéu inteiro na cabeça; capa e chapéu sem peso
  de braço; mangas só nos ossos do próprio braço; da cintura para baixo a túnica segue 30% a 85% as pernas (como o
  `wizard.robe_weights`) e a capa até 22%; calça e bota (perto do eixo de cada perna, abaixo do joelho) ficam com o calor.
- `char_mago.py` usa o S medido (`meshy/Mago_ajuste.json`), o osso `Staff` na pegada e o `OrbSocket` no cristal; os
  clipes são os mesmos do Mago feito por código (`wanims`) e as poses resolvidas usam o S novo.
- Retrato: o chapéu cobre o rosto; `QUADRO` aceita um quarto número (altura máxima, acima do osso da cabeça, dos
  vértices usados para centrar) e `RETRATO_EXTRA` baixa a luz da frente e a câmera.
- No jogo: GLB de ~0,4 MB (textura JPEG 1K ~150 KB, malha ~175 KB, animações ~20 KB), faces chapadas no shader. Na cidade
  o Mago é ~8% dos triângulos do quadro (239 mil contra 223 mil com o Mago antigo); o número de desenhos não muda.

