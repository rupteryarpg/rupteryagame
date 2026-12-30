# Varkhun • GvG em instâncias

Na prévia, abra o GvG na cidade e clique em **Entrar**. O modo usa o nome, a classe e a guilda do herói ativo. Sem guilda, o time local será Corvos. A opção **GvG clássico 5×5** abre a fila online habitual. A tela inicial também oferece uma entrada de treino, acessível por `?gvg=varkhun`, com escolha de nome, classe e guilda sem carregar uma conta.

Os três grupos enfrentam uma única barra de vida. Cada instância mantém suas áreas, lacaios, unidades, colisões, selos e multiplicadores. Só a equipe do jogador é desenhada. A simulação roda a 60 passos por segundo. Os rivais e os nove aliados são bots locais. Os dez ocupantes de cada instância recebem a mesma ficha de evento de nível 100. Para manter o equilíbrio, as três guildas recebem as mesmas dez classes sorteadas, em posições distintas. Cada partida inclui as oito classes com animações completas e duas vagas extras aleatórias. O jogador ocupa uma vaga da própria classe. O código usa as folhas e o desenhista RPFull do cliente. Os efeitos do encontro são os recortes de jogo do Varkhun.

A guilda com maior dano no chefe vence. Em caso de empate, contam os pares de selos concluídos, o menor número de quedas, o instante da última pontuação e o sorteio inicial. O bônus concede 10% de dano e defesa por 48 horas, sem acumular. A simulação usa armazenamento local por guilda. Ela não envia pontuação, itens ou bônus ao servidor, nem inscreve jogadores reais.

## Controles

- Mova com WASD, setas ou toque na arena. A ação básica é automática ao parar. Personagens corpo a corpo atacam o chefe na frente. Ataque os lacaios próximos para liberar espaço.
- Use Q para a habilidade de classe, Shift para esquivar e H para a poção. Os botões na tela fazem o mesmo.
- Fuja das áreas vermelhas. No Colapso, ocupe o círculo da esquerda com quatro aliados. Os cinco restantes ocupam o da direita. Mantenha a posição por 0,6 s para ganhar cura e dano dobrado na próxima abertura.
- Com **Gravar ao entrar**, o navegador captura apenas o canvas de 1080 × 1920, sem som. Mantenha a aba ativa até quatro segundos depois da vitória. Use **Salvar vídeo** ou **Rever vídeo** e o menu do player. F alterna tela cheia. Mova o mouse ou toque no topo para exibir o menu durante a partida.

## Execução local

Execute em src/web com Node 22 ou posterior.

```sh
node varkhun/teste.cjs
GVG_VIDEO=1 npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Abra http://127.0.0.1:8000/?gvg=varkhun no navegador. O build da Vercel inclui o módulo só no ambiente de prévia. A montagem normal de produção não inclui os arquivos da arena.
