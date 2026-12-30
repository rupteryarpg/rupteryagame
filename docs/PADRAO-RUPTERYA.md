# Padrão de arte e desenvolvimento do Rupterya

Este guia registra as escolhas que dão unidade ao jogo. O [mapa do projeto](../src/web/MAPA-DO-PROJETO.md) localiza as implementações e a [arquitetura](../ARCHITECTURE.md) explica os contratos. Os caminhos curtos abaixo partem de `src/web`.

Quando uma referência antiga divergir de uma decisão mais recente, siga a última decisão aprovada. Para saber o que existe, confira o código carregado, os dados e a tela em execução. Uma prancha de estudo pode incluir heróis fora da seleção ativa, estatísticas de exemplo e acabamentos já substituídos.

## Direção de arte

A referência é um MMORPG de fantasia sombria visto de cima, em pixel art 16-bit. O jogador precisa reconhecer uma arma, um perigo e a passagem pelo mapa mesmo com o personagem em movimento.

- **Escala.** A grade do mundo usa 32 × 32 px. Respeite a resolução de origem de cada folha, inclusive tiles de 16 px exibidos em dobro. Use escala inteira quando possível, `image-rendering: pixelated` no CSS e `imageSmoothingEnabled = false` no Canvas. Prefira WebP sem perdas ou PNG com transparência.
- **Desenho.** Observe um vizinho no próprio mapa antes de escolher textura, luz e espessura do contorno. Use sombras em blocos, contraste na silhueta e luz nas bordas que distinguem materiais. Evite chibi, volumes de 3D, aerógrafo, halos difusos e contraste tão baixo que esconda o caminho.
- **Personagens.** Conserve proporções, direção do olhar, arma e distância dos pés ao chão. Verifique repouso, caminhada e golpe quadro a quadro. Calcule o recorte para o ciclo inteiro, mantenha um ponto de apoio fixo e deixe espaço para arma, tecido e magia. Confira a troca de aparência.
- **Composição.** Dê profundidade com piso, vegetação, cantos e sombras do próprio conjunto. Deixe uma área tranquila atrás de texto e personagem. Evite repetir bandeiras, runas, brasões e luzes em todas as superfícies. O altar aprovado não tem velas nem tochas.
- **Origem.** Procure primeiro no atlas, nas folhas e nos pacotes autorizados do projeto. Referências externas ajudam a entender escala, desenho e ritmo. Confira a licença antes de incorporar material.

### Efeitos

A biblioteca [pixelfx](../src/web/arte/pixelfx) é a base de todos os efeitos, dos que já existiam e dos novos (decisão do dono, 23/12/2026: "queremos que o modelo do pixelfx vire o protagonista"). O que ela não tem é criado no mesmo desenho, em `arte/pixelfx/rupterya/`, pelo agente [criador-de-vfx](../.claude/agents/criador-de-vfx.md) e o checklist da [régua](REGUA-DE-ARTE.md). A licença é MIT: o aviso de direitos autorais fica junto dos arquivos e sai na página do jogo. PVFX Foundry, VFX low poly e as folhas antigas saíram do jogo; do PVFX resta só o brilho dos ícones de itens.

### Chefes

Chefe tem de 122 a 166 px de altura, contra uns 40 do herói. Chega por um portal, salta do fundo, muda de ritmo abaixo de metade da vida (fúria) e cai com explosão e feixe de saque. Cada um tem três golpes ou mais com nome e desenho próprios, e o aviso no chão vem antes do dano.

**Cada chefe é único (pedido do dono, 24/12/2026).** Nas palavras dele: "os bosses todos fazem a mesma coisa" e "eu quero que cada boss seja unico a sua maneira, cada um com suas 'mecanicas'". Na sala, todo chefe tem uma mecânica só dele, que o grupo precisa fazer (ovos do Grifo, almas do Cavaleiro, colunas do Minotauro, espelhos da Medusa, círculo do Dragão, pilares do Senhor do Abismo). Antes de criar um golpe, confira contra os outros chefes:

- [ ] A forma e o tamanho da área não repetem os de outro golpe do mesmo chefe.
- [ ] O jogador escapa de um jeito diferente: sair da frente, chegar perto, trocar de linha, correr para longe, virar de costas.
- [ ] Puxar e empurrar têm setas no chão antes de acontecer.
- [ ] O efeito sai da arma, da mão, da boca ou do olho do chefe, na cor dele, e não tampa o herói nem o aviso.
- [ ] A mecânica funciona com 1 e com 5 jogadores, e a faixa diz em poucas palavras o que fazer.

**Chefe de quest (24/12/2026).** Fecha uma ruptura e é feito para um herói do nível da quest, sozinho e com peça comum. Segue a regra dos outros: três golpes, cada um com um jeito diferente de escapar, e a habilidade é o perigo (tira o quádruplo da mordida, com 6 s entre uma e outra). O desenho é em planos limpos de cor, sem pontilhado, como o Minotauro e o Grifo. Meça a luta com `ferramentas/luta-quest.cjs` e fotografe os golpes com `ferramentas/prova-chefe-quest.cjs`.

### Santuário e habilidades

![Santuário usado na seleção de heróis](../src/web/arte/entrada/santuario.webp)

