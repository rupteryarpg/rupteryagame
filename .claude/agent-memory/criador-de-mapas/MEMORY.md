# Memória do criador de mapas

## Aprovado pelo dono
- (22/12/2026) Visão de lado com chão em 60% da tela, fundo nos 40% de cima, movimento por casas.
- (22/12/2026) O herói é a régua do tamanho de tudo.
- (22/12/2026) Manter o estilo 16-bit da arte que o jogo já tem nos mapas Cursed, Altheon, Nerethis e Bosque Mágico (Sylvaren).
- (22/12/2026) Referências de composição: `docs/referencias/README.md`.
- (23/12/2026) A visão de lado fica: "A gente vai continuar na versão de lado". Só isso foi dito; nenhum cenário foi elogiado pelo nome.
- (23/12/2026, 10h56) O estilo dos 16 trechos novos virou o padrão de todos os mapas: "agora reafaa os mapas antigos seguindo o padrão do novo estilo de mapas, e coloca no game". Vale para o estilo; nenhum trecho foi elogiado pelo nome.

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
- **Rodar.** `python3 cursed.py cursed2` redesenha só essa cena e grava no arquivo do jogo; sem nome, faz as duas. De 30 a 60 s por trecho. No console do jogo, `Lateral.trocaCena('cursed1')` troca a cena da faixa.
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
| Altheon | 1: manhã azul. 2: tarde lilás e pêssego | árvore do cristal, templo azul e ouro · árvore rosa, dragão, templo com trepadeira | escadaria e arco de mármore partidos |
| Bosque | 1: verde-limão com feixes de luz. 2: verde-azulado com cogumelos azuis | troncos gigantes, ídolo de pedra · árvore oca, árvore sobre a ruína | descida entre raízes gigantes |
| Vorgath | refeito em 23/12/2026: ver "Portões de Vorgath e Campos de Lava refeitos" | | |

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

### Régua e checklist (pedido do dono em 23/12/2026)
- **Palavras dele.** "use uma régua para medir seus trabalhos", "sempre comparar seu trabalho com outros para ver o que melhorar", "faça um checklist para os passos".
- **Checklist por trecho.** 1. rascunho · 2. `ferramentas/regua.py cena` em quatro vistas · 3. lado a lado com as referências e com a foto do mapa antigo · 4. escrever o que a referência faz melhor e corrigir · 5. régua de novo · 6. `regua.py laco` nos ciclos e `movimento.py` · 7. `regua.py leitura` dos monstros do trecho · 8. celular em pé e deitado.
- **Como medir.** Sem personagens na tela, porque as referências não têm: cinco grifos ou centauros somam de 1 a 3 pontos de `detalhe`. Meça por faixa de altura antes de cortar: o excesso costuma estar no céu e no horizonte, não no chão.
- **De onde vem cada reprovação.** `repete`: pontilhado de céu e de nuvem alta. `detalhe`: relva de fio de 1 px, estrela demais, aurora em poucos degraus de transparência, prédio de longe com contorno escuro. `reta`: junta de piso, corrimão e faixa pintada.

### Céus e Muralhas (23/12/2026). O coordenador gostou do eclipse, da tempestade e dos olhos; o dono ainda não viu
- **Onde fica.** `ceus.py` tem os pincéis dos quatro mapas; `eter.py`, `harpias.py`, `coroa.py` e `muralhas.py`, dois trechos cada. `python3 eter.py eter2` refaz um trecho.
- **Chão que não é estrada.** Os quatro primeiros saíram com a mesma faixa clara no capim. Agora: `clareiras` (manchas que se fundem, ligadas por trilha), `despedaca` (o piso partido em cacos, com o vazio nas frestas), `lajedo` (pedra que aflora) e `faixa_de_mosaico` com `medalhao`.
- **O pé cai no meio da casa** (x = 32k + 16; y = 16, 48, 80, 112 e 144). Fresta e buraco ficam nas divisas de 32 px, com `reparte`.
- **Peso.** Imagem com mais de 256 cores perde a paleta no webp e dobra de tamanho. `enxuga(c)` fecha cada trecho e cortou de 540 para 336 KB sem mudança visível.
- **Profundidade.** Relva do fundo puxada para a cor do ar (`longe=`), fio de luz na crista (`luz_na_crista`), sombra larga no pé da peça grande (`assenta_largo`), beira da frente escura (`sombra_da_frente`) e galho escuro no alto (`alto_escuro`). Foi o que mais aproximou das referências.
- **Erros que já cometi aqui.** Filete de 3 px no piso parece risco. Placa retangular em fileira parece muro. Raiz vermelha lisa caindo da muralha parece sangue: trance e puxe para o rosado. Nuvem com bolota cortada pela caixa acaba em parede reta (`enche` arredonda). Raios do sol que batem todos juntos dão tranco: faça a luz dar a volta. Copa sobre penhasco pede `alto_de`, senão flutua.
- **Fraco ainda.** `muralhas2` é o mais pesado de desenhar (de 10 a 30% acima do Nerethis 1, conforme a medida). Em pé, embaixo da rocha das Muralhas fica preto, como nos outros mapas.

