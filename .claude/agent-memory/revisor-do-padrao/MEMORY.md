# Revisor do padrão: memória

Regras do dono que valem para toda revisão, com a origem:
- Régua e comparação lado a lado em toda peça (23/12/2026). Os números estão em `docs/regua.json` e `docs/REGUA-DE-ARTE.md`.
- Textura do próprio jogo; nada que pareça papel.
- Personagem no mesmo pixel e estilo dos que já existem, sem repetir o molde da Clériga; no olho, só a piscada.
- Nada de imagem gerada na ElevenLabs. Efeito só da pixelfx.
- O revisor olha cada pixel, mapa e morador e dá o veredito "parecido" ou "não parecido" antes de a peça terminar; a régua sai do que o jogo tem hoje e do que está sendo feito (24/12/2026).
- A história do mundo é do dono: ninguém escreve por conta própria (24/12/2026).

Erros que voltaram a aparecer:
- 24/12/2026: morador passou em todos os números e o dono recusou ("o alien nao esta no nosso estilo"). Era boneco: cabeça de 45% da altura, dois olhões pretos, corpo reto, perna fina. Os exemplos ficam em `docs/referencias/reprovados/` e `parecido.py prova` tem de reprovar os dois.
- 24/12/2026: na primeira rodada da cidade, 18 de 65 itens não passaram; os mapas passaram todos, e o que falhou foi rosto e corpo de morador, fogo borrado e perna de bicho em bloco. Comece por aí.
- 24/12/2026: o que ainda voltou nas rodadas seguintes: a mesma perna arqueada em vários moradores, objeto na mão que não se reconhece, chama sem tocha, grama lisa encostada na parede e pé que some quando o corpo baixa. `parecido.py tiras` pega o último; os outros são do olho.
- 24/12/2026: os 18 moradores passaram por folhas paradas e o dono recusou todos ao ver no jogo ("todos estão bugados ... o idle respiração as andadas que nossos personagens tem"). Movimento só se julga em sequência, dentro do jogo, ao lado de um herói; `ritmo.py prova` tem de reprovar aquela versão. A regra antiga pedia muito pixel mudando no parado, e isso premiava o tremor.
- 24/12/2026: portas e casas da cidade foram ao ar desalinhadas ("as portas e as casas estão desalinhadas"). O acabamento de ruína cortava cada casa em tiras de 1 px, a Minha casa estava 3 px acima das vizinhas e viga e folha de janela caíam sobre o batente. A lista Encaixe e `encaixe.py` nasceram daí: medir prédio por prédio antes de dizer que o mapa passou.
- 24/12/2026: aprovei os 18 moradores e o dono viu que "o pirata perdeu a perna de pau", com as pernas "bem longe" uma da outra, e pediu os NPCs "mais parecidos com os nossos". Redesenho se compara também com a versão anterior, item por item de `docs/marcas-dos-moradores.json`; pernas se medem com `corpo.py`. Gente nova veste o corpo de um herói (`arte/gente/heroi.py`), e o defeito típico daí é sobra: escudo, machado, pele ou capa do herói que ficou.
- 24/12/2026: o dono aprovou os 11 no corpo dos heróis, menos o olho do taverneiro ("ficou um pouco estranho"): eram dois brancos e íris em xadrez, e ninguém tinha ampliado o rosto ao lado do Viking. Rosto se olha sempre a 10 vezes, com o herói do lado; `corpo.py` agora mede o molde do olho.
- 24/12/2026: com o olho certo, o dono ainda viu a cabeça do taverneiro "meio bugada": seis linhas de testa, pele sobrando além do olho da frente e nenhuma orelha. Consertar a peça que o dono apontou não basta: medir o que está em volta dela também. Cabeça careca sai do crânio do Monge; `corpo.py` agora mede testa, calombo e contorno do rosto.
