# Animação do Druida

O Druida herdou os clipes do Mago (parado, andar, correr, conjurar). `melhorar.mjs` soma camadas de movimento por cima
deles, sem trocar a malha, os ossos, os sockets, a duração nem os eventos (`release_s`, `impact_s`...):

| Clipe | O que mudou |
|---|---|
| Idle | respira, troca o peso de perna, olha em volta, o cajado e o braço livre balançam de leve |
| Walk | o tronco torce contra as pernas, a cabeça fica firme e o cajado acompanha o passo, como bengala |
| Run | corpo inclinado para a frente, torção maior e o cajado bombeia junto com a corrida |
| Basic | arma o tronco para trás e solta o espinho com o corpo (o cajado faz o contrapeso) |
| Cast | recua o ombro do cajado, estoca na hora do disparo e volta; o braço livre acompanha |

`Druida.base.glb` é o modelo como estava (a base das camadas). O script lê a base e grava `src/modelos/Druida.glb`:
os bytes da malha e da textura ficam iguais; só os canais de rotação mudados entram no fim do arquivo (+23 KB).

```
npm i @gltf-transform/core @gltf-transform/extensions meshoptimizer
node melhorar.mjs        # grava ../../src/modelos/Druida.glb e acerta o tamanho em src/dados/tamanhos.json
```

Para mexer nos movimentos, edite `CAMADAS` (ângulos em graus, no espaço do mundo: X = esquerda do herói, Y = cima,
Z = frente). Para conferir, `npm run verificar:herois` em `web/`.
