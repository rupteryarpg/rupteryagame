# Rupterya na web

Versão do jogo que roda no navegador e é publicada na Vercel. É um idle: o herói pode caçar sozinho
(modo automático) e dá para chamar outra pessoa para caçar junto, cada um no próprio computador.
O projeto Godot continua na raiz do repositório; esta pasta é independente dele.

## Mapas e portais

O jogo começa na **Cidade de Rupterya**: praça de pedra com chafariz, feira, poço, taverna, ferraria e casas de
enxaimel, tudo no estilo Synty dos personagens. Na cidade não aparece monstro e a vida e a mana voltam rápido.
Ao norte da praça ficam três portais, cada um com uma plaquinha com o destino:

| Portal | Mapa | Monstros | Nível sugerido |
|---|---|---|---|
| verde-claro | **Cemitério dos Esqueletos** | esqueletos saem das covas, em noites | 1+ |
| verde-folha | **Floresta dos Goblins** | goblins saem das tendas do acampamento, em ondas | 4+ |
| lacrado | em breve | — | — |

O Cemitério dos Esqueletos tem área explorável com quase 3 vezes a largura e o comprimento originais. A catacumba
permanece única e no centro; a entrada ao sul se conecta à praça, e quatro novos setores de túmulos distribuem as
covas de surgimento pelo terreno ampliado. A porta verde da cripta desce para as **Catacumbas** (nível 25 a 50): basta
subir os degraus da porta. Lá embaixo, a escadaria de chegada tem o portal de volta para o cemitério.

Basta andar até o vão do portal. Cada mapa de caça tem um portal de volta para a cidade, perto da entrada.
A viagem mostra uma tela com o nome do mapa e baixa o cenário e os monstros dele só na primeira vez
(o saque que estiver no chão vai para a mochila antes de atravessar). O jogo lembra o último mapa: ao abrir de novo,
o herói continua onde estava.

O modo automático nunca atravessa portal sozinho (e se afasta deles); quem troca de mapa é sempre o jogador.

Regras dos mapas (valem para os próximos também):

- **Sem neblina:** nenhum mapa tem neblina de distância nem névoa rasteira; o cenário fica limpo até a borda.
- **Luzes:** casas, taverna, ferraria e muro não têm luz: as janelas são de vidro comum, sem brilho (só a brasa da forja
  brilha). Iluminam os postes,
  as fogueiras, as velas, os portais e as covas abertas. Só fogo e vela tremulam; lanternas ficam firmes.
  O jogo acende no máximo 5 luzes de cada vez (as mais perto da câmera); quando uma troca por outra, a troca é suave,
  sem acender e apagar de repente.

### Floresta dos Goblins

| Goblin | Vida | Golpe | Velocidade | Jeito |
|---|---|---|---|---|
| Goblin | 430 | 15 | corre (1,9 m/s) | o mais comum |
| Goblin das Facas | 360 | 9 duas vezes (giro) | corre (2,3 m/s) | aparece mais a cada onda |
| Goblin Bruto | 1700 | 30 em área, treme o chão | anda (1 m/s) | fecha toda 3ª onda; não se abala com pancada |

Na floresta o ouro rende o dobro e cai mais equipamento (com mais chance de raro e épico); o Bruto solta saque três
vezes. Há três caçadas novas: **Invasores da mata** (20 goblins), **Queda do Bruto** (3 Brutos) e
**Fogueira apagada** (Onda 6). Os números ficam em `INIMIGOS`, em `src/main.js`.

### Catacumbas

Mapa fechado, de pedra, com nove salas ligadas por corredores estreitos: Escadaria (a chegada), Cripta dos
Sarcófagos, Galeria dos Nichos, Toca dos Carniçais, Encruzilhada, Ossuário, Capela das Velas, Salão do Ritual e
Biblioteca Profana. O nome da sala aparece no canto quando o herói entra nela. As paredes têm nichos com ossos,
tochas, velas, grades e correntes; quatro portões falsos dão a impressão de que o labirinto continua. Iluminam só
tochas, velas, braseiros e o brilho verde do altar e dos círculos do ritual.

Os mortos surgem de pontos fixos (túmulos abertos no chão para os zumbis, buracos para os carniçais, os círculos do
ritual e da biblioteca para os necromantes), longe do herói e fora da vista dele: são 31 pontos, 22 mortos já
esperam espalhados pelas salas e até 20 ficam de pé ao mesmo tempo (um novo sobe a cada 1,6 s).

| Morto | Nível | Vida no nível | Golpe | Velocidade | Jeito |
|---|---|---|---|---|---|
| Zumbi | 20 a 38 | 800 no 20 | 26 | anda (0,75 m/s) | lento e resistente, sai da cova se arrastando |
| Carniçal | 30 a 45 | 980 no 30 | 21 duas vezes (garras) | corre (2,7 m/s) | caça em grupo, contorna as paredes até o herói |
| Necromante | 40 a 50 | 1300 no 40 | raio de 44 até 11 m | anda (1,05 m/s) | ataca de longe; quando o herói encosta, recua por 1 s e volta a lutar (só recua de novo 5,5 s depois) |

- **Círculo profano do necromante:** a cada 10 s ele conjura um círculo de 2,6 m no chão onde o herói está (até 12 m).
  O círculo pisca por 0,75 s antes de valer e fica 7 s. Quem fica em cima perde toda a resistência (a defesa vai a zero
  e um aviso roxo aparece na tela), até 1 s depois de sair. Atordoar o necromante interrompe a conjuração.
- **Nível dos monstros:** cada um mostra o nível no alvo (verde se é mais fraco, vermelho se é bem mais forte). O
  morto nasce entre 4 níveis abaixo e o nível do herói, dentro da faixa do tipo (um herói nível 50 encontra zumbis
  38, carniçais 45 e necromantes 46 a 50). Por nível acima do base, a vida sobe 7%, o dano 5% e a experiência 4%.
  Os necromantes do Salão do Ritual são do nível 45 a 50.
- O ouro rende 5 vezes mais que no cemitério; o necromante solta saque duas vezes, e é aqui que mais caem peças
  épicas, lendárias e de conjunto. Ao chegar abaixo do nível 25, o
  jogo avisa que os mortos são mais fortes.
- Caçadas: **Mortos que andam** (30 zumbis), **Fome das profundezas** (25 carniçais) e **Fim do ritual**
  (10 necromantes).

## Rodar

Precisa do Node 20.19 ou mais novo.

```bash
cd web
npm install
npm run dev        # abre em http://localhost:5173
npm run build      # gera dist/ (é o que a Vercel publica)
npm run preview    # serve o dist/ para conferir
```

## Controles

Os comandos seguem o League of Legends:

| Tecla | O que faz |
|---|---|
| clique direito no chão | anda até lá pelo caminho livre (segurar o botão continua andando para onde o cursor está) |
| clique direito num monstro | ataca: vai até o alcance e bate sem parar até ele cair (o cursor vira uma espada sobre o monstro) |
| **A** | atacar-mover no cursor: ataca o monstro mais perto do cursor que já está no alcance; se não há nenhum, anda até lá batendo em quem entrar no alcance. É o comando para kitar |
| **S** | para tudo (cancela o golpe que ainda não saiu) |
| **Q W E R** (ou 1 a 4) | habilidades (R é a suprema). Segurar a tecla mostra o alcance e a mira no chão; soltar lança no cursor. Com a mira aberta, clique esquerdo lança e clique direito ou Esc desistem |
| clique esquerdo | seleciona o monstro (quadro do alvo) |
| setas | andam direto (Shift anda devagar) |
| H | troca de herói: Mago, Cowboy, Monge, Guerreiro, Arqueira, Druida e Ninja (ou os botões no cartão do herói) |
| **T** | **modo automático liga e desliga** |
| **F7** | ajustar o HUD: mover, mudar o tamanho e travar os painéis |
| **G** | **janela do grupo: convite e caçada em dupla** |
| I ou B | mochila, equipamento e regras do automático (o jogo continua rodando) |
| M | monta e desmonta |
| 5 e 6 | poção de vida e de mana |

