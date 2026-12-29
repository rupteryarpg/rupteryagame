# Rupterya no computador (Windows)

Janela própria para jogar, gravar e fazer live. O navegador para de desenhar a aba coberta ou minimizada, e a live congela; aqui não. Pedido do dono em 25/12/2026.

- Abre o endereço oficial do jogo: não guarda cópia, então toda publicação do site já vale aqui, sem instalar de novo. O login é separado do navegador e fica guardado.
- **Modo live** (ligado): minimizar leva a janela para baixo dos monitores, viva, porque o OBS não filma janela minimizada. Clicar no Rupterya da barra de tarefas traz de volta ao mesmo lugar. Liga e desliga no ícone perto do relógio, onde também se escolhe o tamanho (1280 × 720, 1600 × 900, 1920 × 1080).
- F11 ou Alt+Enter: tela cheia. F5: recarrega o jogo. O computador não dorme enquanto ele está aberto.
- Outros sites não abrem dentro da janela, e a página não tem acesso ao computador.

| Arquivo | O que é |
| --- | --- |
| [principal.js](principal.js) | o programa |
| [sem-conexao.html](sem-conexao.html) | tela de sem internet, tenta de novo a cada 10 s |
| [teste.cjs](teste.cjs) | prova no Electron de verdade: quadros por segundo à vista, coberta e no modo live, e a volta ao lugar |
| [monta.cjs](monta.cjs), [instalador.nsi](instalador.nsi) | montam `Rupterya-Instalador.exe` (uns 4 min) |
| [icone.py](icone.py) | desenha o ícone com o R do logotipo |

Montar: baixe `electron-v45.8.2-win32-x64.zip` da página oficial do Electron no GitHub, confira com o `SHASUMS256.txt` de lá, rode `npm install` e `node monta.cjs <zip> <saída>`. O instalador não vai para o Git: fica em [Releases](https://github.com/rupteryarpg/rupteryagame/releases), com o nome exato `Rupterya-Instalador.exe`, e o botão "Baixar para Windows" da tela inicial pega sempre o da última.
Sem assinatura digital, o Windows avisa "O Windows protegeu o computador" na primeira vez. O certificado é pago.
