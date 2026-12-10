
export function criarArmazemConta(initial={},onChange=()=>{}){
 let state=Object.create(null);
 for(const [k,v] of Object.entries(initial||{}))if(typeof v==='string')state[k]=v;
 return {
  get length(){return Object.keys(state).length},
  key(i){return Object.keys(state)[i]??null},
  getItem(k){k=String(k);return Object.hasOwn(state,k)?state[k]:null},
  setItem(k,v){k=String(k);v=String(v);if(state[k]===v)return;state[k]=v;onChange()},
  removeItem(k){k=String(k);if(Object.hasOwn(state,k)){delete state[k];onChange()}},
  clear(){if(Object.keys(state).length){state=Object.create(null);onChange()}},
  snapshot(){return {...state}}
 };
}
