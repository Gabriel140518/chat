"""Gera as fontes do aplicativo a partir das famílias Saira e Barlow (licença OFL, em licenses/).

O Safari não garante fontes variáveis dentro do canvas, onde o orçamento é desenhado. Por isso
cada peso vira um arquivo próprio, com algarismos de mesma largura, para os valores alinharem.

Só é preciso rodar de novo para trocar de fonte ou de peso:
    npm install --prefix .fontes @fontsource-variable/saira @fontsource/barlow
    pip install fonttools brotli
    python scripts/gerar-fontes.py .fontes/node_modules
"""
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ORIGEM = sys.argv[1] if len(sys.argv) > 1 else '.fontes/node_modules'
SAIDA = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '../src/assets/fonts')
PESOS = {400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold'}
# Latim com acentos, mais aspas, reticências, travessões, marcador, menos e símbolos de moeda.
CARACTERES = {*range(0x20, 0x7F), *range(0xA0, 0x100), 0x131, 0x152, 0x153, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2122, 0x2212, 0x20AC}


def algarismos_tabulares(fonte):
    """Troca os algarismos padrão pelos de mesma largura (recurso tnum)."""
    tabela, trocas = fonte['GSUB'].table, {}
    for recurso in tabela.FeatureList.FeatureRecord:
        if recurso.FeatureTag == 'tnum':
            for indice in recurso.Feature.LookupListIndex:
                for sub in tabela.LookupList.Lookup[indice].SubTable:
                    trocas.update(getattr(getattr(sub, 'ExtSubTable', sub), 'mapping', {}))
    for mapa in fonte['cmap'].tables:
        if mapa.isUnicode():
            mapa.cmap = {codigo: trocas.get(glifo, glifo) for codigo, glifo in mapa.cmap.items()}


def renomear(fonte, familia, peso):
    """A licença OFL pede outro nome para versões modificadas."""
    estilo, nomes = PESOS[peso], fonte['name']
    for registro in list(nomes.names):
        if registro.nameID in (1, 2, 3, 4, 6, 16, 17, 21, 22, 25):
            nomes.removeNames(nameID=registro.nameID)
    novos = {1: f'{familia} {estilo}', 2: 'Regular', 3: f'{familia}-{estilo}', 4: f'{familia} {estilo}', 6: f'{familia}-{estilo}'.replace(' ', ''), 16: familia, 17: estilo}
    for indice, nome in novos.items():
        nomes.setName(nome, indice, 3, 1, 0x409)
    fonte['OS/2'].usWeightClass = peso
    fonte['OS/2'].usWidthClass = 5


def gravar(fonte, nome, recursos=()):
    opcoes = subset.Options()
    opcoes.layout_features = ['kern', 'liga', 'ccmp', 'locl', 'mark', 'mkmk', *recursos]
    opcoes.flavor, opcoes.name_IDs, opcoes.notdef_outline, opcoes.hinting = 'woff2', ['*'], True, False
    recorte = subset.Subsetter(opcoes)
    recorte.populate(unicodes=CARACTERES)
    recorte.subset(fonte)
    fonte.flavor = 'woff2'
    destino = os.path.join(SAIDA, f'{nome}.woff2')
    fonte.save(destino)
    print(f'{nome}: {os.path.getsize(destino)} bytes')


os.makedirs(SAIDA, exist_ok=True)
for peso in (600, 700):
    fonte = TTFont(f'{ORIGEM}/@fontsource-variable/saira/files/saira-latin-standard-normal.woff2')
    fonte = instantiateVariableFont(fonte, {'wght': peso, 'wdth': 125})
    renomear(fonte, 'Mecatec Display', peso)
    gravar(fonte, f'mecatec-display-{peso}', ('tnum', 'pnum'))
for peso in (400, 500, 600, 700):
    fonte = TTFont(f'{ORIGEM}/@fontsource/barlow/files/barlow-latin-{peso}-normal.woff2')
    algarismos_tabulares(fonte)
    renomear(fonte, 'Mecatec Text', peso)
    gravar(fonte, f'mecatec-text-{peso}')
