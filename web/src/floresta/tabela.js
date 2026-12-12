// Áreas das Grandes Estepes (goblins, orcs ferais e trolls). Um mapa grande dividido em áreas: a gente entra pela estepe e
// vai saindo pelas laterais, área por área, mata adentro; quanto mais fundo, mais fortes os monstros, sempre em bandos de
// 2 ou 3. Cada área tem um chefe, e matar o chefe abre a trilha para a próxima. O jogo (src/andares/regras.js), o
// servidor e o gerador dos mapas (ferramentas/pipeline/mapa_floresta_areas.py) leem esta tabela; o que fica entre as
// chaves é JSON puro.
export default {
 "_": "Áreas das Grandes Estepes: niveis = faixa dos monstros comuns; chefe.nivel = nível do chefe; monstros = do mais fraco ao mais forte.",
 "areas": [
  {"n": 1, "mapa": "floresta1", "nome": "Estepe dos Goblins", "tema": "estepe", "niveis": [10, 16],
   "monstros": ["Goblin", "GoblinFacas", "GoblinArqueiro"], "lugares": ["Acampamento da Estepe", "Capinzal do Norte"],
   "chefe": {"tipo": "GoblinBruto", "nome": "Chefe Goblin", "nivel": 18}},
  {"n": 2, "mapa": "floresta2", "nome": "Orla da Selva", "tema": "orla", "niveis": [17, 23],
   "monstros": ["Goblin", "GoblinFacas", "GoblinArqueiro", "GoblinBruto", "GoblinXama"], "lugares": ["Clareira das Samambaias", "Beira da Selva"],
   "chefe": {"tipo": "GoblinXama", "nome": "Grande Xamã Goblin", "nivel": 25}},
  {"n": 3, "mapa": "floresta3", "nome": "Acampamento Orc", "tema": "acampamento", "niveis": [24, 30],
   "monstros": ["GoblinArqueiro", "GoblinBruto", "GoblinXama", "Orc"], "lugares": ["Arena do Acampamento", "Paliçada dos Orcs"],
   "chefe": {"tipo": "Orc", "nome": "Chefe Orc", "nivel": 32}},
  {"n": 4, "mapa": "floresta4", "nome": "Selva Funda", "tema": "mata", "niveis": [31, 37],
   "monstros": ["Orc", "FeralLeopardo", "FeralGorila", "OrcMarreta"], "lugares": ["Trilha dos Ferais", "Mata Fechada"],
   "chefe": {"tipo": "Chitara", "nome": "Chitara, a Leoparda", "nivel": 39}},
  {"n": 5, "mapa": "floresta5", "nome": "Charco dos Trolls", "tema": "charco", "niveis": [38, 44],
   "monstros": ["FeralLeopardo", "FeralGorila", "OrcMarreta", "Troll"], "lugares": ["Margem do Charco", "Pedras do Lodo"],
   "chefe": {"tipo": "Troll", "nome": "Troll do Charco", "nivel": 46}},
  {"n": 6, "mapa": "floresta6", "nome": "Coração da Selva", "tema": "coracao", "niveis": [45, 50],
   "monstros": ["FeralLeopardo", "FeralGorila", "OrcMarreta", "Troll"], "lugares": ["Círculo dos Totens", "Raízes Antigas"],
   "chefe": {"tipo": "Troll", "nome": "Rei Troll", "nivel": 50, "final": true}}
 ]
}
