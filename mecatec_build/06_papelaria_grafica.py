"""Pecas graficas impressas (arte-final CMYK em curvas)."""
from arte import *
C = COR; PAP = '06_PAPELARIA'; F6 = 'Sora-600'; F4 = 'Sora-400'; I = 'Inter-400'; I5 = 'Inter-500'; J = 'JetBrainsMono-400'; J5 = 'JetBrainsMono-500'
def cartao():
    a = Arte('Cartao de visita, frente', 90, 50, 3, C['preto']); facetas(a, '#0D0E11', '#111317', C['dourado_escuro'], larg=.40); a.logo('principal', 'prata', 45, 14.2, 46, 'm')
    b = Arte('Cartao de visita, verso', 90, 50, 3, C['preto']); b.logo('simbolo', 'prata', 8, 8, 13)
    b.txt('GUSTAVO CARDOSO', 8, 22.6, 2.55, C['branco'], F6, .16); b.txt('OFICINA AUTOMOTIVA PREMIUM', 8, 27.4, 1.35, C['dourado'], F4, .30)
    b.txt('WHATSAPP', 8, 36.0, 1.15, '#8E939A', F4, .28); b.txt(FONE, 8, 39.0, 2.6, C['prata_claro'], J5, .04)
    b.ret(58, 8, 58.12, 42, '#33363C')
    for i, t in enumerate(['LINHA LEVE', 'DIESEL LEVE', 'DIAGNÓSTICO', 'INJEÇÃO ELETRÔNICA', 'SISTEMAS ELÉTRICOS', 'MECÂNICA GERAL']): b.txt(t, 62, 8.4 + i * 5.9, 1.3, C['prata'], F4, .16)
    return a, b
def timbrado():
    a = Arte('Papel timbrado A4', 210, 297, 3, C['branco']); a.logo('horizontal_institucional', 'grafite', 20, 16, 74)
    a.ret(20, 34.5, 190, 34.62, '#C9CCD0'); a.poli(C['dourado_escuro'], (20, 34.2), (46, 34.35), (46, 34.77), (20, 34.92))
    y = 276; a.ret(20, y, 190, y + .12, '#C9CCD0'); a.txt('GUSTAVO CARDOSO', 20, y + 4, 1.5, C['grafite'], F6, .18); a.txt(campo(DADOS['nome_empresarial'], 'NOME EMPRESARIAL, CONFORME CCMEI') + '   CNPJ ' + campo(DADOS['cnpj'], 'A PREENCHER'), 20, y + 8, 1.35, '#5B6068', I, .06)
    a.txt(campo(DADOS['endereco'], 'ENDEREÇO A PREENCHER'), 20, y + 11.4, 1.35, '#5B6068', I, .06); a.txt('WHATSAPP', 190, y + 4, 1.1, '#5B6068', F4, .24, 'd'); a.txt(FONE, 190, y + 7.2, 1.9, C['grafite'], J5, .04, 'd')
    for i, x in enumerate((0, 1)): pass
    a.poli(C['grafite'], (210 + 3, 297 + 3), (210 - 22, 297 + 3), (210 - 20.5, 294), (213, 294)); a.poli(C['dourado_escuro'], (210 - 24.5, 300), (210 - 23.2, 300), (210 - 21.7, 294), (210 - 23, 294))
    return (a,)
def envelope():
    a = Arte('Envelope oficio, frente', 229, 114, 3, C['branco']); a.logo('horizontal_institucional', 'grafite', 14, 13, 66)
    a.txt('REMETENTE', 14, 92, 1.3, '#7A7F87', F4, .24); a.txt(campo(DADOS['nome_empresarial'], 'NOME EMPRESARIAL, CONFORME CCMEI'), 14, 96, 1.6, C['grafite'], I5, .04); a.txt(campo(DADOS['endereco'], 'ENDEREÇO A PREENCHER'), 14, 100, 1.6, '#5B6068', I, .04)
    a.poli(C['preto'], (232, -3), (232, 117), (205, 117), (232 - 0, -3)) if False else None
    a.poli(C['grafite'], (232, 117), (190, 117), (193.5, 103), (232, 103)); a.poli(C['dourado_escuro'], (186.6, 117), (188.4, 117), (191.9, 103), (190.1, 103))
    b = Arte('Envelope oficio, verso', 229, 114, 3, C['preto']); b.el += padrao(229, 114, 26, '#101215'); b.logo('simbolo', 'prata', 114.5, 48, 34, 'm')
    return a, b
