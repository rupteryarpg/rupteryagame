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
- [ ] Gente veste o corpo de um herói: `arte/gente/heroi.py` lê o quadro do Cavaleiro, do Viking, do Monge, da Clériga ou o boneco do Arqueiro, e `arte/gente/vestidos.py` e `vestidos2.py` trocam cabeça, roupa e objeto. Criatura (alien, sapo, cogumelo) sai das peças de `arte/gente/vulto.py` e entra em `arte/gente/povo.py`.
- [ ] `python3 ferramentas/corpo.py` sem `FORA` e sem `SEM A MARCA`: pernas na distância das dos heróis ([regua-corpo.json](regua-corpo.json)) e o que é de cada um em todos os quadros ([marcas-dos-moradores.json](marcas-dos-moradores.json)). Olho no molde do dos heróis, sem `OLHO FORA DO MOLDE`. Rosto na proporção deles, sem `ROSTO FORA`: até 4 linhas de testa, nada de pele além do olho da frente, contorno fechado. `corpo.py prova` reprova o pirata, o olho e a cabeça do taverneiro que o dono recusou.
- [ ] `parecido.py tiras <pasta>` dá zero: nenhuma peça solta no meio do laço e nenhum pé que some.
- [ ] O agente [revisor-do-padrao](../.claude/agents/revisor-do-padrao.md) olhou e respondeu `parecido`. Número dentro da faixa não basta.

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
- [ ] HUD no celular: `node ferramentas/hud-celular.cjs` sem nenhum botão coberto, em pé e deitado.
- [ ] Dano, vida, mana e cura em número inteiro, na tela e por dentro; chance e porcentagem com uma casa no máximo (3,5%): `node ferramentas/sem-decimais.cjs` joga com cada classe e confere.
