/** Transforma o catálogo compacto em registros prontos para o banco. */
import type { Categoria, Instante, Peca, Servico } from '@/domain/tipos'
import { identificar, montarCodigo } from './modelo'
import { CATALOGO_PECAS } from './pecas'
import { CATALOGO_SERVICOS } from './servicos'

export interface Catalogo {
  categorias: Categoria[]
  pecas: Peca[]
  servicos: Servico[]
}

export function construirCatalogo(agora: Instante): Catalogo {
  const carimbo = { base: true, usos: 0, criadoEm: agora, atualizadoEm: agora }
  const categorias: Categoria[] = [
    ...CATALOGO_PECAS.map((c, ordem): Categoria => ({
      id: c.id, tipo: 'peca', nome: c.nome, prefixo: c.prefixo, icone: c.icone, ordem, base: true,
      subcategorias: c.grupos.map((g) => g.subcategoria),
    })),
    ...CATALOGO_SERVICOS.map((c, ordem): Categoria => ({
      id: c.id, tipo: 'servico', nome: c.nome, prefixo: '', icone: c.icone, ordem, base: true, subcategorias: [],
    })),
  ]
  const pecas = CATALOGO_PECAS.flatMap((c) => {
    let sequencia = 0
    return c.grupos.flatMap((g) =>
      g.itens.map(([nome, unidade, descricao, sinonimos = '', d = {}]): Peca => ({
        id: identificar('pc', nome),
        nome,
        categoriaId: c.id,
        subcategoria: g.subcategoria,
        codigoInterno: montarCodigo(c.prefixo, ++sequencia),
        codigoOEM: '',
        codigoFabricante: '',
        marca: '',
        descricao,
        aplicacao: d.aplicacao ?? g.aplicacao,
        aplicacoes: [],
        unidade,
        medida: d.medida ?? '',
        rosca: d.rosca ?? '',
        diametro: d.diametro ?? '',
        custo: null,
        preco: null,
        fornecedorId: '',
        observacoes: d.observacoes ?? '',
        sinonimos,
        temFoto: false,
        ...carimbo,
      })),
    )
  })
  const servicos = CATALOGO_SERVICOS.flatMap((c) =>
    c.itens.map(([nome, descricao, sinonimos = '']): Servico => ({
      id: identificar('sv', nome), nome, descricao, categoriaId: c.id, tempoMinutos: null, preco: null, observacoes: '', sinonimos, ...carimbo,
    })),
  )
  return { categorias, pecas, servicos }
}