O guia de heróis é público. Para jogar, mantenha login antes da escolha do personagem. Veja [entrada.js](../src/web/entrada.js), [moba.js](../src/web/moba.js) e [lobby-skin.css](../src/web/lobby-skin.css). No santuário de 360 × 240, apoie o centro dos pés em 50% da largura e 61% da altura. No computador, preserve lista, palco e ficha. No celular, empilhe os três sem esconder a ação principal.

Em habilidades, confirme a classe e a tecla em [arts.js](../src/web/arts.js), siga a execução do golpe e confira `fichas` em [ability-ui.js](../src/web/ability-ui.js). Dê prioridade ao efeito real. Mostre dano, defesa, cura ou controle conforme o caso, alcance ou formato em SQM, custo e recarga. Diferencie estimativa de valor garantido. Verifique se os ícones e as teclas ATK, Q, E, R, F e H correspondem ao que acontece em jogo.

## Interface de ferro e ouro

Pedido do dono em 23/12/2026: "Ui como mu online Path do exiles porém em pixel art", com barras, ícones, botões, inventário e lojas mais old school. A madeira saiu. Toda janela nova usa o kit de [arte/ui/ferro.py](../src/web/arte/ui/ferro.py), ligado em [oficina.css](../src/web/oficina.css) e [interface.css](../src/web/interface.css): ferro negro no corpo, ouro velho no fio, couro acolchoado no fundo, joia só no canto da moldura e nos globos.

| Uso | Material e variável |
| --- | --- |
| Painel e cabeçalho | Couro `--of-chapa` e ferro escovado `--of-veios` |
| Moldura, divisórias e espaços | Ferro com fio de ouro `--of-rim`, casa `--of-casa`, sombra `--of-noite` |
| Ação principal e secundária | Tecla de ouro `--of-mel` e tecla de ferro `--of-tecla`; em botão pequeno, a plaqueta `--of-p-*` |
| Texto, destaque e apoio | Marfim `--of-papel` #ffefd4, ouro `--of-ouro` #ffe2a1 e névoa `--of-nevoa` #e2caac |
| Ganhos e confirmação | Menta `--of-menta` #92ead1 |

Use Jacquard nos títulos com espaço e Jersey em botões, valores e textos pequenos. Teste “Inventário”, “Atributos”, “Poções” e números longos. Diferencie seleção, foco de teclado, pressionado, indisponível e ação destrutiva pelo contorno, contraste e texto. Mantenha a ordem, os filtros e os destaques pessoais do ranking, com medalhões para os três primeiros. Em chefes, preserve acesso a horários, recompensas, ajuda e entrada em grupo.

**HUD.** Mantenha o centro do mapa livre. No computador, vida e mana são dois globos no rodapé com XP, poções e golpes entre eles; retrato, nome e nível no alto à esquerda; alvo ou chefe no alto ao centro; nome do lugar e o botão IR PARA A CIDADE (na cidade, MINHA CASA) à direita. No celular, os globos ficam na ficha do herói e os comandos ao alcance dos polegares. O minimapa saiu a pedido do dono (23/12/2026): "tira o minimapa também do jogo". Preserve o arraste de cada bloco, os atalhos e as posições salvas. Confira [interface.js](../src/web/interface.js), [interface.css](../src/web/interface.css), [hud-rpg.js](../src/web/hud-rpg.js), [teclas.js](../src/web/teclas.js) e [mobile-hud.css](../src/web/mobile-hud.css).

**Efeitos negativos no herói (25/12/2026).** Nas palavras do dono: "Efeitos negativos no personagem deve ficar mostrando ícones aqui em cima [...] ao passar o mouse em cima ler o efeito do ícone". Todo efeito ruim que pega no herói tem ícone em cima da barra de XP (no celular, ao lado do direcional), com o tempo que falta e, ao passar o mouse ou tocar, nome, o que faz em número e de onde veio. Some quando acaba. O ícone só aparece se o efeito vale na conta: nada decorativo.

**Quem causa e o que segura (25/12/2026, aprovado e no jogo).** Nas palavras do dono: "Veneno: Corta Cura, Sangramento, sangrando por tanto tempo, quebra Armadura fica 30% com menos armadura [...] o contra-golpe disso, que são as resistências, elas diminuem a chance, tudo isso deve ser chance e nem todo monstro deve ter". Cada espécie causa no máximo um efeito, e muitas não causam nenhum. Elite, Premier, Eco e chefe da espécie têm a chance maior; monstro comum só os de marca, com chance pequena. A resistência ao tipo do golpe tira a parte dela da chance (veneno contra veneno; física contra sangramento e quebra). Um sorteio por vez e um respiro depois que acaba, para uma caixa de monstros não deixar o herói sempre com o efeito. Números em [males.json](../src/web/males.json); ajuste fino pode vir depois que ele jogar.

**Ícones.** Os de habilidade têm 32 × 32 px, fundo da cor do golpe, desenho grande em relevo com fio claro e contorno escuro. Passam por `ferramentas/regua-icones.py`. Os dos botões têm 16 × 16 px.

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

O ícone de 32 × 32 fica sobre o encaixe de 42 × 42. Preserve as marcas nos cantos e o nome da raridade no detalhe. Marfim indica seleção e casa de ferro vazia indica vaga. Mantenha livres os encaixes à esquerda e a contagem à direita.

**Uma defesa por peça (regra do dono, 28/12/2026).** Peça de defesa nova tem defesa física ou mágica, nunca as duas: as duas só vêm com sorte na queda ou, mais fracas, com a Pedra da Guarda no Ferreiro. Na ficha, no alvo, na Casa de Caça e na wiki, físico usa o escudo de prata (`def`) e mágico, o escudo violeta (`mdef`), sempre com o nome ao lado ou na dica. O ataque aparece como **Poder físico** ou **Poder mágico**, pelo herói ou pela classe da peça.

