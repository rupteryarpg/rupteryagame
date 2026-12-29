// Só neste branch de conferência (não juntar): página com as janelas do jogo em tamanhos de celular, para ver a barra ‹ 2/3 ›.
const fs=require('fs'),css=(fs.readFileSync('dist/index.html','utf8').match(/<link rel="stylesheet"[^>]*>/g)||[]).join('')
fs.copyFileSync('passa.js','dist/prova-passa.js');fs.writeFileSync('dist/prova-foto.js','window.FOTO='+fs.readFileSync('prova/foto.json','utf8').replace(/</g,'\\u003c'))
fs.writeFileSync('dist/quadro.html','<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+css+'<body><script src="prova-foto.js"></script><script src="prova-passa.js"></script><script src="prova-quadro.js"></script>')
fs.copyFileSync('prova/quadro.js','dist/prova-quadro.js');fs.copyFileSync('prova/prova.html','dist/prova.html')
