# Régua de arte do Rupterya

Pedido do dono em 23/12/2026: medir todo trabalho com uma régua (tileset, sprite de item, laço animado), comparar sempre com as referências para ver o que melhorar e seguir um checklist de passos. Vale para qualquer arte nova ou refeita, de quem quer que seja.

A régua é `python3 src/web/ferramentas/regua.py`. Ela mede a peça e mostra, número por número, a faixa das referências e o que o dono já recusou. As faixas ficam em [regua.json](regua.json) (só números: as imagens de terceiros não entram no Git). Um número fora da faixa mostra onde olhar; quem decide é a comparação lado a lado.

## De onde vem a régua

| Peça | Referência | Modo |
| --- | --- | --- |
| Cenário e tileset | Imagens que o dono mandou (vale com pinheiros, campo enevoado), High Forest da Anokolisa no itch.io, tileset Ancient Ruins (Rafael Matos) e os trechos do jogo que já estão no padrão novo | `cena` |
| Item e ícone | Folha original de itens do jogo, linhas 0 a 13 (168 ícones) | `item` |
| Personagem e monstro | Pacote RPG/Fantasy Characters (Mattz Art), que dá o traço do jogo | `boneco` |
| Laço animado | Parado e andar do mesmo pacote | `laco` |
| Efeito (magia, golpe, projétil) | Os 244 efeitos originais da biblioteca pixelfx (MIT), que é o padrão escolhido pelo dono | [regua-efeito.mjs](../src/web/ferramentas/regua-efeito.mjs) |
| Ícone de habilidade | Os 192 ícones das quatro folhas que o dono mandou em 23/12/2026 | [regua-icones.py](../src/web/ferramentas/regua-icones.py) |
| Monstro sobre o chão do mapa | Os que se leem bem nos mapas atuais | `leitura` |

Referência nova que o dono mandar: `regua.py guarda <tipo> "<nome>" <imagens>`. O que ele recusar entra com o nome começado por `recusado`.

## Checklist, para toda peça

1. **Escolher 2 ou 3 referências** da tabela, do mesmo tipo e tamanho da peça.
2. **Medir a referência e o rascunho** com a régua, antes de dar acabamento.
3. **Pôr lado a lado**, no mesmo tamanho de pixel e sobre o fundo do jogo (`regua.py lado`), e olhar a imagem.
4. **Escrever em uma linha o que a referência faz melhor**: silhueta, luz, material, contorno, camadas, ritmo.
5. **Corrigir isso** e medir de novo.
6. **Ver no jogo rodando**, no computador e no celular em pé, perto do herói.
7. **Entregar com os números** finais e o que a comparação fez mudar. Fora da faixa só com motivo escrito.

### Cenário e tileset
- [ ] `reta` até 4,6: nada de muro, degrau ou margem correndo reto (os recusados tinham de 7,7 a 15).
- [ ] `repete` até 21,6: nenhuma coluna, árvore ou pedra igual a outra na mesma tela.
- [ ] `chapado` até 18 e `detalhe` de 12 a 32: nem papel, nem ruído.
- [ ] Céu, longe, meio, chão e primeiro plano separados pela cor; moldura escura nas laterais.
- [ ] Chão encontra o fundo com capim, pedra e sombra, sem linha.
- [ ] Nada em pé acaba em linha reta: pedra, terra, neve ou capim cobre o pé de coluna, cristal, árvore, estátua e nave (`cristal_grande(pe=)`, `bloco`, `mato_no_pe`).
- [ ] Montanha, torre e cidade ao longe têm três tons ou mais, com lado claro e lado escuro, e chegam até o chão. Triângulo de uma cor só parece papel.
- [ ] Cada trecho tem marcos só dele: nenhum volta no trecho seguinte. No máximo quatro tufos de cristal por tela, e de formas diferentes.
- [ ] O gerador dá o mesmo arquivo toda vez que roda (nada de percorrer `set`): senão o selo cai sem mudança de verdade.
- [ ] Na folha às cegas, os mesmos bonecos de medida em todas as telas.
- [ ] `leitura` de cada monstro do mapa sobre o chão onde ele nasce (`ferramentas/leitura.py` mede o mapa inteiro de uma vez): `corpo` 15 ou mais e `silhueta` 67 ou mais; `claro` abaixo de 12,4 só passa quando a cor separa (`corpo` 27 ou mais). Se não passar, muda o chão ou a cor do monstro ([variantes-cor.js](../src/web/variantes-cor.js)).