Parado e sem ordem, o herói bate sozinho em quem entra no alcance, como no LoL.

No automático, atiradores e magos ficam no alcance máximo e recuam do monstro que encosta enquanto o próximo tiro não
está pronto (com o tiro pronto, param e atiram); o Mago abre com a bola de fogo de até 8,5 m.

### Ataque básico

Cada herói tem o próprio ataque básico, com animação nova:

| Herói | Ataque básico | Alcance | Ataques por segundo |
|---|---|---|---|
| Cowboy | ergue o revólver e atira | 6 m | 0,95 |
| Arqueira | puxa, solta e já pega a próxima flecha | 6,5 m | 0,90 |
| Ninja | estocada do tantō e o revés do kunai | 2,3 m | 0,85 |
| Monge | jab de esquerda e direto de direita | 2,3 m | 0,80 |
| Mago | estalo do cajado que solta um orbe de fogo | 5,5 m | 0,75 |
| Druida | espinho arremessado com a mão livre | 5 m | 0,75 |
| Guerreiro | corte curto e o revés de volta, alternados | 2,6 m | 0,70 |

Os atiradores (Cowboy e Arqueira) atacam mais vezes por segundo que o corpo a corpo (Ninja, Monge e Guerreiro); cada
golpe do corpo a corpo bate mais forte. Os números ficam em `src/combate/ritmo.js` e entram no jogo pelo
`patch-ritmo-hud.cjs`. **Tetos do jogo**, que valem para qualquer fonte (itens, conjuntos, pet, montaria e efeitos):
no máximo **2 ataques por segundo**, **+100%** de velocidade de ataque somada dos itens e **4 m/s** de movimento (herói
a pé ou montado e monstro perseguindo). A velocidade de ataque aparece em armas de todas as classes, nas aljavas,
laço, bandoleira, estrelas de arremesso, em botas leves, no Anel de Rubi e na Capa do Andarilho, além dos itens que já
tinham. O Perfil mostra a cadência atual e os tetos.

Cada golpe tem **preparo** (windup): enquanto ele não sai, o herói fica parado de frente para o alvo, e andar, parar (S)
ou lançar uma habilidade cancela o golpe sem gastar o tempo dele. Depois que o golpe sai, andar só corta o fim da
animação: o relógio do próximo ataque continua correndo, e é assim que se kita (atacar com A, andar, atacar de novo).
Os ataques de longe soltam um projétil que persegue o alvo; o dano chega junto com ele. O dano do básico é 16,5 vezes
o bônus de dano do herói (que já inclui o dano base do nível e dos itens), e a **velocidade de ataque** dos itens
encurta o intervalo entre os golpes.

### Celular

No estilo do Wild Rift: o joystick anda; o botão **Atacar** bate no monstro mais perto (segurar continua caçando: quando
um cai, pega o próximo); as habilidades ficam em arco em volta dele. Arrastar o botão de uma habilidade mostra a mira e
soltar lança; um toque sem arrastar mira sozinho no monstro mais perto; soltar em cima de **Cancelar** desiste. Tocar num
monstro manda atacar. O cartão do herói tem os botões **Automático** e **Grupo**.

### Câmera

A câmera fica sempre de cima e de longe (estilo top-down, inclinada 60 graus) e acompanha o herói em qualquer ponto do
mapa, inclusive nas bordas. A roda do mouse só afasta ou aproxima dentro dessa faixa de longe.

### Escolha de personagem

O jogo abre na escolha de personagem, montada como a do LoL (`src/lobby/lobby-selecao.js`):

- **à esquerda**, uma coluna com rolagem: em cima ficam **seus personagens** (até 3 por conta, como o servidor guarda), do
  mais jogado para o menos, com retrato, classe e nível; o mais jogado ganha a etiqueta. Embaixo ficam **todos os
  heróis** em retratos, separados por classe (Suporte, Lutador, Atirador, Assassino, Mago, Guerreiro), também com os
  que você mais usa primeiro. O número no canto do retrato diz quantos personagens você tem daquele herói;
- **no meio**, o escolhido aparece de pé na **praça de Rupterya ao entardecer**, em 3D, montada com as peças do
  CidadeKit (chafariz, postes acesos, bancas, árvores) a partir do mapa antigo da cidade (`src/lobby/praca.json`).
  Arrastar gira o herói;
- **à direita**, o painel com as quatro habilidades (com os ícones das magias) e o botão **Entrar no mundo**, ou o nome
  e **Criar personagem** quando o escolhido é um herói novo. Com os 3 espaços ocupados, o painel avisa e não cria.
  **Excluir personagem** fica embaixo.

Ao abrir, a tela já vem com o seu personagem mais jogado. Quanto cada um foi usado fica em
`rupterya-uso-personagens-v1`, no mesmo lugar dos personagens (`src/lobby/uso.js`). No celular e em tela em pé, o
herói fica em cima, os retratos numa faixa no meio e o painel embaixo.

### Corpos sólidos sem prisão

O herói não atravessa monstro de passagem: encostou, ele escorrega pela lateral do corpo. Se ficar sem nenhuma saída
(dois esqueletos e uma lápide, um monstro de cada lado num corredor, o canto do mapa) e continuar tentando andar,
depois de meio segundo ele se espreme entre os corpos por 0,75 s e sai do cerco (`src/combate/anti-trap.js`).

### HUD ajustável

O botão **Ajustar HUD** (embaixo, ao lado de Teclas) ou a tecla **F7** abrem o modo de ajuste: cada painel (barra de
habilidades, Controles, alvo, analisador, barra da guilda, vida do chefe, mapa, mochila, bestiário, teclas, testes,
salvamento) ganha uma moldura. Arrastar move, puxar o canto ◢ muda o tamanho (50% a 160%) e o cadeado 🔒 trava o
painel (travado não mexe mais). **Travar tudo**, **Restaurar padrão** e **Pronto** ficam na barra do meio; Esc também
fecha. O lugar de cada painel fica guardado no aparelho (cada tela tem um tamanho) e nenhum painel sai da tela. O
analisador agora abre embaixo, à esquerda, e o selo do salvamento e o botão do laboratório não cobrem mais o mapa e a
mochila.

## Heróis

São sete, cada um com nível, equipamento e regras do automático próprios. O jogo lembra o último herói usado.
Cada herói baixa só quando é escolhido pela primeira vez (aparece "Chamando ..." enquanto chega); ao abrir, baixa
só o herói que estava em uso.

| Herói | Q | W | E | R (suprema) |
|---|---|---|---|---|
| Mago | Bola de fogo (até 8,5 m) | Gelo em área | Orbes de fogo | Chuva de meteoros |
| Cowboy | Tiro (seis balas, R recarrega) | Mortal | Dinamite | Olho morto |
| Monge | Palmas (combo) | Cem palmas | Salto da palma | Corpo dourado |
| Guerreiro | Golpe de espada (combo de 3) | Provocar | Investida | Redemoinho de aço |
| Arqueira | Flecha | Tiro de recuo | Leque de flechas | Chuva de flechas |
| Druida | Espinho | Raízes | Cura | Ira da floresta |
| Ninja | Adagas (combo de 3) | Passo relâmpago | Lâminas envenenadas | Emboscada das sombras |

**Guerreiro** (espada e escudo; +40 de vida e +10% de defesa de base), o tanque:

