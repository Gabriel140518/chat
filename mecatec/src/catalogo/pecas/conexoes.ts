/**
 * Conexões mecânicas, hidráulicas e pneumáticas. As medidas abaixo são padronizadas
 * (ISO métrica, NPT, BSP, JIC 37°, SAE J2044, DIN 3017 e DIN 7603), por isso podem vir
 * prontas. Pressão de trabalho e material dependem do fabricante.
 */
import { type CategoriaPecas, grupo, type LinhaPeca } from '../modelo'

/** Bitola nominal e fios por polegada. */
const NPT: [string, number][] = [['1/8', 27], ['1/4', 18], ['3/8', 18], ['1/2', 14], ['3/4', 14]]
const BSP: [string, number][] = [['1/8', 28], ['1/4', 19], ['3/8', 19], ['1/2', 14], ['3/4', 14]]
/** Traço JIC, tubo em polegadas e rosca UNF/UN. */
const JIC: [string, string, string][] = [['-4', '1/4', '7/16-20'], ['-6', '3/8', '9/16-18'], ['-8', '1/2', '3/4-16'], ['-10', '5/8', '7/8-14'], ['-12', '3/4', '1.1/16-12']]
/** Polegada e milímetro nominais de mangueira. */
const MANGUEIRAS: [string, string][] = [['3/16', '4,8'], ['1/4', '6,3'], ['5/16', '7,9'], ['3/8', '9,5'], ['1/2', '12,7'], ['5/8', '15,9'], ['3/4', '19,0'], ['1', '25,4']]

const npt = ([b, f]: [string, number]) => ({ medida: `${b}"`, rosca: `NPT ${b}"-${f}` })
const bsp = ([b, f]: [string, number]) => ({ medida: `${b}"`, rosca: `BSP ${b}"-${f}` })

const VEDA_NPT = 'Rosca cônica: aplicar vedante próprio para o fluido.'
const VEDA_BSP = 'Conferir se a rosca é paralela (BSPP) ou cônica (BSPT).'

