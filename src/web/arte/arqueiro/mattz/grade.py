# grade.py FOLHA W QUADRO [x0 y0 x1 y1] [zoom] OUT : quadro ampliado com grade de pixels e coordenadas
import sys;from PIL import Image,ImageDraw,ImageFile;ImageFile.LOAD_TRUNCATED_IMAGES=True
def grade(im,box,z,out):
    x0,y0,x1,y1=box;c=im.crop(box);W,H=c.size;L=22
    o=Image.new('RGB',(W*z+L,H*z+L),(40,40,40));bg=Image.new('RGBA',c.size,(95,110,95,255));bg.alpha_composite(c)
    o.paste(bg.resize((W*z,H*z),Image.NEAREST),(L,L));d=ImageDraw.Draw(o)
    for i in range(W+1):d.line([(L+i*z,L),(L+i*z,L+H*z)],fill=(255,255,255) if (x0+i)%5==0 else (70,80,70),width=1)
    for j in range(H+1):d.line([(L,L+j*z),(L+W*z,L+j*z)],fill=(255,255,255) if (y0+j)%5==0 else (70,80,70),width=1)
    for i in range(W):
        if (x0+i)%5==0:d.text((L+i*z+1,2),str(x0+i),fill=(255,255,0))
    for j in range(H):
        if (y0+j)%5==0:d.text((1,L+j*z+1),str(y0+j),fill=(255,255,0))
    o.save(out)
if __name__=='__main__':
    a=sys.argv;im=Image.open(a[1]).convert('RGBA');W=int(a[2]);q=int(a[3])
    f=im.crop((q*W,0,q*W+W,im.height))
    box=tuple(map(int,a[4:8])) if len(a)>8 else f.getbbox();z=int(a[8]) if len(a)>9 else 10
    grade(f,box,z,a[-1])