- **Provocar** (8 s de recarga, 15 de mana): bate a espada no escudo e ruge. Todo monstro a até 9 m larga quem estava
  caçando e vai atrás do guerreiro por 6 s, um pouco mais rápido (um "!" vermelho fica em cima deles). Nesse tempo o
  guerreiro leva 40% menos dano. Na dupla, o monstro provocado também larga o parceiro.
- **Investida** (6 s, 20 de mana): corre até 6 m com o escudo na frente; quem está no caminho leva 35, é empurrado e
  fica atordoado.
- **Redemoinho de aço** (22 s, 45 de mana): três voltas com a espada aberta, 6 golpes de 30 a até 2,8 m. Dá para andar
  devagar enquanto gira.

**Arqueira** (arco longo; +6% de velocidade de base), ataca de longe:

- **Flecha**: 38 de dano até 16 m. Dá para atirar andando (a parte de cima do corpo mira, as pernas andam).
- **Tiro de recuo** (4 s, 10 de mana): uma flecha forte no alvo (55, empurra e deixa lento) e um salto de 4,5 m para
  trás, sem levar dano no ar.
- **Leque de flechas** (6 s, 20 de mana): cinco flechas num leque de 50 graus, 30 cada.
- **Chuva de flechas** (24 s, 45 de mana): atira para o céu e caem 36 flechas num círculo de 4,5 m no mouse, 22 cada;
  quem fica embaixo anda mais devagar.

**Druida** (cajado com gema; +20 de mana e +1 de mana por segundo de base), prende e cura:

- **Espinho**: espinho verde de 34 que acerta o primeiro monstro no caminho.
- **Raízes** (7 s, 20 de mana): brotam no mouse (até 9 m). Quem está a até 3 m leva 20 e fica preso por 3 s, sem andar
  nem atacar (raízes enroladas nos pés e estrelinhas em cima). O Goblin Bruto fica preso só 60% do tempo.
- **Cura** (9 s, 25 de mana): 35% da vida na hora e mais 3% por segundo por 5 s. Cura também quem está na dupla, a até 10 m.
- **Ira da floresta** (28 s, 50 de mana): espinhos gigantes rompem em três anéis até 5,5 m: 70 de dano, prendem
  por 2,5 s e curam 25% (você e a dupla).

**Ninja** (tantō na mão direita e kunai na esquerda, em pegada invertida; +8% de velocidade e +5% de dano de base),
rápido e frágil. Parado e andando, fica na pose da referência: agachado, kunai alto na frente do peito e tantō baixo.

- **Adagas**: corte do tantō (20), kunai cravado de cima (20) e corte em X com as duas (34, empurra). Segurar o clique
  emenda os três golpes.
- **Passo relâmpago** (5 s, 15 de mana): corre em linha reta até 7 m (no mínimo 3,5) na direção do mouse. Quem está no
  caminho leva 45, e no fim ele abre um corte em X (20) em quem ficou na frente. Não leva dano durante a corrida, e
  deixa para trás três sombras roxas na pose da corrida.
- **Lâminas envenenadas** (14 s, 20 de mana): raspa uma lâmina na outra e as duas ficam verdes por 10 s. Nesse tempo
  cada golpe (adagas, passo relâmpago e as sombras da suprema) envenena o monstro: ele perde 12 de vida por segundo
  durante 5 s (número verde, bolhas e o corpo esverdeado), sem tranco. Golpe novo renova o veneno.
- **Emboscada das sombras** (26 s, 45 de mana): marca até 6 monstros à frente (até 10 m; sem ninguém na frente, os mais
  perto), faz o selo de mão e afunda no chão, deixando uma poça de sombra. Seis cópias dele, roxas, saem pulando do
  chão atrás dos marcados, uma a cada 0,13 s, e cada uma crava as duas adagas (150; com veneno, envenena) e some em
  fumaça. Com menos de 6 marcados, as sombras que sobram atacam de novo pelo outro lado. Depois o original volta do
  chão. Não leva dano do selo até voltar.

Os números ficam em `DESC`, `HABS`, `CUSTO`, `BASE_HEROI`, `VENENO` e `SOMBRA_DANO`, em `src/main.js`. A caçada
**Novos caminhos** pede 10 monstros com cada um dos três heróis novos, e **Lâmina na sombra** pede 25 com o Ninja
(prêmio: a Máscara Oni e um elixir).

### Ícones das habilidades

Os 28 ícones ficam num atlas só, `public/magias-polygon.webp` (768x1344, 4 colunas Q/W/E/R x 7 linhas de herói), usado
pela barra de habilidades, pela mochila e pela tela de escolha de personagem. São renders low-poly feitos com os
**modelos dos próprios heróis** (as armas saem da malha de cada um; as supremas mostram o herói na pose da
habilidade). Para refazer ou trocar um ícone: `ferramentas/icones-habilidades/LEIA.md`.

### Animação do Druida

O Druida usava os mesmos clipes do Mago. `ferramentas/animacao-druida/melhorar.mjs` soma camadas de movimento por
cima deles: parado ele respira, troca o peso de perna e olha em volta; andando e correndo o tronco torce contra as
pernas, a cabeça fica firme e o cajado acompanha o passo; no ataque básico e no Espinho o corpo arma e solta o golpe.
Malha, ossos, sockets, durações e eventos (`release_s`, `impact_s`...) não mudam. Detalhes em
`ferramentas/animacao-druida/LEIA.md`.

### Efeitos das habilidades

Os efeitos seguem o estilo do POLYGON Particle FX da Synty (`src/vfx/polyfx.js`): bolinhas de cor chapada com sombra
de desenho, hexágonos, estrelinhas de quatro pontas, faíscas esticadas na direção do movimento, folhas, cruzinhas de
cura, anéis de choque no chão, círculos mágicos com runas, colunas de luz, clarões e cortes em meia-lua. As cores vêm
de paletas em degradê (o fogo vai de branco a amarelo, laranja, vermelho e escuro, e vira fumaça).

| Herói | O que aparece |
|---|---|
| Mago | rastro de labaredas na bola de fogo e explosão em bolinhas; círculo de gelo com estilhaços e neve; círculo de fogo e brasas nos orbes; círculo vermelho gigante na chuva de meteoros |
| Cowboy | clarão, faíscas e fumacinha no cano; rastro do tiro; faíscas no acerto (vermelhas e com estrelas no tiro na cabeça); poeira e vento no mortal; explosão da dinamite com fumaça e terra; círculo vermelho sob cada alvo do olho morto |
| Monge | estrelas e faíscas douradas nas palmas; rastro dourado no salto e círculo dourado na queda; coluna, círculo e explosão de ouro no corpo dourado, com estrelinhas em volta enquanto dura |
| Guerreiro | meia-lua de aço que varre e afina; faíscas e estrelas no escudo; ondas e círculo vermelhos no provocar; vento e poeira na investida e no redemoinho |
| Arqueira | rastro claro nas flechas (dourado no tiro de recuo); leque de luz; círculo de runas dourado onde a chuva cai; poeira e folhas no salto |
| Druida | rastro verde e folhas no espinho; círculo verde, terra e folhas nas raízes; coluna verde com cruzinhas na cura; círculo de 6 m e anéis de espinhos com folhas na ira da floresta |
| Ninja | riscos de vento nos cortes (verdes com veneno); fumaça de sombra, riscos roxos e três sombras na pose da corrida no passo relâmpago; faíscas e gotas verdes ao envenenar, lâminas que brilham verde e pingam; bolhas verdes nos envenenados; círculo de runas roxo e uma marca em cada alvo da emboscada, poça de sombra, fumaça roxa quando as sombras saem do chão e quando somem |

Todas as partículas cabem em dois draw calls. Os clarões pedem luz à reserva que o jogo já tem (nenhuma luz nova é
criada no meio da caçada, então os materiais não recompilam a cada tiro). Quem está na dupla vê os mesmos efeitos, e
com a aba em segundo plano nenhuma partícula é criada.

