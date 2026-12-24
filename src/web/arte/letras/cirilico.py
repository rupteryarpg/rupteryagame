"""Cirílico no desenho da Jersey 10, a letra do jogo: maiúscula de 10 px, minúscula de 8 px, haste de 2 px, na mesma grade (75 unidades por pixel).
As letras iguais às latinas (А, В, Е, о, р…) saem da própria Jersey 10; as outras estão desenhadas abaixo, de cima para baixo.
Uso: python3 arte/letras/cirilico.py → jersey-cirilico.woff2 (SIL OFL 1.1, como a Jersey 10). Precisa de fonttools e brotli."""
import os,re
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');U=75
J=TTFont(WEB+'/jersey-10.ttf');CM=J.getBestCmap();GS=J.getGlyphSet()
def latina(ch):
    """Letra da Jersey 10 em pixels: {(x, y)} e a largura."""
    g=CM[ord(ch)];p=DecomposingRecordingPen(GS);GS[g].draw(p);cs=[];c=[]
    for op,a in p.value:
        if op=='moveTo':c=[a[0]]
        elif op=='lineTo':c.append(a[0])
        else:cs.append(c)
    def dentro(x,y):
        w=0
        for c in cs:
            for (x0,y0),(x1,y1) in zip(c,c[1:]+c[:1]):
                if x0==x1 and x0>x and min(y0,y1)<=y<max(y0,y1):w+=1 if y1>y0 else -1
        return w!=0
    n=round(J['hmtx'][g][0]/U);return {(x,y) for x in range(n) for y in range(-4,14) if dentro(x*U+37,y*U+37)},n
IGUAL=dict(zip('АВЕКМНОРСТХЁаеорсухё','ABEKMHOPCTXËaeopcyxë'))
espelha=lambda ch:(lambda s,n:({(n-2-x,y) for x,y in s},n))(*latina(ch))
# topo: linha do pixel mais alto (9 maiúscula, 7 minúscula). Linhas abaixo de 0 descem da base.
D={}
def d(ch,topo,txt):
    l=[re.sub(r'\s','',q) for q in txt.strip().split('\n')];s=set()
    y=topo
    for q in l:
        m=re.match(r'(\d+)x(.*)',q);k,q=(int(m[1]),m[2]) if m else (1,q)
        for _ in range(k):s|={(x,y) for x,c in enumerate(q) if c=='#'};y-=1
    D[ch]=(s,max(x for x,_ in s)+2)
