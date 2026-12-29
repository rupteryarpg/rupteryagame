# Arquitetura do Rupterya

## Stack

| Camada | Tecnologia |
|---|---|
| Jogo | JavaScript sem framework, Canvas 2D, Web Audio |
| Montagem | Node.js (`build.cjs`, `build-site.cjs`), sem dependências |
| Hospedagem | Vercel, só arquivos estáticos |
| Login | Supabase Auth |
| Regras e dados | PostgreSQL 17 no Supabase, funções em PL/pgSQL chamadas por uma entrada única: `rp_jogo(op, payload)` |
| Testes do servidor | PGlite e PostgreSQL locais, Chromium |

React, Angular ou Vue não entram no jogo: a cena é desenhada no Canvas. O próximo passo previsto é um servidor em tempo real (Node e WebSocket) para monstros, vida e movimento. TypeScript entra aos poucos.

## Regra principal

O navegador apresenta o jogo. O servidor decide o que vale. O banco guarda.

| Sistema | Quem decide hoje |
|---|---|
| Animação, efeitos, sons, câmera, interface | Navegador |
| Nível, XP, ouro, abates, poções, mochila, equipamento | Servidor |
| Saque, elites, Ecos, prêmio de chefe, divisão da party | Servidor |
| Loja, forja, Poeira Estelar, uso de itens | Servidor |
| Dano nas criaturas, crítico, recarga e mana | Servidor |
| PvP: dano, alcance, recarga, vida | Servidor |
| Posição | Navegador, com limite de velocidade e de passagens no servidor |
| Vida contra monstros, movimento e ataque dos monstros | Navegador. Depende do servidor em tempo real |

Código novo já nasce nesse modelo: o cliente envia a **intenção** e recebe o **resultado**. Não crie recompensa calculada no navegador.

## Como o servidor decide

Tudo passa por [autoridade.sql](src/web/servidor/autoridade.sql), função `jogo_command`.

1. **Combate.** `sync` leva `usos` (tecla e há quantos ms) e `hits` (criatura, geração e força do golpe em múltiplos do ataque). O servidor confere recarga e mana, soma a força permitida da habilidade a um saldo e só deixa cada alvo receber esse saldo uma vez, por até 8 segundos. O dano sai da ficha do servidor. Pacote repetido (`batch`) não conta de novo.
2. **Recompensa.** `premiar` calcula XP, ouro, nível e saque. O cliente recebe `premios` para mostrar e a ficha nova quando `rev` muda.
3. **Ações avulsas.** `equipar`, `retirar`, `auto_equipar`, `forjar`, `comprar`, `vender`, `usar`, `pocao`, `comprar_pocao`, `descansar`, `renascer`, `ecos`, `inscrever`, `despertar` e `sala`. A resposta traz `erro` ou a ficha nova.
4. **Simultâneos.** Cada pedido trava a linha da conta. O segundo só começa quando o primeiro termina. O `sync` ainda espera quem está no mesmo andar; entrar, sair, PvP, party, dungeon e entrar numa ruptura de quest ou soltar quem está preso nela esperam todos ([fila-por-andar.sql](src/web/servidor/fila-por-andar.sql)). Toda função nova que muda monstros precisa da trava do mapa: `pg_advisory_xact_lock(892634, andar)` no mapa PvP e nas dungeons, `(892634, 1000 + cópia)` no mapa normal, em que cada pessoa ou party tem a sua cópia ([mapas-copias.sql](src/web/servidor/mapas-copias.sql)), ou a trava geral, `89263452`.
5. **Limite.** Cada conta tem, a cada 10 segundos, 120 pedidos em `rp_jogo` (o jogo usa cerca de 50), 40 em `rp_pixel_party`, 40 em `rp_chat` e 20 em `rp_town_houses`. Pedido recusado também conta em `rp_jogo` e na party: o erro volta como resposta 400, sem desfazer a contagem. Veja `contar_pedido` em [seguranca.sql](src/web/servidor/seguranca.sql).
6. **Livro-razão.** `livro_razao` registra toda entrada e saída de ouro com saldo antes, valor, saldo depois, hora e IP. Não aceita alteração nem exclusão. O IP é dado pessoal: informe na política de privacidade.

7. **Outros jogadores.** Cada posição vem com o horário do servidor (`t`, `agora`). O cliente guarda uma trilha por jogador e a reproduz com o menor atraso que mantém o movimento contínuo (`track`, `glide`). Golpes e magias dos outros tocam no ponto em que eles aparecem na tela. Um pedido por vez: a cada 240 ms sozinho e parado, 120 ms sozinho lutando, 90 ms com alguém por perto e 60 ms lutando junto. Com a party inteira no canal ao vivo, 240 ms: o pedido só confirma o que o canal já mostrou, e sai antes (110 ms) quando há golpe para contar ou para confirmar (`soConfirma`, `cobra`). Com o servidor sem responder há mais de 3 s, um por segundo (`cadencia` em [world-online.js](src/web/world-online.js)).

