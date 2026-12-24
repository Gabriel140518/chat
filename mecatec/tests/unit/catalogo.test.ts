import { describe, expect, it } from 'vitest'
import { construirCatalogo } from '@/catalogo'
import { IDS_COMUNS } from '@/catalogo/comuns'
import { UNIDADES } from '@/catalogo/modelo'
import { MARCAS } from '@/catalogo/veiculos'
import { indexarPeca, buscar } from '@/domain/busca'

const { categorias, pecas, servicos } = construirCatalogo('2026-12-23T12:00:00.000Z')
const indice = pecas.map((p) => indexarPeca(p, categorias.find((c) => c.id === p.categoriaId)))

/** Tipos de item pedidos no briefing, por categoria. */
const PEDIDO: Record<string, string[]> = {
  'cat-motor': ['Pistões', 'Anéis', 'Bielas', 'Bronzinas', 'Virabrequim', 'Comando de válvulas', 'Tuchos', 'Válvulas', 'Guias de válvula', 'Retentores', 'Juntas', 'Jogo de juntas', 'Cabeçote', 'Bloco', 'Cárter', 'Bomba de óleo', 'Filtro de óleo', 'Coxins', 'Correias', 'Tensores', 'Polias', 'Correntes de comando'],
  'cat-alimentacao': ['Bicos injetores', 'Bombas de combustível', 'Bombas de alta pressão', 'Flautas', 'Reguladores de pressão', 'Sensores MAP', 'Sensores MAF', 'Sensores de rotação', 'Sensores de fase', 'Corpo de borboleta', 'TBI', 'Filtros', 'Tubulações', 'Válvulas de controle', 'Flanges', 'Conectores'],
  'cat-diesel': ['Bicos injetores diesel', 'Bombas injetoras', 'Bombas de alta pressão common rail', 'Rail de combustível', 'Válvulas reguladoras', 'Válvulas dosadoras', 'Sensores de pressão do rail', 'Tubos de alta pressão', 'Retornos de combustível', 'Filtros separadores de água', 'Bombas alimentadoras', 'Turbinas', 'Atuadores de turbina', 'Intercoolers', 'Válvulas EGR', 'Sensores de pressão', 'Sensores de temperatura', 'DPF', 'SCR'],
  'cat-arrefecimento': ['Radiadores', 'Reservatórios', 'Bombas d’água', 'Válvulas termostáticas', 'Ventoinhas', 'Eletroventiladores', 'Sensores de temperatura', 'Mangueiras', 'Abraçadeiras', 'Tubos', 'Tampas', 'Aditivos'],
  'cat-transmissao': ['Kits de embreagem', 'Discos', 'Platôs', 'Rolamentos', 'Atuadores', 'Cilindros mestre', 'Cilindros auxiliares', 'Semi-eixos', 'Homocinéticas', 'Coifas', 'Coxins do câmbio', 'Câmbio'],
  'cat-suspensao': ['Amortecedores', 'Molas', 'Bandejas', 'Buchas', 'Pivôs', 'Terminais', 'Barras axiais', 'Bieletas', 'Rolamentos', 'Cubos de roda', 'Caixas de direção', 'Bombas hidráulicas', 'Reservatórios'],
  'cat-freios': ['Pastilhas', 'Discos', 'Tambores', 'Sapatas', 'Cilindros de roda', 'Cilindros mestre', 'Pinças', 'Flexíveis', 'Sensores ABS', 'Módulos ABS', 'Fluido de freio'],
  'cat-eletrica': ['Alternadores', 'Motores de partida', 'Baterias', 'Reguladores de tensão', 'Relés', 'Fusíveis', 'Chicotes', 'Conectores', 'Terminais', 'Sensores', 'Atuadores', 'Módulos', 'Central ECU', 'Bobinas', 'Velas', 'Cabos de ignição', 'Interruptores', 'Chaves', 'Lâmpadas', 'Motores elétricos', 'Sensores de ABS', 'Sensores de estacionamento'],
  'cat-conexoes': ['Conexões retas', 'Conexões em L', 'Conexões em T', 'Adaptadores', 'Niples', 'Reduções', 'Uniões', 'Engates rápidos', 'Conexões roscadas', 'Conexões hidráulicas', 'Terminais de mangueira', 'Mangueiras de combustível', 'Mangueiras de ar', 'Mangueiras de óleo', 'Abraçadeiras', 'Anéis O-ring', 'Retentores', 'Vedantes', 'Arruelas', 'Parafusos', 'Porcas', 'Prisioneiros'],
}

