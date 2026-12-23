# Peças pequenas das lojas (moeda, frascos, bigorna) e o apelido de cada moldura do kit de ferro nas janelas que usam as variáveis --rk-*.
# Uso: python3 arte/ui/kit.py  → grava rpg-kit.css.
import base64, io, os, random
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__)); WEB=os.path.join(AQUI,'..','..')
def cor(h,a=255): h=h.lstrip('#'); return (int(h[0:2],16),int(h[2:4],16),int(h[4:6],16),a)
# madeira do jogo
CONT=cor('2a1513'); ESC=cor('41211d'); SOM=cor('5c3434'); MED2=cor('6d423a'); MED=cor('884f3b'); CLA=cor('97593e'); LUZ=cor('a97647'); BRI=cor('b2854c')
FER1=cor('c9cdd6'); FER2=cor('8a8e9c'); FER3=cor('4a4d5c')
OUR=[cor('fff2a8'),cor('f6cf5a'),cor('d99a2b'),cor('9a6220'),cor('5a3513')]
def novo(w,h,c=(0,0,0,0)): return Image.new('RGBA',(w,h),c)
def moeda():
    m=["..oooo...",".oAAABo..","oABBBBCo.","oABAACCo.","oABABCCo.","oABBCCDo.","oBCCCDDo.",".oCDDDo..","..oooo..."]
    k={'o':OUR[4],'A':OUR[0],'B':OUR[1],'C':OUR[2],'D':OUR[3]}; im=novo(9,9); p=im.load()
    for y,l in enumerate(m):
        for x,ch in enumerate(l):
            if ch in k: p[x,y]=k[ch]
    return im
def de_mapa(linhas,pal):
    im=novo(len(linhas[0]),len(linhas)); p=im.load()
    for y,l in enumerate(linhas):
        for x,ch in enumerate(l):
            if ch in pal: p[x,y]=pal[ch]
    return im
def frasco(liq):
    """Frasco de poção 16x16. liq=(escuro,médio,claro,brilho)."""
    m=["................",
       "......oooo......",
       "......oRRo......",
       ".....oooooo.....",
       "......oggo......",
       "......oggo......",
       ".....ogggwo.....",
       "....ogggggwo....",
       "...obbbbbbbbo...",
       "..obcccccccwbo..",
       "..obccccccccbo..",
       "..obcdcccccabo..",
       "..obccccccaabo..",
       "...obbbbaaabo...",
       "....oooooooo....",
       "................"]
    pal={'o':cor('1a1214'),'R':cor('b98052'),'g':cor('b7d6dc',235),'w':cor('ffffff'),'b':liq[1],'c':liq[2],'d':liq[3],'a':liq[0]}
    return de_mapa(m,pal)
def bigorna():
    m=["................",
       "................",
       "................",
       "..oooooooooooo..",
       ".oLLLLLLLLLLMMo.",
       ".oLMMMMMMMMMMDo.",
       "..ooMMMMMMMDoo..",
       "....oMMMMMDo....",
       ".....oMMMDo.....",
       ".....oMMMDo.....",
       "....oLMMMMDo....",
       "...oLMMMMMMDo...",
       "...oMMMMMMDDo...",
       "...oooooooooo...",
       "................",
       "................"]
    return de_mapa(m,{'o':cor('15161c'),'L':FER1,'M':FER2,'D':FER3})
def uri(im):
    b=io.BytesIO(); im.save(b,'PNG'); return 'url(data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()+')'
def main():
    pecas={'moeda':moeda(),'pocao-vida':frasco((cor('7a1420'),cor('b3202a'),cor('e2463c'),cor('ff9a84'))),'pocao-mana':frasco((cor('1d2f8a'),cor('2a52c4'),cor('4a8cf0'),cor('a6dcff'))),'bigorna':bigorna()}
    f=lambda n:'url(arte/entrada/ferro-%s.webp)'%n
    ferro={'moldura':'janela','moldura-fina':'fina','fundo':'couro','faixa':'faixa','nicho':'rebaixo','linha':'linha','selo':'etiqueta','casa':'casa-ouro','bt-off':'plaqueta-apagado'}
    for a,b in (('madeira','ferro'),('ouro','ouro'),('verde','verde'),('rubro','rubro')): ferro['bt-'+a]='plaqueta-'+b; ferro['bt-'+a+'-luz']='plaqueta-'+b; ferro['bt-'+a+'-ap']='plaqueta-'+('ativa' if a=='madeira' else b)
    css='/* Gerado por arte/ui/kit.py. As molduras e botões são do kit de ferro (arte/ui/ferro.py). */\n:root{\n'+''.join(' --rk-%s:%s;\n'%(k,uri(v)) for k,v in pecas.items())+''.join(' --rk-%s:%s;\n'%(k,f(v)) for k,v in ferro.items())+'}\n'
    open(os.path.join(WEB,'rpg-kit.css'),'w').write(css);print(len(css),'bytes de CSS;',len(pecas),'peças')
main()