d('Б',9,"2x######.\n2x##.....\n######.\n#######\n2x##...##\n#######\n######.")
d('Г',9,"2x######\n8x##....")
d('Д',9,"2x..#####.\n4x..##.##.\n2x.##..##.\n2x########\n##....##")
d('Ж',9,"2x##..##..##\n.##.##.##.\n.########.\n2x..######..\n.########.\n.##.##.##.\n2x##..##..##")
d('З',9,".#####.\n#######\n##...##\n.....##\n2x..####.\n.....##\n##...##\n#######\n.#####.")
D['И']=espelha('N');D['Й']=(D['И'][0]|{(1,12),(6,12),(2,11),(3,11),(4,11),(5,11)},D['И'][1])
d('Л',9,"2x..#####\n5x..##.##\n.###.##\n###..##\n##...##")
d('П',9,"2x#######\n8x##...##")
d('У',9,"4x##...##\n#######\n.######\n.....##\n##...##\n#######\n.#####.")
d('Ф',9,"....##....\n.########.\n##########\n4x##..##..##\n##########\n.########.\n....##....")
d('Ц',9,"8x##..##.\n2x#######\n.....##")
d('Ч',9,"4x##...##\n#######\n.######\n4x.....##")
d('Ш',9,"8x##..##..##\n2x##########")
d('Щ',9,"8x##..##..##.\n2x###########\n.........##")
d('Ъ',9,"2x####....\n2x..##....\n..#####.\n..######\n2x..##..##\n..######\n..#####.")
d('Ы',9,"4x##......##\n#####...##\n######..##\n2x##..##..##\n######..##\n#####...##")
d('Ь',9,"4x##.....\n######.\n#######\n2x##...##\n#######\n######.")
d('Э',9,".#####.\n#######\n##...##\n.....##\n2x..#####\n.....##\n##...##\n#######\n.#####.")
d('Ю',9,"##...#####.\n##..#######\n2x##..##...##\n2x######...##\n2x##..##...##\n##..#######\n##...#####.")
D['Я']=espelha('R')
d('б',9,".######\n#######\n##.....\n######.\n#######\n3x##...##\n#######\n.#####.")
d('в',7,"######.\n#######\n##...##\n######.\n#######\n##...##\n#######\n######.")
d('г',7,"2x######\n6x##....")
d('д',7,"2x..#####.\n2x..##.##.\n2x.##..##.\n2x########\n##....##")
d('ж',7,"##..##..##\n.##.##.##.\n.########.\n2x..######..\n.########.\n.##.##.##.\n##..##..##")
d('з',7,".#####.\n#######\n.....##\n2x..####.\n.....##\n#######\n.#####.")
d('и',7,"2x##...##\n##..###\n##.####\n####.##\n###..##\n2x##...##")
D['й']=(D['и'][0]|{(1,10),(5,10),(2,9),(3,9),(4,9)},D['и'][1])
_k,_n=latina('k');D['к']=({(x,y) for x,y in _k if y<8},_n)
d('л',7,"2x..#####\n3x..##.##\n.###.##\n###..##\n##...##")
d('м',7,"##.....##\n###...###\n####.####\n#########\n##.###.##\n##..#..##\n2x##.....##")
d('н',7,"3x##...##\n2x#######\n3x##...##")
d('п',7,"2x#######\n6x##...##")
d('т',7,"2x######\n6x..##..")
d('ф',9,"2x....##....\n.########.\n##########\n4x##..##..##\n##########\n.########.\n2x....##....")
d('ц',7,"6x##..##.\n2x#######\n.....##")
d('ч',7,"3x##...##\n#######\n.######\n3x.....##")
d('ш',7,"6x##..##..##\n2x##########")
d('щ',7,"6x##..##..##.\n2x###########\n.........##")
d('ъ',7,"2x####....\n..##....\n..#####.\n..######\n..##..##\n..######\n..#####.")
d('ы',7,"3x##......##\n#####...##\n######..##\n##..##..##\n######..##\n#####...##")
d('ь',7,"3x##.....\n######.\n#######\n##...##\n#######\n######.")
d('э',7,".#####.\n#######\n##...##\n2x..#####\n##...##\n#######\n.#####.")
d('ю',7,"##...#####.\n##..#######\n##..##...##\n2x######...##\n##..##...##\n##..#######\n##...#####.")
d('я',7,".######\n#######\n##...##\n#######\n.######\n.###.##\n###..##\n##...##")
for c,l in IGUAL.items():D[c]=latina(l)
def contorno(pen,s):
    """Cada fileira de pixels vira um retângulo; fileiras iguais que se seguem viram um só."""
    faixas={}
    for y in sorted({y for _,y in s}):
        xs=sorted(x for x,q in s if q==y);a=xs[0];b=a
        for x in xs[1:]+[None]:
            if x==b+1:b=x;continue
            ant=faixas.pop((a,b,y),None);faixas[(a,b,y+1)]=ant if ant is not None else y
            a=b=x
    for (a,b,t),y in faixas.items():
        pen.moveTo((a*U,y*U));pen.lineTo((a*U,t*U));pen.lineTo(((b+1)*U,t*U));pen.lineTo(((b+1)*U,y*U));pen.closePath()
if __name__=='__main__':
    fb=FontBuilder(J['head'].unitsPerEm,isTTF=True);nomes={c:'uni%04X'%ord(c) for c in D};fb.setupGlyphOrder(['.notdef']+list(nomes.values()));fb.setupCharacterMap({ord(c):n for c,n in nomes.items()})
    G={'.notdef':TTGlyphPen(None).glyph()};M={'.notdef':(8*U,0)}
    for c,(s,n) in D.items():
        pen=TTGlyphPen(None);contorno(pen,s);G[nomes[c]]=pen.glyph();M[nomes[c]]=(n*U,min(x for x,_ in s)*U)
    fb.setupGlyf(G);fb.setupHorizontalMetrics(M);h=J['hhea'];o=J['OS/2'];fb.setupHorizontalHeader(ascent=h.ascent,descent=h.descent)
    fb.setupOS2(sTypoAscender=o.sTypoAscender,sTypoDescender=o.sTypoDescender,sTypoLineGap=o.sTypoLineGap,usWinAscent=o.usWinAscent,usWinDescent=o.usWinDescent,sxHeight=600,sCapHeight=750)
    fb.setupNameTable({'copyright':'Copyright 2026 Rupterya. Based on Jersey 10, Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-jersey)','familyName':'Rupterya Cirilico','styleName':'Regular','licenseDescription':'This Font Software is licensed under the SIL Open Font License, Version 1.1.','licenseInfoURL':'https://openfontlicense.org'});fb.setupPost()
    f=fb.font;f.flavor='woff2';f.save(WEB+'/jersey-cirilico.woff2');print(len(D),'letras',os.path.getsize(WEB+'/jersey-cirilico.woff2'),'bytes')