| Trecho | Luz e chão | Marcos | Vãos (colunas) |
| --- | --- | --- | --- |
| eter1 Jardins do Éter | anil com estrelas; relva turquesa, praia de areia branca | lago com ilha de cristal no ar, flores de cristal gigantes, guardiã de asas | 8, 31, 52 |
| eter2 Ponte do Eclipse | noite, aurora; ponte de mármore que se parte em placas no vazio | eclipse, templo redondo partido, máquina do eclipse | 10, 33, 54 |
| harpias1 Campos das Harpias | verde-azulado; clareiras de terra com lajedo, galho e pena | cascata, ninho gigante, árvores laranja | 8, 27, 47 |
| harpias2 Ninhal da Tempestade | cinza-verde, relâmpago ao longe; laje molhada e poças | moinho, ninho colossal com ovos, bandeiras rasgadas | 9, 28, 50 |
| coroa1 Escadaria da Aurora | roxo ao pêssego; laje rosada em praça | escadaria com o sol, tanque de lótus, montanha do trono | 7, 26, 52 |
| coroa2 Trono Solar | pêssego e ouro; mármore com o mosaico do sol | templo azul com o sol atrás, espelhos d'água, dois grifos | 7, 22, 53 |
| muralhas1 Muralhas Vivas | neblina rosada; laje cinza-azulada | torre das gárgulas, colosso petrificado, lagos vermelho-escuros | 8, 30, 51 |
| muralhas2 Olhos de Kharveth | violeta frio; laje azulada | olho gigante que pisca e acompanha, portão de osso, jardim de estátuas | 9, 29, 53 |

### Oito trechos que voltaram (23/12/2026): Cnossos 1 a 3, Átrio 1 e 2, Esgoto 1 e 2, Trono de Hades. O dono ainda não viu
- **Onde fica.** `pecas.py` é a base (peças das folhas antigas, luz, muros, pisos, desgaste); `cnossos.py`, `atrio.py` e `esgoto.py` são os mapas; o Trono é `vorgath3` em `vorgath.py`. `python3 cnossos.py cnossos3` refaz só essa cena.
- **Peça do mapa antigo.** `R('atena')`, `R('leao')`, `R('arco')` devolvem a peça recortada pelo contorno. `cresce` amplia sem borrar, `luz_` e `sol_de_lado` põem na hora do dia, `fuste` faz coluna em que nenhuma sai igual, `de_pedra(monstro(...))` vira estátua.
- **Um sol por cena.** `Sitio(sx, sy, k)` joga a sombra comprida de cada peça para o mesmo lado. `Noite` e `Gal` multiplicam a arte pela luz da lua e das tochas.
- **Cada mapa com o seu piso.** `pavimento` (laje quebrada), `paralelepipedo` com `pocas_rasas`, `ladrilho_palacio` (meandro), `basalto_de_cima` (brasa na junta). Repetir o corte do piso faz mapas diferentes parecerem o mesmo lugar, mesmo com outra cor.
- **Chão quieto.** `pisado` baixa o contraste na faixa por onde se anda e deixa a pedra marcada nas beiras. É o que as referências fazem, e o monstro escuro aparece.
- **Quina gasta.** `gasta`, `gasta_faixa` e `tambores` movem 1 px a cada trecho curto: degrau, pedestal e coluna deixam de ser régua. Baixou `reta` de 6,2 para 3,8 na porta do Labirinto.
- **Vento.** Cnossos 1 e 2 mexiam 1,4% da tela por quadro; com sombra de nuvem que corre, mancha de sol, touceira na frente e galho no alto passaram a 9%. O Labirinto, de noite, ficou em 4%.
- **Erros que cometi aqui.** Fiada reta de pedra no chão lê como parede, e fiada em arco lê como cortina: use pedra solta. Moita e copa cortadas pela beira da própria imagem ficam quadradas: dê margem à tela. Queda de lava no horizonte sem rocha atrás parece bastão. Passarela que sobe até um arco precisa de poça e sombra para parecer chão. Peça parada na mesma ordem em dois mapas (poste, vaso, muro, oliveira) parece o mesmo mapa.
- **Régua e checklist** (pedido do dono em 23/12/2026: "use uma régua para medir seus trabalhos"). Por trecho: 1 rascunho; 2 `ferramentas/regua.py cena` em 3 vistas; 3 lado a lado com as referências e com o mapa antigo; 4 escrever o que a referência faz melhor e corrigir; 5 régua de novo; 6 `movimento.py` e `regua.py laco`; 7 celular em pé; 8 jogo rodando.
- **Peso.** Até 450 KB por trecho. Cada trecho soma perto de 1 KB de nomes de arquivo ao código inicial, que tem teto em `test-site.cjs`.

