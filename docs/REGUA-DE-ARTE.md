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

### Interface
- [ ] Comparar com a janela aprovada em `oficina.css`, em 1280 × 720 e 390 × 844: mesmo tamanho de letra, mesma borda, nada cortado.
- [ ] HUD no celular: `node ferramentas/hud-celular.cjs` sem nenhum botão coberto, em pé e deitado.
- [ ] Dano, vida, mana e cura em número inteiro, na tela e por dentro; chance e porcentagem com uma casa no máximo (3,5%): `node ferramentas/sem-decimais.cjs` joga com cada classe e confere.
