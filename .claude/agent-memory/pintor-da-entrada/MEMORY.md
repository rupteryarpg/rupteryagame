# Memória do pintor da entrada

## Pedidos do dono, nas palavras dele
- (24/12/2026) "quero que você crie a cena da tela de login no estilo artístico que te mandei", "usar nossos bonecos pixel art como referência para a moldagem da cena contra o minotauro".
- (24/12/2026) Mago ataca, a Clériga cura o Guerreiro, o Guerreiro defende com o escudo e o Minotauro ataca.
- (24/12/2026) Segunda referência, com quatro aventureiros na mata: "quero que você aprenda ele para gente criar nossos personagens", "checklist de cada detalhe, os rostos, cores, cabelos, tudinho".

- (24/12/2026) Cena nova, no lugar da luta com o Minotauro: "gerar os 4 heróis, um anão preparando o machadão, guerreiro, Clériga e mago, olhando para frente, preparados para atacar como se o jogador fosse ser enfrentado por eles; o mago preparando magia, luzes na mão da Clériga, Guerreiro posicionando escudo". "Ambiente é noite e eles estão em umas ruínas quase igual na imagem com uma fogueira". "Você não vai criar pixel arte né?"

## Recusado (não repetir)
- (24/12/2026) A cena da entrada em pixel art: "não pedi nada em pixel art pra você aqui".
- (24/12/2026) A pintura realista dos quatro heróis: "não está parecida com as cores", "a nossa tá real demais, quero algo como desenhos de 1980, como pôster de filmes de terror dos anos 70-80", "não quero realismo". Mandou cinco ilustrações da época.

## Aprovado
- (24/12/2026) Desenho B, lua azul: "Gostei mais da B, pode criar a movimentação, pode usar inclusive os VFXs que já temos para auxiliar, a fogueira, as nuvens, sabe? Tipo looping de jogo de cardgames, TCGs online".

## Cena viva (24/12/2026, aprovada: "Pode colocar o loop na tela inicial do jogo"; no ar)
- Versão grande da B: 259 créditos, 2048 × 1152, geração `SKnyRe84HEhRPUTIdW2b`, nó `YxM2nQIAa7KhlbWWEgS5`. Guardada em `src/web/ferramentas/entrada-viva/cena.webp`: não gerar de novo.
- Régua: 0 medidas fora.
- Movimento feito por código, em camadas ([entrada-viva.js](../../../src/web/entrada-viva.js)); como refazer em `src/web/ferramentas/entrada-viva/LEIA.md`.
- O que funcionou: recortar cada peça com o SAM e refazer o fundo com o LaMa (nenhum gasta crédito); pálpebra feita com a pele do próprio rosto; chama da pintura subindo em duas fases, com a chama do nosso `fire/campfire` alisada por trás.
- O que não funcionou: raio do cajado até a mão passando na frente do rosto do Mago (riscava a cara); pálpebra de cor chapada (parecia adesivo); canvas herda `image-rendering:pixelated` do jogo, precisa de `auto`.
- (24/12/2026) O dono viu o que eu deixei passar: "o braço do guerreiro está ao contrário". Era uma mão direita num braço esquerdo. Na primeira correção mexi também no antebraço e na espada, e ele pediu: "do jeito que estava é só reposicionar a mão na espada, virar ela". Ficou só a mão refeita, por código e sem crédito, com os dedos do Mago espelhados. **Corrigir só o que ele apontou.** **Conferir sempre em toda pintura gerada: de que lado é cada mão (polegar, dorso, palma) e se o braço que a segura é o mesmo.**
- (24/12/2026) No computador do dono a cena ficava parada: o Windows dele tem os "Efeitos de animação" desligados e o código parava tudo por causa disso. Agora roda uma versão calma (sem balanço de câmera nem clarão). Placa dele: RX 6600, 2 ms por quadro.
- Janela do login: em tela alta as bandeiras foram para a beira de baixo, para a fogueira aparecer. Em pé, heróis em cima e fogueira embaixo.

## Rascunhos no estilo certo (24/12/2026; escolhida a B)
Mesmo fluxo, 1280 × 720, 31 créditos cada, só com texto. O texto que funcionou está nos nós.
- A, fogueira (`WsK0UhzXTxpo7autimiR`, nó `pUUatixjMZ6adcVGn8eX`): cores mais quentes. Erros: elmo do Anão sem viseira, espada no centro, escudo com umbigo de metal.
- B, lua azul (`EnUorzclEMSSJolzwWPU`, nó `nRIG5Uw9EPZ9bra2c9ow`): luz turquesa na pele, elmo e escudo do jogo. Erros: azul forte demais (já corrigido por código), Mago e Clériga perto demais do centro, ponta da espada cortada.
- Na versão grande: Mago e Clériga para fora, atrás do Anão e do Guerreiro; mãos com magia longe da janela; espada inteira.

## Pintura realista dos quatro heróis (24/12/2026, RECUSADA)
Gerada com o sim do dono, 259 créditos, 2048 × 1152. Fluxo `XsRfdcAjiuvKAvfBKDOT`, geração `CJv7H6zvGhmmNkVTP4Eo`.
- Passou no olho: os oito olhos à vista, mãos com cinco dedos, Clériga loira, luz azul no Mago, fogueira contra a noite azul, e os quatro rostos livres com a janela do login por cima em 1280 × 720 e 844 × 390.
- A janela cobre parte da segunda lâmina do machado.
- Régua: 13 medidas fora, quase todas por pouco. A luz da pele é menos amarela que na referência e a mata tem detalhe demais.
- Testado e largado: puxar a luz da pele para o amarelo por código acerta a régua, mas deixa o cabelo da Clériga laranja. Vale o olho.
- Falta: versão em pé, camadas e animação.

## Primeira pintura da cena (24/12/2026, sem aprovação)
Medida na prévia de 1024 × 576: 20 dos 43 números fora da faixa.
- Fica: disposição das figuras, centro livre para a janela, poses, capa, armadura do Guerreiro, mãos do Minotauro.
- Rosto: os quatro estão de perfil ou quase, então os olhos mal aparecem. É a maior diferença para o estilo.
- Pele: sem o laranja forte do meio-tom (42, faixa 44 a 66), e na Clériga e no Minotauro a luz tem quase a mesma cor da sombra (giro 11, faixa 15 a 46).
- Cabelo da Clériga: em fios finos, não em fitas, e desbotado (39, faixa 43 a 62), e puxou para o ruivo; no jogo ela é loira.
- Barba do Mago: cinza (24, faixa 28 a 46).
- Machado e fivelas: cinza e marrom foscos; o machado quase não espelha cor (8, faixa 18 a 92).
- Fundo: 66% quase preto (até 45) e só 11% de cor fria na tela (15 a 35).
- Magia: o cristal azul não acende a mão nem a manga do Mago.
- Lâmina do machado encostada na borda de cima.
