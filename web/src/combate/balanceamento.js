
export const AJUSTES_BASICOS=Object.freeze({Mago:.72,Cowboy:.72,Monge:.84,Guerreiro:.95,Arqueira:.72,Druida:.70,Ninja:.70});
export const ESPECIAIS=Object.freeze({
 Esqueleto:{nome:'Golpe esmagador',cd:9,aviso:1.05,alcance:2.6,raio:1.45,mult:1.65,tipo:'impacto'},
 Goblin:{nome:'Investida',cd:8,aviso:.95,alcance:6.8,raio:1.15,mult:1.25,tipo:'dash'},
 GoblinFacas:{nome:'Corte sangrento',cd:10,aviso:.85,alcance:2.7,raio:1.35,mult:.90,tipo:'bleed',ticks:4,dot:.20},
 GoblinBruto:{nome:'Tremor de guerra',cd:13,aviso:1.35,alcance:3.4,raio:3.0,mult:1.45,tipo:'stun',dur:.9},
 Zumbi:{nome:'Mordida infecciosa',cd:11,aviso:1.10,alcance:2.6,raio:1.25,mult:1.10,tipo:'infection',ticks:5,dot:.15},
 Carnical:{nome:'Salto predador',cd:8,aviso:1.10,alcance:7.0,raio:1.65,mult:1.40,tipo:'leap'},
 Necromante:{nome:'Invocar esqueletos',cd:19,aviso:1.6,alcance:11,raio:2.0,mult:0,tipo:'summon',max:2,vida:18}
});
export function desafioNivel(atacante,alvo){
 const gap=Math.max(0,(Number(alvo)||1)-(Number(atacante)||1)-5);
 return Math.max(.08,1/(1+.09*gap+.004*gap*gap));
}
export function recompensavel(inimigo){return !inimigo?.rpInvocador}
export function podeEspecial(e,t,dist,visivel=true){
 const a=ESPECIAIS[e.tipo];return !!a&&!e.boneco&&!e.morto&&!e.retornando&&!e.rpInvocador&&!e.at&&!e.conj&&!e.rpEspecial&&e.estado!=='subindo'&&t>=(e.rpProxEspecial??Infinity)&&t>=(e.atordoadoAte||0)&&visivel&&dist<=a.alcance&&dist>.05;
}
export function dentroArea(p,c,r){return Math.hypot(p.x-c.x,p.z-c.z)<=r}
export function iniciarFerida(atual,tipo,agora,base,ticks){
 const dano=Math.max(1,Math.round(base)),n=Math.max(1,Math.min(5,ticks|0));
 return {tipo,dano:Math.max(dano,atual?.dano||0),restam:n,prox:atual?.prox>agora?atual.prox:agora+1};
}
export function passoFerida(efeito,agora){
 if(!efeito||efeito.restam<=0)return {efeito:null,dano:0};
 if(agora<efeito.prox)return {efeito,dano:0};
 const restam=efeito.restam-1;
 return {efeito:restam?{...efeito,restam,prox:efeito.prox+1}:null,dano:efeito.dano};
}
const nova=()=>({tempo:0,xp:0,ouro:0,vendas:0,poVida:0,poMana:0,custoPocoes:0,reparos:0,dano:0,recebido:0,abates:0,mortes:0});
export function criarMedidor(){
 const dados=new Map();
 function obter(classe,auto){const chave=classe+'|'+(auto?'Idle':'Manual');if(!dados.has(chave))dados.set(chave,nova());return dados.get(chave)}
 function somar(classe,auto,campo,valor){if(!Object.hasOwn(nova(),campo)||!Number.isFinite(valor)||valor<=0)return;obter(classe,auto)[campo]+=valor}
 return {somar,obter,limpar:()=>dados.clear(),linhas:()=>[...dados].map(([chave,d])=>{const [classe,modo]=chave.split('|');const hora=d.tempo>=10?3600/d.tempo:0;return {classe,modo,...d,xpHora:Math.round(d.xp*hora),ouroHora:Math.round((d.ouro+d.vendas-d.custoPocoes-d.reparos)*hora),dps:d.tempo?d.dano/d.tempo:0,dpsRecebido:d.tempo?d.recebido/d.tempo:0}})};
}
