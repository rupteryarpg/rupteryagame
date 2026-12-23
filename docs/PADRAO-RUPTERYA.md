# Padrão de arte e desenvolvimento do Rupterya

Este guia registra as escolhas que dão unidade ao jogo. O [mapa do projeto](../src/web/MAPA-DO-PROJETO.md) localiza as implementações e a [arquitetura](../ARCHITECTURE.md) explica os contratos. Os caminhos curtos abaixo partem de `src/web`.

Quando uma referência antiga divergir de uma decisão mais recente, siga a última decisão aprovada. Para saber o que existe, confira o código carregado, os dados e a tela em execução. Uma prancha de estudo pode incluir heróis fora da seleção ativa, estatísticas de exemplo e acabamentos já substituídos.

## Direção de arte

A referência é um MMORPG de fantasia sombria visto de cima, em pixel art 16-bit. O jogador precisa reconhecer uma arma, um perigo e a passagem pelo mapa mesmo com o personagem em movimento.

- **Escala.** A grade do mundo usa 32 × 32 px. Respeite a resolução de origem de cada folha, inclusive tiles de 16 px exibidos em dobro. Use escala inteira quando possível, `image-rendering: pixelated` no CSS e `imageSmoothingEnabled = false` no Canvas. Prefira WebP sem perdas ou PNG com transparência.
- **Desenho.** Observe um vizinho no próprio mapa antes de escolher textura, luz e espessura do contorno. Use sombras em blocos, contraste na silhueta e luz nas bordas que distinguem materiais. Evite chibi, volumes de 3D, aerógrafo, halos difusos e contraste tão baixo que esconda o caminho.
- **Personagens.** Conserve proporções, direção do olhar, arma e distância dos pés ao chão. Verifique repouso, caminhada e golpe quadro a quadro. Calcule o recorte para o ciclo inteiro, mantenha um ponto de apoio fixo e deixe espaço para arma, tecido e magia. Confira a troca de aparência.
- **Composição.** Dê profundidade com piso, vegetação, cantos e sombras do próprio conjunto. Deixe uma área tranquila atrás de texto e personagem. Evite repetir bandeiras, runas, brasões e luzes em todas as superfícies. O altar aprovado não tem velas nem tochas.
- **Origem.** Procure primeiro no atlas, nas folhas e nos pacotes autorizados do projeto. Referências externas ajudam a entender escala, desenho e ritmo. Confira a licença antes de incorporar material. Para efeitos, siga o [guia de VFX](../src/web/assets/VFX%20Effects/README.md).

### Santuário e habilidades

![Santuário usado na seleção de heróis](../src/web/arte/entrada/santuario.webp)

O guia de heróis é público. Para jogar, mantenha login antes da escolha do personagem. Veja [entrada.js](../src/web/entrada.js), [moba.js](../src/web/moba.js) e [lobby-skin.css](../src/web/lobby-skin.css). No santuário de 360 × 240, apoie o centro dos pés em 50% da largura e 61% da altura. No computador, preserve lista, palco e ficha. No celular, empilhe os três sem esconder a ação principal.

Em habilidades, confirme a classe e a tecla em [arts.js](../src/web/arts.js), siga a execução do golpe e confira `fichas` em [ability-ui.js](../src/web/ability-ui.js). Dê prioridade ao efeito real. Mostre dano, defesa, cura ou controle conforme o caso, alcance ou formato em SQM, custo e recarga. Diferencie estimativa de valor garantido. Verifique se os ícones e as teclas ATK, Q, E, R, F e H correspondem ao que acontece em jogo.

## Interface de madeira

Use [oficina.css](../src/web/oficina.css) como referência para inventário, lojas, guilda, rankings, chefes, caçada e novas janelas. O acabamento em madeira substituiu o fundo vinho. Reaproveite os materiais de [arte/entrada](../src/web/arte/entrada) e os cantos que mantêm o tamanho enquanto o centro se estende.

| Uso | Material e variável |
| --- | --- |
| Painel e cabeçalho | Carvalho `--of-chapa` e nogueira `--of-veios` |
| Moldura, divisórias e espaços | Bronze `--of-rim`, encaixe `--of-casa`, sombra `--of-noite` |
| Ação principal e secundária | Mel `--of-mel` e noz `--of-tecla` |
| Texto, destaque e apoio | Marfim `--of-papel` #ffefd4, ouro `--of-ouro` #ffe2a1 e névoa `--of-nevoa` #e2caac |
| Ganhos e confirmação | Menta `--of-menta` #92ead1 |

