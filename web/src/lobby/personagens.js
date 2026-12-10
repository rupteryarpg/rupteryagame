export const FUNCOES = [
  {nome:'Todas', desc:'Explore todos os estilos de combate.'},
  {nome:'Suporte', desc:'Cura, controle e sobrevivência do grupo.'},
  {nome:'Lutador', desc:'Combate versátil, artes marciais e ataques a distância.'},
  {nome:'Assassino', desc:'Mobilidade, venenos e explosão de dano.'},
  {nome:'Mago', desc:'Magias destrutivas e controle de área.'},
  {nome:'Guerreiro', desc:'Linha de frente, armadura e proteção.'},
];
export const PERSONAGENS = [
  {nome:'Druida', funcao:'Suporte', cor:'#9ccf87', titulo:'Guardião dos bosques', descricao:'Cura aliados, prende inimigos com raízes e domina a natureza.', icone:'✦'},
  {nome:'Monge', funcao:'Lutador', cor:'#e4c16e', titulo:'Punhos do templo', descricao:'Combina golpes velozes, mobilidade e resistência.', icone:'◇'},
  {nome:'Arqueira', funcao:'Lutador', cor:'#95ca9d', titulo:'Caçadora do horizonte', descricao:'Flechas precisas, evasão e controle da distância.', icone:'➶'},
  {nome:'Cowboy', funcao:'Lutador', cor:'#e3ab79', titulo:'Pistoleiro errante', descricao:'Revólver, dinamite e esquivas para combates dinâmicos.', icone:'✧'},
  {nome:'Ninja', funcao:'Assassino', cor:'#bf9eea', titulo:'Sombra silenciosa', descricao:'Adagas, velocidade e ataques pelas sombras.', icone:'✶'},
  {nome:'Mago', funcao:'Mago', cor:'#a7b7ee', titulo:'Mestre do arcano', descricao:'Fogo, gelo e meteoros de grande alcance.', icone:'✺'},
  {nome:'Guerreiro', funcao:'Guerreiro', cor:'#d8a17e', titulo:'Escudo da vanguarda', descricao:'Protege os aliados e enfrenta monstros de perto.', icone:'⚔'},
];
export const ARMAS_INICIAIS = {
  Druida:'cajado_galho', Monge:'faixas', Arqueira:'arco_longo', Cowboy:'revolver',
  Ninja:'adagas_gemeas', Mago:'cajado_brasa', Guerreiro:'espada_longa'
};
const CHAVE = 'rupterya-personagens-v1';
export const chaveSave = i => 'rupterya-personagem-save-' + (i + 1);
export function validarNick(valor) {
  const nome = String(valor ?? '').replace(/\s+/g,' ').trim();
  if (nome.length < 2 || [...nome].length > 16) return {ok:false, erro:'Use de 2 a 16 caracteres.'};
  if (!/^[\p{L}\p{N} _-]+$/u.test(nome)) return {ok:false, erro:'Use letras, números, espaços, _ ou -.'};
  return {ok:true, nome};
}
export function lerPerfis(armazenamento = localStorage) {
  try {
    const p = JSON.parse(armazenamento.getItem(CHAVE));
    if (!Array.isArray(p)) return [null,null,null];
    return Array.from({length:3},(_,i)=>{
      const a = p[i];if(!a || !a.nome || !PERSONAGENS.some(h=>h.nome===a.heroi))return null;
      return {nome:String(a.nome).slice(0,16), heroi:a.heroi, funcao:PERSONAGENS.find(h=>h.nome===a.heroi).funcao, criadoEm:a.criadoEm||Date.now()};
    });
  } catch (_) { return [null,null,null]; }
}
export function gravarPerfis(perfis, armazenamento = localStorage) {
  armazenamento.setItem(CHAVE, JSON.stringify(perfis.slice(0,3)));
}
export function nomeRepetido(perfis,nome,exceto=-1) {
  return perfis.some((p,i)=>i!==exceto && p?.nome?.toLocaleLowerCase('pt-BR')===nome.toLocaleLowerCase('pt-BR'));
}
export function novoSaveLimpo(saveBase,nomes) {
  const s=saveBase();
  s.ouro=0;s.mochila=Array(30).fill(null);
  s.equip=Object.fromEntries(nomes.map(n=>[n,{arma:'inicial_'+n}]));
  s.nivel=Object.fromEntries(nomes.map(n=>[n,{lv:1,xp:0}]));
  s.durabilidade={};s.pets=[];s.montarias=[];s.pet=null;s.montaria=null;s.cacadas={};s.mapa='cidade';
  s.stats={abatidos:Object.fromEntries(nomes.map(n=>[n,0])),tipos:{},supremas:0,vendas:{n:0,ouro:0}};
  return s;
}
