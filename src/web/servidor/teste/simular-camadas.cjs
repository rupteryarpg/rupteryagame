// Simulação reproduzível, sem contas, filtros ou modificadores. Apenas equipamento elegível.
const N=10000000, hora=Number(process.argv[2]||1000)
let seed=9478
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const tabelas=[[50,28,21.875,.125],[40,32,27.875,.125],[35,30,34.875,.125]]
let freq=tabelas.map(()=>[0,0,0,0]),ultimo=0,max=0
for(let i=1;i<=N;i++){
 if(rand()>=.08)continue
 const u=rand()*100
 tabelas.forEach(([c,b,r,e],j)=>{const k=u<e?3:u<e+r?2:u<e+r+b?1:0;freq[j][k]++
 if(j===0&&k===3){max=Math.max(max,i-ultimo-1);ultimo=i}})
}
console.table(tabelas.map((pesos,j)=>({pesos:pesos.join('/'),amostra:freq[j].join('/'),porHora:pesos.map(x=>x*.0008*hora).join('/')})))
console.log({abates:N,semEpico:Math.max(max,N-ultimo),chance10k:1-.9999**10000,p95:Math.ceil(Math.log(.05)/Math.log(.9999))})