### Experiência e níveis

Cada monstro que cai dá experiência ao herói em uso (aparece um "+18 XP" roxo em cima dele); a barra dourada do
cartão mostra quanto falta. Cada herói tem o próprio nível, e o nível 2 pede 100 XP, o 3 pede 140, o 4 pede 180, e
assim por diante (+40 a cada nível).

- **Habilidades abrem com o nível:** Q no **nível 2**, W no **4**, E no **7** e a suprema (R) no **10**. Fechada, a
  habilidade fica cinza com um cadeado e o nível em que abre, e o automático não a usa. Os níveis ficam em
  `NIVEL_HABILIDADE`, em `src/combate/melhorias.js`.
- **Melhorias das habilidades:** do **nível 12 ao 45**, a cada 3 níveis, o herói ganha **1 ponto** (12 no total). Cada
  habilidade tem **3 melhorias**, compradas em ordem na mochila, aba **Habilidades** (botão **+**); a versão sem
  melhoria é mais simples que a antiga (a Bola de fogo, por exemplo, acerta um alvo só e passa a explodir em área na
  melhoria 2). Um selo **▲ N** na barra avisa quando há ponto para gastar. **Redistribuir** devolve os pontos do
  herói: só na cidade, a primeira vez de graça e depois 500, 1000, 1500... de ouro (teto de 5000). As regras e os
  textos das 84 melhorias ficam em `src/combate/melhorias.js`; o efeito de cada uma no combate, em
  `patch-melhorias.cjs` (procure por `mel(`). As melhorias valem também no PvP.
- **Onde ficam guardadas:** no save do personagem. Com conta, o servidor (`servidor/motor.js`, ações `melhorar` e
  `respec`) guarda e confere os pontos e cobra o ouro da redistribuição; enquanto a Edge Function `rp-jogo` publicada
  for antiga, o jogo guarda as melhorias só no aparelho e a redistribuição paga fica fechada.
- **Cada nível** dá +12 de vida, +10 de mana e +2% de dano, e enche a vida e a mana. Um aviso mostra o bônus e a
  habilidade que abriu, que pisca na barra.
- A aba **Perfil** mostra o XP que falta, as habilidades com o nível de cada uma e o bônus de nível somado.
- O painel **Testes** tem o botão **+1 nível**, para experimentar as habilidades sem caçar.

### Itens de classe

Arma, cabeça, peito, mão secundária, pernas e pés são de uma classe só: cada herói tem duas peças em cada um desses
espaços (uma simples e uma melhor; uma lendária por herói). **Anel, colar e capa** servem para todos, assim como
**pet e montaria**. Na mochila, peça de outro herói fica cinza e o detalhe diz de quem é ("só o Guerreiro").

| Herói | Peças de classe (raridade) |
|---|---|
| Mago | Cajado de Brasa, Cajado do Ossuário · Chapéu Estrelado, **Chapéu do Arquimago** · Manto de Aprendiz, Túnica Arcana · Lanterna do Coveiro, Grimório Rubro · Calças de Seda Azul, Calças Estreladas · Sapatilhas de Aprendiz, Sapatilhas Astrais |
| Cowboy | Revólver Cantor, **Peacemaker de Prata** · Chapéu do Xerife, Chapéu do Pistoleiro · Colete de Couro, Guarda-pó do Forasteiro · Laço de Couro, Bandoleira de Prata · Calças de Brim, Chaparreiras · Botas de Montaria, Botas de Espora |
| Monge | Faixas do Punho de Ferro, Manoplas de Jade · Chapéu de Palha, Faixa do Templo · Túnica Açafrão, **Manto do Grão-Mestre** · Cabaça do Peregrino, Sino de Bronze · Calças de Linho, Calças do Mestre · Sapatos de Pano, Sandálias de Madeira |
| Guerreiro | Espada Longa, Lâmina do Juramento · Elmo de Penacho, Elmo de Crânio · Cota de Malha, Peitoral de Costelas · Escudo da Estrela, Escudo de Lápide · Calças de Malha, Coxotes de Aço · Botas Ferradas, **Sabatons do Rei** |
| Arqueira | Arco Longo, Arco do Bosque Antigo · Capuz do Bosque, Capuz do Falcão · Corpete de Couro, Gibão do Caçador · Aljava Simples, Aljava de Penas · Calças de Couro Macio, Perneiras do Caçador · Botas de Andarilho, **Botas Élficas** |
| Druida | Cajado de Galho Vivo, Cajado do Cristal Verde · Coroa de Chifres, Grinalda de Flores · Vestido de Folhas, Manto de Musgo · Lanterna de Vaga-lumes, **Totem do Cervo** · Calças de Fibra, Perneiras de Casca · Sandálias de Cipó, Botas de Raiz |
| Ninja | Adagas Gêmeas, Presas da Víbora · Capuz da Sombra, **Máscara Oni** · Gi Noturno, Colete de Escamas Negras · Estrelas de Arremesso, Bombas de Fumaça · Calças da Sombra, Caneleiras de Ferro Negro · Tabi de Pano, Tabi de Seda Silenciosa |

Em negrito, a peça lendária de cada um. O saque favorece o herói em uso: 7 de cada 10 peças que caem são dele ou de
todos. Quando o prêmio de uma caçada é equipamento, ele vem para o herói que resgata (por exemplo, o peito épico do
Guerreiro ou o peito raro do Mago). Num save antigo, a peça que o herói não pode mais usar sai do corpo e vai para a
mochila (sem vaga, vira ouro), com um aviso ao abrir o jogo. Os itens ficam em `ITENS`, em `src/main.js`, e os
modelos em `ferramentas/pipeline/itens_classes.py` (os do Ninja em `itens_ninja.py`). Num save de antes do Ninja, ele
chega no nível 1 com as Adagas Gêmeas, o Capuz da Sombra e o Gi Noturno.

### Saque em bolsas, conjuntos e atributos novos

O que cai dos monstros é uma **bolsa de ouro**, a mesma para qualquer item: no chão não aparece cor nem nome de
raridade. Ao pegar, o item aparece como antes (o nome na cor da raridade) e vai para a mochila, e a bolsa fica no chão **aberta e vazia**,
solta umas moedas e afunda depois de 7 s. Bolsa aberta não é pega de novo, e o automático não anda até ela. Os itens
viraram só ícone: o jogo baixa um modelo, o da bolsa (fechada e aberta).

**Atributos novos** (com teto): **velocidade de ataque** (até +100%), **redução de recarga** das habilidades (até 40%),
**chance de crítico** (até 75%) e **dano crítico** (150% de base). O crítico vale para o básico e para as habilidades e
aparece como o número grande de golpe na cabeça. A aba Perfil mostra os quatro; a aba Habilidades mostra os ataques
por segundo.

| Item novo | Raridade | Atributos |
|---|---|---|
| Anel da Pressa | raro | +10% de velocidade de ataque |
| Anel do Carrasco | épico | +8% de crítico · +25% de dano crítico |
| Anel da Ampulheta | épico | +10% de redução de recarga · +15 de mana |
| Anel do Sangue Frio | lendário | +10% de crítico · +30% de dano crítico · +6% de velocidade de ataque |
| Colar do Tempo Partido | raro | +12% de redução de recarga |
| Medalhão da Fúria | épico | +12% de velocidade de ataque · +8% de dano |
| Olho do Necromante | lendário | +10% de crítico · +40% de dano crítico · +20 de mana |
| Capa do Vento Cortante | raro | +10% de velocidade de ataque · +4% de velocidade |
| Manto da Lua Negra | épico | +8% de crítico · +4% de defesa · +3% de velocidade |
| Cajado do Eclipse (Mago) | épico | +20% de dano · +4 dano base · +10% de redução de recarga |
| Revólver Relâmpago (Cowboy) | épico | +18% de dano · +4 dano base · +18% de velocidade de ataque |
| Manoplas do Trovão (Monge) | épico | +18% de dano · +4 dano base · +15% de velocidade de ataque |
| Montante do Carrasco (Guerreiro) | lendário | +26% de dano · +5 dano base · +10% de crítico · +50% de dano crítico |
| Arco Gêmeo (Arqueira) | épico | +18% de dano · +4 dano base · +20% de velocidade de ataque |
| Cajado do Inverno Verde (Druida) | épico | +18% de dano · +4 dano base · +25 de mana · +15% de redução de recarga |
| Adagas da Lua Rubra (Ninja) | lendário | +26% de dano · +5 dano base · +15% de crítico · +40% de dano crítico |