| Trecho | Luz e paleta | Marcos | Piso | Passagem |
| --- | --- | --- | --- | --- |
| Cnossos 1, Pátio das Estátuas | tarde, bege e rochedo pálido | duas Atenas gigantes, escadaria com leões, cabeça caída | laje bege | dois postes com ânforas |
| Cnossos 2, Templo Partido | pôr do sol, contraluz | templo rachado, colunata, mosaico | laje dourada | os mesmos postes, nas duas pontas |
| Cnossos 3, Labirinto | noite azul com lua e tochas | machado duplo, porta com minotauros, chifres sagrados | ladrilho com meandro | postes à esquerda; muralha fecha a direita |
| Átrio 1, Arcos | manhã clara, mar atrás | arcada com estandartes, leão e Atena, alvos e bonecos | areia de treino com laje em volta | duas colunas com guirlanda |
| Átrio 2, Átrio do Sol | meio-dia, mármore e relva | fonte do sol, escadaria com leões, templo na colina | mármore na relva | guirlanda à esquerda; sebe fecha a direita |
| Esgoto 1, Galerias | tochas, tijolo quente | arcos com queda, canos de cobre, balaustrada de corrente | pedra gasta com tijolo à mostra | pilar com fogo |
| Esgoto 2, Poço da Roda | verde-azulado frio | roda que gira, cabeça de leão com queda, ponte, slimes | pedra molhada | pilar com fogo; teto caído fecha a direita |
| Vorgath 3, Trono de Hades | eclipse, cinza frio e lava | trono com chifres, ninho de ovos, três quedas de lava | basalto em hexágonos | dois obeliscos com corrente |