### Item e ícone
- [ ] Ocupa 28 a 32 px no maior lado, como os originais.
- [ ] 12 a 16 cores, contorno escuro fechado, luz de cima e da esquerda.
- [ ] `mancha` até 21% e `solto` até 15%: material com brilho, meio-tom e sombra, sem ponto perdido.
- [ ] Reconhecível a 32 px, na mochila, ao lado de um item original do mesmo tipo.

### Personagem e monstro
- [ ] Altura perto da do herói (uns 40 px; pequeno de propósito, nunca menos de 32).
- [ ] `valores` acima de 130: a luz do corpo se destaca da sombra.
- [ ] Olha para a direita, tem caminhada própria e o pé não sai do lugar.

### Laço (água, chama, planta, efeito, bicho)
- [ ] `emenda` até 1,9: a volta do último quadro ao primeiro não aparece.
- [ ] `tranco` até 3,1: nenhum quadro salta (piscada é a exceção).
- [ ] `mexe` de 12% a 66% da peça por quadro; `parados` 0 ou 1; `pe` no lugar.
- [ ] Cenário inteiro: perto de 9% da tela mudando por quadro (`ferramentas/movimento.py`).
- [ ] Personagem ou morador em movimento: `ferramentas/ritmo.py` sem `FORA`, e o filme dentro do jogo (`ferramentas/filme-cidade.cjs`) visto quadro a quadro ao lado de um herói. Folha parada não vale como prova de movimento.
- [ ] Casa, porta e janela: `ferramentas/encaixe.py` sem `FORA`, e cada fachada vista dentro do jogo em 1x e em 4x.

### Morador e personagem: parecido com o que está no ar (24/12/2026)
`python3 -I ferramentas/parecido.py gente <pasta>` e `parecido.py mapa <pasta>` comparam a peça com 22 personagens e 44 trechos de mapa medidos pixel por pixel; os números ficam em [regua-parecido.json](regua-parecido.json) e a faixa vai do 5º ao 95º percentil, com 10% de folga.
- [ ] `parecido.py prova` reprova os dois exemplos de `referencias/reprovados/`. Se não reprovar, a régua quebrou.
- [ ] Cabeça até 39% da altura e até 36% de largura; pés afastados; tronco virado; olho de herói, nunca dois pontinhos.
- [ ] Morador da cidade sai dos pacotes de personagem da GandalfHardcore, por `arte/moradores/exporta.py`, no tamanho dos heróis (escala 1, uns 44 px): pedido do dono em 25/12/2026, no lugar dos que eram desenhados por código. Nada de bicho, robô ou criatura passeando na cidade. Gente das quests continua nas peças de `arte/gente/vulto.py`, com as marcas da cabeça em `arte/gente/marcas.json`.
- [ ] `python3 ferramentas/corpo.py` sem `FORA` e sem `SEM A MARCA`: pernas na distância das dos heróis ([regua-corpo.json](regua-corpo.json)) e o que é de cada um em todos os quadros ([marcas-dos-moradores.json](marcas-dos-moradores.json)). Olho no molde do dos heróis, sem `OLHO FORA DO MOLDE`. Rosto na proporção deles, sem `ROSTO FORA`: até 4 linhas de testa, nada de pele além do olho da frente, contorno fechado. `corpo.py prova` reprova o pirata, o olho e a cabeça do taverneiro que o dono recusou.
- [ ] `parecido.py tiras <pasta>` dá zero: nenhuma peça solta no meio do laço, nenhum pé que some e nenhum enfeite de cor viva que pisca (o pior do que está no ar tem 4 por laço).
- [ ] O que ele leva na mão e nas costas se reconhece no tamanho do jogo e também pintado de preto. Rolo de papel tem lado reto e topo chato, 1 px escuro entre ele e a mão, e nunca a cor da pele ou da manga: senão vira braço, dedo ou pata (foi o erro da Cartógrafa e do Aprendiz em 24/12/2026).
- [ ] Vidro, joia e lente não têm a cor da íris perto do rosto: o personagem fica com quatro olhos.
- [ ] Não lembra personagem famoso de outra obra. Cabelo, faixa, olho e roupa se olham juntos.
- [ ] O agente [revisor-do-padrao](../.claude/agents/revisor-do-padrao.md) olhou e respondeu `parecido`. Número dentro da faixa não basta.

