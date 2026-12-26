// Cor própria das variantes: a mesma arte do pacote com a paleta do lugar, para cada mapa ter os seus monstros de cara (harpia da
// tempestade em azul-chuva, grifo solar em ouro, os de bronze do Labirinto...). O pacote usa poucas cores exatas: a troca é cor por cor,
// quando a criatura aparece pela primeira vez no mapa, e a folha é solta quando ele troca (Sprites em game.js). Nada muda no desenho, no golpe ou no servidor.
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
 // [selo bichos-10-ao-50] ruptura10
 // Cada mundo das quests 10 ao 50 tinge os seus: gosma, pedra com ouro, veludo do teatro, bronze da arena, água funda e as duas luas.
 const GOSMA=l('0a2416 134c2c 1e7a34 3fae3c 86dc4c ccf872 f8ffd8'),PEDRA=l('22242e 3a3f4e 565e70 7c8694 a4acb2 c4c8c6 eceee8'),ANTIGO=l('5a2c0c 965418 dca030 ffe08c')
 const pares=t=>t.trim().split(/\s+/).map(x=>x.split('>'))
 Object.assign(CORES,{
  w_slime_fenda:pares('06200b>1a0a26 245214>3a1448 226726>551f6c 0e7a15>6a2f90 07a010>9a3cb0 99c112>d86cc0 dedb17>ffa8c8 f1f246>ffd6e0 fffc16>fff0f4 245215>3a1448 245218>3a1448 226727>551f6c 22672a>551f6c 0e7a16>6a2f90 07a011>9a3cb0 08a013>9a3cb0 97c112>d86cc0 98c112>d86cc0 96c113>d86cc0 dddb17>ffa8c8 dcdb17>ffa8c8 dbdb18>ffa8c8 f1f247>ffd6e0 f0f247>ffd6e0 eff248>ffd6e0 d9db1a>ffa8c8 94c114>d86cc0 245217>3a1448'),w_ratazana_fenda:r(PELE,GOSMA),
  w_cyclops_fenda:[...r(PELE,PEDRA),...r(VERDE,ANTIGO)],w_satyr_fenda:[...r(PELE,PEDRA),...r(CINZA,l('4a3418 7a5820 b8842c'),3)],
  w_satyr3_fenda:pares('eae0dd>6a48a4 d4b8b8>472c7c 4f342f>241446 3b1725>170c30 2d1b1e>120a24 ba756a>ddd4ea 8e5252>a89cc4 b47538>ffc825 724b2c>b06a18 8c5b3e>b06a18'),
  w_mimic_fenda:[...r(PELE,l('2a0c1c 4c1430 861f44 bc3a58 e06a70'),5),...pares('657392>965418 92a1b9>dca030 c7cfdd>ffe08c 571c27>2b1252 891e2b>5f2da0 c42430>9d5cec')],
  w_orc_fenda:[...r(ACO,ANTIGO.concat(['fff0b8','ffffff'])),...r(VERDE,l('3a1410 7a2c1c b44a2c dc7c48 f4b080'))],w_centaur_fenda:[...r(PELE,l('24101c 4a1c30 7c2c44 b04c58'),4),...r(ACO,l('5a2c0c 965418 c88430 ecb850 ffe08c fff8cc'))],
  w_skeleton_fenda:r(CINZA,l('0c2430 14404c 1e6470 3c98a0 8cd8cc')),w_gorgon1_fenda:pares('94953e>3c98b0 5e6834>1e5878 fab6a4>cfe8e4 cf766a>8cb8c0 edc087>e8faff db8652>5cc0d0 87102a>1f3f78 421020>101f48 f9f624>ffb24a'),
  w_wolf_fenda:pares('272727>4a2010 3d3d3d>94481c 5d5d5d>d87c30 8286a9>7ca8d8 92a1b9>a8d0f0 c3cadc>c8e6fa c7cfdd>d8f0ff c42430>ffc825'),w_harpy_fenda:[...r(PELE,l('2a0e14 5a1a1c a83c1c f0801e'),4),...pares('0069aa>b4e4ff 00396d>74b8ee 272727>28407a 3d3d3d>3f78c0')]})
 // [/selo bichos-10-ao-50]
 // [selo bichos-15] Vale dos Dinossauros: o raptor cor de areia com a crista turquesa, o dilofossauro verde com a gola em brasa
 Object.assign(CORES,{
  w_raptor_fenda:pares('2b4353>5a3018 355d66>8c5424 355c65>8c5424 537f75>c08838 7b977a>e4b858 4a2a34>3a2030 952d35>14505c cf453c>28a0a0 f27050>7ce0cc'),
  w_dilo_fenda:pares('512439>173424 702e4a>24523a 943b59>367648 933a58>367648 b34b67>54985a d4667a>8cc47c 788234>7c2c1c 9f9a2d>b04c20 c0b224>d86c28 ddc61a>f09438 f1d318>fcbc58 f5d935>ffe08c')})
 // [/selo bichos-15]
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