8. **Nomes.** `nomes` liga cada nome a uma conta. Maiúscula, acento, espaço, hífen e a troca de 0 por O ou de 1 e L por I não criam um nome novo. Só valem letras latinas e números. A placa da casa usa o nome guardado no servidor.
9. **Permissões.** Tabela, sequência e função novas em `public` nascem sem acesso para o navegador. Ao criar uma que o jogo precise usar, ligue o RLS e escreva o `grant` na própria migração.
10. **Morte e portal.** O `sync` avisa `morto` e a perda de XP vale na hora, uma vez por morte (`custo_morte` em [morte-e-portal.sql](src/web/servidor/morte-e-portal.sql)). `renascer` só devolve quanto foi. Quem chega a uma hunt por portal fica 5 s sem PvP no servidor (`players.imune_ate`); atacar acaba antes.

No cliente, a conversa com o servidor fica em [world-online.js](src/web/world-online.js): `rpc`, `state`, `registerHit`, `progress`, `award`, `doing` e `room`. Cálculos locais de dano são só previsão para a tela.

**Mudou item, criatura, classe, habilidade ou mapa?** Rode `npm run build` e `npm run catalogo`, confira [habilidades.json](src/web/servidor/habilidades.json) e aplique o novo `catalogo.sql`. O teste de partida falha se o catálogo ficar para trás.

## Como o site é montado

`npm run build` gera duas saídas a partir dos mesmos arquivos de origem.

| Saída | Uso |
|---|---|
| `dist/index.html` + `dist/a/` | Site publicado. O HTML é só a casca, sem código nem dados embutidos |
| `dist-teste/completo.html` | HTML único, só para testes sem servidor. Não é publicado |

- [build.cjs](src/web/build.cjs) junta os módulos. [build-site.cjs](src/web/build-site.cjs) separa tudo em arquivos com o hash do conteúdo no nome.
- `/a/` tem cache de um ano. Arquivo que não mudou mantém o nome e não é baixado de novo. A casca e `versao.json` são sempre conferidos.
- [atualizacao.js](src/web/atualizacao.js) avisa quando há versão nova no ar.
- A política de segurança da página só aceita código vindo do próprio site (`script-src 'self'`). Não use `<script>` embutido nem atributos `onclick`.

### O que carrega e quando

1. **Antes do login:** casca, estilos, código, atlas do mapa, heróis e moradores da cidade.
2. **Em segundo plano:** o restante do bestiário. Ao entrar numa hunt, as criaturas dela passam na frente (`Sprites` em [game.js](src/web/game.js)).
3. **Só quando usado:** músicas, ambientes, sons, efeitos do cenário e folhas originais do editor.

Nas origens, imagens e sons continuam em base64 dentro dos `.js` e `.json`. O build faz a separação. Prefira WebP sem perdas para imagens novas.

## Laço do jogo

- `loop` em [game.js](src/web/game.js) usa `requestAnimationFrame` com teto de 75 quadros por segundo. `turn` calcula o tempo decorrido, divide em passos de até 40 ms e chama `update` e depois `render`.
- Toda velocidade e espera usa `dt` ou `worldTime`. Não conte quadros.
- Um erro em um quadro é registrado e não congela o jogo.
- `update` não desenha e `render` não muda regra de jogo.

## Limites que os testes cobram

`npm test` falha se a casca passar de 120 KB, se o código inicial passar de 2,6 MB, se algum endereço não existir ou se houver dado embutido no site. `npm run test:navegador` abre o site num Chromium com servidor simulado.

`npm run test:servidor` joga contra as regras de verdade num banco local, com tentativas de trapaça. Antes, rode uma vez `npm install --prefix servidor/teste`. Para pedidos simultâneos, use [concorrencia.cjs](src/web/servidor/teste/concorrencia.cjs) com um PostgreSQL.

## Publicação

1. Trabalhe em um branch. A Vercel cria um endereço de prévia.
2. Confira a prévia. Ela usa o **banco de teste** (projeto Supabase `rupteryagame-teste`, com contas próprias e o selo "BANCO DE TESTE": no canto de baixo no PC e na barra de cima no celular). Só os endereços oficiais de [banco.json](src/web/banco.json) (`producao.hosts`) usam o banco de produção; a escolha está no começo de [world-online.js](src/web/world-online.js).
3. Só então junte na `main`, que publica em produção.

Mudança de banco vai em `src/web/servidor/`, com teste local e arquivo para desfazer. Aplique primeiro no banco de teste: depois de enviar o commit ao GitHub, rode no projeto de teste `select montagem.rodar('<arquivo>.sql','<commit>');`. Para montar um banco de teste do zero, rode [servidor/montar-teste.sql](src/web/servidor/montar-teste.sql) e depois `select montagem.montar('<commit>');` (nunca na produção). Só então, com aprovação, aplique na produção.
