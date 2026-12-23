# Memória do animador de mapas

## Aprovado pelo dono
- (22/12/2026) Referência de movimento: o Cursed e o Sylvaren antigos. "olhar o antigo mapa de Cursed, e Sylvaren e ver as movimentações e trazer para o jogo".
- (22/12/2026) Referência de rio: "pegar nossos rios nas caves, no Sylvaren e melhorar".

## Recusado pelo dono (não repetir)
- (22/12/2026) "os rios estão feios": faixas chapadas na horizontal, começo e fim em corte reto, sem margem.
- (22/12/2026) "o cenário ta mto parado as coisas não se movem": árvores, plantas, barco, bandeira e lanterna numa imagem só.

## Medidas do que se mexia nos mapas antigos (commit 6660003, área de 660×450 ao redor do herói)
- Cursed: 5,6% dos pixels mudam entre dois quadros; 14,3% se mexem em 2,5 s. Névoa em duas camadas, fogo-fátuo azul, almas flutuando entre os túmulos, chamas, velas, vagalumes.
- Sylvaren: 2,1% e 5,3% longe da água (perto do rio é mais). Plantas uma a uma com o vento, folhas caindo, vagalumes, rio com anéis e brilho.
- Nerethis: 3,1% e 4,2%.

## Proposto (esperando aprovação)
Tudo abaixo está na branch `visao-lateral/movimento` (22/12/2026), à espera da prévia. Nada disso foi aprovado ainda.

### Como ficou cada mapa
- Bosque: rio com corrente, cascata que nasce do lábio da pedra, copas e plantas ao vento, borboletas de dia e vagalumes à noite.
- Nerethis: Estige ciano atrás de lombadas, barca que boia com a lanterna presa, quedas que vêm do teto, almas e fogo-fátuo.
- Cursed: névoa em duas camadas, almas entre os túmulos, lago com a lua que treme, velas e braseiros acesos.
- Altheon: ilhas que flutuam com quedas, fonte viva, estandartes, beira de ilha com lombadas e recortes por onde se vê o vazio.
- Vorgath: rio e queda de lava com os quadros do Hades antigo, vulcão com veios que descem, brasas e fumaça.
- Casa: lareira, lanternas do teto que balançam, luz das janelas, vapor do caldeirão e poeira.
- Pontas dos trechos: passagem aberta com um marco pequeno (placa, cerca com dois pilares, colunas baixas, passarela, braseiros e costelas). Três vãos por trecho para as entradas de dungeon (`vida.vaos`).

### O que funcionou
- Rio nunca acaba em corte: a nossa margem sobe numa lombada e cobre a água. No fim do mapa a água dá a volta e fecha o caminho.
- Cascata nasce do lábio da pedra (`labio`) ou do teto. No meio da rocha parece um retângulo colado. No celular em pé vê-se 250 px acima do horizonte: conferir sempre.
- Névoa precisa de beira ondulada. Com beira reta ela vira o "retângulo translúcido" que o dono recusou.
- Linha do horizonte reta demais incomoda: lombadas, pedra na crista e tufos quebram.
- Movimento pequeno em muita coisa rende mais que muito movimento em poucas: capim, manchas de luz no chão, névoa e copa somam mais que as partículas.
- Peça que balança sai do fundo antes: imagem fixa com a peça dentro deixa fantasma.

### O que custou caro
- `drawImage` de um canvas muito largo: 11 a 19 ms por quadro. Em pedaços de 512 px caiu para menos de 1 ms.
- Poses de faixa comprida pesam pela altura: capim que acompanhava a margem do fim do mapa gastou 11 MB. Cortar a faixa onde não há capim.
- Montar poses e névoa no primeiro quadro travava a chegada por 250 a 500 ms. Agora `prepara` faz isso em fatias, antes de a cena aparecer. Textura ponto a ponto vai direto nos pixels (`putImageData`), nunca com um `fillRect` por ponto.
- O tempo de `fundo` e `frente` no JavaScript não conta a pintura. Dava 0,5 ms, mas o quadro inteiro passou de 10 para 20 ms de CPU sem placa de vídeo, porque cada camada era pintada já ampliada (seis vezes mais pixels). Montar em 1:1 numa tela à parte e ampliar uma vez trouxe o jogo de volta ao que era. Medir sempre o jogo inteiro.
- Medir custo com a máquina ocupada engana. `ferramentas/movimento.py` mede o movimento; para o custo, repetir as mesmas fases e ficar com o menor tempo de cada uma.