### Portões de Vorgath e Campos de Lava refeitos (23/12/2026). O dono ainda não viu
- **O que muda.** Os dois trechos antigos passam ao padrão do Trono de Hades e contam uma descida: fim de tarde de cinza, vulcão vivo, eclipse. Tudo em `vorgath.py`; o Trono não mudou.
- **Pincéis novos em `vorgath.py`.** `Entalhe` faz escultura de chapas em qualquer tamanho sem engordar o pixel (guarda sem cabeça, elmo, espada). `corrente_gigante`, `portao_colossal`, `ariete`, `estrada_de_cinza` (pedra que aflora da duna), `crosta_de_basalto` (placas soltas com fresta acesa), `vulcao_vivo` com `rios_do_vulcao` e `jorro`, `macico_da_queda`, `ossada_colossal`, `corredor_de_costelas`.
- **Medir a cor do piso antes de pintar.** Piso liso em várias cores contra cada monstro, pela `leitura`, deu o alvo em um minuto: cinza `7e7a7c` para o Condenado e violeta-acinzentado `72707e` para o Ancião. Névoa avermelhada na frente rouba de 3 a 5 pontos.
- **Fresta acesa e o pé.** A fresta apaga em volta do meio da casa, então ninguém pisa em lava.
- **Marco e moldura competem.** Só aparecem 116 px acima do horizonte deitado: a boca do vulcão fica a 70 px, o arco nasce a 16 px do chão para a curva entrar no quadro, e a moldura de rocha desce no máximo 34 px.
- **Erros que cometi aqui.** Pedra em fiada na estrada leu como muro; cinza com ruído muito esticado leu como madeira; duna com o pé cortado em linha reta subiu `reta` para 5,0; pegadas todas acesas pareciam colar de luzes (agora as velhas são carvão). Rodar dois trechos do mesmo mapa ao mesmo tempo faz um apagar o outro no arquivo: gere em sequência.
- **Malha das manchas.** Com malha 44, 46, 48 ou 56 o motor não desenhava nada. Corrigido em 23/12/2026 em `lateral-vida.js` (`ruido` acerta a malha para caber um número inteiro de vezes): qualquer valor funciona. Em Coroa e Muralhas, que usavam 48 sem ninguém ver, a transparência caiu para .10 a .14: com o valor antigo a mancha lavava o piso. No Trono ela saiu: luz laranja no chão tirava a leitura do Diabrete e do monstro voador.
- **Números finais.** Portões: `reta` 3,7, `repete` 13,8, `detalhe` 28,9, movimento 5,0 a 7,2%. Campos: 1,9, 14,0, 24,9, de 3,2 a 9,9%. `corpo` do Condenado 27,2 e do Ancião 27,5.
- **Fraco ainda.** O pano do portão ainda lembra tijolo de perto; em pé, embaixo do chão continua preto.

| Trecho | Luz e paleta | Marcos | Piso | Passagem |
| --- | --- | --- | --- | --- |
| Vorgath 1, Portões | sol pálido atrás da cinza, malva e dourado | colosso sem cabeça, portão arrombado com ponte partida atrás, aríete que balança | estrada de pedra afundada na cinza, ossos e pegadas de fogo | costelas de gigante com braseiro |
| Vorgath 2, Campos de Lava | vermelho do vulcão, basalto violeta | vulcão com três rios de lava, queda larga, gigante preso na rocha com a mão no caminho | placas de basalto com fresta acesa | costelas à esquerda; obeliscos com corrente à direita |

### Casa do jogador (23/12/2026). O dono ainda não viu
- **Onde fica.** `casa.py` gera a cena `casa` em `lateral-arte.js` (15 s, 278 KB). A sala tem 512 px (x = 0 é a coluna 24) e 264 px de arte de cada lado, para a tela larga. Marcos: janela com o vale e a lua, lareira com o crânio do dragão, cortina violeta com círculo que gira, forja, escada; em pé aparecem o teto de toras e o porão.
- **O que se vê de verdade.** No computador (1280×720) a barra de cima come o alto: só 92 px acima do horizonte aparecem, não 116. O marco inteiro cabe entre -90 e 0.
- **Paisagem dentro de janela.** Camadas com fração de .86 a .965. Fração baixa prende a camada à tela e a lua sai da janela conforme o aparelho. Lugar: `x + 130 - 121*(1-f)`.
- **Assoalho em leque.** `tabuas` traz as tábuas da parede para a frente, abrindo com a perspectiva: `reta` 2,4 a 3,6, contra 33,7 da casa antiga. Serve também para o teto.
- **Chão que todo herói lê.** Meça com os sprites das classes (`tira-sprites.cjs`); em `herois.png` só os três primeiros são heróis, o resto é monstro. A Clériga é toda escura: com o chão abaixo de uns (70,45,32) ela some.
- **Erros que cometi aqui.** Crânio de frente lê como caveira de gente: de perfil lê como dragão. Nó da madeira em anel parece número. `manchas` laranja no chão parece fumaça suja; o clarão do fogo ficou melhor em quadros de pontilhado (`clarao`). Desgaste escuro no tapete parece mofo. Viga escura no alto da tela some atrás da barra e rouba o marco. Peça com linhas vazias embaixo sobe na parede: use `recorta`.
- **Fraco ainda.** O movimento dá de 2,7 a 4,8% da tela por quadro, conforme a rajada (Esgoto 1 dá 3,6 e o Labirinto 2,9 na mesma conta). No celular deitado, os painéis cobrem quase toda a parede.

