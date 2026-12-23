# Memória do criador de mapas

## Aprovado pelo dono
- (22/12/2026) Visão de lado com chão em 60% da tela, fundo nos 40% de cima, movimento por casas.
- (22/12/2026) O herói é a régua do tamanho de tudo.
- (22/12/2026) Manter o estilo 16-bit da arte que o jogo já tem nos mapas Cursed, Altheon, Nerethis e Bosque Mágico (Sylvaren).
- (22/12/2026) Referências de composição: `docs/referencias/README.md`.

## Recusado pelo dono (não repetir)
- Paredões quadrados e tileset montado em grade em Vorgath: "essas paredes quadrados que veio não era pra estar no mapa, era pra você utilizar o que for proveitoso para criar um cenário igual nos jogos sidescroller".
- Portais no mapa: "não quero esses portais feios no mapa".
- Balcões na frente dos NPCs da casa.
- Coisas "micro" perto do personagem.
- (22/12/2026) Rio em faixas chapadas, sem margem e com corte reto: "os rios estão feios".
- (22/12/2026) Cenário sem movimento: "ta mto parado as coisas não se movem". Quem dá movimento é o agente `animador-de-mapas`; deixe separado do `plano` o que vai balançar.

## Proposto (esperando aprovação)

### Método dos cenários de lado (22/12/2026). Revisado pelo coordenador; o dono ainda não aprovou
- **Onde fica.** Pincéis em `src/web/arte/lateral/pincel.py`, montagem e entradas em `cena.py`, um script por mapa (`cursed.py`, `altheon.py`, `nerethis.py`, `bosque.py`, `vorgath.py`). O jogo desenha por `src/web/lateral-cenas.js`; a arte sai em `src/web/lateral-arte-<mapa>.js`.
- **Rodar.** `python3 cursed.py cursed2` faz só a prévia (`work/mapas/p-*.png` e `q-*.png`); `python3 cursed.py` desenha tudo e grava o arquivo do jogo. Bosque leva uns 90 s, os outros poucos segundos. No console do jogo, `Lateral.trocaCena('cursed1')` troca a cena da faixa.
- **Medidas.** Trecho de 2048 px mais 144 de cada lado. Em tela deitada só aparecem 116 px acima do horizonte: marco com mais de ~120 px perde o topo. Corte linhas do miolo do prédio (`encurta`) ou enterre o pé. Em tela em pé aparecem ~240 px e o corte da terra embaixo do chão (`corte`).
- **Ordem das camadas.** Céu .03 · nuvens .05–.08 · longe .10 · meio .24 · perto .50 · chão e plano 1 · bocas de caverna por cima do herói · capim do rodapé 1,2 · copa ou estalactite no alto 1,15. Entre meio e perto, uma `bruma`. Cada camada mais funda puxa mais para a cor do ar (`nevoa`: .7, .55, .4, .25).
- **Respiro.** Árvore de fundo em grupos com clareira entre eles; se o céu some atrás da mata, tire árvores.
- **Rocha** (`rocha`): pedras de tamanhos misturados, luz de cima e da esquerda, manchas grandes de sombra e pé escuro. Sem essas manchas vira muro. **Casca de tronco**: fios compridos; ruído quadrado vira xadrez de tile (recusado na revisão). **Musgo**: borda entortada com `quebra`.
- **Pontas do trecho.** O herói pisa até x=2047: rocha que fecha o caminho só depois disso. `entrada(c,1,...)` faz a boca, `fechada=` faz a encosta sem passagem.
- **Objeto visto de cima** (rei soterrado, estátua) flutua de lado: ponha um monte de pedra atrás ou no pé.
- **Nada de lava ou água sob o herói** nas entradas; dentro da caverna, só brilho de brasa no fundo ou água além da última casa.

### Mapas propostos (marcos, entrada e luz)
| Mapa | Luz e paleta | Marcos | Passagem do trecho 1 para o 2 |
| --- | --- | --- | --- |
| Cursed | 1: crepúsculo roxo e carmim, lua. 2: noite azul-petróleo | portão de ferro, mausoléu com anjos, fonte · lago com lua, árvore morta gigante, rei soterrado | caverna de pedra roxa |
| Altheon | 1: manhã azul. 2: tarde lilás e pêssego | árvore do cristal, templo azul e ouro · árvore rosa, dragão, templo com trepadeira | escadaria e arco de mármore partidos |
| Nerethis | gruta quase preta, rio ciano atrás, rocha malva | barca, templo e anjos · serpente de osso, dragão de pedra, cripta no rio, rei soterrado | gruta alagada |
| Bosque | 1: verde-limão com feixes de luz. 2: verde-azulado com cogumelos azuis | troncos gigantes, ídolo de pedra · árvore oca, árvore sobre a ruína | descida entre raízes gigantes |
| Vorgath | laranja e carmim, montanhas do pacote | portão partido · queda de lava, vulcão, lago de lava, esqueleto colossal | garganta com brasa no fundo |

