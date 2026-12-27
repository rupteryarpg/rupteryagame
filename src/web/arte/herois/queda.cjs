'use strict'
// Após o joelho chegar ao chão, o corpo tomba e a arma repousa ao lado.
module.exports=function queda({tile,line},arch,i){
 const t=i-6,x=[-6,-9,-11,-12,-12][t],y=[-21,-16,-11,-12,-11][t]
 const dorso=[x+5,y+7],quadril=[3,-5]
 if(arch){
  line([3,-6],[9,-8],'nuupp')
  line([9,-8],[13,-5],'uppm')
  line([12,-5],[17,-3],'rrdd')
 }else{
  // Na queda o vestido dobra sobre o chão e continua cobrindo os pés.
  tile(3,-9,[
   '...msiiis.......',
   '..msiwwwiiis....',
   '.msiwwiiwwwig...',
   'msiwiissiiiwgo..',
   'siiismmssiiiyo..',
   'iiisssiiwwwiyo..',
   'siiwwwwwiiigoh..',
   'mssiiiiissgoh...',
   '.pmmmmmmmooh....'])
 }
 line(dorso,quadril,arch?'EEFGGFFEE':'pmsiwwiim')
 tile(0,-10,arch?['..rrdrr...','..gXrFFF..','..odrGJGFE','..rrdGGFEM','..ggrFGGEM','..ddrGFEEM']:['..pmmsssi..','..rogiwwiig','..yygsiiiwg','..pvgmsiwwg','..pzgmsiiig','..oggmmsssg'])
 line(quadril,[10,-3],arch?'FFGEE':'siwws')
 if(arch)tile(11,-5,['pmmm...','uuppddd','..rrdddc','...rrrd'])
 const [a,b]=dorso
 line([a,b],[a+2,-5],arch?'EFGJ':'msiw')
 line([a+2,-5],[a+8,-4],arch?'dXr':'wiis')
 tile(a-2,b-3,arch?['.LDDDAGJF','LLAAAFGGF','..LAFGGGM','...EGJJgd','...EGggXm','....isi..']:['.bsigigw.','bmgZggiiw','..sBiwiii','..gisiwm.','..yiwwsi.','...oiim..'])
 tile(a+7,-5,['cbaa','dcb.'])
 if(arch){
  line([x-7,y+9],[x+2,y+7],'ADDA')
  tile(x-4,y-1,['....GFF..','..GGGJJJJ','.FGGGGJGG','FEFFGFFF.'])
  tile(x-4,y,['..GGGGGG...','.GJJJJGGGF.','GJGFFGGOOGF','GFFEEAOcbbb','FFEAObbaaab','.EADcbaaccc','.ELArcabbb.','...LDDAAD..'])
  line([-4,-2],[15,-2],'s')
  line([-4,-2],[1,-5],'go');line([1,-5],[5,-4],'og')
  line([5,-4],[10,-5],'go');line([10,-5],[15,-2],'og')
 }else{
  line([x-9,y+9],[x+2,y+4],'goOh')
  tile(x-10,y+6,['..gggoo','..ygoh.','tvvoh..','gtt....'])
  tile(x-4,y-1,['.gyyyygg.','gyYYgggo.'])
  tile(x-4,y,['..gyyyygg.','.gyYygogoo','gyYygoobba','ygogoHbaaa','goohgbbaac','oOhyocccca','Ohgygcbaba','hhogoHcbb.'])
  line([-2,-2],[15,-2],'oh')
  tile(13,-6,['...y..','..gyg.','.gvZvo','ogZwwg','.gvBvo','..ogo.'])
 }
}
