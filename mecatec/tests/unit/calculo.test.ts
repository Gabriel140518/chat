import { describe, expect, it } from 'vitest'
import { avisoDeDesconto, calcular, calcularInterno, margemPraticada, maoDeObraSugerida, precoSugerido } from '@/domain/calculo'
import { formatarMoeda, formatarPercentual, formatarQuantidade, lerDecimal, multiplicar } from '@/domain/dinheiro'
import type { DescontoGeral, ItemOrcamento } from '@/domain/tipos'

let n = 0
const item = (p: Partial<ItemOrcamento>): ItemOrcamento => ({
  id: `i${n++}`, tipo: 'peca', catalogoId: '', descricao: 'x', codigo: '', marca: '', unidade: 'un',
  quantidade: 1000, unitario: 0, desconto: null, custo: null, ...p,
})

describe('fórmulas do orçamento', () => {
  const itens = [
    item({ quantidade: 2000, unitario: 15000, custo: 9000 }), // 300,00
    item({ quantidade: 4500, unitario: 3990, custo: 2500 }), // 179,55
    item({ tipo: 'servico', unitario: 25000 }), // 250,00
    item({ tipo: 'servico', quantidade: 1500, unitario: 12000 }), // 180,00
  ]

  it('soma peças, mão de obra e subtotal', () => {
    const c = calcular(itens, null)
    expect([c.pecas, c.servicos, c.subtotal, c.descontoTotal, c.total]).toEqual([47955, 43000, 90955, 0, 90955])
  })

  it.each<[string, DescontoGeral, number, number]>([
    ['10% no total', { base: 'tudo', tipo: 'percentual', quantia: 1000 }, 9096, 81859],
    ['10% só nas peças', { base: 'pecas', tipo: 'percentual', quantia: 1000 }, 4796, 86159],
    ['10% só na mão de obra', { base: 'servicos', tipo: 'percentual', quantia: 1000 }, 4300, 86655],
    ['R$ 100,00 no total', { base: 'tudo', tipo: 'valor', quantia: 10000 }, 10000, 80955],
    ['R$ 50,00 nas peças', { base: 'pecas', tipo: 'valor', quantia: 5000 }, 5000, 85955],
  ])('desconto de %s', (_nome, desconto, esperado, total) => {
    const c = calcular(itens, desconto)
    expect(c.descontoGeral).toBe(esperado)
    expect(c.total).toBe(total)
  })

  it('aplica desconto por item antes do geral', () => {
    const comItem = [item({ unitario: 10000, desconto: { tipo: 'percentual', quantia: 1000 } }), item({ tipo: 'servico', unitario: 10000, desconto: { tipo: 'valor', quantia: 2000 } })]
    const c = calcular(comItem, { base: 'tudo', tipo: 'percentual', quantia: 1000 })
    expect(c.subtotal).toBe(20000)
    expect(c.descontoItens).toBe(3000)
    expect(c.baseDesconto).toBe(17000)
    expect(c.descontoGeral).toBe(1700)
    expect(c.total).toBe(15300)
  })

  it('nunca deixa o desconto passar do disponível', () => {
    expect(calcular(itens, { base: 'pecas', tipo: 'valor', quantia: 9_999_999 }).descontoGeral).toBe(47955)
    expect(calcular(itens, { base: 'tudo', tipo: 'percentual', quantia: 99_999 }).total).toBe(0)
    expect(calcular([item({ unitario: 500, desconto: { tipo: 'valor', quantia: 900 } })], null).total).toBe(0)
    expect(avisoDeDesconto(47955, { tipo: 'valor', quantia: 50000 })).toMatch(/máximo aqui é R\$\s479,55/)
    expect(avisoDeDesconto(47955, { tipo: 'percentual', quantia: 10001 })).toMatch(/100%/)
    expect(avisoDeDesconto(47955, { tipo: 'valor', quantia: 47955 })).toBeNull()
  })

  it('orçamento vazio resulta em zero, sem erro', () => {
    expect(calcular([], { base: 'tudo', tipo: 'percentual', quantia: 1000 }).total).toBe(0)
  })

  it('calcula custo, margem e resultado internos e avisa quando falta custo', () => {
    const c = calcular(itens, null)
    const i = calcularInterno(itens, c)
    expect(i.custoPecas).toBe(18000 + 11250)
    expect(i.resultado).toBe(90955 - 29250)
    expect(i.margem).toBe(6784)
    expect(i.pecasSemCusto).toBe(0)
    expect(calcularInterno([item({ unitario: 100 })], { total: 100 }).pecasSemCusto).toBe(1)
    expect(calcularInterno([], { total: 0 }).margem).toBeNull()
  })
})

