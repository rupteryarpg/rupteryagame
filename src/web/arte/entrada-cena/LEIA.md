# Cena da tela de entrada

O Mago e o Anão contra o Dragão Ancião, no covil dele. A cena é parada; só o raio do Mago e a luz azul que ele joga em cada um se mexem.

Para refazer (Python 3 com numpy, scipy, opencv e Pillow; uns dois minutos):

```
cd src/web/arte/entrada-cena
python3 monta_dragao.py && python3 ver.py        # esculpe o dragão e acende
python3 monta.py deitada && python3 monta.py empe   # grava as 6 imagens em arte/entrada/
```

| Arquivo | O que faz |
| --- | --- |
| `recorte.py`, `pixel.py` | recortam o Mago e o Anão da pintura antiga da entrada (`arte/fontes/entrada-pintura-deitada.webp`) e passam para pixel art |
| `dragao.py`, `cabeca.py`, `monta_dragao.py`, `luz.py`, `ver.py` | o dragão: partes esculpidas em relevo (escama, placa, chifre, asa) e a luz sobre elas |
| `covil_login.py` | o covil: basalto e lava da Caldeira (`arte/lateral/caldeira.py`), montes de ouro |
| `figuras.py` | luz azul por personagem: cada pixel sabe para onde está virado, então só acende o lado do raio |
| `monta.py` | junta tudo, desenha os 10 quadros do raio e grava. `CONF` tem as posições das duas versões; `RITMO` é o compasso |

Saídas, para a janela deitada (800 × 520) e em pé (400 × 720): `login-*.webp` (cena parada), `login-*-luz.webp` (4 forças da luz azul, da mais
forte para a mais fraca; vazio onde é igual à cena) e `login-*-raio.webp` (10 quadros). Mudou o tamanho da caixa do raio? Atualize `--raio-*` em
`entrada.css`; mudou o `RITMO`? Atualize `gate-luz`. O raio nasce na ponta do cajado e o traço vem da pixelfx (`arte/pixelfx`, licença MIT: ver NOTICE.md).
