// Página de teste da fundição (só na prévia do branch fundicao-teste): abre a Loja de Equipamentos com um save de exemplo.
import * as THREE from 'three';
import { criarLojas } from '../src/lojas.js';
import * as F from '../src/itens/forja.js';
import { itensDeLucro } from '../src/itens/lucro.js';
import ATLAS from '../src/dados/atlas.json';
import LUCRO from '../src/dados/lucro.json';
import MAT from '../src/dados/materiais.json';
import urlIcones from '../src/icones.webp';
import urlLucro from '../src/lucro.webp';
import urlMat from '../src/materiais.webp';

const r = document.documentElement.style;
r.setProperty('--atlas', `url(${urlIcones})`); r.setProperty('--atlas-tam', `${ATLAS.cols * 100}% ${ATLAS.rows * 100}%`);
r.setProperty('--lucro', `url(${urlLucro})`); r.setProperty('--lucro-tam', `${LUCRO.cols * 100}% ${LUCRO.rows * 100}%`);
r.setProperty('--mat', `url(${urlMat})`); r.setProperty('--mat-tam', `${MAT.cols * 100}% ${MAT.rows * 100}%`);
const pos = (a, n) => { const i = a.idx[n] ?? 0; return `${i % a.cols / Math.max(1, a.cols - 1) * 100}% ${Math.floor(i / a.cols) / Math.max(1, a.rows - 1) * 100}%`; };
const ic = n => { const a = LUCRO.idx[n] != null ? LUCRO : MAT.idx[n] != null ? MAT : ATLAS, c = a === LUCRO ? 'ic-lucro ' : a === MAT ? 'ic-mat ' : '';
  return `<span class="ic ${c}" style="background-position:${pos(a, n)}"></span>`; };

const ITENS = {
  espada_longa:{nome:'Espada Longa', tipo:'arma', classe:'Guerreiro', rar:'incomum', ic:'SM_Item_Sword_Long_01', nivelItem:12, st:{dano:10}},
  elmo_penacho:{nome:'Elmo de Penacho', tipo:'cabeca', classe:'Guerreiro', rar:'incomum', ic:'SM_Item_Helm_Plume_01', nivelItem:12, st:{vida:18, defesa:3}},
  peitoral_costelas:{nome:'Peitoral de Costelas', tipo:'peito', classe:'Guerreiro', rar:'epico', ic:'SM_Item_Chest_Ribs_01', nivelItem:20, st:{vida:35, defesa:8}},
  calcas_malha:{nome:'Calças de Malha', tipo:'pernas', classe:'Guerreiro', rar:'incomum', ic:'SM_Item_Pants_Mail_01', nivelItem:12, st:{vida:15, defesa:2}},
  botas_andarilho:{nome:'Botas de Andarilho', tipo:'pes', classe:'Arqueira', rar:'incomum', ic:'SM_Item_Boots_Walker_01', nivelItem:8, st:{vel:6}},
  ...itensDeLucro({}),
};
const SAVE = {ouro:2500, equip:{Guerreiro:{arma:'espada_longa', cabeca:'elmo_penacho', peito:'peitoral_costelas'}}, prata:[], props:{peitoral_costelas:{Slash:1}},
  mochila:[{id:'calcas_malha', n:1}, {id:'botas_andarilho', n:1}, {id:'barra_prata', n:5}, {id:'placa_osso', n:4}, {id:'couro_orc', n:1}, {id:'tinta_runica', n:2}, null, null]};
const contar = id => SAVE.mochila.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);

const canvas = document.getElementById('c');
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .1, 100); camera.position.set(-2, 6, 8); camera.lookAt(-2, 0, 0); camera.updateMatrixWorld();
const lojas = criarLojas({canvas, camera, itens:ITENS, ic, preco:{}, mapa:()=>'cidade', vivo:()=>true, viajando:()=>false, bloqueado:()=>false,
  pos:()=>({x:-2.1, z:0}), autoOn:()=>false, autoOff(){}, mover(){}, msg(){}, parar(){}, foco(){}, save:()=>SAVE, classe:()=>'Guerreiro', persistir(){},
  dados:()=>({itens:[{p:'SM_Guild_Forge_01', x:0, z:0}, {p:'SM_Guild_Alchemy_01', x:0, z:-6}]}),
  forja:{prata:()=>SAVE.prata, deprata:id=>F.ehDePrata(ITENS, SAVE.prata, id), custo:id=>F.custoPrata(ITENS[id]), barras:()=>contar(F.BARRA), texto:F.TEXTO_PRATA,
    armaEquipada:()=>SAVE.equip.Guerreiro.arma, vestidas:()=>Object.values(SAVE.equip.Guerreiro), props:()=>SAVE.props, qtd:contar,
    custoProp:(id, t)=>F.custoProp(ITENS, SAVE.props, id, t), motivoProp:(id, t)=>F.motivoProp(ITENS, SAVE, id, t),
    subirProp:(id, t)=>F.subirProp(ITENS, SAVE, id, t),
    banhar:id=>{ const e = F.motivoPrata(ITENS, SAVE, id); if (e) return {ok:false, msg:e}; const c = F.custoPrata(ITENS[id]);
      for (let i = SAVE.mochila.length - 1; i >= 0; i--) if (SAVE.mochila[i]?.id === F.BARRA) { SAVE.mochila[i] = SAVE.mochila[i].n > 1 ? {...SAVE.mochila[i], n:SAVE.mochila[i].n - 1} : null; break; }
      SAVE.ouro -= c; SAVE.prata.push(id); return {ok:true, msg:`${ITENS[id].nome} banhada em prata. -1 Barra de Prata, -${c} ouro.`}; }},
});
lojas.atualizar();
document.querySelector('#rpCityShops .rp-shop-world:nth-child(2)')?.click();
document.querySelector('#rpShopAbas [data-aba="forja"]')?.click();
(function laco() { lojas.atualizar(); requestAnimationFrame(laco); })();
