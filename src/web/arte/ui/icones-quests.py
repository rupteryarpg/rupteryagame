"""Ícones das quests, 16 x 16, no traço dos ícones de menu: contorno escuro, luz de cima e da esquerda. Gera ../../quests-arte.js.
  python3 -I arte/ui/icones-quests.py [prova.png]"""
import sys,os,json
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[os.path.join(AQUI,'..','pets'),os.path.join(AQUI,'..')]
from pixel import Tela
from contorno import contorno,webp
from PIL import Image
I=dict(
 cacar=['..............','.Wl........lW.','.WWl......lWW.','..WWl....lWg..','...WWl..lWg...','....WWllWg....','.....WWWg.....','......WWl.....','.....lWgWl....','.Y..lWg.gWl.Y.','.oYlWg...gWYo.','..oYg.....Yo..','.moYo....oYom.','.Mm.o....o.mM.'],
 falar=['..............','..WWWWWWWWWW..','.WWWWWWWWWWWW.','.WWWWWWWWWWWl.','.WWbbWbbWbbWl.','.WWbbWbbWbbWl.','.WWWWWWWWWWWl.','.WWWWWWWWWWWl.','..lWWWWWWlll..','....WWl.......','...WWl........','...Wl.........','..Wl..........','..............'],
 ruptura=['......W.......','.....WFF......','.....WFf......','.W..WFFfD..p..','.WF.WFFfD.pFf.','.WFfWFFfDpFFfD','.WFfWFFfDpFFfD','.WFfWFFfDpFfDD','..FfWFFfDFFfD.','..FfFFffDFFfD.','..DFFffDDFfDD.','...DFffDDffD..','....DDDDDDD...','..............'],
 preso=['...gWWWWWg....','..gWccccclg...','.gWc.....clg..','.gW.......lg..','.gW.......lg..','.YYYYYYYYYYYo.','.YyyyyyyyyyAo.','.YyyykkkyyyAo.','.YyykkkkkyyAo.','.YyyykkkyyyAo.','.YyyykkkyyyAo.','.YyyyykyyyyAo.','.AAAAAAAAAAAo.','..ooooooooooo.'],
 chefe=['.a..........a.','.aC........Ca.','.aCC......CCa.','..aCWWWWWWCa..','...WWWWWWWW...','..WWWWWWWWWW..','..WkkkWWkkkW..','..WkRkWWkRkW..','..WkkkWWkkkl..','..lWWWkkWWWl..','...lWWWWWWl...','...gWkWkWkg...','...gWkWkWkg...','....gg.gg.g...'],
 premio=['.....MmmM.....','......Mm......','.....oYYo.....','....mTTTTm....','...mTTttTTm...','..mTTtttTTTm..','..mTttYYtTTm..','.mTTtYYYYTTTm.','.mTTtYyYYTTTm.','.mTTTYYYYTTmm.','.mTTTTYYTTTmM.','..mmTTTTTTmM..','...MmmmmmmM...','..............'],
 feito=['..............','...........jJ.','..........jJh.','.........jJh..','.........Jh...','........jJh...','.jJ....jJh....','.Jhj...Jh.....','..hJj.jJh.....','...hJjJh......','....hJJh......','.....hh.......','..............','..............'],
 nova=['.....YYYY.....','....YyyyyA....','....YyyyyA....','....YyyyyA....','....YyyyyA....','.....YyyA.....','.....YyyA.....','.....YyyA.....','......YA......','..............','.....YYYA.....','....YyyyyA....','....AyyyAo....','.....Aoo......'],
 volta=['....YYYYYY....','...YyyyyyyA...','..YyyAooAyyA..','..YyA....YyA..','..oo.....YyA..','........YyyA..','.......YyyA...','......YyyA....','......YyA.....','......AAo.....','..............','.....YYYA.....','.....YyyA.....','.....Aooo.....'])
def folha():
    L=[]
    for l in I.values():
        T=Tela(16,16);T.carimbo(l,1,1);L.append(contorno(T.img()))
    s=Image.new('RGBA',(16*len(L),16))
    for i,x in enumerate(L):s.paste(x,(i*16,0))
    return s
if __name__=='__main__':
    s=folha();open(os.path.join(AQUI,'..','..','quests-arte.js'),'w',encoding='utf8').write('// Ícones das quests. Gerado por arte/ui/icones-quests.py. Não editar à mão.\nconst QUESTS_ARTE='+json.dumps({'nomes':list(I),'src':webp(s)},separators=(',',':'))+';\n');print(len(I),'ícones')
    if len(sys.argv)>1:s.resize((s.width*8,s.height*8),0).save(sys.argv[1])
