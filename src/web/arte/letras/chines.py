"""Chinês em pixel: só os caracteres que idiomas/zh.json usa, tirados da GNU Unifont 15.1 (grade de 16 px) e descidos 2 px, para o meio
da letra ficar na altura da Jersey 10 e nada ser cortado em linha apertada. A Unifont tem licença dupla; aqui vale a SIL OFL 1.1.
Uso: python3 arte/letras/chines.py [unifont.otf] → unifont-chines.woff2 e idiomas/chines.txt (os caracteres; test-idiomas.cjs avisa quando falta um)."""
import json,os,sys
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');ORIG=sys.argv[1] if len(sys.argv)>1 else '/usr/share/fonts/opentype/unifont/unifont.otf'
DESCE=2
t=''.join(v for v in json.load(open(WEB+'/idiomas/zh.json',encoding='utf8')).values() if v)
C=sorted({x for x in t if ord(x)>=0x2E80}|set('，。：；！？、（）「」《》【】～中文简体'))
F=TTFont(ORIG);cm=F.getBestCmap();gs=F.getGlyphSet();U=F['head'].unitsPerEm//16
falta=[c for c in C if ord(c) not in cm]
if falta:sys.exit('A Unifont não tem: '+''.join(falta))
G={'.notdef':TTGlyphPen(None).glyph()};M={'.notdef':(16*U,0)}
for c in C:
    g=cm[ord(c)];r=DecomposingRecordingPen(gs);gs[g].draw(r);p=TTGlyphPen(None);xs=[0]
    for op,a in r.value:
        assert op in('moveTo','lineTo','closePath','endPath'),op
        q=[(round(x),round(y)-DESCE*U) for x,y in a];xs+=[x for x,_ in q];getattr(p,op)(*q)
    G['uni%04X'%ord(c)]=p.glyph();M['uni%04X'%ord(c)]=(F['hmtx'][g][0],min(xs[1:] or [0]))
fb=FontBuilder(16*U,isTTF=True);fb.setupGlyphOrder(list(G));fb.setupCharacterMap({ord(c):'uni%04X'%ord(c) for c in C});fb.setupGlyf(G);fb.setupHorizontalMetrics(M)
fb.setupHorizontalHeader(ascent=13*U,descent=-4*U);fb.setupOS2(sTypoAscender=13*U,sTypoDescender=-4*U,sTypoLineGap=0,usWinAscent=13*U,usWinDescent=4*U)
fb.setupNameTable({'copyright':F['name'].getDebugName(0)+' Subset and vertical shift for Rupterya.','familyName':'Rupterya Chines','styleName':'Regular','licenseDescription':'SIL Open Font License, Version 1.1 (from GNU Unifont dual license).','licenseInfoURL':'https://openfontlicense.org'});fb.setupPost(keepGlyphNames=False)
fb.font.flavor='woff2';fb.font.save(WEB+'/unifont-chines.woff2');open(WEB+'/idiomas/chines.txt','w',encoding='utf8').write(''.join(C)+'\n')
print(len(C),'caracteres',os.path.getsize(WEB+'/unifont-chines.woff2')//1024,'KB')