### O que já foi aprovado (24/12/2026)
`python3 ferramentas/aprovado.py` mede a peça contra o que está no ar: chefe, monstro, laço, janela, texto, luta e cenário. Os números ficam em [regua-aprovado.json](regua-aprovado.json) e só mudam (`mede`) depois que o dono aprova e a peça vai ao ar. Gente e mapa passam também pela `parecido.py`, acima.
- [ ] Peça que boia em volta do bicho volta ao mesmo lugar no fim do laço: a `emenda` não vê uma ilha que pula 70 px. Um contorno só, de 1 px, também nela.
- [ ] A área do golpe acende 0,9 s ou mais antes de ferir, e o sentido de um giro se vê antes do primeiro golpe. O auge da pose cai no quadro do dano.
- [ ] O golpe mirado em quem está na mesma coluna do chefe sai igual em todas as telas: o lado vem da vez (`par`), nunca de para onde ele olha em cada tela.
- [ ] Nada cobre a barra nem a frase do chefe, em nenhuma das três telas.
- [ ] O estouro cai em cima de uma casa que bateu, nunca no céu nem fora do chão.
- [ ] Num chefe que é um olho, só a pálpebra se mexe (fecha, abre e pode abrir mais no golpe). A íris e a pupila têm sempre o mesmo tamanho.
- [ ] Prova do "justo": todas as classes vencem sozinhas no nível da quest, com peça comum e a quantidade de poções que a fala de entrada manda levar (`ferramentas/luta-quest.cjs`).
- [ ] Chefe em planos limpos de cor: `mancha` de 4 a 8,1 e sem pontilhado no corpo. Lado a lado com o Minotauro e o Grifo em 4x.
- [ ] Bicho com cor trocada (variante) continua deixando ver olho, boca e pata, e aparece no chão onde nasce (`regua.py leitura`).
- [ ] Cenário: a beira do horizonte tem pedra ou capim de ponta a ponta, também nos dois fins do trecho. Em nenhum lugar o chão encosta no céu por 40 px seguidos.
- [ ] Cenário: nenhuma peça acaba reta no alto. Se mais de 12 px encostam na primeira linha do próprio desenho, faltou folga em cima. Confira também na tira alta (`prova-cena.cjs <cenas> -130 tirape`): árvore e coluna cortadas só aparecem no celular em pé.