const SERVICOS_PEDIDOS = ['Diagnóstico eletrônico', 'Diagnóstico mecânico', 'Revisão preventiva', 'Troca de óleo', 'Troca de filtros', 'Manutenção de motor', 'Serviço de cabeçote', 'Sistema de arrefecimento', 'Sistema de alimentação', 'Manutenção diesel', 'Sistema de injeção', 'Sistema elétrico', 'Sistema de carga e partida', 'Suspensão', 'Direção', 'Freios', 'Embreagem', 'Transmissão', 'Turbocompressor', 'Limpeza técnica', 'Montagem e desmontagem']

describe('cobertura do catálogo de peças', () => {
  for (const [categoria, tipos] of Object.entries(PEDIDO)) {
    it(`${categoria} tem todos os tipos pedidos`, () => {
      const daCategoria = indice.filter((i) => i.item.categoriaId === categoria)
      const faltam = tipos.filter((t) => buscar(daCategoria, t).length === 0)
      expect(faltam).toEqual([])
    })
  }

  it('não traz preço, custo, código externo, marca nem compatibilidade inventados', () => {
    for (const p of pecas) {
      expect([p.preco, p.custo, p.codigoOEM, p.codigoFabricante, p.marca, p.aplicacoes.length, p.temFoto]).toEqual([null, null, '', '', '', 0, false])
    }
  })

  it('tem identificadores e códigos internos únicos', () => {
    const repetidos = (lista: string[]) => lista.filter((x, i) => lista.indexOf(x) !== i)
    expect(repetidos(pecas.map((p) => p.id))).toEqual([])
    expect(repetidos(pecas.map((p) => p.codigoInterno))).toEqual([])
    expect(repetidos(pecas.map((p) => p.nome))).toEqual([])
    expect(repetidos(categorias.map((c) => c.id))).toEqual([])
  })

  it('só sugere itens que existem', () => {
    const existentes = new Set([...pecas, ...servicos].map((x) => x.id))
    expect(IDS_COMUNS.filter((id) => !existentes.has(id))).toEqual([])
  })

  it('tem todos os campos coerentes', () => {
    for (const p of pecas) {
      const c = categorias.find((x) => x.id === p.categoriaId)
      expect(c, p.nome).toBeDefined()
      expect(c!.subcategorias, p.nome).toContain(p.subcategoria)
      expect(UNIDADES, p.nome).toHaveProperty(p.unidade)
      expect(p.descricao.length, p.nome).toBeGreaterThan(8)
      expect(`${p.nome}${p.descricao}${p.sinonimos}${p.aplicacao}`, p.nome).not.toMatch(/undefined|null|NaN|[—–]|\s{2,}/)
    }
  })
})

describe('cobertura do catálogo de serviços', () => {
  it('tem as 21 categorias pedidas, todas com itens', () => {
    const daBase = categorias.filter((c) => c.tipo === 'servico')
    expect(daBase.map((c) => c.nome)).toEqual(SERVICOS_PEDIDOS)
    for (const c of daBase) expect(servicos.filter((s) => s.categoriaId === c.id).length, c.nome).toBeGreaterThanOrEqual(5)
  })

  it('não traz tempo nem valor definidos', () => {
    for (const s of servicos) expect([s.tempoMinutos, s.preco]).toEqual([null, null])
    const ids = servicos.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('marcas e modelos', () => {
  it('não tem modelos repetidos na mesma marca', () => {
    for (const [marca, modelos] of Object.entries(MARCAS)) expect(new Set(modelos).size, marca).toBe(modelos.length)
  })
})
