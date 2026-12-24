# Memória do criador de VFX

## Pedido do dono (23/12/2026)
- "você vai usar o pixelfx como base inclusive para os nossos que já tem, nós queremos que o modelo do pixelfx vire o protagonista, e se algum monstro não tiver o efeito, quero que você crie usando o designer e estilo do pixelfx como base, criando a checklist para ver se está dentro do padrão."
- "os bosses eu quero eles maiores mais fortes com habilidades mais bonitas."
- Isso substitui a regra antiga de usar só o PVFX Foundry.

## Regras do dono que continuam
- Magia sai da arma do personagem (cajado, mão com fogo, arco), nunca do meio do corpo. Habilidade que não é casting (pulo) segue o padrão dela.
- (22/12/2026) Olhar foto por foto para não pôr sprite errada: "Não quero sprites feias no jogo".

## Recusado pelo dono (não repetir)
- Efeito em estilo 3D, arte "pastelona" ou chapada.
- Monstro de costas ou andando invertido.
- Portal feio no mapa.

## Proposto (esperando aprovação)

### 23/12/2026: tudo na pixelfx (branch visao-lateral/pacote-2)
- 176 efeitos na lista, 86 módulos da biblioteca, 18 nossos em `rupterya/`: brado, pedra, mordida, gosma, nota, olhar, meteorito, alvo, penas, corrente, arde, sangra, chao-de-fogo, onda, jorro, lasca, crava, flecha.
- Dez classes, todos os monstros, 6 chefes com 3 habilidades, Ecos na cor deles (`nome%cor`).

Aprendido:
- Antes de tudo, veja todos os quadros do ataque: quase toda criatura já desenha o próprio corte. Pôr outro por cima dobra o golpe.
- `burning`, `electrified` e `bleeding` da biblioteca pintam uma silhueta humana branca por cima do corpo. Em monstro, usar os nossos (`arde`, `sangra`) ou `corpo:'solto'` / `'vazio'` na lista.
- Efeito que cresce com o corpo: `nome~altura`. Girado: `nome@graus` (de 15 em 15). Cor de Eco: `nome%cor`, com o brilho tingido junto.
- Clarão de abertura feito com um disco branco só fica chapado (a régua mostrou 93% de uma cor). Fazer miolo, coroa colorida e raios.
- Fora da faixa com motivo: anéis do brado, da marca do caçador e pauta das notas são pontilhados de propósito (`miudo` alto); a mordida pequena dura um décimo de segundo (`chapado` alto).

### 24/12/2026: um jeito de lutar por chefe (branch previa/chefes-mecanicas)
- Pedido do dono: "ta tudo a msm coisa", "eu quero que cada boss seja unico a sua maneira", com https://pixelfx.io/pt/ de referência.
- 20 golpes com cena própria em `efeitos-chefes.js` e uma mecânica por chefe em `chefes-mecanicas.js`. Peças (coluna, pilar, espelho, elo) recortadas da arte da própria sala.

Aprendido:
- Efeito alto na linha da frente esconde o herói: coluna de fogo e pilar só na linha de trás; na da frente, efeito baixo.
- Seta de chão em duas passadas (contorno primeiro, cor depois); numa só, o contorno come a cor.
- Área grande repinta a 13 quadros por segundo sem diferença visível e segura o ritmo do jogo.
- O Cavaleiro ficou com a chama verde das almas (`ALMA`); a área de perigo dele continua roxa para não confundir com lugar seguro. Verde no chão só quer dizer "fique aqui".
