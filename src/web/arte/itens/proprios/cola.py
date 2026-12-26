"""Cola as peças novas na folha embutida em armory.js e armory.css (as duas cópias têm de ser iguais)."""
import base64,io,json,os,re
from PIL import Image
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..')
def cola(im):
    a,b=os.path.join(WEB,'armory.js'),os.path.join(WEB,'armory.css');js=open(a).read();css=open(b).read()
    velho=re.search(r"base\.src='data:image/webp;base64,([^']+)'",js).group(1);assert velho in css,'armory.css não tem a mesma folha de armory.js'
    f=Image.open(io.BytesIO(base64.b64decode(velho))).convert('RGBA');k=js.index('const sheet={');fim=js.index('},anims=',k)+1;pos=json.loads(js[k+12:fim])
    donos={}
    for i,c in pos.items():donos.setdefault(tuple(c),[]).append(i)
    ult=max(y*12+x for x,y in pos.values());novas=0
    for i,p in im.items():
        assert p.size==(32,32),i
        if i in pos:
            outros=[q for q in donos[tuple(pos[i])] if q!=i and not q.startswith('set-')];assert not outros,(i,'divide a casa com',outros);x,y=pos[i]
        else:
            assert i.startswith('eco-'),i+' não está na folha';ult+=1;novas+=1;x,y=ult%12,ult//12;pos[i]=[x,y]
        if (y+1)*32>f.height:g=Image.new('RGBA',(f.width,(y+1)*32));g.alpha_composite(f);f=g
        f.paste(p,(x*32,y*32))
    o=io.BytesIO();f.save(o,'WEBP',lossless=True,quality=100,method=6);novo=base64.b64encode(o.getvalue()).decode()
    js=js[:k+12]+json.dumps(pos,ensure_ascii=False,separators=(',',':'))+js[fim:];open(a,'w').write(js.replace(velho,novo));open(b,'w').write(css.replace(velho,novo))
    print('folha',f.size,len(im),'peças,',novas,'em casa nova;',len(velho)//1024,'→',len(novo)//1024,'KB em base64')