**Conjuntos** (raridade nova, cor turquesa): cada herói tem um conjunto de seis peças (arma, cabeça, peito, pernas,
pés e mão secundária). As peças já são fortes sozinhas, e vestir 2, 4 e 6 delas soma bônus. O detalhe da peça na
mochila mostra o conjunto, quantas estão vestidas e as faixas que já valem.

| Herói | Conjunto | 2 peças | 4 peças | 6 peças |
|---|---|---|---|---|
| Mago | Vigília do Arquimago | +10% de redução de recarga | +12% de crítico | +40% de dano crítico · +10% de dano |
| Cowboy | Pistoleiro do Crepúsculo | +15% de velocidade de ataque | +15% de crítico | +50% de dano crítico |
| Monge | Punho do Lótus Dourado | +15% de velocidade de ataque | +10% de redução de recarga | +12% de crítico · +30% de dano crítico |
| Guerreiro | Bastião do Juramento | +6% de defesa | +150 de vida · +10% de redução de recarga | +20% de dano · +10% de crítico |
| Arqueira | Olho do Falcão | +15% de velocidade de ataque | +15% de crítico | +60% de dano crítico |
| Druida | Coração do Bosque | +12% de redução de recarga | +150 de vida · +3 de mana por segundo | +13% de redução de recarga · +15% de dano |
| Ninja | Lua Silenciosa | +15% de velocidade de ataque | +20% de crítico | +60% de dano crítico |

Chance de cada raridade nas peças que caem:

| Mapa | Comum | Incomum | Raro | Épico | Lendário | Conjunto |
|---|---|---|---|---|---|---|
| Cemitério | 40% | 32% | 18% | 8,3% | 1,4% | 0,3% |
| Floresta | 26% | 34% | 26% | 11,2% | 2,2% | 0,6% |
| Catacumbas | 12% | 28% | 33% | 19% | 5% | 3% |

Os conjuntos ficam em `CONJUNTOS` e as chances em `PESO_RAR`, em `src/main.js`. Os ícones das peças novas são
variantes repintadas das peças que já existiam, com o tom de cada conjunto (`ferramentas/pipeline/itens_conjuntos.py`).

## Monstros e alvo

- Cada esqueleto tem **370 de vida** (70 + 300) e bate 14 por golpe; os goblins estão na tabela acima. Os números
  ficam em `INIMIGOS`, no começo da parte "inimigos" de `src/main.js`.
- O **alvo selecionado** aparece no alto da tela (abaixo do cartão do herói em telas estreitas): retrato do monstro,
  nome, nível (nas Catacumbas), vida, o que ele está fazendo (saindo da cova ou da tenda, andando, correndo, atacando, congelado, caído),
  ataque e distância. Um anel vermelho no chão marca o alvo.
- O alvo é, nesta ordem: o monstro que você clicou (fica **fixo**, com anel dourado, até cair), o alvo do modo
  automático, o que está sob o mouse, o último que você acertou ou o mais perto. Clicar no chão vazio solta o alvo fixo.
  No automático, o herói ataca o alvo fixo primeiro.

### Golpes especiais e efeitos das trevas

- Os golpes especiais dos monstros ficam em `ESPECIAIS` (`src/combate/balanceamento.js`). O **Esqueleto comum só tem o
  ataque básico**: o "Golpe esmagador" ficou marcado com `soChefe` e só o **Rei Esqueleto** (chefe do 1º andar) usa.
  Os esqueletos que o Necromante invoca também só batem.
- Os efeitos do **Vampiro** e do **Necromante** ficam em `src/vfx/trevas.js`, ligados ao jogo por `patch-trevas.cjs`:
  - Vampiro: o tiro é uma **lança de sangue** facetada com gotas girando em volta e uma coroa de espinhos no impacto;
    a Sangria avisa com um **sigilo** no chão (anel, dois triângulos girando ao contrário e uma veia de sangue que
    sai do vampiro) e estoura em **espinhos de sangue**. O sangue continua fosco, sem brilho.
  - Necromante: o tiro é um **orbe** com núcleo escuro, lascas em órbita e cauda; a invocação tem um **ritual** de
    dois círculos com almas subindo em espiral, uma **fenda verde** que corre do necromante até onde cada esqueleto
    nasce e uma chama de alma nos pés dos invocados; a maldição acende **chamas na borda** do círculo, uma a uma.
- `scripts/test-trevas.mjs` confere a regra do Esqueleto e se todo efeito sai da cena quando acaba.

## Colisão

Só o que é grande bloqueia a passagem; o resto é cenário e dá para passar por cima.

- **Cemitério:** árvores, tocos, a cripta, a estátua do anjo, as pedras e a gaiola. Covas, lápides, cruzes, lajes,
  caixões, velas, crânios e lanternas são cenário; as covas continuam abrindo e soltando os esqueletos.
- **Cidade:** casas, taverna, ferraria (e a bigorna, o rebolo e a tina da frente), chafariz, poço, barracas da feira,
  carroças, árvores e o portal lacrado. Bancos, barris, caixas, postes, placas e canteiros são cenário.
- **Floresta:** tendas, torre de vigia, fogueiras, caldeirão, espeto, totens, árvores, pedras, troncos e tocos.
- **Portais:** só os pilares e os obeliscos; a plataforma é chão.
- **Catacumbas:** o mapa é uma grade de células de 2 m (chão ou rocha). As paredes bloqueiam tudo: herói, monstros,
  flechas, tiros, espinhos e raios. Os monstros só veem o herói com a linha livre e chegam até ele pelos corredores
  (caminho calculado na grade), sem cortar quina. Ataques de longe só saem com a linha livre, e avanços, saltos,
  recuos e a bola de fogo param na parede. Sarcófagos, colunas, braseiros, o altar e as estantes também bloqueiam.

Muros, cerca e paliçada são o limite do mapa. As regras estão nos scripts `mapa_*.py` de `ferramentas/pipeline`,
então valem também quando os mapas forem gerados de novo.

## Modo automático (idle)

Liga no botão **Automático** ou na tecla T. O herói:

- escolhe o monstro mais perto (ou o alvo fixo) e usa as quatro habilidades quando compensa: gelo quando alguém
  encosta, suprema quando há um grupo, dinamite onde os mortos se juntam, cem palmas quando dois ou mais estão na frente;
  o Monge usa o Corpo Dourado sempre que ele está pronto e há um esqueleto ao alcance, e enquanto está dourado não recua;
  o Guerreiro provoca quando há dois ou mais perto e investe em quem está a uma corrida; a Arqueira dá o tiro de recuo
  quando alguém encosta; a Druida prende grupos nas raízes e se cura (ou cura a dupla) abaixo de 60% de vida;
  o Ninja envenena as adagas quando há monstros perto, usa o passo relâmpago quando há alguém na linha da corrida e a
  emboscada quando há três ou mais à frente;