**Cada set tem forma própria (regra do dono, 26/12/2026).** Peça nova não é peça antiga com outra cor: o set se reconhece pela silhueta, sem a cor, e o mesmo tema aparece em todas as peças dele. Quanto mais rara, mais trabalhada. Veja [arte/itens/proprios/](../src/web/arte/itens/proprios/).

Os efeitos seguem o material e a forma. Faça uma sombra passar pelo cajado, um arco elétrico percorrer o fio da espada ou um reflexo atravessar a faceta da joia. Compare o primeiro quadro com o ciclo completo. O item precisa ser identificável com a animação pausada. Veja [gerador de efeitos](../src/web/arte/itens/vivos.cjs), [joias.js](../src/web/joias.js) e [armory.css](../src/web/armory.css). A faixa atual tem 32 quadros em 3,2 s. Só regenere as folhas alteradas, revisando o resultado e a licença dos insumos.

## Mundo

- **Tudo em visão de lado (decisão do dono, 23/12/2026):** "Sim tudo é na nova visão bosses tudo, os antigos vão ser substituidos pelos novos e excluidos". Casa, caçadas, dungeons, salas de chefe e arena da GvG usam o mesmo motor. Os mapas vistos de cima e o editor F2 saíram do projeto; não traga de volta.
- **Mapa novo ou refeito** segue o checklist da [régua de arte](REGUA-DE-ARTE.md): medir, pôr lado a lado com os mapas que já estão no padrão, corrigir e medir de novo.
- **Trechos.** Uma faixa de 5 linhas; o herói passa de um trecho para o outro andando até a ponta. Sem portal. A ida é pela Casa de Caça e a volta, pelo botão **IR PARA A CIDADE**.
- **Números que são do servidor:** a ordem de [mundo.json](../src/web/mundo.json), o índice de cada vaga em [lateral.js](../src/web/lateral.js) e as colunas onde uma dungeon pode abrir ([dungeon.json](../src/web/dungeon.json)). Mudou um deles, muda o banco junto.
- **Quests (pedido do dono, 24/12/2026).** Nas palavras dele: "quero quests por level", com "bichos lá bosses para terminar e npcs conversando, sendo resgatado explicando sobre as rupturas". Quem dá as quests é a Cartógrafa, na praça. A quest leva a uma **ruptura**: um rasgo entre mundos, com chão e céu remendados de lugares diferentes, sem portal na tela (ela abre a passagem). A recompensa aparece na ficha da quest antes de aceitar, com o ícone de cada peça: arma rara e um pet no nível 10, set no 20, anéis e colar no 30, set no 40 e no 50, e material de forja e selo nas outras (decidido pelo dono em 24/12/2026). Peça de quest só vem de quest, cada herói recebe só o que ele usa, e item de chefe continua sendo só de chefe. A história é dele: o que já contou está em [HISTORIA.md](HISTORIA.md), e nome ou frase nova entra lá como rascunho.
- **Nada passa sem o revisor (24/12/2026).** Nas palavras do dono: "nada pode passar sem que ele aprove". A quest só abre no jogo quando todas as peças dela (NPC, mapa, bichos, chefe, janela, regras do servidor) têm o **selo** do agente [revisor-do-padrao](../.claude/agents/revisor-do-padrao.md). Mudou a peça, o selo cai e a quest fecha até nova revisão. Lista em [checklist-quests.json](../src/web/revisao/checklist-quests.json); ferramenta em [selo.cjs](../src/web/ferramentas/selo.cjs).
- **Sala de chefe.** 40 colunas por 5 linhas, um marco só que diz quem mora ali, piso calmo para o aviso do golpe aparecer e o chefe saltando do fundo.

## Programação e persistência

- **DG de hunt.** A primeira entrada do jogador consome a tentativa daquele ciclo de surgimento. A porta some para ele e não há retorno depois de sair ou morrer. A próxima oportunidade depende do sorteio da próxima janela. Ao estimar drops use as DG encontradas na hunt e os baús realmente abertos.
- **Pets épicos nas hunts em 30/12/2026.** Cada abate elegível tem chance base de 1 em 2.500.000 por pet épico. O sorteio é independente, sem garantia ou cota de jogadores. Os bônus de elite e de pet continuam valendo. As taxas de chefes, Ecos e baús seguem separadas.
- **Pets lendários em 30/12/2026.** A referência da hunt é uma chance acumulada de 5% em 300 horas na rota de três áreas. Cada baú de DG sorteia a Fênix uma única vez, com chance de 1 em 32.000, sem multiplicadores, contador ou garantia. As probabilidades dependem de cada abate e de cada baú aberto. O [mapa do projeto](../src/web/MAPA-DO-PROJETO.md) registra o volume usado na simulação e as taxas. Os sorteios dos chefes e dos Ecos são independentes desta alteração.

- **Saque em 30/12/2026.** Cada abate elegível em hunt ou DG testa a chance de equipamento. Um inimigo comum tem chance base de 1 em 10.000 de entregar uma peça épica. O bônus de elite de equipamentos e pets vai até 1,25×, inclusive no Premier. No farm offline vale a mesma curva das hunts. DG só funciona online e o baú oferece o sorteio adicional. Consulte a tabela de saque no mapa do projeto.

