# Efeitos do PVFX que não vieram no pacote 1.0.0

O pacote offline 1.0.0 do PVFX Foundry tem 101 efeitos. O catálogo do site (https://pvfx.deimos.studio) já tem mais.
Quando o jogo precisa de um efeito que só existe no site, ele fica aqui, no mesmo formato de pasta do pacote
(`<família>/<efeito>/sprite-sheet.png`, quadros lado a lado) e com um `efeito.json` (tamanho, âncora, quadros, tempo, endereço de origem).
`arte/pvfx.py` procura primeiro aqui e depois no pacote.

A saída do PVFX Foundry é CC0 1.0, a mesma licença do pacote.

| Efeito | Origem | Como veio |
|---|---|---|
| `impacts/death-poof` (48×48, 13 quadros, 70 ms) | https://pvfx.deimos.studio/fx/impacts/death-poof | Camada Lit, ajustes de fábrica, semente 657879316. Cada quadro foi capturado da prévia do site em 8× sobre fundo branco e sobre fundo preto; as duas capturas dão a cor e a transparência exatas de cada pixel (diferença máxima de 1 em 255 ao recompor). |
| `arcane/arcane-rain` (128×118, 24 quadros, 60 ms) | https://pvfx.deimos.studio/fx/arcane/arcane-rain | Exportado pelo dono no site (carrinho, Sprite sheet, Lit, 1×), semente 1880115528. Mago, R. |
| `arcane/gravity-well` (112×100, 24 quadros, 70 ms, laço) | https://pvfx.deimos.studio/fx/arcane/gravity-well | Idem, semente 1510565687. Mago, F. |
| `projectiles/arcane-bolt-flight` (68×32, 8 quadros, 60 ms, laço) | https://pvfx.deimos.studio/fx/projectiles/arcane-bolt-flight | Idem, semente 2486306669. Mago, Q. |
| `arcane/arcane-orb-projectile-site` (128×52, 27 quadros, 60 ms) | https://pvfx.deimos.studio/fx/arcane/arcane-orb-projectile | Idem, semente 3687576666. Versão do site (o pacote 1.0.0 tem 23 quadros e fica com a Clériga). Mago, ataque básico. |
| `arcane/time-stop` (144×144, 28 quadros, 60 ms) | https://pvfx.deimos.studio/fx/arcane/time-stop | Exportado pelo dono no site (carrinho, Sprite sheet, Lit, 1×), semente 2231424987. Mago, E: o relógio quebra no quadro 11 (0,66 s), que é quando atordoa. |
