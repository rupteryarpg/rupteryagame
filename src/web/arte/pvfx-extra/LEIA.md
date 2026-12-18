# Efeitos do PVFX que não vieram no pacote 1.0.0

O pacote offline 1.0.0 do PVFX Foundry tem 101 efeitos. O catálogo do site (https://pvfx.deimos.studio) já tem mais.
Quando o jogo precisa de um efeito que só existe no site, ele fica aqui, no mesmo formato de pasta do pacote
(`<família>/<efeito>/sprite-sheet.png`, quadros lado a lado) e com um `efeito.json` (tamanho, âncora, quadros, tempo, endereço de origem).
`arte/pvfx.py` procura primeiro aqui e depois no pacote.

A saída do PVFX Foundry é CC0 1.0, a mesma licença do pacote.

| Efeito | Origem | Como veio |
|---|---|---|
| `impacts/death-poof` (48×48, 13 quadros, 70 ms) | https://pvfx.deimos.studio/fx/impacts/death-poof | Camada Lit, ajustes de fábrica, semente 657879316. Cada quadro foi capturado da prévia do site em 8× sobre fundo branco e sobre fundo preto; as duas capturas dão a cor e a transparência exatas de cada pixel (diferença máxima de 1 em 255 ao recompor). |