- `update` cuida da simulação e `render` desenha. Baseie tempos em `dt` ou `worldTime`. Para a aba oculta, verifique `Fundo` em `game.js`, sincronização e retomada. Teste Alt+Tab, reconexão, perda de foco e duplicação de recompensas. Progresso em segundo plano e imagem capturada pelo OBS são verificações distintas. Uma aba oculta pode parar de desenhar.
- O servidor valida o que afeta economia e combate. Siga a operação do cliente em [world-online.js](../src/web/world-online.js) até a função SQL, a revisão retornada e a atualização da ficha. Em mudanças de catálogo, confira o gerador e os dados resultantes. Preserve a compatibilidade com personagens existentes.
- O **F4** separa monstros locais de teste e mudanças persistentes. Em **Criar itens na mochila**, a busca e os filtros levam a **+ Mochila**. O catálogo oferece itens básicos sem Premium, de 1 a 100 unidades por pedido. [dev-item.sql](../src/web/servidor/dev-item.sql) valida as duas contas Dev autorizadas, a sessão e o próprio personagem ativo. Preserve capacidade do lote inteiro e encaixes via `guardar`. Teste recusa para conta comum, outro personagem, quantidade inválida e falta de espaço. Se faltar confirmação, confira a mochila antes de repetir.
- **Dois bancos.** As prévias e o computador usam o banco de teste; mudança de banco vai primeiro para ele (`montagem.rodar` de [montar-teste.sql](../src/web/servidor/montar-teste.sql)) e só com aprovação para a produção. Erros do navegador e o botão **Bug** chegam em `rp_pixel_private.relatos` ([relatos.js](../src/web/relatos.js), [relatos.sql](../src/web/servidor/relatos.sql)).
- **Cópia antes de mexer.** Antes de um script novo na produção, `select rp_pixel_private.copiar_dia(true)` ([copia-diaria.sql](../src/web/servidor/copia-diaria.sql)). A cópia de todo dia guarda 7 dias e devolve uma conta inteira.
- Teste alterações de banco com dados descartáveis. Registre migração e reversão. A publicação do cliente não executa SQL. Uma autorização antiga para uma operação específica não autoriza ampliar acesso nem apagar dados.
- **Ouro da conta (pedido do dono, 23/12/2026: "o ouro da conta deve ser compartilhado com todos os personagens").** Existe um valor só por conta. O que um personagem ganha ou gasta vale para todos; personagem novo entra com o ouro da conta; resetar ou excluir um personagem não mexe nele. Na primeira aplicação o ouro de todos foi somado. Poeira Estelar, XP, mochila e equipamento continuam sendo de cada personagem.
- **Depot (pedido do dono, 23/12/2026).** Baú dentro da casa do jogador (botão MINHA CASA), com 30 espaços por conta, aberto por qualquer personagem dela. Premium terá 60 e será possível comprar mais; ainda não existe Premium nem compra no jogo, e nada na tela promete isso. O dono vai definir a monetização depois: "vamos focar primeiro no jogo rodar". A peça guardada volta inteira, com forja, linhas, encantamento, jóias, Inscrição e cadeado.
- **Volta para casa sem trabalho repetido (revisão geral, 24/12/2026; pedido do dono: "faça melhorias na vida dos jogadores").** O que o jogador repete em toda volta para casa cabe num toque: vender vários itens de uma vez no Ferreiro, repor as poções da barra na Alquimista, guardar os materiais no depot, fundir todas as jóias iguais e voltar para a última caçada pelo botão VOLTAR da cidade.
- **Vender sem sair da caçada (29/12/2026).** Nas palavras do dono: "O jogador deve escolher o que ele quer vender [...] Aí ele põe e o personagem vai vendendo automaticamente na hunt mesmo". O jogador marca os tipos no Farm manager e o Auto farm vende sozinho, pelo preço do Ferreiro. Nada vem marcado, o que o jogador guardou ou melhorou nunca sai, e a tela mostra o que foi vendido e por quanto. Tipo de item novo entra na caçada só se puder ser vendido sem arrependimento.
- **O Ferreiro tem quatro portas (24/12/2026).** Nas palavras do dono: "atualmente eu entro no ferreiro e já aparece todos os meus itens [...] coloca ferreiro, vender, se eu clicar em vender aparece os itens e eu escolho múltiplos ou alguns [...] não aparecer tudo isso antes; se eu clicar em forja aí aparece; se eu clicar em vender aparece os itens para vender, o valor total que vai dar". O menu mostra Vender, Forja, Jóias e Loja, e nada da mochila. Em Vender, nada vem marcado; o que o jogador toca vai para o balcão, com a barra de quantidade no que empilha e o total embaixo. Os atalhos (Comum, Incomum, Raro e, no espólio, Tudo ou Até Raro, quando ficou algo de fora) pulam o que o jogador cuidou: encantamento, forja, imbuimento, peça de chefe ou de Eco e acima de Raro, e também a peça melhor que a do corpo (▲). Essas só entram com um toque nelas. Trancado ou com jóia não entra. Equipamento e item acima de Raro continuam perguntando antes. De cada janela aberta por um morador, o ‹ volta para ele. A Loja segue o mesmo desenho ("faça uma loja mais bonita"): prateleiras com o preço embaixo de cada peça, a escolhida ao lado com a ficha comparada à que o herói usa, só o que serve ao herói em jogo até ele pedir tudo, e Ferro Ritual em quantidade. Peça de um tipo que saiu dos equipamentos (cinto, brinco, bracelete) não aparece à venda.
- **Toda janela, depois de cada toque (24/12/2026).** Vale para as janelas de [janela.js](../src/web/janela.js) e para as próximas. O que rola mostra a seta no pé enquanto houver mais embaixo. Tocar fora fecha, menos quando isso perderia uma escolha (algo no balcão da venda). A quantidade se escolhe na barra do kit, nunca na do navegador. A pergunta antes de vender mostra a mais rara primeiro, com o nome na cor da raridade e o ouro de cada uma; a ação fica em ouro, a saída em ferro e o que não tem volta em rubro, e os botões estão sempre à vista. No celular, o toque que fecha a ficha não mexe no que está embaixo. Janela só está pronta com o aviso, a confirmação e a pergunta conferidos, nas cinco línguas e nas telas pequenas: espanhol e russo são os mais compridos, e nenhum texto pode sobrar em português ([servidor/teste/janelas-ui.cjs](../src/web/servidor/teste/janelas-ui.cjs)). Na Loja, o que muda no herói vem logo abaixo do nome da peça, e a que acabou de comprar se veste ali mesmo.
- **Nada se perde calado.** Com a mochila cheia, material, selo, jóia e peça até Raro de chefe, Eco e baú vão para o depot, e a peça Épica ou melhor vai para a bolsa trancada; o jogo diz para onde foram. Só com os dois lugares cheios o item se perde, e o aviso diz qual.
- **Bolsa trancada (24/12/2026).** Nas palavras do dono: "loot valioso fica em uma pouch que fica trancada, exemplo item épico pra cima ele vai para lá caso o cara não tenha espaço na mochila; para ele tirar o item de lá ele vai ter que pagar pelo menos 30 mil ouro por item, a não ser que seja premium, aí fica de graça". Vale para peça de vestir Épica, Lendária ou Mítica, de monstro, Elite, chefe, Eco e baú da dungeon: até a que cai de monstro comum, que antes nem caía com a mochila cheia. Tirar funciona em qualquer lugar; jogar fora não custa e pede dois toques. É da conta, com 100 lugares. Ainda não existe Premium no jogo, e a tela não promete.
- **Bolsas no Ferreiro só até a azul (24/12/2026).** Nas palavras do dono: "as bolsas só quero que vende até a azul no npc". A épica e a lendária caem de monstro e de chefe, ou vêm do Mercado.
- **Excluir personagem: até 3 por dia por conta.** O kit inicial vale ouro e o ouro é da conta: sem limite, excluir e vender o kit viraria uma fábrica de ouro. As contas Dev não têm limite.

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

