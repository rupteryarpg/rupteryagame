# Onde ficam as coisas da cena do login. TMP guarda o que é só passagem (dragão esculpido, folhas ampliadas) e nunca entra no jogo.
import os,tempfile
AQUI=os.path.dirname(os.path.abspath(__file__));ARTE=os.path.dirname(AQUI);LATERAL=os.path.join(ARTE,'lateral')
PINTURA=os.path.join(ARTE,'fontes','entrada-pintura-deitada.webp');SAIDA=os.path.join(ARTE,'entrada')
TMP=os.path.join(tempfile.gettempdir(),'rupterya-login');os.makedirs(TMP,exist_ok=True)