Use Jacquard nos títulos com espaço e Jersey em botões, valores e textos pequenos. Teste “Inventário”, “Atributos”, “Poções” e números longos. Diferencie seleção, foco de teclado, pressionado, indisponível e ação destrutiva pelo contorno, contraste e texto. Mantenha a ordem, os filtros e os destaques pessoais do ranking, com medalhões para os três primeiros. Em chefes, preserve acesso a horários, recompensas, ajuda e entrada em grupo.

**HUD.** Mantenha o centro do mapa livre. No computador, retrato, nível, vida e mana no alto à esquerda, alvo no alto ao centro e minimapa à direita. XP, habilidades, atalhos e poções ficam numa faixa curta no rodapé. Preserve o arraste de cada bloco, atalhos e posições salvas. No toque, mantenha o direcional e os comandos ao alcance dos polegares. Confira [hud-rpg.js](../src/web/hud-rpg.js), [hud-acabamento.css](../src/web/hud-acabamento.css), [teclas.js](../src/web/teclas.js) e [mobile-hud.css](../src/web/mobile-hud.css).

### Inventário, itens e Poder

O personagem aparece entre as duas colunas de equipamento. A mochila fica ao lado desse conjunto quando há espaço. A ordem de cima para baixo é fixa.

| Posição | Esquerda | Direita |
| --- | --- | --- |
| 1 | Capacete | Arma |
| 2 | Peitoral | Escudo ou mão secundária da classe |
| 3 | Luvas | Colar |
| 4 | Coxa | Anel |
| 5 | Botas | Segundo anel |

- Em [armory.js](../src/web/armory.js), `drawPaper` monta a janela. Em [inventario.js](../src/web/inventario.js), `animarHeroi` usa o repouso real da aparência ativa, a 6 quadros por segundo. O fundo do sprite é transparente. O santuário pertence à seleção. Respeite pausa manual, movimento reduzido e janela fechada, minimizada ou oculta.
- O **Poder** fica na placa sob os pés. Reutilize `Armory.meuPoder()`, que usa a ficha online do herói ativo ou os atributos locais. Confira `poderDe` em [poder.js](../src/web/poder.js) e `prever` em [rpg-system.js](../src/web/rpg-system.js) para entender o efeito de nível e equipamento. A escala visível vale dez vezes a pontuação inteira da API. Use a mesma conversão no ranking e na inspeção. A placa abre Atributos. Mostre o antes e o depois da troca com sinais, além das cores. Evite fórmula paralela ou valor repetido no rodapé. Teste ao equipar, retirar e trocar de personagem.
- Preserve abas, quantidade usada e capacidade, nome, classe, nível, vida, mana, comparação, encaixes, ouro, Poeira Estelar e ações contextuais. Confira item incompatível, bolsa cheia, pilha de 100 e dois anéis. A placa e o sprite devem caber sem cobrir os dez espaços.

| Fundo de cima para baixo | Ordem do catálogo |
| --- | --- |
| ![Seis fundos reais de raridade](../src/web/arte/entrada/raridades.webp) | 1. Comum, cinza<br>2. Incomum, verde<br>3. Raro, azul<br>4. Épico, violeta<br>5. Lendário, âmbar<br>6. Mítico, carmim |

O ícone de 32 × 32 fica sobre o encaixe de 42 × 42. Preserve as marcas nos cantos e o nome da raridade no detalhe. Marfim indica seleção e madeira vazia indica vaga. Mantenha livres os encaixes à esquerda e a contagem à direita.

Os efeitos seguem o material e a forma. Faça uma sombra passar pelo cajado, um arco elétrico percorrer o fio da espada ou um reflexo atravessar a faceta da joia. Compare o primeiro quadro com o ciclo completo. O item precisa ser identificável com a animação pausada. Veja [gerador de efeitos](../src/web/arte/itens/vivos.cjs), [joias.js](../src/web/joias.js) e [armory.css](../src/web/armory.css). A faixa atual tem 32 quadros em 3,2 s. Só regenere as folhas alteradas, revisando o resultado e a licença dos insumos.

## Mundo e editor F2

