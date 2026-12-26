// Ratazanas de Morvane. Coordenadas a partir do apoio dos pés, em pixels do mapa.
// A animação troca poses e move peças inteiras. O contorno vem por último.
const paleta={
 K:'131313',k:'1a1932',a:'2a2f4e',b:'424c6e',c:'657392',d:'92a1b9',e:'c7cfdd',W:'ffffff',
 z:'1c121c',u:'391f21',v:'5d2c28',w:'8a4836',x:'bf6f4a',y:'e69c69',s:'f6ca9f',i:'f9e6cf',
 P:'f68187',p:'c85086',q:'622461',U:'571c27',R:'891e2b',r:'c42430',j:'ea323c',J:'f5555d',
 O:'c64524',o:'e07438',g:'edab50',G:'ffc825',Y:'ffeb57',
 n:'0c2e44',t:'00396d',T:'0069aa',B:'0098dc',A:'00cdf9',
 1:'272727',2:'3d3d3d',3:'5d5d5d',4:'858585',5:'b4b4b4'
}
const {round}=Math
const {resolver,poses}=require('./rig-morvane.cjs')
const tons=grande=>grande?'zuvwxy':'k12345'
function pintar(r){
 const {g,olho,boca,ar,caido,flash,cauda,bracos,pernas}=r
 const x=caido?r.bacia[0]+3:r.bacia[0],sy=r.peito[1]-3
 const t=tons(g),m=new Map()
 const ponto=(a,b,c)=>m.set(round(a)+112*round(b),c)
 function bloco(a,b,linhas,cores={}){
   linhas.split('/').forEach((r,j)=>[...r].forEach((c,i)=>{
     if(c!=='.')ponto(a+i,b+j,cores[c]||c)
   }))
 }
 function traco(x1,y1,x2,y2,cores,horizontal=Math.abs(x2-x1)>Math.abs(y2-y1)){
   const n=Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1),1))
   for(let i=0;i<=n;i++){
     const a=round(x1+(x2-x1)*i/n),b=round(y1+(y2-y1)*i/n)
     const longo=horizontal
     for(let j=0;j<cores.length;j++)ponto(a+(longo?0:j),b+(longo?j:0),cores[j])
   }
 }
 // Cauda nua, mais grossa na raiz. A ponta reage depois da garupa.
 function osso(a,b,cores){
   const [x,y]=a,[u,v]=b
   const h=Math.abs(x-u)>Math.abs(y-v),w=(cores.length-1)/2
   traco(x-(h?0:w),y-(h?w:0),u-(h?0:w),v-(h?w:0),cores,h)
 }
 for(let i=8;i>0;i--){
   const a=cauda[i],b=cauda[i-1]
   traco(...a,...b,i<5?'Ppq':'Pq',true)
   ponto(...a,'p')
 }
 function perna({quadril,joelho,tornozelo,sola:[a,h]},longe){
   osso(quadril,joelho,longe?'kaaba':'abcba')
   osso(joelho,tornozelo,longe?'uvvuk':'uvwwv')
   bloco(a-3,h-5,'uvwwwxv/.uvwwv/.uvwwxx/.uvvvwwx/.zuuuuuz',
        longe?{x:'w',w:'v',v:'u'}:{})
   if(g)bloco(a-2,h-5,'vvgGv/uvovu')
 }
 if(!caido){perna(pernas[1],true);perna(pernas[0],false)}
 else bloco(x-15,-6,'...vwwwv...aww/.vwwxgvvabbcb/wwwwgvukabbbba/uvvvuvvabaaaaa/zzzzzzzzkkkkkk')
 const longe=bracos[1]
 if(!caido){
   osso(longe.ombro,longe.cotovelo,g?'uRrRU':'knTtn')
   osso(longe.cotovelo,longe.punho,g?'RrRU':'bcaK')
   bloco(longe.punho[0]-1,longe.punho[1]-1,'uvvv/.yssy/.xyysi/.uvy.i/..u')
 }
 // Casaca, colete, faixa e cinto. Costas recurvadas e peito claro.
 const corpo=caido?-14:sy
 if(g)bloco(x-12,corpo+3,'......Rrjj/...Urrjrrr/..RrjrRRRR/..rjrRRRRU/.RrrRRRRUU/.RrRRRUUUz/.rRRRUUUzz/rRRRUUUzzz/RRRUUUzzz/RRUUUuuz/RUUUuoog/UUuoggg/Uoggo/oo')
 bloco(x-8,corpo,'....ntTTTTtn/..ntTBBBTttns/.ntTBBTTTtnwis/.tTBBTTTttnxiis/ntTTTTtttnwdeee/ntTTttttnnoaabb/nttttttnnnGceee/.nttttnnnotnbb/.nnnnnnnoottnt/.UrrjjjjjrjrrR/.uwvwwvvvGGGvv/.uvuuuuuuGzGvu/..kabbbbaogo/..kaaaakkkk',
  g?{n:'U',t:'R',T:'r',B:'j',j:'A',r:'B',R:'t'}:{})
 if(g&&!caido)bloco(x-7,corpo+12,'RURkaabaaGow/RUukaaaaaav/Uuukaaaakk/..ukk.kkk')
 // Leve inclinação da cabeça no bote, sem deformar focinho, dentes ou orelha.
 const H=r.cabeca[0]-9,V=r.cabeca[1]-(caido?9:10)
 const pelo={'1':t[1],'2':t[2],'3':t[3],'4':t[4],'5':t[5]}
 function rosto(a,b,rows){bloco(H+a,V+b,rows,pelo)}
 if(!g){
   // As duas pontas da bandana ondulam com atraso.
   traco(H+2,V+5,H-5,V+3+ar,'jrR')
   traco(H-5,V+3+ar,H-9,V+5+ar,'rU')
   traco(H,V+6,H-7,V+8-ar,'rRU')
 }
 rosto(9,0,'.1234/12qPp3/12qpq3/.1232')
 rosto(0,2,'...223344443/...3445555544/..334455554543/.23444554444543/22334444434454432/12334443kk4KK343332/..23345322KJjK455544bK/.234455442KRRK5iiiiiPKK/12344434442245iissssKK/.23334d555555ssixxu/..24deeeiiisxxuKWi/.23ceiiiiisywu..Wi/..bbdsissxwu....i/...bbdwvuu')
 if(olho)rosto(10,8,'kkk/Kkk')
 if(g)rosto(0,12,'..5iiiis/.5iiis/.iiis/..is/..s')
 // O maxilar abre no bote.
 if(boca){
   bloco(H+12,V+13,'UUUUWi/URrRi')
   bloco(r.queixo[0]-5,r.queixo[1]-1,'..Jj.i/.ysssy/uvwww')
 }else rosto(12,13,'uxxx/.vw')
 if(!olho)rosto(11,8,'Yj')
 // Bandana, ou tricórnio azul com vivo dourado e insígnia de osso.
 if(!g)bloco(H+1,V,'....Rrrjjjr/...rjjJJjjrr/..rjjjjrrrjrR/.RrrrRRRrrrjrR/URRRrrrjjjjrrR/RUUrRRRRRRRuu/.U')
 else {
   bloco(H-1,V-5,'.......abbba/......bcddcbba/.....bcbWWWbbaa/g...acbaWkWkWaaa....g/ogo.abbkeWWWeaaa..oGY/.oGgobbaaWeWaaaogGYg/.aogGgoakkkakogGgoa/..aaogGGGGGGGgoaaa/..aRRrrrjjrrrRRRu/..URRRRRRRRRRuu')
   bloco(H-3,V-5+ar,'jJjjr/..rjjjr/....rjrR/.....RjrR/......RrR')
 }
 // Orelha e brinco em primeiro plano.
 rosto(0,2,'.344443/34555543/45Pppq54/45Ppqq43/34ppq33/234q332/.23332')
 bloco(H+1,V+8,'g.G/Ygo')
 if(!caido){
   const {ombro,cotovelo,punho}=bracos[0]
   const [sx,oy]=ombro,a=punho[0]-1,b=punho[1]
   osso(ombro,cotovelo,g?'URrjrR':'ntTBBt')
   osso(cotovelo,punho,t[4]+t[3]+t[2]+'K')
   if(g)bloco(sx-4,oy-2,'..ogggg/.oGYYYGo/oGGggggo/ogowwoww/vow.owo')
   else bloco(sx-3,oy-1,'.TBBT/tTBBT/ntTTt')
   bloco(a-1,b-1,'Kuwggv/KwgGou/KuvuvK')
   if(g)bloco(a,b+2,'.dedK/.cbKK..e/.bec..cd/..ceeec/...bbc')
   else bloco(a,b+2,'Kxyysu/KysyysK/.vyi.i/..u')
 }else{
   bloco(x-9,-6,g?'rrRUUvwgee/RRUuvogdc..e/Uuuvvugbced/uuuuzzuubc':'TTtnnvwgyyy/ttnuvogsyys/nuuvvugvxxi/uuuuzzuu')
 }
 // Contorno externo de 1 px. No clarão de dano a silhueta continua escura.
 const linhas=Array.from({length:96},()=>Array(112).fill('.'))
 for(const [idx,c] of m){
   if(idx>=-56)continue // nenhuma peça atravessa o chão
   if(!paleta[c])throw Error(c)
   const a=idx+84*112+56,b=Math.floor(a/112),i=a%112
   if(i<2||i>109||b<2||b>93)throw Error('fora da folha')
   for(const [u,v] of [[i-1,b],[i+1,b],[i,b-1],[i,b+1]])if(linhas[v][u]==='.')linhas[v][u]='K'
   linhas[b][i]=flash?'i':c
 }
 return linhas.map(l=>l.join(''))
}

// A mesma pose alimenta a folha do jogo e a inspeção do esqueleto.
function quadro(grande,p={}){return pintar(resolver(grande,p))}
function animacoes(grande){
 const a=poses(grande)
 const folhas=Object.fromEntries(Object.entries(a).map(([k,lista])=>[k,lista.map(pintar)]))
 require('./confere-rig.cjs')(grande,a,folhas)
 return folhas
}
if(require.main===module)process.stdout.write(JSON.stringify({paleta,quadros:animacoes(process.argv[2]==='gigante')}))
module.exports={paleta,animacoes,quadro,pintar}
