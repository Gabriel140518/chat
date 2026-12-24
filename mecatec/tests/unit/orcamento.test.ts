import { describe, expect, it } from 'vitest'
import { configuracoesPadrao } from '@/config/padroes'
import * as o from '@/domain/orcamento'
import type { Orcamento } from '@/domain/tipos'

const config = configuracoesPadrao()
const base = (): Orcamento => ({
  ...o.orcamentoVazio(config, new Date(2026, 11, 23, 10)),
  numero: 12,
  cliente: { nome: 'Cliente Teste', documento: '', telefone: '33999990000', whatsapp: '', email: '', endereco: '' },
  veiculo: { marca: 'Chevrolet', modelo: 'Opala', versao: '', anoFabricacao: '1979', anoModelo: '1980', motorizacao: '4.1', cilindrada: '', combustivel: 'Gasolina', transmissao: '', quilometragem: null, placa: 'ABC1234' },
  itens: [
    { id: 'a', tipo: 'peca', catalogoId: '', descricao: 'Filtro', codigo: 'F1', marca: 'X', unidade: 'un', quantidade: 1000, unitario: 5000, desconto: null, custo: 3123 },
    { id: 'b', tipo: 'servico', catalogoId: '', descricao: 'Troca', codigo: '', marca: '', unidade: 'sv', quantidade: 1000, unitario: 8000, desconto: { tipo: 'percentual', quantia: 1000 }, custo: null },
  ],
  desconto: { base: 'tudo', tipo: 'valor', quantia: 200 },
})
const dia = (d: number, h = 12) => new Date(2026, 11, d, h)

describe('documento do cliente', () => {
  it('não carrega nenhuma informação interna', () => {
    const texto = JSON.stringify(o.montarDocumento(base(), config, 1))
    expect(texto).not.toMatch(/custo|margem|resultado|3123|lucro/i)
  })
  it('traz totais, validade e rótulos corretos', () => {
    const d = o.montarDocumento(base(), config, 1, '2026-12-23')
    expect(d.validade).toBe('2027-01-02')
    expect(d.totais).toMatchObject({ pecas: 5000, servicos: 8000, subtotal: 13000, descontoItens: 800, descontoGeral: 200, total: 12000 })
    expect(d.servicos[0]).toMatchObject({ descontoRotulo: '10%', desconto: 800, total: 7200 })
    expect(o.descreverDescontoGeral({ base: 'servicos', tipo: 'percentual', quantia: 1250 })).toBe('12,5% em mão de obra')
  })
})

describe('versões', () => {
  it('reaproveita, substitui ou cria conforme a versão já tenha saído do aplicativo', () => {
    const v1 = o.emitirVersao(base(), config, dia(23))
    expect(v1.versao.versao).toBe(1)
    expect(o.emitirVersao(v1.orcamento, config, dia(23, 15)).nova).toBe(false)

    // Correção antes de enviar: continua sendo a versão 1.
    const corrigido = { ...v1.orcamento, desconto: null }
    const v1b = o.emitirVersao(corrigido, config, dia(23, 16))
    expect(v1b.versao.versao).toBe(1)
    expect(v1b.orcamento.versoes).toHaveLength(1)
    expect(v1b.orcamento.total).toBe(12200)

    // Depois de compartilhada, a versão fica congelada e a alteração gera a versão 2.
    const enviado = o.marcarExportada(v1b.orcamento, 1)
    const v2 = o.emitirVersao({ ...enviado, itens: enviado.itens.slice(0, 1) }, config, dia(24))
    expect(v2.versao.versao).toBe(2)
    expect(v2.orcamento.versoes.map((v) => v.documento.totais.total)).toEqual([12200, 5000])
    expect(v2.orcamento.data).toBe('2026-12-24')

    // Sem mudança de conteúdo, reabrir em outro dia não inventa versão nova.
    const v2e = o.marcarExportada(v2.orcamento, 2)
    expect(o.emitirVersao(v2e, config, dia(28)).versao.versao).toBe(2)
  })
  it('atualiza a data de um orçamento emitido e nunca enviado', () => {
    const v1 = o.emitirVersao(base(), config, dia(23))
    const depois = o.emitirVersao(v1.orcamento, config, dia(27))
    expect(depois.versao.versao).toBe(1)
    expect(depois.versao.documento.emissao).toBe('2026-12-27')
    expect(depois.versao.documento.validade).toBe('2027-01-06')
  })
  it('duplicar gera registro novo, sem versões nem histórico', () => {
    const orig = o.marcarExportada(o.emitirVersao(base(), config).orcamento, 1)
    const d = o.duplicar(o.mudarStatus(orig, 'aprovado'), config)
    expect(d.id).not.toBe(orig.id)
    expect(d).toMatchObject({ numero: 0, status: 'elaboracao', versoes: [], duplicadoDe: 12 })
    expect(d.itens.map((i) => i.id)).not.toEqual(orig.itens.map((i) => i.id))
  })
  it('editar um aprovado devolve para elaboração e registra no histórico', () => {
    const aprovado = o.mudarStatus(o.emitirVersao(base(), config).orcamento, 'aprovado')
    const r = o.reabrirParaEdicao(aprovado)
    expect(r.status).toBe('elaboracao')
    expect(r.historico.map((h) => h.status)).toEqual(['elaboracao', 'aprovado', 'elaboracao'])
    expect(r.versoes).toHaveLength(1)
  })
})

describe('indicadores do mês', () => {
  const fazer = (status: Orcamento['status'], total: number, extra: Partial<Orcamento> = {}): Orcamento => ({ ...base(), id: o.novoId(), status, total, data: '2026-12-10', ...extra })
  it('conta realizados, aprovados e pendentes, sem demonstração nem cancelados', () => {
    const lista = [
      fazer('enviado', 100), fazer('aguardando', 200), fazer('aprovado', 400), fazer('concluido', 800), fazer('recusado', 1600),
      fazer('cancelado', 9999), fazer('elaboracao', 7777), fazer('aprovado', 5555, { demonstracao: true }), fazer('aprovado', 3333, { data: '2026-11-30' }),
    ]
    expect(o.calcularIndicadores(lista, '2026-12')).toEqual({ realizados: 5, aprovados: 2, pendentes: 2, elaboracao: 1, valorOrcado: 3100, valorAprovado: 1200 })
  })
  it('lista pendências para emitir', () => {
    expect(o.pendenciasParaEmitir(o.orcamentoVazio(config)).map((p) => p.etapa)).toEqual([0, 1, 2])
    expect(o.pendenciasParaEmitir(base())).toEqual([])
  })
})