- **faz kite**: o Mago, o Cowboy, a Arqueira e a Druida batem de longe e recuam quando os monstros chegam perto (o Cowboy dá o
  mortal e a Arqueira o tiro de recuo para longe deles); o Monge entra, bate e sai do golpe quando vê o aviso vermelho
  do ataque (o Ninja também); o Guerreiro fica no meio deles e só recua abaixo de 40% de vida, se não estiver provocando;
- desvia de lápides, árvores e paredes, e não se encurrala na borda; nas Catacumbas segue os corredores até o monstro
  e sai de cima do círculo do necromante;
- usa o mesmo ataque básico do jogador: espera o golpe sair antes de andar (só cancela para desviar de um ataque) e
  kita depois do disparo;
- toma poção de vida abaixo de 40% e de mana quando falta, busca o saque quando não há perigo por perto;
- se cair, levanta sozinho depois de 4 segundos.

Andar com as setas ou o joystick tem prioridade sobre o automático; ao soltar, ele volta a decidir sozinho. Uma ordem
do jogador (clique direito ou A) também vale primeiro: quando ela termina, o automático volta.

O jogo não pausa: com a mochila aberta a caçada segue atrás da janela, e com a aba minimizada ou em segundo plano
um Worker mantém a simulação rodando (o navegador para de desenhar, mas o herói continua caçando).

### Regras do automático (aba Automático da mochila)

- **Poções:** a porcentagem de vida e de mana abaixo da qual o herói toma poção (0% = nunca). Uma opção liga a poção
  automática também no modo manual.
- **Habilidades:** para cada habilidade do herói atual, ligar ou desligar e o mínimo de monstros para usar
  (encostando, à vista, juntos num ponto, à frente ou perto, conforme a habilidade). O ataque básico é sempre usado.
- **Saque e venda automática:** para poções e elixires, materiais (ossos, velas, ectoplasma) e cada raridade de
  equipamento (comum, incomum, raro, épico, lendário, conjunto), escolha **Guardar**, **Vender** ou **Excluir**.
  - **Vender:** o item cai e, quando o herói pega, vira ouro na hora, sem ocupar a mochila.
  - **Excluir:** o item nem cai.
  - **De outros heróis:** peças de classe que o herói atual não pode usar seguem a raridade (**Pela raridade**) ou são
    sempre vendidas ou excluídas, de qualquer raridade.
  - Dois botões fazem o mesmo com o que já está na mochila: vender o que está em Vender e excluir o que está em Excluir.
  - Preço de venda: comum 8, incomum 20, raro 50, épico 140, lendário 450, conjunto 320; poção 6, elixir 90; osso 3, vela 4,
    ectoplasma 30. A aba mostra quantos itens já foram vendidos e por quanto.

As regras ficam salvas com o progresso. Na mochila, cada item mostra quanto vale; **Vender** troca por ouro (épico e
lendário pedem um segundo clique) e **Excluir** apaga o item de vez (pede um segundo clique); ele não cai no chão.

## Caçada em dupla

Abra **Grupo** (tecla G):

- **Criar sala e copiar convite** copia um link `.../?sala=CODIGO`. Quem abrir o link entra na sua caçada.
- Em **Online agora** aparece quem está com o jogo aberto; **Convidar** manda o convite direto. Quem recebe vê
  um aviso no alto da tela com **Caçar junto** e **Agora não**.
- Também dá para digitar o código da sala.

Quem cria a sala é o anfitrião: ele escolhe o mapa, e o jogo dele comanda os monstros e manda a posição deles
algumas vezes por segundo. Quando o anfitrião atravessa um portal, quem entrou vai junto para o mesmo mapa
(quem entrou não atravessa portal sozinho). Quem entrou vê os mesmos monstros, e o dano que causa é aplicado pelo
anfitrião. Os monstros atacam o herói vivo mais perto, de qualquer um dos dois. Cada um ganha a experiência e o
próprio saque de cada monstro que cai. Se o anfitrião sair, quem entrou volta a caçar sozinho no mapa em que está.

Os heróis se ajudam: o Guerreiro de qualquer um dos dois puxa os monstros para si com o Provocar, o atordoamento das
raízes e da investida vale para os dois, e a cura da Druida (Cura e Ira da floresta) cura também o parceiro a até 10 m.
O veneno do Ninja de quem entrou tira vida dos monstros do anfitrião a cada segundo, e os dois veem os monstros
envenenados; quem vê o Ninja do parceiro vê as lâminas verdes, o rastro da corrida, ele sumir no chão e as seis sombras.
Nas Catacumbas, os dois veem o nível dos mortos, os raios e os círculos do necromante, e o círculo tira a resistência
de quem estiver em cima, seja quem for.
O herói do parceiro baixa na hora em que ele aparece, se ainda não estiver no seu navegador.

A conexão usa a Supabase Realtime (só broadcast e presença; nada é gravado no banco). O plano grátis da Supabase
tem limite de mensagens por mês: uma dupla jogando gasta em torno de 30 mensagens por segundo.

Para testar sem internet, abra duas abas com `?rede=local` no fim do endereço: elas conversam entre si pelo navegador.

## Bolsa de saque no PvP (caçada Perigosa)

Quem morre numa caçada **Perigosa** (para outro jogador ou para um monstro) deixa no chão, onde caiu, uma **bolsa**
com o saque da caçada que perdeu (e a bag save, se tinha a caveira). Equipamento nunca cai. O saque cai **na hora da
morte**, sem esperar o clique em Reviver.

- **Quem pode abrir:** qualquer caçador vivo da mesma caçada, a até 2 m da bolsa. A bolsa fica **3 minutos** no chão
  (anel vermelho e a marca "☠ Bolsa de Fulano" com o tempo que resta).
- **Abrir:** tecla **F**, o botão "Revistar a bolsa" ou um toque na marca da bolsa. Abre a janela de saque no estilo
  do Tarkov: uma grade de casas com os itens escondidos, **revistados um a um** (os comuns primeiro, os raros por
  último e mais devagar). A revista continua de onde parou se a janela fechar. Afastar-se mais de 3,4 m, morrer ou
  abrir a mochila fecha a janela.
- **Pegar:** um toque no item revelado leva a pilha inteira; **Pegar tudo** leva o que já foi revelado. O que vem da
  bolsa entra na mochila como saque em risco (se quem pegou morrer, cai na bolsa dele).
- **Disputa:** cada item vai para um jogador só. Se dois pedem o mesmo, leva quem o servidor atender primeiro e o
  outro vê "Outro caçador pegou antes".

Arquivos: regras em `src/pvp/bolsa-regras.js` (tempos, raio, grade); bolsa no chão e janela em `src/pvp/bolsas.js` e
`bolsas.css`; ganchos em `src/pvp/pvp.js`, `src/guilda/guilda.js` e `patch-bolsa-pvp.cjs`. No servidor, a bolsa mora
no banco (`supabase/migrations/005_bolsas_pvp.sql`: tabela `rp_srv.pvp_bolsas` e as funções `rp_srv_bolsa_criar`,
`rp_srv_bolsas` e `rp_srv_bolsa_pegar`); o motor (`servidor/motor.js`) decide o que cai (`morte`) e confere quem pega
(`bolsa_pegar`), e a Edge Function cria a bolsa, lista (`op:'bolsas'`) e entrega os itens pela caixa de recados.
**Ordem para publicar: primeiro a migração 005, depois a Edge Function `rp-jogo`.** Sem a migração o jogo não quebra,
mas o saque de quem morre na Perigosa some em vez de virar bolsa.

Testes: `scripts/test-bolsa-pvp.mjs` (regras, motor e Edge Function) e `scripts/test-bolsa-pvp-sql.mjs`, que roda a
migração num Postgres de verdade dentro do node (PGlite; sem ele instalado, o teste é pulado).

