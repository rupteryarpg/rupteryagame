'use strict'
// O ponto da sola fica no chão. Em guarda, a bota próxima abre para
// fora e o joelho fica para dentro do calcanhar, como no Knight.
const apoio=[
 'rrdd..',
 'rddd..',
 'rdddc.',
 'rddddd',
 'lrrrrr'
]
const lateral=[
 'rrdd...',
 'rddd...',
 'rrddc..',
 'rrdddd.',
 '.lrrrrr'
]
const aberta=[
 '..rrdd',
 '..rddd',
 '.rddd.',
 'dccddr',
 'ddrrr.'
]
const impulso=[
 '.rrdd.',
 'rrddd.',
 'rddd..',
 '.rddc.',
 '..rddd',
 '...rrr'
]
const contato=[
 '.rrrr..',
 '.rddd..',
 '.rdddcc',
 'rddddd.',
 'lrrr...'
]
const cores={
 arch:[{c:'M',d:'X'}, {r:'l',c:'X',d:'d'}],
 clerig:[{}, {r:'l',c:'d'}]
}
function bota(tile,id,{sole:[a,b],ankle,toe,heel},far,abertaEmGuarda){
 const arqueiro=id==='arch',map=cores[id][+far]
 const abre=!far&&ankle[0]>a
 const x=ankle[0]
 const faixa=arqueiro?(far?'rdddr':'dXMMd'):(far?'pmsi':'msiww')
 tile(x-2,b-5,[faixa])
 if(toe)tile(a-3,b-5,impulso,map)
 else if(heel)tile(a-4,b-4,contato,map)
 else tile(a-3,b-4,abre?aberta:abertaEmGuarda?lateral:apoio,map)
}
module.exports=bota