describe('precisão', () => {
  it('não sofre com ponto flutuante', () => {
    // Em ponto flutuante, 1.005 * 100 = 100.49999999999999.
    expect(multiplicar(1005, 100)).toBe(101)
    expect(multiplicar(3000, 1)).toBe(3)
    expect(calcular(Array.from({ length: 10 }, () => item({ unitario: 10 })), null).total).toBe(100)
  })

  it('confere com frações exatas em 20 mil orçamentos aleatórios', () => {
    let s = 20261223
    const rnd = (max: number) => ((s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff), s % max)
    const meio = (num: bigint, den: bigint) => (num + den / 2n) / den // metade para cima, positivos
    for (let k = 0; k < 20_000; k++) {
      const itens = Array.from({ length: 1 + rnd(6) }, () =>
        item({
          tipo: rnd(2) ? 'peca' : 'servico', quantidade: rnd(50_000), unitario: rnd(5_000_000),
          desconto: rnd(3) ? null : rnd(2) ? { tipo: 'percentual', quantia: rnd(12_000) } : { tipo: 'valor', quantia: rnd(900_000) },
        }))
      const geral: DescontoGeral | null = rnd(4) ? { base: (['tudo', 'pecas', 'servicos'] as const)[rnd(3)]!, tipo: rnd(2) ? 'percentual' : 'valor', quantia: rnd(20_000) } : null
      const c = calcular(itens, geral)

      let bruto = 0n, desc = 0n
      const liq = { peca: 0n, servico: 0n }
      for (const i of itens) {
        const b = meio(BigInt(i.quantidade) * BigInt(i.unitario), 1000n)
        let d = 0n
        if (i.desconto?.tipo === 'percentual') d = meio(b * BigInt(Math.min(i.desconto.quantia, 10000)), 10000n)
        else if (i.desconto) d = BigInt(i.desconto.quantia) > b ? b : BigInt(i.desconto.quantia)
        bruto += b; desc += d; liq[i.tipo] += b - d
      }
      const base = !geral || geral.base === 'tudo' ? liq.peca + liq.servico : geral.base === 'pecas' ? liq.peca : liq.servico
      let g = 0n
      if (geral?.tipo === 'percentual') g = meio(base * BigInt(Math.min(geral.quantia, 10000)), 10000n)
      else if (geral) g = BigInt(geral.quantia) > base ? base : BigInt(geral.quantia)
      expect(c.total).toBe(Number(bruto - desc - g))
      expect(c.total).toBeGreaterThanOrEqual(0)
      expect(c.subtotal - c.descontoTotal).toBe(c.total)
    }
  })
})

describe('formação de preço', () => {
  it('distingue markup sobre o custo de margem sobre a venda', () => {
    expect(precoSugerido(10000, 4000, 'markup')).toBe(14000)
    expect(precoSugerido(10000, 4000, 'margem')).toBe(16667)
    expect(precoSugerido(10000, 10000, 'margem')).toBeNull()
    expect(margemPraticada(10000, 14000, 'markup')).toBe(4000)
    expect(margemPraticada(10000, 14000, 'margem')).toBe(2857)
    expect(maoDeObraSugerida(90, 12000)).toBe(18000)
  })
})

describe('leitura e escrita de números', () => {
  it('formata em português', () => {
    expect(formatarMoeda(123456789)).toBe('R$\u00A01.234.567,89')
    expect(formatarMoeda(-5)).toBe('-R$\u00A00,05')
    expect(formatarQuantidade(4500)).toBe('4,5')
    expect(formatarQuantidade(1_000_000)).toBe('1.000')
    expect(formatarPercentual(750)).toBe('7,5%')
    expect(formatarPercentual(6784, 1)).toBe('67,8%')
  })
  it.each([
    ['1.234,56', 2, 123456], ['R$ 1.234', 2, 123400], ['7,5', 2, 750], ['0,335', 2, 34], ['4,5', 3, 4500],
    ['4.5', 3, 4500], ['12', 3, 12000], ['', 2, null], ['abc', 2, null], ['1,2,3', 2, 1230], ['.', 2, null],
  ])('lê %s com %i casas', (texto, casas, esperado) => {
    expect(lerDecimal(texto, casas)).toBe(esperado)
  })
})