const reta: LinhaPeca[] = [
  ...NPT.map((r): LinhaPeca => [`Conexão reta macho NPT ${r[0]}"`, 'un', `Ligação reta de rosca macho nas duas pontas. ${VEDA_NPT}`, 'niple duplo reto', npt(r)]),
  ...BSP.map((r): LinhaPeca => [`Conexão reta macho BSP ${r[0]}"`, 'un', `Ligação reta de rosca macho nas duas pontas. ${VEDA_BSP}`, 'niple duplo reto', bsp(r)]),
]
const cotovelo: LinhaPeca[] = [
  ...NPT.map((r): LinhaPeca => [`Conexão em L 90° macho e fêmea NPT ${r[0]}"`, 'un', `Cotovelo roscado. ${VEDA_NPT}`, 'cotovelo joelho l 90 graus', npt(r)]),
  ...BSP.map((r): LinhaPeca => [`Conexão em L 90° macho e fêmea BSP ${r[0]}"`, 'un', `Cotovelo roscado. ${VEDA_BSP}`, 'cotovelo joelho l 90 graus', bsp(r)]),
  ...NPT.slice(0, 4).map((r): LinhaPeca => [`Conexão em L 45° macho e fêmea NPT ${r[0]}"`, 'un', `Cotovelo aberto. ${VEDA_NPT}`, 'cotovelo joelho l 45 graus', npt(r)]),
]
const te: LinhaPeca[] = [
  ...NPT.map((r): LinhaPeca => [`Conexão em T fêmea NPT ${r[0]}"`, 'un', `Derivação de três saídas roscadas. ${VEDA_NPT}`, 'te tee derivacao', npt(r)]),
  ...BSP.map((r): LinhaPeca => [`Conexão em T fêmea BSP ${r[0]}"`, 'un', `Derivação de três saídas roscadas. ${VEDA_BSP}`, 'te tee derivacao', bsp(r)]),
  ...MANGUEIRAS.slice(0, 7).map(([p, mm]): LinhaPeca => [`Conexão em T para mangueira ${p}"`, 'un', `Derivação com espigas para mangueira de ${mm} mm.`, 'te tee espiga derivacao', { medida: `${p}"`, diametro: `${mm} mm` }]),
]
const adaptador: LinhaPeca[] = [
  ...NPT.slice(0, 4).map((r): LinhaPeca => [`Adaptador NPT macho x BSP fêmea ${r[0]}"`, 'un', 'Converte o padrão de rosca. Não forçar rosca NPT em BSP: os perfis são diferentes.', 'adaptador conversor', { medida: `${r[0]}"`, rosca: `NPT ${r[0]}" x BSP ${r[0]}"` }]),
  ...JIC.map(([t, tubo, rosca]): LinhaPeca => [`Adaptador JIC macho ${t} x NPT ${tubo}"`, 'un', 'Assento cônico de 37°, vedação metal com metal.', 'adaptador jic an 37 graus', { medida: `JIC ${t}`, rosca: `UNF ${rosca} x NPT ${tubo}"`, diametro: `${tubo}"` }]),
  ...(['M10x1,0', 'M12x1,5', 'M14x1,5', 'M16x1,5', 'M18x1,5'].map((m): LinhaPeca => [`Adaptador macho ${m} x NPT 1/8" fêmea`, 'un', 'Usado para instalar sensores e manômetros.', 'adaptador sensor manometro', { medida: m, rosca: `${m} x NPT 1/8"` }])),
]
const reducao: LinhaPeca[] = ([['1/4', '1/8'], ['3/8', '1/4'], ['1/2', '1/4'], ['1/2', '3/8'], ['3/4', '1/2']] as const).flatMap(([a, b]): LinhaPeca[] => [
  [`Bucha de redução NPT ${a}" x ${b}"`, 'un', `Rosca macho maior e fêmea menor. ${VEDA_NPT}`, 'reducao bucha', { medida: `${a}" x ${b}"`, rosca: `NPT ${a}" x NPT ${b}"` }],
  [`Bucha de redução BSP ${a}" x ${b}"`, 'un', `Rosca macho maior e fêmea menor. ${VEDA_BSP}`, 'reducao bucha', { medida: `${a}" x ${b}"`, rosca: `BSP ${a}" x BSP ${b}"` }],
])
const reducaoMangueira: LinhaPeca[] = ([['3/16', '1/4'], ['1/4', '5/16'], ['5/16', '3/8'], ['3/8', '1/2'], ['1/2', '5/8'], ['5/8', '3/4']] as const).map(([a, b]): LinhaPeca => [
  `Redução para mangueira ${b}" x ${a}"`, 'un', 'Une mangueiras de diâmetros diferentes por espigas.', 'reducao emenda espiga', { medida: `${b}" x ${a}"`, diametro: `${b}" x ${a}"` },
])
const uniao: LinhaPeca[] = [
  ...MANGUEIRAS.map(([p, mm]): LinhaPeca => [`União para mangueira ${p}"`, 'un', `Emenda reta com espigas para mangueira de ${mm} mm.`, 'emenda uniao espiga', { medida: `${p}"`, diametro: `${mm} mm` }]),
  ...['4,75', '6', '8', '10', '12'].map((d): LinhaPeca => [`União para tubo de ${d} mm`, 'un', 'União com porca e anel de compressão ou assento cônico. Conferir pressão de trabalho.', 'uniao tubo compressao', { medida: `${d} mm`, diametro: `${d} mm` }]),
]
const engate: LinhaPeca[] = [
  // Diâmetros de tubo conforme SAE J2044.
  ...([['1/4', '6,30'], ['5/16', '7,89'], ['3/8', '9,49'], ['1/2', '11,80']] as const).flatMap(([p, mm]): LinhaPeca[] => [
    [`Engate rápido de combustível reto ${p}"`, 'un', `Conector para tubo de ${mm} mm, padrão SAE J2044.`, 'engate rapido conector combustivel', { medida: `${p}"`, diametro: `${mm} mm` }],
    [`Engate rápido de combustível 90° ${p}"`, 'un', `Conector angular para tubo de ${mm} mm, padrão SAE J2044.`, 'engate rapido conector combustivel l', { medida: `${p}"`, diametro: `${mm} mm` }],
  ]),
  ...['4', '6', '8', '10', '12'].map((d): LinhaPeca => [`Engate rápido pneumático união ${d} mm`, 'un', 'Conexão instantânea para tubo de ar em poliuretano ou nylon.', 'conexao instantanea ar comprimido push', { medida: `${d} mm`, diametro: `${d} mm` }]),
  ...([['6', '1/8'], ['6', '1/4'], ['8', '1/8'], ['8', '1/4'], ['10', '1/4'], ['10', '3/8'], ['12', '1/2']] as const).map(([d, r]): LinhaPeca => [`Engate rápido pneumático ${d} mm x rosca ${r}"`, 'un', 'Conexão instantânea com rosca macho. Conferir padrão BSP ou NPT.', 'conexao instantanea ar comprimido push', { medida: `${d} mm x ${r}"`, diametro: `${d} mm`, rosca: `${r}"` }]),
  ['Engate rápido para compressor 1/4"', 'un', 'Engate de linha de ar, com pino.', 'engate compressor pino', { medida: '1/4"', rosca: '1/4"' }],
]
const roscada: LinhaPeca[] = [
  ...NPT.flatMap((r): LinhaPeca[] => [
    [`Luva roscada fêmea NPT ${r[0]}"`, 'un', `Une duas pontas macho. ${VEDA_NPT}`, 'luva', npt(r)],
    [`Bujão roscado macho NPT ${r[0]}"`, 'un', `Fecha uma saída roscada. ${VEDA_NPT}`, 'bujao tampao plug', npt(r)],
  ]),
  ...['M10x1,0', 'M12x1,5', 'M14x1,5', 'M16x1,5', 'M18x1,5', 'M20x1,5', 'M22x1,5'].map((m): LinhaPeca => [`Bujão roscado ${m}`, 'un', 'Fechamento ou dreno. Usar arruela de vedação.', 'bujao dreno carter', { medida: m, rosca: m }]),
]
const hidraulica: LinhaPeca[] = [
  ...JIC.map(([t, tubo, rosca]): LinhaPeca => [`Conexão hidráulica JIC reta macho ${t}`, 'un', `Assento cônico de 37° para tubo de ${tubo}".`, 'jic an hidraulica', { medida: `JIC ${t}`, rosca: `UNF ${rosca}`, diametro: `${tubo}"` }]),
  ...JIC.map(([t, tubo, rosca]): LinhaPeca => [`Conexão hidráulica JIC 90° ${t}`, 'un', `Cotovelo com assento cônico de 37° para tubo de ${tubo}".`, 'jic an hidraulica cotovelo', { medida: `JIC ${t}`, rosca: `UNF ${rosca}`, diametro: `${tubo}"` }]),
  ...(['M10x1,0', 'M12x1,5', 'M14x1,5', 'M16x1,5', 'M18x1,5'].map((m): LinhaPeca => [`Parafuso banjo ${m}`, 'un', 'Parafuso oco com passagem de fluido. Trocar as arruelas de vedação.', 'parafuso oco banjo', { medida: m, rosca: m }])),
  ...['8', '10', '12', '14', '16', '18'].map((d): LinhaPeca => [`Olhal banjo de ${d} mm`, 'un', 'Anel de passagem para parafuso oco.', 'banjo olhal', { medida: `${d} mm`, diametro: `${d} mm` }]),
  ['Niple do tubo de freio M10x1,0', 'un', 'Porca para tubo de 4,75 mm. Conferir tipo de flange.', 'niple porca freio', { medida: 'M10x1,0', rosca: 'M10x1,0', diametro: '4,75 mm' }],
  ['Niple do tubo de freio M12x1,0', 'un', 'Porca para tubo de 6 mm ou 4,75 mm, conforme o sistema.', 'niple porca freio', { medida: 'M12x1,0', rosca: 'M12x1,0' }],
  ['Niple do tubo de freio 3/8"-24 UNF', 'un', 'Porca para tubo de 3/16". Comum em sistemas em polegada.', 'niple porca freio', { medida: '3/8"-24', rosca: 'UNF 3/8"-24', diametro: '3/16"' }],
]
const terminalMangueira: LinhaPeca[] = [
  ...MANGUEIRAS.slice(1, 7).flatMap(([p, mm]): LinhaPeca[] => [
    [`Terminal de mangueira espiga ${p}" x rosca macho NPT ${p}"`, 'un', `Bico escalonado para mangueira de ${mm} mm.`, 'espiga bico mangueira', { medida: `${p}"`, diametro: `${mm} mm`, rosca: ['5/16', '5/8'].includes(p) ? '' : `NPT ${p}"` }],
  ]).filter((l) => l[4]?.rosca),
  ...JIC.map(([t, tubo, rosca]): LinhaPeca => [`Terminal prensado JIC fêmea giratório ${t}`, 'un', `Para mangueira hidráulica de ${tubo}". Exige prensa e matriz corretas.`, 'terminal prensado hidraulico giratorio', { medida: `JIC ${t}`, rosca: `UNF ${rosca}`, diametro: `${tubo}"` }]),
]
const mangueira = (uso: string, descricao: string, sinonimos: string, faixa: [string, string][]): LinhaPeca[] =>
  faixa.map(([p, mm]): LinhaPeca => [`Mangueira ${uso} ${p}"`, 'm', `Diâmetro interno de ${mm} mm. ${descricao}`, sinonimos, { medida: `${p}"`, diametro: `${mm} mm` }])

