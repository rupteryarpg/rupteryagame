# Rupterya | Olimpo Online

**[Como continuar no Codex](AGENTS.md)** · [Padrão de arte e desenvolvimento](docs/PADRAO-RUPTERYA.md) · [Mapa do projeto](src/web/MAPA-DO-PROJETO.md) · [Jogo online](https://rupteryagame.vercel.app/)

RPG 2D em pixel art, em visão de lado. O cliente da Vercel fica em [src/web](src/web).

Para comparar a seleção, a HUD e o inventário em computador e celular, use o [roteiro de capturas com conta de teste local](docs/PADRAO-RUPTERYA.md#comparacao).

## Como executar

Com Node.js 20 ou superior, rode a partir da raiz do repositório

```sh
cd src/web
npm test
python3 -m http.server 4173 --directory dist --bind 127.0.0.1
```

Abra [a página de teste](http://127.0.0.1:4173/). Para gerar somente o cliente, use `npm run build`. O site fica em `dist/index.html` com os arquivos em `dist/a/` e precisa de um servidor local. O HTML único dos testes fica em `dist-teste/completo.html` e não vai para o site. Veja [ARCHITECTURE.md](ARCHITECTURE.md). O cliente continua apontando para o Supabase do jogo mesmo quando servido localmente. Os testes automatizados rodam sem acessar contas.

## Estrutura do projeto

O projeto 3D e o Godot permanecem no histórico Git. O cliente atual usa o Supabase existente. Preserve as contas, os personagens, os sprites e os recursos visuais. Confira as licenças dos assets antes do lançamento comercial.