### Bosque e Altheon refeitos (23/12/2026). O coordenador gostou de bosque1, bosque2 e altheon2 e mandou trocar o piso do altheon1; o dono ainda não viu
- **Onde fica.** `bosque.py` e `altheon.py`, com os mesmos monstros, vagas, vãos e passagens. `altheon.py` importa `raso`, `leve` e outros de `bosque.py`; as dungeons importam `fl`, `cogumelo`, `samambaia`, `orelhas`, `P_COPA` e `P_MATO`, que devolvem o mesmo de antes.
- **O marco tem de caber no que se vê.** Com a tela deitada só aparecem 116 px acima do horizonte. O que passa do alto é tronco, coluna e copa; rosto, cabeça do dragão, grifo e cristal ficam entre y −105 e −20. Cogumelo de 170 px perdia o chapéu: 115 a 130.
- **Quina e perspectiva.** `templo_colossal` põe a coluna do canto à frente e faz a fachada fugir; a escala de cada ponto sai da distância até a coluna, e friso, frontão, degrau e porta acompanham.
- **Esculpir.** `relevo` calcula a luz de uma altura desenhada (o ídolo). `colosso` é um feixe de tubos com sombra entre eles; `serpe`, o corpo de dragão com escama.
- **Quatro chãos sem faixa.** `folhico` com `almofadas` de musgo e regato · almofadas com `fio_de_luz` na raiz e vau · `lajeado`, lajes de mármore irregulares com relva na junta e uma só `rosa_de_mosaico`, na frente da fonte · `laje_solta` no gramado com espelho d'água. A água rasa (`fita_dagua` ou `poca_larga`, depois `raso`) entra depois do chão, com pedra de atravessar.
- **Fundo do chão.** `ao_longe` puxa os primeiros 60 px para a cor do ar. Era ali que a régua acusava `detalhe` demais (53 na faixa do horizonte): menos fiapo, menos samambaia.
- **Galho do alto.** O que está em x aparece na camada do alto em `(câmera + 130) × 1,15`. Calcule e deixe livre o lugar de cada marco.
- **Erros que cometi aqui.** Mosaico em leques no chão inteiro leu como escama de peixe ou telha, e nas pontas as fileiras viravam pilhas de prato: desenho que se repete fica para um detalhe só, e o piso é laje sorteada uma a uma, primeiro as grandes, depois as que cabem no resto. Folha e musgo feitos em fiada (`_seixos`) leram como tijolo: use pontos soltos. Raiz arrancada em roda parece ouriço. Arco com o vão escuro parece entrada de dungeon: abra o vão. Azul e branco próximos leem como nuvem. Pedra de vau em grade parece peça repetida: tamanhos soltos, algumas faltando. Forma ampliada com arredondamento fica furada.
- **Linha reta que ninguém vê.** Sombra larga no pé, beira de bacia, degrau e lado de estandarte deram `reta` 5,3 com o piso liso. `assenta_solto`, `gasta_faixa` e `pano` baixaram para 3,1. Para achar a linha culpada, marque as corridas de 24 px na foto.
- **Peso.** `leve` fecha as imagens grandes em 12 a 58 cores e alisa só onde o contraste é fraco: de 661 para 450 KB no bosque1. Peça pequena de cor rara (cogumelo roxo) fica cinza quando o plano fecha em poucas cores: ponha-a num grupo, que vai para a folha.
- **Fraco ainda.** Em pé, embaixo da terra do Bosque fica escuro liso, como nos outros mapas (Altheon já mostra o céu embaixo). O templo do altheon2 some atrás das raízes e só se lê inteiro em pé.

