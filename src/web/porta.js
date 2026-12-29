// Qual painel a entrada mostra primeiro (pedido do dono, 29/12/2026): a tela inicial, com jogar e baixar, ou direto o login. Roda no topo da página,
// antes do primeiro desenho, para um painel não piscar por cima do outro. entrada.js troca de painel depois; o estilo está em entrada.css.
//  data-porta: inicio, celular, pc ou login · data-app: o aplicativo do Android (src/android), o programa do PC (src/launcher) e o ícone na Tela de Início do
//  iPhone, onde não há mais o que baixar
//  data-ios: iPhone e iPad, onde não há arquivo para baixar · data-android: celular Android, que não precisa ler o caminho do iPhone
(()=>{
'use strict'
const raiz=document.documentElement,h=location.hash,nave=navigator.userAgent;let sessao=null
if(/RupteryaApp|Electron/.test(nave)||navigator.standalone===true)raiz.dataset.app=''
if(/iPhone|iPad|iPod/.test(nave)||/Macintosh/.test(nave)&&navigator.maxTouchPoints>1)raiz.dataset.ios=''
else if(/Android/.test(nave))raiz.dataset.android=''
try{sessao=localStorage.getItem('rp-pixel-online-session-v1')||localStorage.getItem('rp-alpha-auth-v1')}catch{}
// #baixar, #celular e #pc são para divulgar: abrem no painel mesmo para quem já está com a conta aberta.
const pedido={'#baixar':'inicio','#inicio':'inicio','#celular':'celular','#pc':'pc'}[h],app='app' in raiz.dataset
if(pedido&&!app)raiz.dataset.divulga=''
raiz.dataset.porta=app||h==='#login'||/(type|error|access_token)=/.test(h)?'login':pedido||(sessao?'login':'inicio')
})();
