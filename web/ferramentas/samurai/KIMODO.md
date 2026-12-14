# Animações do Samurai no Kimodo

Rodar no cmd, dentro de `Documentos\kimodo-ai`, com o ambiente do Kimodo ativo.
Cada comando gera um `.npz`, um `.csv` e um `.bvh` (o `.bvh` é o que eu uso).
A katana NÃO entra no Kimodo: ela é encaixada na mão direita depois, no padrão dos itens do jogo.

Depois de rodar, anexe na conversa a pasta `samurai-anim` (ou os `.bvh`). Eu ponho os clipes no corpo
do Samurai, confiro os tempos dos golpes e troco os clipes provisórios da prévia.

Os tempos já batem com o código do jogo (golpe do Q em ~1,0 s, corte do W em ~0,43 s etc.).
Se algum sair ruim, rode de novo trocando só o `--seed`.

```
mkdir samurai-anim

kimodo_gen "A samurai stands in a relaxed ready stance, right hand resting near the hip as if on a sword hilt, breathing calmly, slight weight shifts." --duration 4.0 --seed 11 --bvh --bvh_standard_tpose --output samurai-anim/Idle

kimodo_gen "A samurai walks forward calmly with a steady stride, right arm held low and slightly forward as if holding a sword." --duration 2.0 --seed 12 --bvh --bvh_standard_tpose --output samurai-anim/Walk

kimodo_gen "A samurai runs forward fast and low, body leaning forward, right arm held back as if carrying a sword." --duration 1.2 --seed 13 --bvh --bvh_standard_tpose --output samurai-anim/Run

kimodo_gen "A samurai does one quick diagonal sword slash from the right shoulder down to the left hip with the right hand, then returns to stance." --duration 1.0 --seed 21 --bvh --bvh_standard_tpose --output samurai-anim/Basic1

kimodo_gen "A samurai does one quick horizontal sword slash from left to right with the right hand, then returns to stance." --duration 0.8 --seed 22 --bvh --bvh_standard_tpose --output samurai-anim/Basic2

kimodo_gen "A samurai crouches, gathers power, then steps forward and does a big powerful two-handed forward slash from high to low, then holds the finish pose." --duration 1.7 --seed 31 --bvh --bvh_standard_tpose --output samurai-anim/Slash

kimodo_gen "A samurai dashes forward in a very fast low lunge and slashes horizontally with the right hand as he passes, ending crouched with the sword arm extended." --duration 0.65 --seed 41 --bvh --bvh_standard_tpose --output samurai-anim/Dash

kimodo_gen "A samurai raises the right arm high, then strikes downward and stamps the ground hard with one foot, releasing a shockwave around him." --duration 2.1 --seed 51 --bvh --bvh_standard_tpose --output samurai-anim/Gust

kimodo_gen "A samurai lowers into a deep iaido stance, left hand on the scabbard, right hand gripping the sword hilt, completely still and focused." --duration 0.6 --seed 61 --bvh --bvh_standard_tpose --output samurai-anim/Iai

kimodo_gen "A samurai lands from a fast dash, slides to a stop, does one wide spinning slash, then slowly sheathes the sword at the hip." --duration 2.1 --seed 62 --bvh --bvh_standard_tpose --output samurai-anim/Final

kimodo_gen "A person gets hit hard in the chest and staggers back one step, then recovers." --duration 0.8 --seed 71 --bvh --bvh_standard_tpose --output samurai-anim/Hit

kimodo_gen "A person is struck down, falls to the knees and then collapses forward onto the ground." --duration 3.0 --seed 72 --bvh --bvh_standard_tpose --output samurai-anim/Die
```

Opcional, para variações: troque `--num_samples 1` por `--num_samples 3` num comando e mande as três.

Referência dos parâmetros: https://research.nvidia.com/labs/sil/projects/kimodo/docs/user_guide/cli.html

## Do Kimodo para o jogo (feito aqui, não no PC)

1. Juntar os `.bvh` numa pasta. O nome diz o clipe: idle, andar, correr, basico, q, w, e, ultimate, dano, morte.
   Com duas sementes, vale a 21 no correr e no ultimate e a primeira nos outros (ver `PREFERIDA`).
2. `python3 -I montar_kimodo.py <pasta> <biblioteca>/comum/todos/parado.glb fontes/Samurai.json <saida>`
   converte cada `.bvh` (esqueleto SOMA) para o esqueleto do jogo com `kimodo_para_jogo.py` e monta a config.
   O que não veio do Kimodo (Basic2, Iai) continua com o clipe da biblioteca.
3. `python3 -I fontes/build_monstro.py -- <saida>/Samurai.json`, depois comprimir com gltf-transform
   (`jpeg` e `meshopt`) e repor no meta do Dash `dash_s` e `max_m` e no do Iai `vanish_s`.

Andar e correr ficam no lugar sozinhos (o build tira o deslocamento dos clipes que repetem e mede a velocidade
pelos pés). Os golpes usam `fixo`. Funciona com ou sem `--bvh_standard_tpose`: fora do T, cada osso é alinhado
pela direção dele no repouso.
