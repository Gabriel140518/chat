"""Gera as fontes do aplicativo a partir das três famílias oficiais da marca (licença OFL, em licenses/).

Sora escreve títulos e números grandes, Inter escreve textos e JetBrains Mono escreve valores,
códigos e placas. O Safari não garante fontes variáveis dentro do canvas, onde o orçamento é
desenhado: por isso cada peso vira um arquivo próprio, só com os caracteres usados no Brasil.

Só é preciso rodar de novo para trocar de fonte ou de peso:
    npm install --prefix .fontes @fontsource/sora @fontsource/inter @fontsource/jetbrains-mono
    pip install fonttools brotli
    python scripts/gerar-fontes.py .fontes/node_modules
"""
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

ORIGEM = sys.argv[1] if len(sys.argv) > 1 else '.fontes/node_modules'
SAIDA = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '../src/assets/fonts')
ESTILOS = {300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold'}
# Latim com acentos, mais aspas, reticências, travessões, marcador, menos e símbolos de moeda.
CARACTERES = {*range(0x20, 0x7F), *range(0xA0, 0x100), 0x131, 0x152, 0x153, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2122, 0x2212, 0x20AC}
BASICOS = ['kern', 'ccmp', 'locl', 'mark', 'mkmk']
FAMILIAS = [
    # nome no aplicativo, pasta de origem, pesos, recursos extras
    ('Mecatec Display', 'sora', (300, 600), ['liga', 'tnum']),
    ('Mecatec Text', 'inter', (400, 500, 600, 700), ['liga', 'calt', 'tnum']),
    # Sem ligaduras: em código de peça, cada caractere precisa aparecer como foi digitado.
    ('Mecatec Mono', 'jetbrains-mono', (500, 700), []),
]


def renomear(fonte, familia, peso):
    """A licença OFL pede outro nome para versões modificadas."""
    estilo, nomes = ESTILOS[peso], fonte['name']
    for registro in list(nomes.names):
        if registro.nameID in (1, 2, 3, 4, 6, 16, 17, 21, 22, 25):
            nomes.removeNames(nameID=registro.nameID)
    novos = {1: f'{familia} {estilo}', 2: 'Regular', 3: f'{familia}-{estilo}', 4: f'{familia} {estilo}', 6: f'{familia}-{estilo}'.replace(' ', ''), 16: familia, 17: estilo}
    for indice, nome in novos.items():
        nomes.setName(nome, indice, 3, 1, 0x409)
    fonte['OS/2'].usWeightClass = peso


def gravar(fonte, nome, recursos):
    opcoes = subset.Options()
    opcoes.layout_features = [*BASICOS, *recursos]
    opcoes.flavor, opcoes.name_IDs, opcoes.notdef_outline, opcoes.hinting = 'woff2', ['*'], True, False
    recorte = subset.Subsetter(opcoes)
    recorte.populate(unicodes=CARACTERES)
    recorte.subset(fonte)
    fonte.flavor = 'woff2'
    destino = os.path.join(SAIDA, f'{nome}.woff2')
    fonte.save(destino)
    faltam = CARACTERES - set(fonte.getBestCmap())
    print(f'{nome}: {os.path.getsize(destino)} bytes', f'(sem {[hex(c) for c in sorted(faltam)]})' if faltam else '')


os.makedirs(SAIDA, exist_ok=True)
for familia, origem, pesos, recursos in FAMILIAS:
    for peso in pesos:
        fonte = TTFont(f'{ORIGEM}/@fontsource/{origem}/files/{origem}-latin-{peso}-normal.woff2')
        renomear(fonte, familia, peso)
        gravar(fonte, f'{familia.lower().replace(" ", "-")}-{peso}', recursos)