| Trecho | Luz e chão | Marcos | Vãos (colunas) |
| --- | --- | --- | --- |
| bosque1 Clareira de Sylvaren | manhã dourada, feixes; folha caída, musgo e regato | árvore-mãe, cascata com arco-íris, ídolo de pedra | 10, 33, 53 |
| bosque2 Raízes Antigas | verde-azulado, contraluz; musgo, raiz com fio de luz, vau | árvore de rosto, cogumelos gigantes, arco engolido, raiz-mãe | 10, 30, 53 |
| altheon1 Jardins de Altheon | meio-dia azul; laje de mármore gasta com relva na junta, rosa de mosaico | fonte do grifo, templo de quina, árvore do cristal, aqueduto | 10, 33, 53 |
| altheon2 Templo Suspenso | tarde lilás e pêssego; lajes soltas, pétalas, espelho d'água | árvore de cristal, dragão enroscado, templo com trepadeira | 10, 30, 49 |

### Cursed e Nerethis no padrão novo (23/12/2026). O dono ainda não viu
- **Onde fica.** `cursed.py` e `nerethis.py`, refeitos por cima de `ceus.py`, `pecas.py` e da classe `Noite` de `cnossos.py` (luz de cada vela, lampião e veio assada na arte). `dungeon_nerethis.py` ainda importa `tetos, colunas, estalagmite, barca`: não mudar.
- **Marco que cabe na tela.** No computador só aparecem 116 px acima do horizonte. Ponha nessa altura o que dá nome à peça (rosto, vitral, frontão, sino) e deixe sair pelo alto o resto (torre, copa, ponta da coroa). Capela, árvore, templo e caveira só funcionaram depois de baixados.
- **Peça do atlas em tamanho de colosso.** `PC.cresce` guarda as cores (o rei com a coroa de ouro) e `amplia` repinta numa paleta (serpente, dragão, caveira). Até 1,9 vez fica nítida. Coluna fina ampliada vira cano: desenhe com `alvenaria` e `ogiva` (`ruina_gotica`).
- **Pisos novos, sem corte repetido.** `calcada` (pedra solta que acaba pedra por pedra, com `crava_lapides`, `folhas_no_chao` e `cera_no_chao`), `degraus` de pedra musgosa com poças da lua, `areia_do_estige` com `molhado`, `mare` e `estrado_na_areia`, `basalto_fossil` com `veio` (o caminho aceso segue as fendas).
- **Luz no chão.** `derrama` deita o vitral no piso na cor de cada vidro. O sol e a boca da gruta dão a contraluz (`recorte_de_sol`).
- **Erros que cometi aqui.** Tábua atravessada em pé lê como cerca caída: tábua de chão é deitada ao longo do caminho. Junta de ferro a cada 8 px vira arame farpado: `tambores` com passo de 19 a 30. Folha em silhueta no galho do alto vira borrão: galho pelado. Galho do alto na frente do portão confunde: `gira` leva a camada para o respiro. Camada `c` de fração 1 começa em x = -130: corte as 14 primeiras colunas.
- **Custo.** Cada maço de velas somava uma luz por quadro; com o clarão assado, a Alameda caiu de 16 para 8 a 13 ms por quadro, dentro do que os outros trechos novos gastam.
- **Fraco ainda.** Anjo caído do começo de `cursed2` lê como entulho. A proa afundada do cais (`nerethis1`) é escura. Nas fotos de Morvane o sol quase sempre fica atrás de árvore ou anjo. Em pé, embaixo da rocha fica preto, como nos outros.

| Trecho | Luz e chão | Marcos | Vãos (colunas) |
| --- | --- | --- | --- |
| cursed1 Alameda das Velas | sol baixo carmim à direita; calçada roxa com lápides deitadas, folha vermelha e cera | portão de ferro, árvore dos lampiões, capela de vitral aceso, dois anjos | 10, 28, 53 |
| cursed2 Fundo do Cemitério | lua à esquerda, azul-petróleo; terra molhada, degraus musgosos e poças | cruz celta, campanário afundado com sino que balança, árvore de raiz, rei esqueleto e a mão que fecha o caminho | 10, 43, 54 |
| nerethis1 Margens do Estige | boca da gruta ao longe, contraluz ciano; areia negra molhada e tábuas | caveira que verte o rio, barca de Caronte, templo afogado entre anjos, cais com guindaste | 10, 30, 52 |
| nerethis2 Cripta Submersa | cascata e veio ciano, azul-violeta; basalto com fósseis | santa afogada, serpente de osso, dragão e cripta, costelas do leviatã | 11, 31, 50 |

