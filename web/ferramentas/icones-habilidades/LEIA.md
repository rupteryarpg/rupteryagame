# Ícones das habilidades

Os 28 ícones (4 por herói) são cenas low-poly montadas no Blender por script e renderizadas no Cycles (CPU, uns 2 s
cada). Usam os **próprios modelos dos heróis**: as armas são recortadas da malha pelo osso (espada, escudo, cajado,
revólver, arco, adagas) e as supremas usam o herói na pose da animação da habilidade.

```
pip install bpy pillow numpy
npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
node descomprimir.mjs Mago Cowboy Monge Guerreiro Arqueira Druida Ninja   # GLB sem meshopt em ./glb
python3 icones.py                # todos; ou: python3 icones.py mago_q druida_r
python3 atlas.py                 # grava ../../public/magias-polygon.webp (768x1344, 4 colunas x 7 linhas)
```

- `base.py`: peças (cristal, chama, arco de corte, raiz, flecha...), luzes, câmera, `heroi()` (pose) e `arma()`.
- `icones.py`: uma função por ícone (`mago_q` ... `ninja_r`) e as cores de fundo de cada um.
- `post.py`: fundo, sombra, brilho e vinheta; `atlas()` monta a grade na ordem Mago, Cowboy, Monge, Guerreiro,
  Arqueira, Druida, Ninja (linhas) x Q, W, E, R (colunas), a mesma do `public/magias-polygon.css`.