Depois de criar ou refazer qualquer coisa que o jogador vê, passe a peça pelo agente [revisor-do-padrao](../.claude/agents/revisor-do-padrao.md): ele só confere, item por item, com número ou imagem.

## Como manter este guia vivo

Registre a próxima decisão aprovada na seção correspondente, substituindo a orientação superada. Ligue a decisão ao arquivo que a implementa e a uma forma de conferi-la. Guarde informações transitórias, como links de prévia e resultados de testes, na entrega da tarefa.

Ao publicar, confira a branch e o commit da Vercel e compare `dist/versao.json` com o `/versao.json` do endereço em avaliação. Se a prévia estiver protegida por login, indique essa limitação. Aguarde aprovação da prévia antes de integrar na produção.

## Visão lateral (pedido do dono em 22/12/2026)

- O jogo passa para mapa de lado: chão em 60% da tela, fundo nos 40% de cima, movimento por casas.
- **Tamanho dos heróis.** Todos têm o tamanho do Monge: 43 a 45 px do chão ao topo da cabeça, com o contorno e sem contar chapéu, penacho e chifres. O Anão fica em 32. As escalas estão em `RP_ESCALA` ([game.js](../src/web/game.js)); mapa, outros jogadores, boca das magias, escolha de personagem e inventário leem de lá. Quem vem da Mattz Art usa 1,3, o mesmo pixel do Monge; a Clériga, desenhada mais baixa, usa 1,4, e a auréola não conta na altura.
- **Herói sem tremer.** A câmera anda junto do pixel do herói (`juntoDoHeroi`): enquanto ele anda, a posição dele na tela não muda. O corpo balança no máximo 1 px por quadro.
- O herói é a régua. Cenário, moradores e monstros usam o mesmo tamanho de pixel que ele; nada ampliado em dobro.
- A base inicial é a **cidade** (proposta de 24/12/2026, em prévia): praça e rua do mercado, onde todos se encontram e ficam os moradores com serviço, só com as mesas da própria arte. A casa antiga virou a casa de cada jogador, pelo botão MINHA CASA; lá dentro ninguém vê ninguém.
- **Moradores da cidade são os da GandalfHardcore (25/12/2026).** Nas palavras do dono: "gostaria que removesses esses \"npcs\" do mapa, e colocasse os do Gandalf". Saíram os 18 desenhados por código (robô, sapo, golem, cogumelo, gato e os outros). Os moradores com serviço não mudaram. A licença dos pacotes deixa usar e mudar no jogo e proíbe repassar os arquivos: eles ficam fora do Git. Aprovado e no ar em 25/12/2026. O mestre da Casa de Caça passou para a porta da casa de telhado vermelho da praça, no lugar do taverneiro, que saiu ("é mt chato atravessar o mapa para ir caçar").
- Todas as caçadas, a casa, as salas de chefe e a arena da GvG foram refeitas nesta visão, e os mapas vistos de cima foram excluídos (23/12/2026).
- Nenhum portal nos mapas novos, por enquanto. Para voltar, botão IR PARA A CIDADE, que funciona 3 segundos depois do último golpe levado (25/12/2026; nas palavras do dono: "coloca no máximo 3 segundos sem tomar hit para poder regressar para casa"; antes, 20 s sem bater nem apanhar). Contra outro jogador continuam os 20 s.
- Monstro novo: a arte entra olhando para a **direita** (muito pacote vem para a esquerda) e quem tem pernas precisa de caminhada própria, sem deslizar parado. Conferir andando para os dois lados antes da prévia.

