// Cor própria das variantes: a mesma arte do pacote com a paleta do lugar, para cada mapa ter os seus monstros de cara (harpia da
// tempestade em azul-chuva, grifo solar em ouro, os de bronze do Labirinto...). O pacote usa poucas cores exatas: a troca é cor por cor,
// uma vez só, quando a folha da criatura termina de carregar (Sprites.load em game.js). Nada muda no desenho, no golpe ou no servidor.
const RPCor=(()=>{
 const l=s=>s.split(' '),
  PELE=l('391f21 5d2c28 8a4836 bf6f4a e69c69 f6ca9f f9e6cf'),ACO=l('2a2f4e 424c6e 657392 92a1b9 c7cfdd ffffff'),VERDE=l('134c4c 1e6f50 33984b 5ac54f 99e65f'),CINZA=l('272727 3d3d3d 5d5d5d 858585 b4b4b4'),
  T={tempestade:l('1c2440 2e3c62 4a648e 7694ba aac6de d8ecf6 f4fcff'),ouro:l('3c1c08 6e3a0e a8661a dca030 ffd05c ffeca0 fffbe0'),nuvem:l('2c3348 4c5872 7a88a2 a8b6ca d0dae8 eef4fa ffffff'),aurora:l('3a1432 6a2650 a4446e d87490 f8a8a4 ffd4bc fff2e0'),
   celeste:l('26365c 44629a 7496c8 a6c6e6 d2e8f8 f0faff ffffff'),jovem:l('4a2c20 7a4c30 a87448 d0a068 ecc890 fbe4b8 fff6dc'),marmore:l('2e2c34 4e4c56 787680 a4a2a8 cccac8 ebe8e0 fffdf4'),bronze:l('2a1206 5a2c0c 965418 c88430 ecb850 ffe08c fff8cc'),
   ebano:l('140c1c 241630 3c264c 5c3e6c 84608c b490b4 e0c8dc'),pedra:l('3a2408 6c4812 a47a24 d4ac44 f4d878 fff0b0 fffce4')}
 // troca as cores de uma rampa pelas de outra; `n` limita às n primeiras (as mais escuras), para a pele clara do rosto ficar como é
 const r=(de,para,n=99)=>de.slice(0,n).map((c,i)=>[c,para[Math.min(i,para.length-1)]]),
  OURO=l('4a2408 7a440c b87a1c e8b040 ffdc80 fff8d0'),
  CORES={
   w_harpy_tempestade:[...r(PELE,T.tempestade,4),['0069aa','6a3ab0'],['00396d','3c1c70']],w_harpy_dourada:[...r(PELE,T.ouro,4),['0069aa','b02a34'],['00396d','6a1424']],
   w_satyr_ventos:[['2d1b1e','142a30'],['64364b','2a5c66'],['966888','56a0a4'],['87738f','7cc0ba'],['4f342f','264a4e']],w_centaur_celeste:r(PELE,T.celeste,4),
   w_gryphon_nuvens:r(PELE,T.nuvem),w_gryphon_aurora:[...r(PELE,T.aurora),...r(ACO,l('5a3458 7c4c70 b07c94 e0b4b4 ffe4d8 ffffff'))],w_gryphon_solar:[...r(PELE,T.ouro),...r(ACO,l('6a3a10 98601c c8943c f0cc78 fff0b8 ffffff'))],w_gargoyle_solar:r(PELE,T.pedra),
   w_satyr_atrio:[['391f21','341016'],['5d2c28','601c26'],['8a4836','96342e'],...r(CINZA,l('3a2410 6a441c a07030 d0a050 f0d080'),3)],
   w_centaur_patio:r(PELE,T.jovem,4),w_cyclops_patio:r(PELE,T.jovem),w_minotaur_patio:r(PELE,T.jovem),
   w_centaur_templo:r(PELE,T.marmore,4),w_cyclops_templo:[...r(PELE,T.marmore),...r(VERDE,l('3a1024 641c34 982c40 cc4c50 f08c70'))],w_minotaur_templo:[...r(PELE,T.marmore),...r(ACO,OURO)],
   w_centaur_labirinto:[...r(PELE,T.bronze,4),...r(ACO,OURO)],w_cyclops_labirinto:[...r(PELE,T.bronze),...r(VERDE,l('1a1c34 2c3050 444c74 6c78a0 a0b0cc'))],w_minotaur_labirinto:r(PELE,T.bronze),w_asterio:[...r(PELE,T.ebano),...r(ACO,OURO)],
   // Cérbero: o índigo do pacote sumia no basalto do Trono de Hades (régua `leitura`: corpo 20,7 e claro 2,1; em violeta, 32 e 16)
   w_cerberus:[['1a1932','241f4c'],...r(ACO,l('3e3a70 6a68a8 989ad0 bec6ee e8eeff ffffff'))],
   w_skeleton_cripta:r(CINZA,l('17241c 2c4032 4c6a4e 7e9e76 b6cfa0')),w_skull_cripta:[...r(CINZA,l('17241c 2c4032 4c6a4e 7e9e76 b6cfa0')),...r(VERDE,l('2a1548 4f2a86 7b46c4 ad7bea e3c8ff'))],w_rider_cripta:r(VERDE,l('102a5c 1b4f9c 2f7fd6 5fb4f0 b9e6ff')),
   // Rupturas das quests: a luz roxa do rasgo tinge quem passou por ele
   // [selo bichos-da-ruptura]
   w_rat_fenda:[...r(PELE,l('1c0c3c 34167a 5a2cb8 8a54e4 b48af8 dcc4ff f4eaff')),...r(CINZA,l('1c1034 2e1c50 4a3078 7450a8 a888d8'))],w_eye_fenda:[...r(PELE,l('1c0c3c 34167a 5a2cb8 8a54e4 b48af8 dcc4ff f4eaff')),...r(VERDE,l('0a2050 0e3e88 1a6cc0 34a4e0 74dcf4')),...r(CINZA,l('1c1034 2e1c50 4a3078 7450a8 a888d8'))]}
   // [/selo bichos-da-ruptura]
 const num=h=>parseInt(h,16)
 // Devolve a folha tingida (um canvas que se passa por imagem) ou a própria imagem quando não há troca.
 function tinge(id,im){
  const t=CORES[id];if(!t||!im?.naturalWidth)return im
  try{const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});c.width=im.naturalWidth;c.height=im.naturalHeight;g.drawImage(im,0,0)
   const d=g.getImageData(0,0,c.width,c.height),q=new Uint32Array(d.data.buffer),bgr=n=>((n&255)<<16|n&0xff00|n>>16)>>>0,M=new Map(t.map(([a,b])=>[bgr(num(a)),bgr(num(b))]));let ant=-1,novo
   for(let i=0;i<q.length;i++){const v=q[i],a=v>>>24;if(!a)continue;const k=v&0xffffff;if(k!==ant){ant=k;novo=M.get(k)}if(novo!==undefined)q[i]=(a<<24|novo)>>>0}
   g.putImageData(d,0,0);c.naturalWidth=c.width;c.naturalHeight=c.height;c.complete=true;return c
  }catch(e){console.warn('cor de',id,e);return im}
 }
 return {tinge,tem:id=>!!CORES[id],CORES}
})();