- O mapa jogável e o exportado precisam concordar. Confira a chave da área no [mapa do projeto](../src/web/MAPA-DO-PROJETO.md#mapas), edições salvas e dados iniciais antes de substituir qualquer mapa. Preserve o pincel retangular, o espelhamento com R, as direções disponíveis, a aba de portais, os pontos de surgimento, a colisão e a exportação.
- **Passagens.** Na estrada entre Cidade e Arredores, atravesse a pé nos dois sentidos. Para andares, confira o vínculo, o destino, a arte da chegada e a volta. O Olimpo atual é `olimpo`, distinto do legado `olympus`. Sobe ao Céu e desce ao Estige. O caminho ao Hades continua pelas Muralhas. Evite o portal errado na chegada e o retorno imediato em ciclo. Veja `roadCross` e `travel` em [game.js](../src/web/game.js) e `portalLink` em [editor.js](../src/web/editor.js).
- **Cidade.** Confira a fundação, o caminho até a porta, o interior e o telhado aberto e fechado. Tire vegetação de dentro dos prédios. Preserve os vendedores e o atendente do balcão da Casa de Caça. Evite bandeiras ou fachos de luz sobre as portas. Confira [editor-mount.js](../src/web/editor-mount.js) e os sons por região em [audio.js](../src/web/audio.js).
- **Biomas.** Nas áreas da família Flying, mantenha a água animada do conjunto, escurecida onde couber. Respeite mapas com arte própria. Dê espaço entre lápides e use névoa e pontos de luz discretos no cemitério. Verifique a catacumba para o Ossuário, o Cavaleiro sem Cabeça e a saída pela estrada. Mantenha o nome Grandes Estepes Orc. Aumente a presença de olhos, ossos e rocha infernal conforme a descida, preservando o piso caminhável.

## Programação e persistência

- `update` cuida da simulação e `render` desenha. Baseie tempos em `dt` ou `worldTime`. Para a aba oculta, verifique `Fundo` em `game.js`, sincronização e retomada. Teste Alt+Tab, reconexão, perda de foco e duplicação de recompensas. Progresso em segundo plano e imagem capturada pelo OBS são verificações distintas. Uma aba oculta pode parar de desenhar.
- O servidor valida o que afeta economia e combate. Siga a operação do cliente em [world-online.js](../src/web/world-online.js) até a função SQL, a revisão retornada e a atualização da ficha. Em mudanças de catálogo, confira o gerador e os dados resultantes. Preserve a compatibilidade com personagens existentes.
- O **F4** separa monstros locais de teste e mudanças persistentes. Em **Criar itens na mochila**, a busca e os filtros levam a **+ Mochila**. O catálogo oferece itens básicos sem Premium, de 1 a 100 unidades por pedido. [dev-item.sql](../src/web/servidor/dev-item.sql) valida as duas contas Dev autorizadas, a sessão e o próprio personagem ativo. Preserve capacidade do lote inteiro e encaixes via `guardar`. Teste recusa para conta comum, outro personagem, quantidade inválida e falta de espaço. Se faltar confirmação, confira a mochila antes de repetir.
- **Dois bancos.** As prévias e o computador usam o banco de teste; mudança de banco vai primeiro para ele (`montagem.rodar` de [montar-teste.sql](../src/web/servidor/montar-teste.sql)) e só com aprovação para a produção. Erros do navegador e o botão **Bug** chegam em `rp_pixel_private.relatos` ([relatos.js](../src/web/relatos.js), [relatos.sql](../src/web/servidor/relatos.sql)). O editor F2 aparece no endereço oficial só para a conta do dono.
- Teste alterações de banco com dados descartáveis. Registre migração e reversão. A publicação do cliente não executa SQL. Uma autorização antiga para uma operação específica não autoriza ampliar acesso nem apagar dados.

<a id="comparacao"></a>
## Comparar a versão anterior e a nova

Os testes abaixo usam simuladores ou banco local. Servir `dist` manualmente e a prévia da Vercel conectam ao banco de teste (`rupteryagame-teste`, com o selo "BANCO DE TESTE" na tela); só os endereços oficiais de [banco.json](../src/web/banco.json) usam a produção. Evite contas reais nos ensaios.

Com Node.js 20 ou superior, comece na raiz. A instalação das dependências de teste e do Chromium só é necessária quando faltarem.

```sh
cd src/web
npm install --prefix servidor/teste
node servidor/teste/node_modules/playwright/cli.js install chromium
```

Para o teste de entrada encontrar o Playwright instalado nessa pasta, use `export NODE_PATH="$PWD/servidor/teste/node_modules"` em Bash ou `$env:NODE_PATH = (Resolve-Path ./servidor/teste/node_modules).Path` no PowerShell. Se já houver Chromium compatível, a variável `CHROMIUM_PATH` aceita o caminho do executável.

Na pasta `src/web`, rode antes e depois da alteração visual.

```sh
npm test
node servidor/teste/referencias.cjs
npm run test:navegador
```

1. `npm test` recompila os fontes e confere o site, os mapas e a exportação. Gere as capturas sempre após o build.
2. [referencias.cjs](../src/web/servidor/teste/referencias.cjs) abre o jogo em Chromium com PGlite em memória. Cada execução informa uma nova pasta temporária com seis PNGs. Compare os pares de seleção, HUD e inventário em 1440 × 900 e 390 × 844. O Pyromancer de teste usa equipamento inicial e leva as seis raridades na mochila. NPCs e efeitos do cenário podem mudar de posição.
3. Cada PNG registra um instante do jogo em movimento. Para verificar os ciclos, use o teste de navegador e confira **Interface → Animações de itens e lojas** com e sem movimento reduzido. O controle do personagem em Equipado é independente. Teste teclado, toque, redimensionamento e orientação horizontal. Verifique acentos, valores, foco e botões.
4. Para mudança de regra, rode também `npm run test:servidor`. Se alterar dados de item, criatura, classe, habilidade ou mapa, siga o [procedimento do catálogo](../ARCHITECTURE.md#como-o-servidor-decide) e revise as diferenças antes de publicar.

## Como manter este guia vivo

Registre a próxima decisão aprovada na seção correspondente, substituindo a orientação superada. Ligue a decisão ao arquivo que a implementa e a uma forma de conferi-la. Guarde informações transitórias, como links de prévia e resultados de testes, na entrega da tarefa.

Ao publicar, confira a branch e o commit da Vercel e compare `dist/versao.json` com o `/versao.json` do endereço em avaliação. Se a prévia estiver protegida por login, indique essa limitação. Aguarde aprovação da prévia antes de integrar na produção.

## Visão lateral (pedido do dono em 22/12/2026, em prévia)

- O jogo passa para mapa de lado: chão em 60% da tela, fundo nos 40% de cima, movimento por casas.
- O herói é a régua. Cenário, moradores e monstros usam o mesmo tamanho de pixel que ele; nada ampliado em dobro.
- A base inicial é a casa do jogador. Os moradores ficam só com as mesas da própria arte, sem balcão na frente.
- Mapas antigos ficam fechados até serem refeitos nesta visão.
- Nenhum portal nos mapas novos, por enquanto. Para voltar, botão IR PARA CASA, que funciona após 20 segundos sem luta: quem bate ou apanha, de monstro ou de jogador, está em batalha e precisa ir para um lugar sem monstros (23/12/2026).
- Monstro novo: a arte entra olhando para a **direita** (muito pacote vem para a esquerda) e quem tem pernas precisa de caminhada própria, sem deslizar parado. Conferir andando para os dois lados antes da prévia.

Pedidos do dono na noite de 22/12/2026 (em prévia):

- **Caverna, oco de árvore e cripta são entrada de dungeon**, nunca ligação entre dois trechos do mesmo mapa. Entre os trechos, passagem simples e aberta.
- **Dungeon.** A entrada aparece em lugar sorteado. Lá dentro o saque é melhor, os monstros são mais fortes e todos são elite, do grau 1 ao máximo, sempre com um Premier no fundo.
- **Cenário com vida.** Nada de mapa parado: água, vento, névoa, chama e bicho se mexem. Rio com margem natural, sem faixa chapada nem corte reto.
- **Ficha do item.** Atributos com ícone e cor, separados por grupo (principal, atributos, proteções, afixos, jóias), com o que muda ao trocar. Nada de frase corrida.
- **Régua (23/12/2026).** Toda arte, item e laço animado é medido e comparado com as referências antes da entrega, pelo checklist de [REGUA-DE-ARTE.md](REGUA-DE-ARTE.md).
- **Números (23/12/2026).** São dois grupos, e cada um tem a sua regra:
  - **Dano, vida, mana e cura são inteiros**, na tela e por dentro do jogo. Dano sobe para o próximo inteiro (`paraCima`). Regeneração e roubo de vida chegam aos pedaços: some por `ganha(quem, 'hp' ou 'mp', quanto)`, que guarda a fração e entrega ponto por ponto. Não escreva `p.hp += fração`.
  - **Chance e porcentagem podem ter decimal**, com uma casa no máximo e vírgula: a jóia Média de 3,5% aparece como 3,5%. Use `porCento`. Multiplicador de vida ou dano vira porcentagem ("+60% de vida", nunca "×1,6").
  - As três funções ficam em game.js, e `float` já aplica a regra ao número que salta. Confira com `node ferramentas/sem-decimais.cjs`.
- **Chegada no PvP (23/12/2026).** Fora de casa não há área protegida. Só fica imune, por 5 s, quem chega a uma hunt com o PvP ligado; bateu em qualquer coisa, perde; a próxima só 1 min 30 s depois. Passar de trecho, entrar na dungeon e trocar de andar não dão imunidade.
- **Atalhos de poção (23/12/2026).** A barra mostra a poção que o herói tem e quantas restam, aceita arrastar da mochila e recebe a poção escolhida no bot.
