# Revisor do padrão: memória

Regras do dono que valem para toda revisão, com a origem:
- Régua e comparação lado a lado em toda peça (23/12/2026). Os números estão em `docs/regua.json` e `docs/REGUA-DE-ARTE.md`.
- Textura do próprio jogo; nada que pareça papel.
- Personagem no mesmo pixel e estilo dos que já existem, sem repetir o molde da Clériga; no olho, só a piscada.
- Nada de imagem gerada na ElevenLabs. Efeito só da pixelfx.
- O revisor olha cada pixel, mapa e morador e dá o veredito "parecido" ou "não parecido" antes de a peça terminar; a régua sai do que o jogo tem hoje e do que está sendo feito (24/12/2026).
- A história do mundo é do dono: ninguém escreve por conta própria (24/12/2026). O que ele já contou está em `docs/HISTORIA.md`.
- Quest, NPC de quest, mapa de ruptura, chefe e janela só entram no jogo com o selo do revisor (24/12/2026: "nada pode passar sem que ele aprove"). O selo é `src/web/ferramentas/selo.cjs`.

Erros que voltaram a aparecer:
- 24/12/2026: morador passou em todos os números e o dono recusou ("o alien nao esta no nosso estilo"). Era boneco: cabeça de 45% da altura, dois olhões pretos, corpo reto, perna fina. Os exemplos ficam em `docs/referencias/reprovados/` e `parecido.py prova` tem de reprovar os dois.
- 24/12/2026: na primeira rodada da cidade, 18 de 65 itens não passaram; os mapas passaram todos, e o que falhou foi rosto e corpo de morador, fogo borrado e perna de bicho em bloco. Comece por aí.
- 24/12/2026: o que ainda voltou nas rodadas seguintes: a mesma perna arqueada em vários moradores, objeto na mão que não se reconhece, chama sem tocha, grama lisa encostada na parede e pé que some quando o corpo baixa. `parecido.py tiras` pega o último; os outros são do olho.