### Salas de chefe: Cume dos Ventos, Caldeira Ancestral e Trono da Fenda (23/12/2026). O dono ainda não viu
- **Onde fica.** `colosso.py` (pincéis), `cume.py`, `caldeira.py` e `fenda.py`, uma cena cada. `python3 fenda.py` refaz a sala inteira em menos de 1 min.
- **Marco colossal se modela, não se amplia.** `Barro`: `tubo`, `bola`, `chapa` (volumes que se fundem), `fura` (vê-se o que está atrás), `pedra` (vira rocha facetada), `pinta` (luz, sombra própria, neve, paleta curta). Crânio, garras, trono, correntes e ovo saíram daí no primeiro rascunho.
- **Cabe em 116 px.** Na tela deitada só aparecem 116 px acima do horizonte: olho, dentes, quebra do trono e boca do ninho ficam abaixo disso; chifre, ponta do trono e garra ao longe sobem até 250 px e fazem a tela em pé.
- **Uma peça diz quem mora ali.** O ninho lia como casco de barco até entrar um ovo do tamanho de dois heróis e galhos para todo lado. A caveira só leu quando a boca ficou escura por trás dos dentes.
- **O rasgo não pode ser da cor do céu.** Céu violeta escondia o rasgo violeta; com o céu cinza-ardósia ele saltou. Lasca de vidro precisa de cor por dentro: só com o contorno parece papel recortado.
- **Piso por sala.** Rocha em camadas (`piso_do_cume`), lava em cordas (`lava_fria`), placas que racham em raio a partir do trono (`piso_rachado`). Contraste em 30 a 34% no miolo.
- **Sombra de contato** com `sombra_do_pe`, que segue o pé de verdade da peça; `assenta_largo` deixava uma faixa pontilhada reta na linha do fundo.
- **Movimento.** Nuvem ou fumaça que corre + sombra no chão (`manchas`, .22) + pó rasteiro (`rajadas`, .18) levaram de 1 a 5% para 8 a 14%. Acima de .28 vira véu e apaga o desenho.
- **Aresta reta.** Coluna de basalto e grade de ferro estouram `reta`: cada tambor 1 px fora do prumo, barra torta e quebrada (8,7 para 2,7 e 5,4 para 3,9).
- **Fraco ainda.** No celular em pé, embaixo do piso da Caldeira e da Fenda fica preto. O grifo é marrom e o ninho também: a madeira foi puxada para o cinza frio, e a cabeça branca e o contorno é que o separam na primeira linha.

| Sala | Luz | Marco | Pontas |
| --- | --- | --- | --- |
| cume1 | manhã fria, sol baixo atrás do ninho | ninho de troncos e ossos entre duas garras de pedra, com o ovo | abismo de nuvens · costão com neve |
| caldeira1 | clarão da lava, céu vermelho | crânio de dragão de 500 px com o tesouro aos pés | tubos de basalto que pendem e que sobem |
| fenda1 | cinza-ardósia com o rasgo violeta | trono partido na frente do céu rachado, quatro correntes | portão com grade · vazio com pedaços do castelo |

