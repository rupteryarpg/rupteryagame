# Rupterya no celular (Android)

Aplicativo que abre o jogo do site em tela cheia. Pedido do dono em 29/12/2026.

- Abre o endereço oficial e não guarda cópia do jogo: toda publicação do site já vale aqui, sem baixar de novo. Só muda o APK quando muda o próprio aplicativo.
- Sem internet: tela com aviso, que tenta de novo a cada 10 segundos.
- Botão voltar: fecha a janela de cima do jogo ([voltar.js](../web/voltar.js)); sem nada aberto, pergunta antes de sair.
- A tela não apaga durante a caçada. Fora da tela, o som para.
- WebView do Android parado antes da versão 105: pede para atualizar na Play Store, com botão, em vez de abrir a tela quebrada.
- Só a permissão de internet. Outros endereços abrem no navegador da pessoa. Android 7 ou mais novo.
- O site reconhece o aplicativo por `RupteryaApp/` no fim do nome do navegador ([porta.js](../web/porta.js)) e abre direto no login.

| Arquivo | O que é |
| --- | --- |
| [Jogo.java](java/com/rupterya/jogo/Jogo.java) | o programa inteiro, só com a biblioteca do Android |
| [AndroidManifest.xml](AndroidManifest.xml), [res/](res) | nome, ícones, cores e textos nas cinco línguas |
| [icone.py](icone.py) | desenha os ícones do aplicativo, da aba do navegador e do iPhone |
| [monta.sh](monta.sh) | monta e assina `../web/baixar/rupterya.apk`, que vai para o site |
| [prova.sh](prova.sh) | instala e usa o APK num emulador ([no GitHub Actions](../../.github/workflows/app-android.yml)) e guarda as fotos |

## A chave

O arquivo `rupterya-chave.p12` e a senha ficam com o dono, **fora do Git**. São a identidade do aplicativo: sem eles, nenhuma versão nova instala por cima da que já está no celular.
Nome do pacote: `com.rupterya.jogo`. Impressão da chave (SHA-256), que pode ser pública e é pedida no registro do Google:
`C8:77:E9:C9:47:8E:8A:5E:7C:8B:BC:91:60:A0:2E:25:76:3C:9D:F3:8B:4F:D8:A0:2B:F0:CE:65:96:F5:CB:23`

A cada versão nova: suba `VERSAO` em `Jogo.java` e `NUMERO` em `monta.sh`. A Play Store pede outro formato (`.aab`), montado com o kit oficial do Android; ainda não foi feito.
