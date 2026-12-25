// Força dos anéis, colares, peças de chefe e Ecos (pedido do dono, 25/12/2026). Incluído em armory.js depois dos afixos, com a tabela eco.json.
//  1. "Dano físico" em peça que só mago veste vale como "Dano mágico" (soMago, na leitura da peça: atributos_peca no servidor).
//  2. Anel Épico ou melhor soma dano em %; colar soma vida (ou dano de habilidade, no colar de mana, para a forja continuar no mesmo atributo).
//  3. Cada chefe tem um efeito só dele nas suas peças: Grifo esquiva, Cavaleiro sangra, Minotauro crítico mais forte, Medusa penetra a defesa,
//     Dragão habilidades e Senhor do Abismo dano em Elite e chefe.
//  4. Eco: `desligado` e `desperto` da peça original já reforçada, sempre em número inteiro. `i.desperto` guarda os atributos de quando desperta.
// O servidor recebe os mesmos números: servidor/gerar-forca.cjs → servidor/forca-itens.sql.
const RPForca=(()=>{
 const C=/* @json eco.json */null,MAGOS=['mage','pyro','clerig'],FIS=['glad','viking','arch','dwarf','monk'];
 const mais=(s,k,v)=>v?{...s,[k]:(s[k]||0)+v}:s,chefeDe=i=>/^(w_|eco-)/.test(i.source||'')?C.chefes[i.source.replace(/^(w_|eco-)/,'')]:null;
 const escala=(o,f)=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[k,k==='afixos'?f:typeof v==='number'?(v?Math.sign(v)*Math.max(1,Math.round(Math.abs(v)*f)):0):v&&typeof v==='object'?escala(v,f):v]));
 function reforca(i){
  let s={...i.stats};const quem=i.allowed||[],mago=quem.some(c=>MAGOS.includes(c)),fis=quem.some(c=>FIS.includes(c)),r=i.rank|0;
  if(i.slot==='ring'){if(fis)s=mais(s,'fisico',C.anel[r]);if(mago)s=mais(s,'magico',C.anel[r]);if(mago&&fis&&i.source)s.magico=Math.max(s.magico||0,s.fisico||0)}
  if(i.slot==='weapon'&&mago&&fis&&s.fisico)s.magico=Math.max(s.magico||0,s.fisico);
  if(i.slot==='neck')s=s.atk||s.def||s.mdef||s.hp?mais(s,'hp',C.colar[r]):mais(s,'habilidade',C.colarHab[r]);
  return s
 }
 const doChefe=(i,s)=>{const e=chefeDe(i);return e?mais(s,e[0],e[1][Math.max(0,Math.min(4,(i.rank|0)-1))]):s};
 function aplicar(entries){
  const por=new Map(entries.map(i=>[i.id,i]));
  for(const i of entries)if(i.kit&&i.slot&&i.stats&&!i.echoOf&&!i.premium)i.stats=doChefe(i,reforca(i));
  for(const i of entries)if(i.echoOf&&i.slot){
   const o=por.get(i.echoOf),s=o.source?o.stats:doChefe(i,o.stats);
   i.afixos=null;i.afixosFracao=0;i.stats=escala(s,C.desligado);i.desperto=escala(s,C.desperto);i.values=escala(o.values,C.desligado);i.valoresDesperto=escala(o.values,C.desperto)}
 }
 const daMago=i=>{const q=i.allowed||[];return q.some(c=>MAGOS.includes(c))&&!q.some(c=>FIS.includes(c))};
 const vira=o=>{if(!o?.fisico)return o;const {fisico,...r}=o;return {...r,magico:(r.magico||0)+fisico}};
 const soMago=i=>i?.slot&&(i.stats?.fisico||i.afixos?.fisico)&&daMago(i)?{...i,stats:vira(i.stats),afixos:vira(i.afixos)}:i;
 return {C,aplicar,escala,soMago}
})();
