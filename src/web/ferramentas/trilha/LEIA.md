# Trilha do Rupterya

26 músicas originais, uma por lugar e uma por chefe, escritas em Python e tocadas com gravações em domínio público (CC0): [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) e [VCSL](https://github.com/sgossner/VCSL), da Versilian Studios. Sem crédito de gerador. As gravações (uns 7 GB prontos) e os WAV ficam fora do Git, na pasta de trabalho `TRILHA`.

| Arquivo | O que faz |
|---|---|
| `baixa.sh`, `indexa.py`, `indexa2.py`, `afina2.py` | baixam as gravações, descobrem a nota de cada uma e afinam (nesta ordem) |
| `orq.py` | orquestra: toca uma nota com a gravação certa, põe cada família no seu lugar do palco, sala, mesa e laço sem emenda |
| `arr.py` | arranjo: seções, desenhos repetidos, camas, batidas; avisa nota da melodia que choca com o acorde e põe o canto 1 dB acima do resto |
| `casa.py`, `cacada.py`, `chefe.py` | Casa, Morvane e Minotauro, as três primeiras, aprovadas pelo dono em 24/12/2026 |
| `mapas1.py`, `mapas2.py`, `mapas3.py`, `chefes.py` | as outras vinte; o comentário de cada função diz o que o lugar pediu |
| `pesadelos.py` | o suspense dos três mapas de pesadelo (28/12/2026): começa quase vazio e cresce até a metade; por isso a variação passa de 5 (5,8 a 6,4) |
| `roda.py`, `mestre.py`, `banco.py` | tocam (`python3 roda.py mapas1.bosque`), dão o acabamento e põem no banco do jogo |

Régua: caçada com 2min50 ou mais, −19,5 LUFS e variação (LRA) até 5; chefe com 2min10 ou mais e −18,5 LUFS; clareza acima de 4 kHz entre −22 e −27 dB do total; emenda do laço sem estalo; toda melodia abre com a subida de três notas do tema do jogo.