### Efeito (magia, golpe, projétil, chefe)
Quem faz é o agente [criador-de-vfx](../.claude/agents/criador-de-vfx.md). A base de todos é a pixelfx, em `src/web/arte/pixelfx/`.
- [ ] Existe na biblioteca? Então é o dela, com cor, tamanho e ritmo nossos ([efeitos-lista.mjs](../src/web/arte/efeitos-lista.mjs)). Não existe? Criado em `rupterya/`, no mesmo contrato.
- [ ] `check.mjs rupterya/<nome>` sem `fail`: cabe na tela dele, termina limpo ou fecha o laço, não é sorteado a cada vez.
- [ ] `node ferramentas/regua-efeito.mjs <nome>` dentro da faixa: `chapado` até 79 no golpe e 41 no laço (linha e luz, não massa de tinta), `claro` 1,9 ou mais, `brilho` 6,8 ou mais, `tons` 13 ou mais, `ataque` até 67 (bate rápido, some devagar), `sobra` até 0,2, `emenda` até 1,4. Os números ficam em [regua-efeito.json](regua-efeito.json).
- [ ] Quadro por quadro em `ferramentas/prova-efeitos.mjs`: nada cortado na borda, impacto visível, fim limpo.
- [ ] No jogo em `ferramentas/prova-golpes.cjs`, para a direita e para a esquerda: sai da arma, mão, boca ou olho; bate no instante do dano; não tapa o herói; lê bem em chão claro e escuro.
- [ ] Lado a lado com o efeito mais parecido da biblioteca, com o que o dela faz melhor escrito e corrigido.

### Som
- [ ] Duração, volume médio e pico iguais aos dos vizinhos do mesmo tipo; laço sem estalo (`ferramentas/oficina_som.py`).

### Ícone de habilidade
- [ ] 32 × 32 px, sem moldura própria (quem emoldura é a casa da doca), com o fundo na cor do golpe: aço, fogo, gelo, sagrado, sombra, natureza, vento.
- [ ] Um desenho só, grande e reconhecível, virado para cima e para a direita, com fio claro e contorno escuro.
- [ ] `python3 ferramentas/regua-icones.py`: `vivo` 46 a 82, `luz` 72 a 159, `salto` até 166, `fio` até 11,3, `detalhe` 21 a 47, `centro` -80 a 71. São as medidas de 9 em cada 10 das referências ([regua-icones.json](regua-icones.json)).
- [ ] `igual` até 72 dentro da mesma classe: dois golpes do mesmo herói não se confundem na barra.
- [ ] Visto na doca do computador (72 px) e no celular (54 px), ao lado dos outros quatro da classe.

### Interface
- [ ] Só peças do kit de ferro e ouro (`arte/ui/ferro.py`): 1 px da arte = 2 px na tela, 1,5 em tela pequena, 1 no celular. Nada de borda arredondada, sombra difusa ou degradê liso.
- [ ] Letra Jersey nos textos e Jacquard nos títulos; nenhum texto na letra do sistema.
- [ ] Botão grande na tecla, botão pequeno na plaqueta: o texto não encosta na borda nem quebra em três linhas.
- [ ] Ação principal em ouro, perigo e fechar em rubro, desligado apagado; a escolhida fica acesa.
- [ ] Vida, mana e XP legíveis sem ler o número: cor, altura do líquido e pulso abaixo de 30%.
- [ ] Fotografar em 1280 × 720, 1366 × 641, 1920 × 969, 390 × 844 e 844 × 390: mesmo tamanho de letra, mesma borda, nada cortado, nada por cima do herói, da ficha ou do resumo da hunt.
- [ ] HUD no celular: `node ferramentas/hud-celular.cjs` sem nenhum botão coberto e nada em cima do herói (nome, vida e corpo), em pé e deitado, até 667 × 375.
- [ ] Ícone no relevo de `arte/ui/relevo.py`: contorno preto fechado, de 4 a 6 tons, em 2 px por pixel (1 px em tela baixa). O que já existe na barra é reaproveitado, não redesenhado.
- [ ] O botão da ação principal fica preso no pé da janela e aparece sem rolar em 844 × 390 e 667 × 375 (`aprovado-tela.cjs` acusa o escondido). O que rola tem seta.
- [ ] O toque que abre a janela não escolhe nada dentro dela. Fechar devolve o jogo como estava, com o Auto ligado se já estava.
- [ ] Retrato em moldura: 1 px do desenho = 2 px da tela (`LateralGente.retrato`).
- [ ] Dano, vida, mana e cura em número inteiro, na tela e por dentro; chance e porcentagem com uma casa no máximo (3,5%): `node ferramentas/sem-decimais.cjs` joga com cada classe e confere.
