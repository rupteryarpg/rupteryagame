"""Filhote de tricerátops da tratadora e o gato da praça: o esqueleto de quatro patas dos pets (arte/pets/bichos.py) com ficha própria."""
from corpo import *
import bichos as B
from PIL import Image
from fichas import FICHAS
B_=B
TRI=dict(h=8.8,c=5.2,corpo=(8.6,8.4,7.6),pelo='JhHi',barriga='h',perna='hHi',perna2='iiI',pe='H',pe2='L',grossa=1.3,cab=(-.6,-9.4),pesc=(4,6.4),pw=(7,6),passo=8.4,alto=2.8,bob=.9,dobra=.6,
 rabo=dict(w=[5,3.8,2.6,1.2],el=3,ang=(196,190,178,166),ang2=(204,198,186,172),ang3=(190,184,176,166),mexe=.7),rabocor='hHii',mancha=[(.1,-.75,'ii'),(.4,-.8,'ii'),(.7,-.75,'ii'),(.25,-.3,'i'),(.55,-.3,'i')],
 cabeca=["..AoA...........","AoooooA..W......",".oRooooA.lW.....","AoooRooJJJl.....","oooooohJJJJJ..W.","AoRoooHJkWJJJWl.",".ooooRHhkkhhJJyy","..Aooohhhhhhhyyo",".....rHhhhhhhyYo".replace(' ','h'),"......iHHiiiiYo.","........iiHH.o.."],
 pisca={(8,5):'J',(9,5):'J',(8,6):'i',(9,6):'i'})
def ajusta(im):
    """leva o quadro dos pets (BX, CH de lá) para a tela dos moradores"""
    S=Image.new('RGBA',(W,H)); S.paste(im,(BX-B_.BX,CH-B_.CH)); return S
B12=[0,0,1,1,2,2,2,2,1,1,0,0]      # os bichos seguem o fôlego dos pets: 12 quadros, 1,7 s
def respira(im,P,corte,cabeca):
    """parado, o corpo todo baixa e sobe: tudo acima de `corte` (px do chão) desce com o fôlego, e a parte da frente (x >= cabeca) chega um quadro depois"""
    S=im.copy()
    for x0,x1,d,y1 in ((0,BX-12,B12[P.i%12],CH),(BX-12,cabeca,B12[P.i%12],CH-corte),(cabeca,W,B12[(P.i-1)%12],CH-corte)):      # o rabo, atrás das pernas, desce inteiro
        if d>0:c=im.crop((x0,0,x1,y1-d));S.paste((0,0,0,0),(x0,0,x1,y1));S.paste(c,(x0,d))
    return S
def tri(P): return ajusta(B.trote(TRI,P.i)) if P.modo=='anda' else respira(ajusta(B.parado(TRI,P.i%12,pisca=P.pisca)),P,5,BX+4)
def gato(P):
    # o rabo encosta no chão e fica: só o corpo, da coluna BX-7 para a frente, baixa com o fôlego
    im=ajusta(B.senta(FICHAS['gato'],P.i%12,pisca=P.pisca)); d=min(B12[P.i%12],1)
    if not d: return im
    S=im.copy(); x0,y1=BX-7,CH-5; c=im.crop((x0,0,W,y1-d)); S.paste((0,0,0,0),(x0,0,W,y1)); S.paste(c,(x0,d)); return S