### Salas de chefe: Ocaso, Bronze e Jardim, e a arena da GvG (23/12/2026). O dono ainda não viu
- **Onde fica.** `ocaso.py`, `bronze.py`, `jardim.py` e `gvg.py`, uma cena cada; o que serve a todas mora em `relevo.py`.
- **Escultura colossal.** `Relevo(w,h)`: some `bola`, `fita` (curva com raio; `escama=` grava anéis) e `sulco`, e `pinta([paletas], patina=...)` devolve a peça com luz, sombra jogada e contorno. Rosto, máscara, cavaleiro, túmulo, árvore e bacia saíram assim na primeira ou segunda tentativa. Ampliar sprite escuro 1,5 vez ou mais vira borrão: esculpa.
- **Um marco, uma ideia.** O sol no lugar da cabeça que falta; a máscara que é a tranca da porta; a fonte com o rosto de quem mora ali. O marco cabe em 100 px acima do horizonte, porque a barra do jogo cobre os 15 px do alto em tela deitada.
- **O que se vê por trás precisa ficar no lugar.** O sol anda a .94 da câmera: alinha com o pescoço no computador e no celular. As galerias do Bronze são quatro molduras (.93, .86, .80, .75), com x = 258 + (centro - 128) * f, que se alinham quando o herói para na frente.
- **Fechar a sala.** Peças em fila que crescem para a frente (colunas, grade, ciprestes, arquibancada) por cima da `quina`. Olhe em pé: sem `topo`, a quina vira torre de tijolo de beira reta, o paredão que o dono já recusou.
- **Piso.** Juntas que abrem a partir do marco e tramos alinhados aos pilares fazem a laje ler como chão (`fiadas_xy`). Cada sala tem o seu: lápides, labirinto riscado, escamas, areia.
- **Linha reta.** Quem reprova a régua é a base da parede (`po_no_pe` resolve), a beira do estandarte (`pano`), degrau e pedestal (`gasta`). Barra de grade torta passa e conta história.
- **Movimento.** `manchas` só no chão, alfa até .27 em piso claro e .36 no escuro, e velocidade de 24 a 42 px/s: dá 9% sem sujar o piso. Alfa .36 com malha 32 no piso claro deu 24% e escondeu as escamas.
- **Erros que cometi aqui.** Rei deitado sem armadura lê como corpo nu. Rastro do golpe vira risco de pedra na estátua: escolha o quadro antes dele. Moita desenhada sem margem fica quadrada. Pó chamado depois da grade risca a grade. Azinhavre parado em engrenagem que gira: gire o desenho junto.
- **Fraco ainda.** A grade do Bronze fica pouco acima da régua numa vista (reta 5,4) e o trilho da GvG em duas (4,9 e 5,0). No celular deitado o minimapa cobre o meio do marco.

| Sala | Luz e paleta | Marco | Piso | Pontas |
| --- | --- | --- | --- | --- |
| Ocaso (Cavaleiro sem Cabeça) | pôr do sol âmbar, pedra cinza, chama azul pálida | rosácea quebrada com o sol no lugar da cabeça da estátua | lápides em perspectiva, com a roda de luz | colunas em fila |
| Bronze (Minotauro) | braseiros, pedra verde-azulada escura, bronze com azinhavre | máscara de touro que tranca a porta, com vapor e argola | laje escura com o labirinto riscado e sulcos de casco | grade torta que caiu |
| Jardim (Medusa) | fim de tarde verde e ouro, calcário, buganvília magenta | fonte seca com o rosto da górgona | escamas claras | ciprestes de pedra |
| GvG | meio-dia, travertino e areia | tribuna no centro, coliseu com torcida azul e vermelha | areia com bases, centro e trilho | arquibancada que desce até a frente |

### Para um mapa novo
1. Olhe a arte do mapa antigo (folha de contato do atlas) e tire dela as paletas, do escuro ao claro, 6 a 8 tons por material.
2. Copie o script do mapa mais parecido, troque paletas, céu e o que está em pé; escolha 3 marcos e uma entrada própria. Não repita a árvore, a lua ou a entrada de outro mapa.
3. Prévia, checklist da régua (acima), correção. Escolha a forma do chão antes de tudo: ela não pode ser a do mapa vizinho. Depois jogo rodando em 1280×720, 844×390 e 390×844, começo, meio e fim.
4. Inclua `lateral-arte-<mapa>.js` em `game.js`, o `LATERAL_<MAPA>` em `lateral-cenas.js` e a chave `cena` em `ZONAS`.

## Cidade central (24/12/2026) · PROPOSTO, espera o dono ver
- Praça e rua do mercado no clima de Ragnarok, com a ruptura presa no anel da fonte, tricerátops de carga, nave que virou loja e portão com o vale por dentro. Pedido dele: "parecendo uma cidade de ragnarok", "pode ter dinossauro, pode ter aliens pode ter de tudo".
- O revisor reprovou e foi refeito: porta como retângulo de luz, varal com ponta no ar, sombra de casa em linha reta, pedra faltando na parede (vira retângulo preto: use `falta=0`), luz estourada em branco, silhueta de primeiro plano cortada na tela em pé.