## Itens de lucro, forja de prata e alquimia

Os monstros dos andares deixam **material para vender** (ou usar no alquimista), e cada chefe deixa um **troféu**.
Tudo fica na mochila como material e vende pelo preço da tabela. Os ícones vêm de um atlas próprio, `src/lucro.webp`.

| Monstro | Item (chance por abate) | Vale |
| --- | --- | --- |
| Esqueleto | Crânio Rachado (16%), Dente de Ouro (3%) | 6, 30 |
| Zumbi | Carne Podre (18%), Olho de Zumbi (5%) | 9, 22 |
| Carniçal | Garra de Carniçal (16%), Coração Ressequido (5%) | 14, 40 |
| Necromante | Pó de Necromante (20%), Página de Grimório (15%), Gema da Alma (4%) | 12, 22, 65 |
| Vampiro | Dente de Vampiro (15%), Frasco de Sangue (4%), **Barra de Prata** (5%) | 28, 70, 45 |

As chances usam o mesmo fator de nível do resto do saque (herói muito acima do monstro ganha menos) e o bônus da
caçada Perigosa. Chefe: a tabela do monstro com chance 3× maior e **sempre** o troféu do andar (Coroa do Rei Esqueleto
120, Mandíbula do Ancião 170, Crânio Ritual 240, Cálice do Conde 300, Ídolo de Ossos 360, Coração da Abominação 420,
Espelho da Anciã 500, Filactério do Lich 650 ouro). Chefe vampiro sempre deixa também uma Barra de Prata.

**Forja de prata** (Loja de Equipamentos, aba Forja): uma Barra de Prata + `50 + 5 × nível da arma` de ouro banham a
arma em prata para sempre: +20% de dano contra vampiros (Vampiro, Conde Vampiro, Vampira Anciã), a mesma propriedade
das armas de prata. Vale para a arma equipada e para as da mochila; a arma banhada ganha um losango prateado na
mochila. Vendeu ou perdeu a arma: o banho some com ela.

**Alquimia** (Loja de Poções, aba Alquimia): material da mochila + a taxa do alquimista = um elixir. Beber pela mochila
dá o efeito por 5 minutos ao herói em jogo (beber o mesmo de novo renova o tempo; elixires diferentes somam). Os
efeitos ativos aparecem em cima da barra de vida, com o tempo que falta.

| Elixir | Receita | Efeito |
| --- | --- | --- |
| Poção de Resistência Mágica | 2 Pó de Necromante, 3 Ossos, 1 Vela, 15 ouro | +40 resistência mágica |
| Elixir Pele de Osso | 6 Ossos, 2 Crânios Rachados, 15 ouro | +40 armadura física |
| Tônico do Carniçal | 3 Garras de Carniçal, 2 Carnes Podres, 20 ouro | +12% velocidade de ataque |
| Colírio do Olho Morto | 2 Olhos de Zumbi, 1 Vela, 20 ouro | +8% chance de crítico |
| Elixir de Sangue Antigo | 1 Frasco de Sangue, 2 Dentes de Vampiro, 30 ouro | +15% de dano |
| Essência Espectral | 1 Ectoplasma, 2 Páginas de Grimório, 1 Pó de Necromante, 25 ouro | +3 mana/s, +10% redução de recarga |

O elixir vende por menos do que custa fazer: a alquimia é para usar, não para ganhar ouro.

Arquivos: itens e saque em `src/itens/lucro.js`, regras da forja em `src/itens/forja.js`, receitas e efeitos em
`src/itens/alquimia.js`, ganchos no jogo em `patch-lucro.cjs`, abas Forja e Alquimia em `src/lojas.js`. No servidor,
`servidor/gerar-dados.mjs` põe os itens no catálogo e `servidor/motor.js` sorteia o saque no `abate` e confere
`forja_prata`, `alquimia` e o efeito do `usar` (listas `prata` e `efeitos` do estado). Não precisa de migração; basta
publicar a Edge Function `rp-jogo` de novo. Com o servidor antigo, a forja e o alquimista avisam que abrem quando o
servidor for atualizado. Ícones: `ferramentas/pipeline/itens_lucro.py` (Blender, no estúdio dos outros ícones de item;
`SAMPLES=40 python3 itens_lucro.py` refaz os ícones e o atlas). Testes: `scripts/test-lucro.mjs`.

## Interface de combate: sinais, bordas, títulos, barra dos outros jogadores

Tudo ligado ao jogo pelo `patch-interface.cjs`; não muda o servidor.

- **Sinais de efeito** (`src/ui/buffs.js`): uma fileira de ícones em cima da barra de habilidades (no toque, na beirada
  de baixo, ao lado dos botões de habilidade) com tudo o que está agindo no herói: efeito de habilidade (orbes de
  fogo, corpo dourado, provocação, cura, lâminas), elixires, proteção de chegada do PvP, maldição do círculo profano,
  atordoamento, sangramento e infecção. Borda dourada = bom, vermelha = ruim; a sombra que gira e o número mostram o
  tempo que falta. Passar o mouse (ou tocar) mostra o nome e o que o efeito faz. A barrinha e o aviso antigos do painel
  Controles saíram.
- **"+" de melhoria**: com ponto para gastar, aparece um "+" em cima de cada habilidade que pode subir. Passar o mouse
  mostra o que o próximo nível faz; clicar gasta o ponto (no toque, o primeiro toque mostra e o segundo confirma). O
  aviso que abria a aba Habilidades saiu; a aba continua lá para ver tudo e redistribuir.
- **Retrato quadrado e bordas** (`src/ui/bordas.js`, desenhadas em SVG): Ferro (nível 1), Bronze (10), Prata (20), Ouro
  (30), Rubi (40), Lenda (50), Caça-Vampiros (derrotar o Conde Vampiro) e Coroa do Lich (derrotar o Lich). Sem escolha,
  vale a melhor de nível; a escolha é na aba Perfil (`SAVE.borda`). O nível fica numa plaquinha no canto do retrato.
- **Títulos** (`src/ui/titulos.js`): 14 títulos só de enfeite (nível, abates, chefes, PvP, ouro), escolhidos na aba
  Perfil (`SAVE.titulo`). Aparecem em cima do nome, para você e para os outros jogadores (na rede vai só o id do
  título, no campo `tt` da posição; o nível vai em `lv`).
- **Nome e vida dos outros jogadores**: nível, nome e uma barra só de vida no estilo do LoL, com uma marca a cada 50,
  100, 250 ou 500 de vida conforme o total; verde para aliado, vermelha para quem pode atacar você na caçada Perigosa.
  Não mostra mana. (Antes o nome e a barra ficavam um em cima do outro.)
- **Recarga das poções**: poções e elixires dividem uma recarga de 5 s; os espaços 5 e 6 da barra mostram o relógio e
  o modo automático espera. Vale só no jogo (o servidor não simula a vida do herói).
- Correções: o ícone das poções tinha sumido dos espaços 5 e 6 (`public/hud-full-icons.css`) e, no toque, os botões
  das habilidades ainda fechadas saíam da tela (`public/mana-cadeados.css`).

Testes: `scripts/test-bordas.mjs`.

## Tilesets de horror: cemitério e masmorras

O cemitério e as masmorras (catacumbas e andares 3 a 8) usam os mesmos kits de antes, redesenhados no estilo facetado
dos heróis. As peças antigas mantêm o nome, então todos os mapas mudam juntos sem mexer no gerador.

**Masmorras (`CatacumbaKit`, 46 peças).** Antes o fundo parecia a muralha de um castelo (tijolo certinho, cornija e
tampa lisa). Agora as salas parecem cavadas na rocha:

- paredes de pedra bruta com blocos faltando, pés de pedra solta e o topo em rocha escura e irregular (`Top_01` e
  `Top_02`); as variações trazem caveira embutida, buraco com um braço de osso, esqueleto acorrentado, olhos vermelhos
  no escuro (`Wall_Eyes_01`) e sangue escorrido (`Wall_Blood_01`);
- lajes gastas e tortas, com rachadura, terra, ossos, grade de ferro e laje faltando; as raras `Floor_Blood_01/02`
  (rastro e poça de sangue) e `Floor_Glow_01` (grade com brasa vermelha embaixo);
- colunas rachadas com corrente e caveiras, mortalha com sigilo de sangue no lugar do estandarte;
- peças novas de cena: empalado, cavalete de tortura, dama de ferro, ganchos, pilha de corpos amortalhados, estacas,
  poça de sangue e o trono de ossos (um por masmorra, na parede norte da sala do chefe, com luz vermelha).

**Cemitério (`CemiterioKit`, 58 peças).** Ruína de capela no fundo do mapa, carro fúnebre, árvore dos enforcados,
estátua da Morte, poço, mão saindo da cova, cogumelos e fogos-fátuos (luz verde).

**Chão de textura fina (`src/cenario/chao.js`, `patch-chao.cjs`).** O capim e a terra batida não são mais triângulos
de cor. Cada tile de chão é um quadrado só (2 triângulos) num material à parte (`M_Grama`, `M_Terra`), e o jogo
desenha nele um grão miúdo calculado pela posição no mundo, e não pela peça. O gramado fica contínuo, sem emenda nem
quadrados entre os tiles; a terra das covas e do caminho usa o mesmo grão em marrom. A textura é feita na hora
(256 × 256, nada a baixar), repete a cada 5,12 m e leva por cima uma variação larga e suave que esconde a repetição.
As cores ficam em `CHAO_CORES`.

**Enfeite dos mapas (`ferramentas/pipeline/decorar_andares.py`).** O gerador dos andares 3 a 8 não está neste
repositório, então as peças novas entram por um script que roda em cima dos mapas prontos e pode ser rodado de novo
(ele desfaz a rodada anterior antes): troca parte das paredes e tampas pelas variações, encosta as peças de cena nas
paredes das salas (longe de tocas, portais, chegada e passagens, com colisão), põe o trono na sala do chefe e
espalha sangue no piso; no cemitério sorteia as variações de capim e coloca a capela e o resto.

```
cd web/ferramentas/pipeline
python3 kitbuild.py catacumbakit export        # ou: sheet (prancha de conferência em out/catacumba/renders)
python3 envbuild.py export                     # kit do cemitério
python3 exportar_web.py kits CatacumbaKit CemiterioKit   # só estes kits: GLB em modelos_fonte/, meta e paletas
python3 decorar_andares.py                     # todas as masmorras e o cemitério (ou: decorar_andares.py andar4)
cd ../.. && npm run modelos
```

Peso: o kit das catacumbas foi de 193 para 331 KB e o do cemitério de 511 para 577 KB (baixados uma vez). Em
triângulos desenhados, o cemitério caiu de 2,64 milhões para 0,51 milhão (o chão sozinho, de 2,32 milhões para
0,18 milhão) e as masmorras subiram cerca de 30% (catacumbas: 281 mil para 363 mil). Nada muda no servidor.
Testes: `scripts/test-chao.mjs`.

## Supabase e Vercel

- Supabase: projeto **rupteryagame** (região São Paulo). A URL e as chaves públicas ficam em `src/online/config.js`
  e podem ser trocadas pelas variáveis `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_ANON_KEY`.
- Vercel: o projeto usa esta pasta como raiz (Root Directory = `web`). `vercel.json` define o build e o cache longo
  dos arquivos em `assets/`. Commits que não mexem em `web/` não geram build novo.

## Peso

| Parte | Tamanho baixado |
|---|---|
| Código (three.js e o jogo) | cerca de 250 KB com gzip |
| Ao abrir na cidade: o herói em uso, pets e montarias, portais e o kit da cidade (GLB com meshopt) | 720 KB |
| Cada outro herói, só quando é escolhido (ou quando o parceiro da dupla o usa) | 130 a 152 KB |
| No primeiro mapa de caça: a bolsa de saque (fechada e aberta) | 13 KB |
| Ao entrar no cemitério pela primeira vez: kit do cemitério e esqueleto | 676 KB |
| Ao entrar na floresta pela primeira vez: kit da floresta e os três goblins | 530 KB |
| Ao entrar nas catacumbas pela primeira vez (pela cripta do cemitério): kit das catacumbas e os três mortos | 593 KB |
| Ícones dos itens e retratos (180 ícones) | 664 KB |
| Fontes | cerca de 70 KB |
| Rede (só quando conecta) | 17 KB com gzip |

## Estrutura

```
web/
  index.html              HUD e janelas
  src/main.js             o jogo (mapas e portais, heróis, monstros, mochila, modo automático, caçada em dupla)
  src/estilo.css          visual da interface
  src/vfx/meteoros.js     efeitos de fogo e meteoros
  src/cenario/chao.js     chão de textura fina (capim e terra) dos kits
  src/online/             rede: supabase.js (Realtime), local.js (teste entre abas), config.js
  src/dados/              dados gerados pelo pipeline (clipes, paletas, mapas, atlas, tamanhos)
  src/modelos/            modelos GLB comprimidos
  scripts/modelos.mjs     comprime os GLB de modelos_fonte/ (npm run modelos)
  ferramentas/pipeline/   scripts do Blender que geram personagens, kits de cenário, mapas, itens e ícones
```

## Mudar ou criar modelos

Os modelos, os ícones e o mapa saem de scripts Python que rodam o Blender 5.3 como módulo (`pip install bpy==5.3.0`,
com `numpy`, `scipy` e `pillow`). Na pasta `web/ferramentas/pipeline`:

```bash
python3 charbuild.py Mago Cowboy Monge Esqueleto   # personagens e animações -> out/elenco/ (os goblins também)
python3 charbuild.py Guerreiro Arqueira Druida Ninja   # heróis novos (poses resolvidas ficam em cache/*_poses.json)
python3 charbuild.py Zumbi Carnical Necromante     # os mortos das catacumbas (char_mortos.py)
python3 envbuild.py export                         # kit do cemitério -> out/cemiterio/
python3 kitbuild.py cidadekit export               # kit da cidade -> out/cidade/
python3 kitbuild.py florestakit export             # kit da floresta e do acampamento goblin -> out/floresta/
python3 kitbuild.py catacumbakit export            # kit das catacumbas (pisos, paredes, nichos, sarcófagos) -> out/catacumba/
python3 kitbuild.py comumkit export                # portais e a dinamite (todos os mapas) -> out/comum/
python3 kitbuild.py cidadekit sheet                # folha de contato das peças (Cycles), para conferir
python3 mapa_cemiterio.py && python3 mapa_cidade.py && python3 mapa_floresta.py   # layouts -> out/*/mapa.json
python3 mapa_catacumba.py                          # salas, corredores, grade e pontos de surgimento -> out/catacumba/
python3 itensbuild.py export && python3 itensbuild.py icons && python3 itensbuild.py portraits   # ItensKit + SaqueKit
python3 build_atlas.py                             # junta os ícones em src/icones.webp
python3 exportar_web.py                            # leva tudo para web/modelos_fonte e src/dados
cd ../.. && npm run modelos && npm run build
```

Os kits novos seguem as regras do cemitério: 1 unidade = 1 m, pisos de 2 x 2 m com topo em z = 0, frente das peças
para -Y no Blender, uma paleta em rampa por kit e nomes no padrão Synty (`SM_Env_*`, `SM_Prop_*`, `SM_Bld_*`).
O anel de fora de cada mapa usa um piso simples (`*_Far_01`), para o mapa pesar menos.