def agradecimento():
    a = Arte('Cartao de agradecimento, frente', 148, 105, 3, C['preto']); facetas(a, '#0D0E11', '#121418', C['dourado_escuro'], larg=.46)
    a.logo('simbolo', 'prata', 14, 14, 24); a.txt('Obrigado', 14, 52, 7.2, C['branco'], 'Sora-300', -.02); a.txt('pela confiança.', 14, 64.5, 7.2, C['branco'], 'Sora-300', -.02); a.txt('SEU VEÍCULO ESTÁ PRONTO', 14, 86, 1.7, C['dourado'], F4, .3)
    b = Arte('Cartao de agradecimento, verso', 148, 105, 3, C['branco']); b.logo('horizontal', 'grafite', 14, 13, 52)
    for i, t in enumerate(['Entregamos hoje mais do que um serviço concluído.', 'Entregamos um veículo inspecionado, com peças identificadas', 'e com tudo o que foi feito registrado na sua ordem de serviço.']): b.txt(t, 14, 31 + i * 5.2, 2.0, '#33363C', I, .0)
    for i, (t, x, w) in enumerate([('CLIENTE', 14, 74), ('VEÍCULO', 94, 40), ('SERVIÇO REALIZADO', 14, 120)]):
        y = 56 if i < 2 else 68; b.txt(t, x, y, 1.15, C['dourado_escuro'], F4, .24); b.ret(x, y + 7.6, x + w, y + 7.72, '#B4B8BE')
    b.txt('GUSTAVO CARDOSO', 14, 88, 1.8, C['grafite'], F6, .16); b.txt('WHATSAPP  ' + FONE, 14, 92.6, 1.7, '#5B6068', J, .02); return a, b
def revisao():
    a = Arte('Cartao de proxima revisao, frente', 85, 54, 3, C['preto']); facetas(a, '#0D0E11', '#121418', C['dourado_escuro'], larg=.42); a.logo('compacto', 'prata', 8, 9, 20); a.txt('PRÓXIMA', 8, 34, 3.4, C['branco'], F4, .08); a.txt('REVISÃO', 8, 40.4, 3.4, C['branco'], F6, .08)
    b = Arte('Cartao de proxima revisao, verso', 85, 54, 3, C['branco'])
    for t, x, y, w in [('VEÍCULO', 7, 7, 44), ('PLACA', 55, 7, 23), ('DATA PREVISTA', 7, 18, 33), ('KM PREVISTO', 44, 18, 34), ('ITENS RECOMENDADOS', 7, 29, 71)]: b.txt(t, x, y, 1.15, C['dourado_escuro'], F4, .2); b.ret(x, y + 7, x + w, y + 7.12, '#B4B8BE')
    b.txt('WHATSAPP', 7, 43.6, 1.05, '#5B6068', F4, .24); b.txt(FONE, 7, 46.4, 1.9, C['grafite'], J5, .03); b.logo('tipografico', 'grafite', 78, 45.4, 24, 'd'); return a, b
def adesivos():
    a = Arte('Adesivo institucional retangular', 100, 40, 2, C['preto']); a.logo('horizontal_institucional', 'prata', 50, 13.4, 84, 'm')
    b = Arte('Adesivo circular', 60, 60, 2); b.add(circ(30, 30, 32), C['preto']); b.add(circ(30, 30, 28) + inverter(circ(30, 30, 27.7)), C['dourado_escuro']); b.logo('compacto', 'prata', 30, 19.6, 30, 'm'); b.previa_sangria = True
    c = Arte('Etiqueta de para-brisa, proxima revisao', 60, 70, 2, C['branco']); c.ret(-2, -2, 62, 16, C['preto']); c.logo('horizontal', 'prata', 30, 5.0, 46, 'm')
    for i, t in enumerate(['PRÓXIMA REVISÃO', 'DATA', 'QUILOMETRAGEM', 'ÓLEO / ESPECIFICAÇÃO', 'FILTROS']):
        if i == 0: c.txt(t, 30, 20.4, 2.0, C['grafite'], F6, .1, 'm'); continue
        y = 26 + (i - 1) * 9.2; c.txt(t, 6, y, 1.15, C['dourado_escuro'], F4, .16); c.ret(6, y + 6, 54, y + 6.12, '#B4B8BE')
    c.txt(FONE, 30, 64.4, 1.8, C['grafite'], J5, .03, 'm'); return a, b, c
if __name__ == '__main__':
    salvar(f'{PAP}/CARTAO_DE_VISITA', 'cartao_visita', *cartao(), versoes=['frente', 'verso']); salvar(f'{PAP}/PAPEL_TIMBRADO', 'papel_timbrado_a4', *timbrado(), px=1654); salvar(f'{PAP}/ENVELOPE', 'envelope_oficio', *envelope(), versoes=['frente', 'verso'])
    salvar(f'{PAP}/CARTAO_AGRADECIMENTO', 'cartao_agradecimento', *agradecimento(), versoes=['frente', 'verso']); salvar('04_BRINDES/KIT_ENTREGA', 'cartao_proxima_revisao', *revisao(), versoes=['frente', 'verso'])
    x = adesivos(); salvar('04_BRINDES/KIT_ENTREGA', 'adesivo_institucional', x[0]); salvar('04_BRINDES/KIT_ENTREGA', 'adesivo_circular', x[1]); salvar('04_BRINDES/KIT_ENTREGA', 'etiqueta_para_brisa', x[2])
