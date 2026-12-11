// Gerado de ferramentas/pipeline/andares.json (branch web-idle-online) por andares_para_lobby.py: edite lá.
export default {
 "_": "Os andares do Cemitério: cada um tem um chefe; matar o chefe abre o portão do próximo. Os níveis dos monstros ficam entre 'niveis'; o chefe tem o próprio nível. O jogo do lobby (src/andares/tabela.js, gerado daqui) e o gerador de mapas (mapa_andar.py) leem esta tabela.",
 "andares": [
  {
   "n": 1,
   "mapa": "cemiterio",
   "nome": "Cemitério dos Esqueletos",
   "niveis": [
    1,
    10
   ],
   "monstros": [
    "Esqueleto"
   ],
   "chefe": {
    "tipo": "Esqueleto",
    "nome": "Rei Esqueleto",
    "nivel": 12,
    "x": 0.0,
    "z": 6.0
   }
  },
  {
   "n": 2,
   "mapa": "catacumba",
   "nome": "Catacumbas",
   "niveis": [
    10,
    17
   ],
   "monstros": [
    "Zumbi",
    "Carnical"
   ],
   "chefe": {
    "tipo": "Carnical",
    "nome": "Carniçal Ancião",
    "nivel": 19,
    "x": 2.0,
    "z": -25.5
   }
  },
  {
   "n": 3,
   "mapa": "andar3",
   "nome": "Salões do Ritual",
   "niveis": [
    18,
    24
   ],
   "monstros": [
    "Zumbi",
    "Carnical",
    "Necromante"
   ],
   "chefe": {
    "tipo": "Necromante",
    "nome": "Necromante Mestre",
    "nivel": 26
   },
   "seed": 303,
   "tema": "ritual"
  },
  {
   "n": 4,
   "mapa": "andar4",
   "nome": "Cripta Carmesim",
   "niveis": [
    25,
    31
   ],
   "monstros": [
    "Vampiro",
    "Necromante"
   ],
   "chefe": {
    "tipo": "Vampiro",
    "nome": "Conde Vampiro",
    "nivel": 33
   },
   "seed": 404,
   "tema": "carmesim"
  },
  {
   "n": 5,
   "mapa": "andar5",
   "nome": "Ossuário Profundo",
   "niveis": [
    32,
    37
   ],
   "monstros": [
    "Esqueleto",
    "Carnical",
    "Vampiro"
   ],
   "chefe": {
    "tipo": "Esqueleto",
    "nome": "Lorde dos Ossos",
    "nivel": 39
   },
   "seed": 505,
   "tema": "ossos"
  },
  {
   "n": 6,
   "mapa": "andar6",
   "nome": "Poço da Peste",
   "niveis": [
    38,
    42
   ],
   "monstros": [
    "Zumbi",
    "Necromante",
    "Vampiro"
   ],
   "chefe": {
    "tipo": "Zumbi",
    "nome": "Abominação",
    "nivel": 44
   },
   "seed": 606,
   "tema": "peste"
  },
  {
   "n": 7,
   "mapa": "andar7",
   "nome": "Corte dos Vampiros",
   "niveis": [
    43,
    47
   ],
   "monstros": [
    "Vampiro",
    "Necromante",
    "Carnical"
   ],
   "chefe": {
    "tipo": "Vampiro",
    "nome": "Vampira Anciã",
    "nivel": 49
   },
   "seed": 707,
   "tema": "carmesim"
  },
  {
   "n": 8,
   "mapa": "andar8",
   "nome": "Trono do Lich",
   "niveis": [
    48,
    50
   ],
   "monstros": [
    "Vampiro",
    "Necromante",
    "Zumbi",
    "Carnical",
    "Esqueleto"
   ],
   "chefe": {
    "tipo": "Necromante",
    "nome": "Lich",
    "nivel": 50,
    "final": true
   },
   "seed": 808,
   "tema": "ritual"
  }
 ]
};