/** Faixas de aperto em milímetros, fita de 9 e 12 mm. */
const SEM_FIM = ['8-12', '10-16', '12-20', '16-25', '20-32', '25-40', '32-50', '40-60', '50-70', '60-80', '70-90', '80-100']
const abracadeiras: LinhaPeca[] = [
  ...SEM_FIM.map((f): LinhaPeca => [`Abraçadeira rosca sem-fim ${f} mm`, 'un', `Faixa de aperto de ${f.replace('-', ' a ')} mm.`, 'bracadeira sem fim fita aco', { medida: `${f} mm`, diametro: `${f.replace('-', ' a ')} mm` }]),
  ...['8', '10', '12', '14', '16', '18', '22', '26'].map((d): LinhaPeca => [`Abraçadeira elástica ${d} mm`, 'un', 'Abraçadeira de mola. Medida aproximada da mangueira montada.', 'bracadeira pressao mola', { medida: `${d} mm`, diametro: `${d} mm` }]),
  ...['51', '57', '63', '70', '76'].map((d): LinhaPeca => [`Abraçadeira de alta pressão para mangueira ${d} mm`, 'un', 'Abraçadeira com parafuso em T para dutos de turbo e intercooler. Conferir diâmetro externo.', 'bracadeira t-bolt turbo intercooler', { medida: `${d} mm`, diametro: `${d} mm` }]),
  ['Abraçadeira de nylon 200 mm', 'un', 'Fixação de chicotes e mangueiras leves.', 'enforca gato fita hellermann lacre', { medida: '200 mm' }],
  ['Abraçadeira de nylon 300 mm', 'un', 'Fixação de chicotes e mangueiras leves.', 'enforca gato fita hellermann lacre', { medida: '300 mm' }],
  ['Abraçadeira de fixação com borracha', 'un', 'Presilha metálica revestida para tubos. Informar diâmetro.', 'presilha tubo p-clamp borracha'],
]
const oring: LinhaPeca[] = ['5x1,5', '6x2', '7x2', '8x2', '9x2', '10x2', '11x2', '12x2', '14x2', '16x2', '18x2', '20x2', '22x2', '25x3', '30x3', '35x3', '40x3', '50x3'].map((m): LinhaPeca => [
  `Anel O-ring ${m} mm`, 'un', 'Diâmetro interno x espessura. NBR para óleo e ar; FKM (Viton) para combustível e alta temperatura.', 'oring anel vedacao borracha', { medida: `${m} mm`, diametro: `${m.split('x')[0]} mm` },
])
/** Interno x externo x espessura, DIN 7603. */
const ARRUELAS = ['8x12x1', '10x14x1', '12x16x1,5', '14x18x1,5', '14x20x1,5', '16x20x1,5', '16x22x1,5', '18x22x1,5', '18x24x1,5', '20x24x1,5', '22x27x1,5', '24x30x2']
const arruelas: LinhaPeca[] = [
  ...ARRUELAS.map((m): LinhaPeca => [`Arruela de cobre ${m} mm`, 'un', 'Vedação de banjo, bujão e sensores. Não reutilizar.', 'arruela cobre vedacao bujao banjo', { medida: `${m} mm`, diametro: `${m.split('x')[0]} mm` }]),
  ...ARRUELAS.slice(2, 9).map((m): LinhaPeca => [`Arruela de alumínio ${m} mm`, 'un', 'Vedação de bujão e conexões. Não reutilizar.', 'arruela aluminio vedacao bujao', { medida: `${m} mm`, diametro: `${m.split('x')[0]} mm` }]),
  ...['M5', 'M6', 'M8', 'M10', 'M12', 'M14', 'M16'].flatMap((m): LinhaPeca[] => [
    [`Arruela lisa ${m}`, 'un', 'Distribui a carga do parafuso.', 'arruela lisa', { medida: m, rosca: m }],
    [`Arruela de pressão ${m}`, 'un', 'Reduz o risco de afrouxamento.', 'arruela pressao', { medida: m, rosca: m }],
  ]),
]
/** Rosca métrica normal e fina de uso automotivo, com comprimentos usuais. */
const PARAFUSOS: [string, number[]][] = [
  ['M6x1,0', [16, 20, 25, 30, 40, 50]],
  ['M8x1,25', [16, 20, 25, 30, 40, 50, 60]],
  ['M10x1,25', [25, 30, 40, 50, 60]],
  ['M10x1,5', [20, 25, 30, 40, 50, 60, 80]],
  ['M12x1,25', [30, 40, 50, 60]],
  ['M12x1,75', [30, 40, 50, 60, 80]],
  ['M14x1,5', [30, 40, 50, 60]],
]
const parafusos: LinhaPeca[] = [
  ...PARAFUSOS.flatMap(([rosca, comprimentos]) =>
    comprimentos.map((c): LinhaPeca => [`Parafuso sextavado ${rosca} x ${c} mm`, 'un', 'Informar classe de resistência: 8.8, 10.9 ou 12.9.', 'parafuso sextavado', { medida: `${rosca} x ${c} mm`, rosca, diametro: `${rosca.split('x')[0]!.slice(1)} mm` }])),
  ...['M6x1,0', 'M8x1,25', 'M10x1,5'].map((r): LinhaPeca => [`Parafuso Allen cabeça cilíndrica ${r}`, 'un', 'Informar comprimento e classe de resistência.', 'parafuso allen', { medida: r, rosca: r }]),
]
const ROSCAS = ['M5x0,8', 'M6x1,0', 'M8x1,25', 'M10x1,25', 'M10x1,5', 'M12x1,25', 'M12x1,5', 'M12x1,75', 'M14x1,5', 'M16x1,5']
const porcas: LinhaPeca[] = ROSCAS.flatMap((r): LinhaPeca[] => [
  [`Porca sextavada ${r}`, 'un', 'Usar classe compatível com o parafuso.', 'porca', { medida: r, rosca: r }],
  [`Porca autotravante ${r}`, 'un', 'Com inserto de nylon ou deformação metálica. Não reutilizar.', 'porca parlock travante', { medida: r, rosca: r }],
])
const prisioneiros: LinhaPeca[] = ['M6x1,0', 'M8x1,25', 'M10x1,25', 'M10x1,5', 'M12x1,25', 'M12x1,5'].map((r): LinhaPeca => [
  `Prisioneiro ${r}`, 'un', 'Rosca nas duas pontas. Informar comprimento total e de rosca.', 'estojo prisioneiro', { medida: r, rosca: r },
])
const reparoRosca: LinhaPeca[] = ['M6x1,0', 'M8x1,25', 'M10x1,5', 'M12x1,25', 'M12x1,5', 'M14x1,25', 'M14x1,5'].map((r): LinhaPeca => [
  `Inserto de reparo de rosca ${r}`, 'un', 'Rosca postiça para recuperar furos espanados. Exige macho próprio.', 'helicoil rosca postica espanada', { medida: r, rosca: r },
])

