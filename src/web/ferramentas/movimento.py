#!/usr/bin/env python3
"""Mede e mostra o que se mexe numa sequência de capturas. Uso: python3 movimento.py <saida.jpg> <x0,y0,x1,y1 ou -> <img0> <img1> ...
Imprime % de pixels que mudam entre quadros (média) e no total; a saída tem o quadro 0, o último e o mapa de calor (amarelo = mexe muito)."""
import sys
import numpy as np
from PIL import Image
out,caixa,*fs=sys.argv[1:]
A=[Image.open(f).convert('RGB') for f in fs]
if caixa!='-':A=[a.crop(tuple(map(int,caixa.split(',')))) for a in A]
a=np.stack([np.asarray(i).astype(int) for i in A]);d=np.abs(np.diff(a,axis=0)).max(-1)>14
print('%s: muda %.1f%% da tela entre quadros; %.1f%% se mexeu em algum momento'%(out.split('/')[-1],100*d.mean(),100*d.any(0).mean()))
h=d.mean(0);cinza=np.asarray(A[0].convert('L')).astype(float)*.45;c=np.stack([np.clip(cinza+h*230,0,255),np.clip(cinza+h*190,0,255),cinza*.8],-1).astype(np.uint8)
w,hh=A[0].size;s=Image.new('RGB',(w*3+16,hh),(0,0,0))
for i,m in enumerate((A[0],A[-1],Image.fromarray(c))):s.paste(m,(i*(w+8),0))
s.save(out,quality=82)
