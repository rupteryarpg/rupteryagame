# Rupterya na web: Cemitério dos Esqueletos

Versão do jogo que roda no navegador e é publicada na Vercel. É um idle: o herói pode caçar sozinho
(modo automático) e dá para chamar outra pessoa para caçar junto, cada um no próprio computador.
O projeto Godot continua na raiz do repositório; esta pasta é independente dele.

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

| Tecla | O que faz |
|---|---|
| WASD, setas | anda (Shift anda devagar) |
| clique, 1 | ataque básico (clicar num esqueleto também o fixa como alvo) |
| botão direito, 2, 3, Q, 4, F | habilidades (a 4 é a suprema) |
| H | troca de herói: Mago, Cowboy e Monge |
| **T** | **modo automático liga e desliga** |
| **G** | **janela do grupo: convite e caçada em dupla** |
| I ou B | mochila, equipamento e regras do automático (o jogo continua rodando) |
| M | monta e desmonta |
| 5 e 6 | poção de vida e de mana |

No celular, os botões ficam na tela e o cartão do herói tem os botões **Automático** e **Grupo**.

## Esqueletos e alvo

- Cada esqueleto tem **370 de vida** (70 + 300) e bate 14 por golpe. Os números ficam em `ESQ`, no começo da parte
  "covas e esqueletos" de `src/main.js`.
- O **alvo selecionado** aparece no alto da tela (abaixo do cartão do herói em telas estreitas): retrato da caveira,
  vida, o que ele está fazendo (saindo da cova, andando, atacando, congelado, caído), ataque e distância. Um anel
  vermelho no chão marca o esqueleto.
- O alvo é, nesta ordem: o esqueleto que você clicou (fica **fixo**, com anel dourado, até cair), o alvo do modo
  automático, o que está sob o mouse, o último que você acertou ou o mais perto. Clicar no chão vazio solta o alvo fixo.
  No automático, o herói ataca o alvo fixo primeiro.

## Colisão

Só árvores, tocos, a cripta, a estátua do anjo, as pedras e a gaiola bloqueiam a passagem. Covas, lápides, cruzes,
lajes, caixões, velas, crânios e lanternas são cenário: dá para passar por cima, e as covas continuam abrindo e
soltando os esqueletos. A cerca é o limite do mapa. A regra está em `ferramentas/pipeline/mapa_cemiterio.py`
(dicionário `RAIO` e caixa da cripta), então vale também quando o mapa for gerado de novo.

## Modo automático (idle)

Liga no botão **Automático** ou na tecla T. O herói:

- escolhe o esqueleto mais perto (ou o alvo fixo) e usa as quatro habilidades quando compensa: gelo quando alguém
  encosta, suprema quando há um grupo, dinamite onde os mortos se juntam, cem palmas quando dois ou mais estão na frente;
  o Monge usa o Corpo Dourado sempre que ele está pronto e há um esqueleto ao alcance, e enquanto está dourado não recua;
- **faz kite**: o Mago e o Cowboy batem de longe e recuam quando os mortos chegam perto (o Cowboy dá o mortal
  para longe deles); o Monge entra, bate e sai do golpe quando vê o aviso vermelho do ataque;
- desvia de lápides, árvores e paredes, e não se encurrala na borda;
- toma poção de vida abaixo de 40% e de mana quando falta, busca o saque quando não há perigo por perto;
- se cair, levanta sozinho depois de 4 segundos.

Andar com o teclado ou o joystick tem prioridade sobre o automático; ao soltar, ele volta a decidir sozinho.

O jogo não pausa: com a mochila aberta a caçada segue atrás da janela, e com a aba minimizada ou em segundo plano
um Worker mantém a simulação rodando (o navegador para de desenhar, mas o herói continua caçando).

### Regras do automático (aba Automático da mochila)

- **Poções:** a porcentagem de vida e de mana abaixo da qual o herói toma poção (0% = nunca). Uma opção liga a poção
  automática também no modo manual.
- **Habilidades:** para cada habilidade do herói atual, ligar ou desligar e o mínimo de esqueletos para usar
  (encostando, à vista, juntos num ponto, à frente ou perto, conforme a habilidade). O ataque básico é sempre usado.