### Dungeons (23/12/2026). O coordenador gostou da entrada do Bosque e da chegada do Relicário; o dono ainda não viu
- **Onde fica.** `dungeon.py` tem os pincéis de interior, a luz, as pontas do trecho e a gravação. Um `dungeon_<tema>.py` por tema, e `dungeon_entradas.py` com as cinco entradas e o baú. Rodar: `python3 dungeon.py altheon`, `python3 dungeon.py altheon dg_altheon2`, `python3 dungeon.py entradas`. Cada tema leva uns 30 s com as camadas caras já guardadas em `/tmp/dg-guarda`.
- **Interior sem céu.** A parede é uma arcada, e o que dá profundidade é o que se vê pelos vãos: água, lava ou outro salão. Entra-se por uma escada (`escada_parede`) e sai-se por `jamba` e `descida`, depois de x 2047. O covil fecha com `encosta`.
- **Luz só de fonte desenhada.** Cada vela, cristal ou boca de fogo entra por `c.luz(...)`, e `acaba()` banha parede e chão. Marco que brilha entra por `c.acesa`, colado depois da redução de cores. `indexa` escolhe as cores pela raiz da contagem, senão vitral e cogumelo azul somem.
- **Pontos limpos do covil.** x 1360 para o Premier e x 1700 para o baú, que fica num `estrado` com o pé 30 px abaixo do horizonte. O marco fica entre x 1200 e 1600.
- **Entrada.** Quadro de 150 x 135 px, com a última linha 17 px abaixo do horizonte. A base termina 5 px antes disso, e `assenta` cobre o resto com pedra solta, capim e sombra. Base que acaba toda na mesma linha parece adesivo.
- **Erros que já cometi aqui.** Cortar linhas (`encurta`) em rocha deixa emenda: desenhe mais baixo. Pedra faltando em parede de blocos grandes vira retângulo preto. Terra em piso de placas segue a forma da placa (`falhas`), senão parece lama. Peça clara perto de lampião estoura: escureça a paleta antes.
- **Ordem dos arquivos.** `lateral-arte-dg-vorgath.js` usa os quadros de lava de `lateral-arte-vorgath.js` e vem depois dele.

| Dungeon | Luz | Galeria (andares 1 a 3) | Covil |
| --- | --- | --- | --- |
| Raízes Profundas (Bosque) | dia verde na escada, cogumelos azuis e verdes | riacho atrás das raízes, cascata, cogumelos gigantes, ídolo engolido | coração da raiz, que bate, com artérias acesas |
| Catacumbas de Morvane (Cursed) | velas, lampiões e braseiros ciano | nichos de caveira, túmulos atrás dos arcos, ossuário com altar, anjo no nicho | anjo colossal partido e altar de fogo ciano |
| Relicário Partido (Altheon) | vitrais e cristais | três vitrais, disco solar quebrado, areia que escorre, cacos no ar | cristal rachado preso em garras de ouro |
| Poço dos Afogados (Nerethis) | água ciana e lampiões | barco virado, navio afundado, tritão, ponte de corda, jaula | ossada do leviatã saindo da água |
| Forja do Abismo (Vorgath) | lava e fornalhas | cadinho que derrama, bigorna gigante, engrenagens, dragões de ferro | fornalha com rosto de demônio |

### Para um mapa novo
1. Olhe a arte do mapa antigo (folha de contato do atlas) e tire dela as paletas, do escuro ao claro, 6 a 8 tons por material.
2. Copie o script do mapa mais parecido, troque paletas, céu e o que está em pé; escolha 3 marcos e uma entrada própria. Não repita a árvore, a lua ou a entrada de outro mapa.
3. Prévia, crítica ao lado de ref1 e ref2, correção. Depois jogo rodando em 1280×720, 844×390 e 390×844, começo, meio e fim.
4. Inclua `lateral-arte-<mapa>.js` em `game.js`, o `LATERAL_<MAPA>` em `lateral-cenas.js` e a chave `cena` em `ZONAS`.