Pedidos do dono na noite de 22/12/2026 (em prévia):

- **Caverna, oco de árvore e cripta são entrada de dungeon**, nunca ligação entre dois trechos do mesmo mapa. Entre os trechos, passagem simples e aberta.
- **Direção única (25/12/2026).** Nas palavras do dono: "fazer ele somente assim > para avançar, inclusive dugneons < e assim para voltar". Em todo mapa, novo ou antigo, entra-se pela esquerda e avança-se pela direita. O chefe e o baú ficam do lado direito; escada, porta e tudo o que diz "de onde vim" ficam do lado esquerdo. As setas no chão mostram as duas pontas.
- **Dungeon.** A entrada aparece em lugar sorteado. Lá dentro o saque é melhor, os monstros são mais fortes e todos são elite, do grau 1 ao máximo, sempre com um Premier no fundo.
- **Cenário com vida.** Nada de mapa parado: água, vento, névoa, chama e bicho se mexem. Rio com margem natural, sem faixa chapada nem corte reto.
- **Ficha do item.** Atributos com ícone e cor, separados por grupo (principal, atributos, proteções, afixos, jóias), com o que muda ao trocar. Nada de frase corrida.
- **Régua (23/12/2026).** Toda arte, item e laço animado é medido e comparado com as referências antes da entrega, pelo checklist de [REGUA-DE-ARTE.md](REGUA-DE-ARTE.md).
- **Números (23/12/2026).** São dois grupos, e cada um tem a sua regra:
  - **Dano, vida, mana e cura são inteiros**, na tela e por dentro do jogo. Dano sobe para o próximo inteiro (`paraCima`). Regeneração e roubo de vida chegam aos pedaços: some por `ganha(quem, 'hp' ou 'mp', quanto)`, que guarda a fração e entrega ponto por ponto. Não escreva `p.hp += fração`.
  - **Chance e porcentagem podem ter decimal**, com uma casa no máximo e vírgula: a jóia Média de 3,5% aparece como 3,5%. Use `porCento`. Multiplicador de vida ou dano vira porcentagem ("+60% de vida", nunca "×1,6").
  - As três funções ficam em game.js, e `float` já aplica a regra ao número que salta. Confira com `node ferramentas/sem-decimais.cjs`.
