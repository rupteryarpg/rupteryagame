import sys;import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from base import *
def cabeca(fechado=False):
    t=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'cabeca.txt')).read().strip('\n').split('\n')
    if fechado:
        r=list(t[11]);r[11]='f';r[17]='f';t[11]=''.join(r)
        r=list(t[12]);r[11]=r[12]='k';r[16]=r[17]='k';t[12]=''.join(r)
    H=de_ascii('\n'.join(t))
    olho=np.zeros(H.shape[:2],bool);olho[12]=True
    H[olho&eq(H,'5d2c28')]=hx('0069aa')
    sombra=eq(H,'272727');cl=eq(H,'3d3d3d')
    # cabelo: claro dourado, fios claros, sombra junto ao rosto e contorno de baixo
    pele=anyc(H,['f6ca9f','e69c69','bf6f4a'])
    perto=np.zeros_like(pele)
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):perto|=np.roll(np.roll(pele,dy,0),dx,1)
    H[sombra]=hx('ffc825');H[cl]=hx('ffeb57')
    H[sombra&perto]=hx('edab50')
    ol=eq(H,OUTL);sob=np.roll(ol,-1,0);sob[-1]=False
    H[sombra&sob]=hx('edab50')
    return H
if __name__=='__main__':Image.fromarray(cabeca()).save('/tmp/head3.png')