export const CONEXOES: CategoriaPecas = {
  id: 'cat-conexoes', prefixo: 'CON', nome: 'Conexões e terminais', icone: 'conexoes',
  grupos: [
    grupo('Conexões retas', 'Linhas de ar, óleo, água e combustível', reta),
    grupo('Conexões em L', 'Linhas de ar, óleo, água e combustível', cotovelo),
    grupo('Conexões em T', 'Linhas de ar, óleo, água e combustível', te),
    grupo('Adaptadores', 'Mudança de padrão de rosca', adaptador),
    grupo('Niples e bujões', 'Linhas roscadas', roscada),
    grupo('Reduções', 'Mudança de bitola', [...reducao, ...reducaoMangueira]),
    grupo('Uniões', 'Emenda de mangueiras e tubos', uniao),
    grupo('Engates rápidos', 'Combustível e ar comprimido', engate),
    grupo('Conexões hidráulicas', 'Alta pressão, freio e lubrificação', hidraulica),
    grupo('Terminais de mangueira', 'Montagem de mangueiras', terminalMangueira),
    grupo('Mangueiras', 'Condução de fluidos', [
      ...mangueira('de combustível', 'Conferir compatibilidade com etanol e pressão de trabalho.', 'mangueira gasolina flex diesel', MANGUEIRAS.slice(1, 5)),
      ...mangueira('de combustível de alta pressão', 'Para linhas de injeção eletrônica. Conferir a norma gravada na mangueira.', 'mangueira injecao r9', MANGUEIRAS.slice(1, 4)),
      ...mangueira('de ar', 'Para ar comprimido e vácuo. Conferir pressão de trabalho.', 'mangueira ar comprimido vacuo', MANGUEIRAS.slice(0, 5)),
      ...mangueira('de óleo', 'Para linhas de lubrificação e retorno. Conferir temperatura e pressão.', 'mangueira oleo hidraulica', MANGUEIRAS.slice(1, 7)),
      ...mangueira('de água', 'Para arrefecimento e aquecimento interno.', 'mangueira radiador ar quente', MANGUEIRAS.slice(3)),
      ...['51', '57', '63', '70', '76'].map((d): LinhaPeca => [`Mangueira de silicone reta ${d} mm`, 'un', 'Para dutos de turbo e intercooler. Informar comprimento.', 'mangote silicone turbo intercooler', { medida: `${d} mm`, diametro: `${d} mm` }]),
    ]),
    grupo('Abraçadeiras', 'Fixação de mangueiras e chicotes', abracadeiras),
    grupo('Anéis O-ring', 'Vedação de conexões', [...oring, ['Kit de anéis O-ring sortidos', 'kit', 'Estojo com medidas variadas. Conferir o material.', 'estojo oring sortido']]),
    grupo('Retentores e vedantes', 'Vedação', [
      ['Retentor sob medida', 'un', 'Informar diâmetro interno, externo e altura, nessa ordem.', 'retentor medida'],
      ['Fita veda rosca', 'un', 'PTFE para água e ar. Não usar em combustível ou sistemas com válvulas sensíveis.', 'teflon veda rosca'],
      ['Vedante anaeróbico para roscas', 'fr', 'Vedação de roscas metálicas em óleo e combustível, conforme o fabricante.', 'veda rosca liquido'],
      ['Papel hidráulico para juntas', 'un', 'Folha para confecção de juntas. Informar espessura.', 'papelao hidraulico velumoide'],
    ]),
    grupo('Arruelas', 'Vedação e apoio', arruelas),
    grupo('Parafusos', 'Fixação', parafusos),
    grupo('Porcas', 'Fixação', porcas),
    grupo('Prisioneiros', 'Fixação', prisioneiros),
    grupo('Reparo de roscas', 'Recuperação de furos', reparoRosca),
  ],
}
