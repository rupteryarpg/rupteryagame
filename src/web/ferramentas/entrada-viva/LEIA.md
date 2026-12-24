# Cena viva da entrada

A pintura `cena.webp` (2048 × 1152, desenho B "lua azul", escolhido pelo dono em 24/12/2026) foi separada em camadas e [entrada-viva.js](../../entrada-viva.js) faz as camadas se mexerem num laço de 12 s.

Os scripts trabalham em `/home/claude/viva` (copie esta pasta para lá e salve a pintura em `fonte/cena.png`). Ordem:

1. `partes.py` e `mais.py`: recortam cada peça dos heróis (barba, capa, cabelo, machado, espada, escudo, mãos, rosto). Usam o modelo aberto SAM vit_b em ONNX, dos lançamentos do projeto `rembg` no GitHub.
2. `camadas.py`, `limpo1.py`, `ceu.py`, `ceu2.py`: tiram heróis, chamas e brilhos do fundo e refazem o que estava atrás (modelo aberto LaMa, lançamentos de `Sanster/models`, com torch 2.7). Separam céu, lua e nuvens.
3. `montar.py`, `pesos.py`: gravam as camadas em `saida/` e os mapas de peso (quanto cada ponto ondula, gira com a arma ou reflete luz).
4. `braco1.py`, `braco2.py`, `braco4.py` (antes do `pesos.py`): viram a mão da espada do Guerreiro. Na pintura gerada era uma mão direita num braço esquerdo; os dedos e o polegar vêm da mão do Mago, espelhados, e o braço e a espada ficam onde estavam. `cena.webp` guarda a pintura ainda com a mão antiga.
5. `olhos.py`: a pálpebra de cada olho, feita com a pele do próprio rosto.
6. `fogopintado.js` (a fogueira `fire/campfire` da nossa biblioteca pixelfx, só a chama e maior), `chama.py`, `vfx.py`: a chama do jogo vira chama pintada, sem pixel.

`quadro.cjs` tira fotos da cena em qualquer instante; `filme.cjs` grava o laço inteiro em mp4. As camadas prontas ficam em `arte/entrada/viva-*.webp`; as pinturas paradas (`caverna`, `retrato`, `fogueira`) são fotos do próprio desenho no instante zero (`paradas.sh`), para a troca não aparecer.