- **Chegada no PvP (23/12/2026).** Fora de casa não há área protegida. Só fica imune, por 5 s, quem chega ao mapa PvP de uma hunt; bateu em qualquer coisa, perde; a próxima só 1 min 30 s depois. Passar de trecho, entrar na dungeon e trocar de andar não dão imunidade.
- **Bicho longe de casa (23/12/2026).** Monstro nunca fica imune por estar longe de onde nasceu. Puxado para a outra ponta do mapa ou voltando para casa, dá para mirar, ele leva dano e morre em todas as telas. Regra nova sobre monstro usa onde ele está, não onde nasceu.
- **Party sem host (26/12/2026).** Nas palavras do dono: "parece que o seu amigo é o host, se ele sai ou faz alguma coisa o host fica ruim... não era pra ser assim". O que um jogador faz (abrir janela, esconder a aba, travar, sair, fechar o jogo) nunca estraga a luta do outro. A party só acaba quando o último sai.
- **Parar para bater (23/12/2026).** Pedido do dono: "toda vez que eles forem bater eles devem 'parar' e bater nao bater andando". Substitui o "bate andando, como no Tibia". Golpe básico e habilidade só saem com o herói parado, em todas as classes, na tecla, no toque e no Auto farm. Segurando a direção ele só anda; soltou, ou apertou ataque ou habilidade, ele para, bate e volta a andar assim que o golpe sai. Ninguém desliza com a pose do golpe, nem na tela do aliado. Desde 26/12/2026 ninguém corre para bater ("parece que ele tá correndo"): o passo começado termina na velocidade normal e só então sai o golpe, no herói, no aliado e no monstro. O monstro fica parado enquanto bate; um passo para trás não evita o dano, dois evitam.
- **Monstro do inferno só usa fogo (25/12/2026).** Nas palavras do dono: "Monstros Hells, sempre habilidade de Fogo [...] nosso Boss Demonio, ele usa habilidades roxas, não fazer isso por favor, sempre dê a eles habilidade características deles". Vale para tudo o que vive em Vorgath e nas Profundezas e para o Senhor do Abismo: golpe, marca no chão, mecânica e cor do elemento. A chama azul do Bosque da Chama Azul também é fogo. A regra maior vale para todo bicho: a habilidade sai do que ele é.
- **Plague tem só dois bichos (25/12/2026).** Nas palavras do dono: "só põe no plague o zombie que explode e a moscas". Cada um tem a versão mais forte dele no segundo trecho. O zumbi explode ao morrer.
- **Chefe de sala: habilidade pune, golpe comum não (26/12/2026).** Nas palavras do dono: "Eu quero que as habilidades sejam punitivas msm o cara tem que sair, se o cara tomar uma habilidade ele deve ficar mal das pernas msm. mas os ataque basicos eles podem ser um pouco mais fracos". Uma habilidade deixa o herói por um fio, mas não mata quem está de vida cheia; o golpe comum dá para aguentar com poção. Números em [salas.json](../src/web/salas.json) → `forca`.
- **Chefe sozinho é para poucos (25/12/2026; substitui a força e a espera de 23/12).** Nas palavras do dono: "é pra ser dificil fazer boss solo bem dificil msm talvez ate um level 200 full item faça eles solos, mas nao qualquer 1 o tempo entre as mecanincas deles está mt demorado, faça ser mais rapido [...] as pessoas tem que se preparar e está próximo dos lugares se nao vai tomar o dano da mecanica". A meta: nível 200 com tudo no máximo vence sozinho no aperto; nível 150 completo perde quase sempre; 3 a 5 no nível do chefe vencem. O golpe comum dói e não mata; a habilidade e a mecânica erradas tiram mais da metade da vida. O chefe usa outra habilidade cerca de 2 s depois da última. O aviso no chão não encurta: quem encurta é a espera. O Eco segue o mesmo rumo, para um herói só. Números em `salas.json` e `chefes.json`; meça com `ferramentas/simula-chefes.cjs`.
- **Monstro só faz som de voz ao morrer (25/12/2026).** Nas palavras do dono: "ele só deve fazer o barulho quando morre, ao passar o tempo fica irritante ao ouvido, esses sons muito repetidos". O golpe toca a arma ou a magia, nunca um gemido. Som novo que se repete a cada golpe precisa passar por ele antes.
- **O chefe de sala enfrenta todos (23/12/2026).** Queixa do dono: "se eu entro primeiro e outra pessoa entra depois o boss ele nao ataque a pessoa". O golpe comum passa de um jogador para outro a cada poucos segundos, começando por quem está há mais tempo sem ser o alvo (quem acabou de entrar é o primeiro da fila), mesmo que ele esteja longe: o chefe vê a sala quase inteira (24 casas), e a vez de quem está longe só começa a contar quando ele chega lá, com 7 segundos no máximo para quem só foge (24/12/2026: antes ele passava a luta correndo e batia três vezes mais em quem estava do lado); cada habilidade mira quem ficou mais tempo sem receber uma. Provocar segura o chefe. O golpe que era para alguém chega nele mesmo com a internet travando.
- **Jogo online de verdade (23/12/2026).** Pedido do dono: "é um jogo para ser ONLINE, eu quero que ele ja passe tudo em tempo real para os players". O que acontece numa tela acontece na de todos que estão por perto, com o mesmo desenho, no mesmo lugar e quase na mesma hora: golpe de monstro, habilidade de chefe, ataque e habilidade de cada classe. Monstros e chefes enfrentam todos os jogadores, não só um, e cada um leva o próprio dano. Efeito novo é conferido nas duas telas, na de quem usa e na do aliado. Nada de efeito parado no ar ou saindo no lugar errado.
- **Venda e cadeado (23/12/2026).** Item empilhável vende na quantidade escolhida numa barra. Equipamento e item acima de Raro sempre perguntam antes. Item com cadeado não vende, não é jogado fora e não vai para o Mercado.
- **Bigorna e imbuimento (23/12/2026).** Forja e imbuimento têm encaixe: a peça é posta na bigorna do Ferreiro ou na mesa da Alquimista, com os materiais em volta ("tenho/preciso", aceso ou apagado) e o botão só acende com tudo no lugar. O palco é a própria casa, no pixel do herói. O imbuimento (antes "passiva" da Poeira) custa 20 de Poeira e ouro e dura 12 horas de caça; o tempo para em casa, com o jogo fechado e com a peça guardada. Nas palavras do dono: "deve acabar nao deve ser permanente esse buff". Veja [oficios.js](../src/web/oficios.js) e [bigorna.sql](../src/web/servidor/bigorna.sql).
- **Encantadora (24/12/2026).** São dois sorteios. O primeiro diz quantos bônus a peça ganha: Comum e Incomum 1, Raro 2, Épico 3, Lendário 4. O segundo dá a cada bônus a própria raridade, de Comum a Lendário: um Comum de um bônus só pode vir com o bônus Lendário. O selo sobe 1% por grau em cada raridade acima de Comum, nos dois. Arma só ganha dano, quase sempre o dela; armadura ganha defesa, com 20% de chance de ataque ou dano mágico; anel e colar, metade de cada. A raridade aparece sempre na cor. A janela é grande: o altar de um lado e o inventário do outro, e a peça se arrasta para o altar (no celular, um toque). Quando a peça já tem encantamento, o jogo sempre pergunta se fica o novo ou o atual, com os dois lado a lado e sem botão destacado. Quem cuida é o agente [criador-de-itens](../.claude/agents/criador-de-itens.md). Cada passo tem o seu som, sempre de gravação (metal, pedra, cristal, sopro), e a raridade se ouve: Comum é pedra seca, e cada grau acima é mais longo, mais cheio e uma nota mais alto, até o acorde inteiro do Lendário.
- **Wiki no lugar do Catálogo (24/12/2026).** Nas palavras do dono: "eu nao quero que exista um catalogo dentro mas sim uma wiki dos itens e o nome do monstro onde pode dropar e o level". A wiki responde onde cai, com que chance e em que nível, com ícones e pouco texto, e não vende nada. A compra é com o Ferreiro.
- **De onde cai cada item (24/12/2026).** Nas palavras do dono: "itens de bosses só devem cair de bosses e bosses ecos, nao deve cair itens miticos nas hunts apenas epicos lendarios e miticos devem ser de bosses e bosses de dungeons". Hunt solta até Épico, e ele é raro: `epicoHunt` de cada 100 peças (29/12/2026). Lendário e Mítico vêm de chefe de sala, Eco, Premier da dungeon e o baú dele. A peça de um chefe só cai dele e do Eco dele.
- **Jóia do baú do Premier (29/12/2026).** Do nível 35 em diante todo baú dá jóia, e a cor é sorteada entre as da região da dungeon e a Prismática. Toda dungeon tem região. O baú não repete a cor do último baú do mesmo herói enquanto houver outra.
- **Dungeon no nível de quem entra (24/12/2026).** Nas palavras do dono: "todas as dungeons devem ser calibradas para aparecera partir do level 30 se eu tenho level 100 [...] ela vai se calibrar para o meu level". Abre no nível 30 e os monstros vêm no nível do herói; numa party, cada um luta no seu.
- **Janela fechada some, janela aberta fica na frente (29/12/2026).** Vale no computador e no celular, em pé ou deitado. A regra é uma só, em `src/web/oficina.css` (`dialog`): janela nova não precisa repetir, e `display` na classe dela não a mantém na tela. Teste: `servidor/teste/janela-fechada.cjs`.
- **Tela inicial antes do login (29/12/2026).** Quem abre o site escolhe primeiro: jogar no navegador, baixar para celular ou baixar para PC. O login vem depois de "Jogar no navegador". Quem já está com a conta aberta entra direto. O aplicativo e o programa do PC abrem no login.
- **Pintura da entrada (24/12/2026).** A cena da tela de entrada é ilustração pintada, como pôster de terror e caixa de RPG dos anos 70 e 80. Não é pixel art nem realismo. Mostra Anão, Mago, Guerreiro e Clériga de noite, em ruínas com fogueira, encarando quem joga. Quem faz e confere é o agente [pintor-da-entrada](../.claude/agents/pintor-da-entrada.md), com a régua `src/web/ferramentas/regua_pintura.py` e as faixas de [regua-pintura.json](regua-pintura.json). Só vale para a entrada.
- **Trilha (24/12/2026).** Nas palavras do dono: "não quero som tipo de Atari", "quero música mesmo, um background maneiro, digno do jogo"; depois de ouvir as três primeiras, "gostei, criar música para cada chefe", no rumo sombrio, épico e grave, e "é definir o local e vê o som que combina com o ambiente". Cada lugar e cada chefe tem a sua música; quem define instrumento e andamento é o cenário. Instrumento gravado de verdade, nada de sintetizador. Na caçada ela fica no fundo, sem susto; no chefe, manda. Lugar novo só vai ao ar com a música dele. Como fazer: `src/web/ferramentas/trilha/LEIA.md`.
- **Atalhos de poção (23/12/2026).** A barra mostra a poção que o herói tem e quantas restam, aceita arrastar da mochila e recebe a poção escolhida no bot.
- **Poção sem luz por cima (25/12/2026).** Beber mostra só os sinais de + subindo ao lado do herói e o número ("não é necessária, apenas o sinal de + e cura"). Verde na vida, azul na mana.
- **Set completo dá até 15% de dano (27/12/2026).** Nas palavras do dono: "25% de bonus de dano é mt coisa, deve dar ali no seu auge 15% [...] com o set completo bater +15% já é bom demais". Vale para todo set novo: começa em 5%, chega a 15% com o conjunto inteiro; quatro peças do mesmo chefe param em 10%.
- **Hunt na força do nível dela (27/12/2026).** Nas palavras do dono: "elas estão mais fortes do que para o level que ela deveria ser. eu fui level 200 lá com full set lendario e tava tendo sérias dificuldade de farmar a hunt level 67". Monstro novo parte da curva do nível; herói muito acima do monstro passa fácil.
- **Poção de vida cura aos poucos (27/12/2026).** Nas palavras do dono: "poção de cura deve curar por tempo nao imediatamente mais por tempo por 15 segundos todas, deve aumentar um pouco a cura da poções para equilibrar isso". Nenhum item novo cura a vida de uma vez como poção; quem salva na hora é habilidade, pet ou passiva.
- **Atributo positivo em verde (25/12/2026).** Na ficha do item, o valor que ajuda é verde e o que atrapalha é vermelho; a cor do tipo (fogo, vida, veneno) fica no ícone e no fundo da linha.
- **Cinco idiomas (24/12/2026).** Português, inglês, espanhol, russo e chinês, pela bandeira na entrada ou em Interface. Quem já joga continua em português até escolher outra. Texto novo só vai ao ar com as quatro traduções: veja "Texto novo na tela" em `src/web/MAPA-DO-PROJETO.md`. Menos letras, mais ícones, para traduzir menos. Toda letra é de pixel, também em russo e chinês. Nome de jogador e de guilda nunca se traduz.
