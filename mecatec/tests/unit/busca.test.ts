import { describe, expect, it } from 'vitest'
import { construirCatalogo } from '@/catalogo'
import { buscar, buscarClientes, compatibilidade, indexarPeca, indexarServico, normalizar } from '@/domain/busca'
import type { Aplicacao, Cliente, DadosVeiculo, Peca, Veiculo } from '@/domain/tipos'

const { categorias, pecas, servicos } = construirCatalogo('2026-12-23T12:00:00.000Z')
const categoria = (id: string) => categorias.find((c) => c.id === id)
const indice = pecas.map((p) => indexarPeca(p, categoria(p.categoriaId)))
const indiceServicos = servicos.map((s) => indexarServico(s, categoria(s.categoriaId)))
const nomes = (consulta: string, n = 5) => buscar(indice, consulta, { limite: n }).map((p) => p.nome)

describe('busca de peças', () => {
  it.each([
    ['pastilha', 'Pastilha de freio dianteira'],
    ['PASTILHAS', 'Pastilha de freio dianteira'],
    ['bomba dagua', 'Bomba d’água'],
    ["bomba d'água", 'Bomba d’água'],
    ['vela', 'Vela de ignição'],
    ['correia dentada', 'correia dentada'],
    ['amortecedor dianteiro', 'Amortecedor dianteiro'],
    ['hidrovacuo', 'Servo-freio'],
    ['bendix', 'Impulsor do motor de partida'],
    ['homocinetica', 'homocinética'],
    ['dot4', 'Fluido de freio DOT 4'],
    ['dot 4', 'Fluido de freio DOT 4'],
    ['75w90', 'Óleo de câmbio manual 75W90'],
    ['fusivel 15a', 'Fusível de lâmina 15 A'],
    ['fusivel 15 a', 'Fusível de lâmina 15 A'],
    ['bateria 60ah', 'Bateria 12 V 60 Ah'],
    ['lampada h4', 'Lâmpada H4'],
  ])('encontra "%s"', (consulta, esperado) => {
    expect(nomes(consulta).some((n) => normalizar(n).includes(normalizar(esperado))), nomes(consulta).join(' | ')).toBe(true)
  })

  it.each([
    ['1/4 npt', /NPT 1\/4"/],
    ['npt 1/4', /NPT 1\/4"/],
    ['bsp 3/8', /BSP 3\/8"/],
    ['m12x1,5', /M12x1,5/],
    ['m12 x 1.5', /M12x1,5/],
    ['jic -6', /-6/],
    ['oring 10x2', /O-ring 10x2/],
    ['arruela cobre 14x18', /cobre 14x18/],
    ['mangueira 5/16', /5\/16"/],
    ['abracadeira 16-25', /16-25/],
  ])('encontra por medida, rosca ou diâmetro: "%s"', (consulta, esperado) => {
    expect(nomes(consulta, 1)[0]).toMatch(esperado)
  })

  it('tolera erro de digitação quando não há resultado exato', () => {
    expect(nomes('amortesedor').join(' ')).toMatch(/amortecedor/i)
    expect(nomes('pastlha').join(' ')).toMatch(/pastilha/i)
    expect(nomes('alternadro').join(' ')).toMatch(/alternador/i)
  })

  it('não mistura resultados que só parecem iguais quando colados', () => {
    expect(nomes('ecu', 10).every((n) => /central/i.test(n))).toBe(true)
    expect(nomes('turbina', 1)[0]).toMatch(/^Turbina completa/)
    expect(nomes('farol', 10).join(' ')).not.toMatch(/C5W|R5W|T4W/)
  })

  it('não devolve resultado para texto sem relação', () => {
    expect(nomes('xyzwqk')).toEqual([])
  })

  it('encontra por código interno, OEM, marca, veículo, modelo e motor cadastrados', () => {
    const aplicacao: Aplicacao = { id: 'a', marca: 'Marca Teste', modelo: 'Modelo Alfa', motor: '1.6 16V', anoInicial: '2012', anoFinal: '2018', fonte: '', verificada: false }
    const propria: Peca = { ...pecas[0]!, id: 'x', nome: 'Peça de teste', codigoInterno: 'TST-001', codigoOEM: 'OEM123456', codigoFabricante: 'FAB-99', marca: 'Fabricante Beta', aplicacoes: [aplicacao], sinonimos: '' }
    const comPropria = [...indice, indexarPeca(propria, categoria(propria.categoriaId))]
    for (const consulta of ['TST-001', 'tst001', 'OEM123456', 'oem123', 'FAB-99', 'fabricante beta', 'modelo alfa', 'marca teste alfa', 'peça 1.6 16v alfa']) {
      expect(buscar(comPropria, consulta, { limite: 3 }).map((p) => p.id), consulta).toContain('x')
    }
  })

  it('prioriza o que a oficina mais usa', () => {
    const usada = { ...pecas.find((p) => p.nome === 'Pastilha de freio traseira')!, usos: 30 }
    const comUso = indice.map((i) => (i.item.id === usada.id ? indexarPeca(usada, categoria(usada.categoriaId)) : i))
    expect(buscar(comUso, 'pastilha')[0]!.id).toBe(usada.id)
  })

  it('responde rápido com o catálogo inteiro', () => {
    const inicio = performance.now()
    for (const c of ['p', 'pa', 'pas', 'past', 'pasti', 'pastil', 'pastilh', 'pastilha', 'pastilha d', 'pastilha di']) buscar(indice, c)
    expect((performance.now() - inicio) / 10).toBeLessThan(40)
  })
})

describe('busca de serviços', () => {
  it.each([
    ['scanner', 'Diagnóstico eletrônico com scanner'],
    ['troca de oleo', 'Troca de óleo e filtro do motor'],
    ['embreagem', 'Substituição do kit de embreagem'],
    ['bico', 'Limpeza e teste de bicos injetores'],
  ])('encontra "%s"', (consulta, esperado) => {
    expect(buscar(indiceServicos, consulta, { limite: 5 }).map((s) => s.nome)).toContain(esperado)
  })
})

const cliente = (id: string, nome: string, telefone: string): Cliente => ({ id, nome, telefone, whatsapp: '', documento: '', email: '', endereco: '', observacoes: '', criadoEm: '', atualizadoEm: '' })
const veiculo = (id: string, clienteId: string, marca: string, modelo: string, placa: string): Veiculo => ({ id, clienteId, marca, modelo, placa, versao: '', anoFabricacao: '', anoModelo: '', motorizacao: '', cilindrada: '', combustivel: '', transmissao: '', quilometragem: null, chassi: '', codigoMotor: '', observacoes: '', criadoEm: '', atualizadoEm: '' })

describe('busca de clientes', () => {
  const clientes = [cliente('1', 'João Teste da Silva', '33900000001'), cliente('2', 'Maria Exemplo', '31900000002')]
  const veiculos = [veiculo('v1', '1', 'Fiat', 'Uno', 'ABC1D23'), veiculo('v2', '1', 'Toyota', 'Hilux', 'XYZ4321'), veiculo('v3', '2', 'Ford', 'Ka', 'DEF5G67')]

  it.each([
    ['joao', '1', undefined],
    ['silva joao', '1', undefined],
    ['(33) 90000-0001', '1', undefined],
    ['0002', '2', undefined],
    ['abc1d23', '1', 'v1'],
    ['XYZ-4321', '1', 'v2'],
    ['hilux', '1', 'v2'],
    ['ford ka', '2', 'v3'],
  ])('localiza "%s"', (consulta, idCliente, idVeiculo) => {
    const [primeiro] = buscarClientes(clientes, veiculos, consulta)
    expect(primeiro?.cliente.id).toBe(idCliente)
    if (idVeiculo) expect(primeiro?.veiculo?.id).toBe(idVeiculo)
  })
})

describe('compatibilidade', () => {
  const base: DadosVeiculo = { marca: 'Fiat', modelo: 'Uno', versao: '', anoFabricacao: '2014', anoModelo: '2015', motorizacao: '1.0 8V', cilindrada: '', combustivel: 'Flex', transmissao: '', quilometragem: null, placa: '' }
  const ap = (a: Partial<Aplicacao>): Aplicacao => ({ id: 'a', marca: 'Fiat', modelo: 'Uno', motor: '', anoInicial: '', anoFinal: '', fonte: '', verificada: false, ...a })

  it('só afirma verificada quando a aplicação foi revisada', () => {
    expect(compatibilidade({ aplicacoes: [ap({})] }, base)).toBe('informada')
    expect(compatibilidade({ aplicacoes: [ap({ verificada: true, fonte: 'Catálogo' })] }, base)).toBe('verificada')
    expect(compatibilidade({ aplicacoes: [] }, base)).toBeNull()
  })

  it('respeita modelo, ano e motor', () => {
    expect(compatibilidade({ aplicacoes: [ap({ modelo: 'Palio' })] }, base)).toBeNull()
    expect(compatibilidade({ aplicacoes: [ap({ anoFinal: '2010' })] }, base)).toBeNull()
    expect(compatibilidade({ aplicacoes: [ap({ anoInicial: '2016' })] }, base)).toBeNull()
    expect(compatibilidade({ aplicacoes: [ap({ motor: '1.4 8V' })] }, { ...base, motorizacao: '1.0 12V' })).toBeNull()
  })
})
