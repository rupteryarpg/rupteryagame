
const MAX_BYTES=262144;
const valid=s=>s&&typeof s==='object'&&!Array.isArray(s)&&Object.values(s).every(v=>typeof v==='string')&&new TextEncoder().encode(JSON.stringify(s)).length<=MAX_BYTES;
const same=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&a[k]===b[k]);
export function escolherSalvamento(row,draft){
 const cloud=row.state;
 if(!draft||!valid(draft.state)||!Number.isInteger(draft.revision))return {state:cloud,dirty:false,action:'ignore'};
 if(same(cloud,draft.state))return {state:cloud,dirty:false,action:'clear'};
 if(draft.revision===row.revision)return {state:draft.state,dirty:true,action:'recover'};
 return {state:cloud,dirty:false,action:'archive'};
}