- **Saque:** o que o herói guarda: poções e elixires, materiais (ossos, velas, ectoplasma) e equipamento por raridade
  (comum, incomum, raro, épico, lendário). O que está desmarcado é excluído assim que cai. Um botão exclui da mochila
  o que já está lá e ficou desmarcado.

As regras ficam salvas com o progresso. Na mochila, **Excluir** apaga o item de vez (pede um segundo clique); ele não
cai no chão.

## Caçada em dupla

Abra **Grupo** (tecla G):

- **Criar sala e copiar convite** copia um link `.../?sala=CODIGO`. Quem abrir o link entra na sua caçada.
- Em **Online agora** aparece quem está com o jogo aberto; **Convidar** manda o convite direto. Quem recebe vê
  um aviso no alto da tela com **Caçar junto** e **Agora não**.
- Também dá para digitar o código da sala.

Quem cria a sala é o anfitrião: o jogo dele comanda os esqueletos e manda a posição deles algumas vezes por segundo.
Quem entrou vê os mesmos mortos, e o dano que causa é aplicado pelo anfitrião. Os esqueletos atacam o herói vivo
mais perto, de qualquer um dos dois. Cada um ganha a experiência e o próprio saque de cada esqueleto que cai.
Se o anfitrião sair, quem entrou volta a caçar sozinho.

A conexão usa a Supabase Realtime (só broadcast e presença; nada é gravado no banco). O plano grátis da Supabase
tem limite de mensagens por mês: uma dupla jogando gasta em torno de 30 mensagens por segundo.

Para testar sem internet, abra duas abas com `?rede=local` no fim do endereço: elas conversam entre si pelo navegador.

## Supabase e Vercel

- Supabase: projeto **rupteryagame** (região São Paulo). A URL e as chaves públicas ficam em `src/online/config.js`
  e podem ser trocadas pelas variáveis `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_ANON_KEY`.
- Vercel: o projeto usa esta pasta como raiz (Root Directory = `web`). `vercel.json` define o build e o cache longo
  dos arquivos em `assets/`. Commits que não mexem em `web/` não geram build novo.

## Peso

| Parte | Tamanho baixado |
|---|---|
| Código (three.js e o jogo) | cerca de 250 KB com gzip |
| Modelos 3D (6 arquivos GLB com meshopt) | 1,3 MB (eram 6,2 MB) |
| Ícones dos itens | 290 KB |
| Fontes | cerca de 70 KB |
| Rede (só quando conecta) | 17 KB com gzip |

## Estrutura

```
web/
  index.html              HUD e janelas
  src/main.js             o jogo (cena, heróis, esqueletos, mochila, modo automático, caçada em dupla)
  src/estilo.css          visual da interface
  src/vfx/meteoros.js     efeitos de fogo e meteoros
  src/online/             rede: supabase.js (Realtime), local.js (teste entre abas), config.js
  src/dados/              dados gerados pelo pipeline (clipes, paletas, mapa, atlas, tamanhos)
  src/modelos/            modelos GLB comprimidos
  scripts/modelos.mjs     comprime os GLB de modelos_fonte/ (npm run modelos)
  ferramentas/pipeline/   scripts do Blender que geram personagens, kit do cemitério, itens e ícones
```

## Mudar ou criar modelos

Os modelos, os ícones e o mapa saem de scripts Python que rodam o Blender 5.3 como módulo (`pip install bpy==5.3.0`,
com `numpy`, `scipy` e `pillow`). Na pasta `web/ferramentas/pipeline`:

```bash
python3 charbuild.py Mago Cowboy Monge Esqueleto   # personagens e animações -> out/elenco/
python3 envbuild.py export                         # kit do cemitério -> out/cemiterio/
python3 mapa_cemiterio.py                          # layout do mapa -> out/cemiterio/mapa.json
python3 itensbuild.py export && python3 itensbuild.py icons && python3 itensbuild.py portraits
python3 build_atlas.py                             # junta os ícones em src/icones.webp
python3 exportar_web.py                            # leva tudo para web/modelos_fonte e src/dados
cd ../.. && npm run modelos && npm run build
```
