# Arqueiro elfo sobre a arte da Mattz Art

O elfo do jogo é montado em cima do arqueiro sátiro comprado (`w_satyr` em `sprites-packs.js`):
corpo, mãos, arco e animações são os da Mattz Art; as ferramentas daqui só trocam o que é de sátiro.

- `cabeca.txt`: cabeça de elfo (orelha pontuda, cabelo comprido) tirada da cabeça do centauro da Mattz Art, sem os chifres. Letras = cores (tabela `PAL` em `base.py`).
- `elfo2.py`: por quadro, acha os olhos do sátiro (ou casa o desenho da cabeça quando estão fechados), apaga chifres, barba e rabo, põe a cabeça nova, veste túnica verde com alça da aljava e cinto, troca pelo por calça e casco por bota, e pinta o arco de madeira.
- `gera.py`: ajustes por animação (onde fica o rabo, olhos fechados no dano e na morte).
- `exporta2.py`: escreve `sprites-arch.js` (folhas + ponta da flecha para o jogo) e as imagens de conferência em `/tmp/elfo/`, incluindo o ícone do arco 32x32.
- `grade.py`: amplia um quadro com grade e coordenadas para conferir pixel a pixel.

`python3 exporta2.py` refaz tudo. Os scripts antigos em `arte/arqueiro/*.py` desenhavam o elfo por fórmula e não são mais usados.
