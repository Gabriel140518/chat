/** Formato compacto em que o catálogo inicial é escrito. */
export interface Detalhes {
  medida?: string
  rosca?: string
  diametro?: string
  aplicacao?: string
  observacoes?: string
}

/** Nome, unidade, descrição técnica, termos de busca e detalhes. */
export type LinhaPeca = [nome: string, unidade: string, descricao: string, sinonimos?: string, detalhes?: Detalhes]

export interface GrupoPecas {
  subcategoria: string
  aplicacao: string
  itens: LinhaPeca[]
}

export interface CategoriaPecas {
  id: string
  prefixo: string
  nome: string
  icone: string
  grupos: GrupoPecas[]
}

export const grupo = (subcategoria: string, aplicacao: string, itens: LinhaPeca[]): GrupoPecas => ({ subcategoria, aplicacao, itens })

export const UNIDADES: Record<string, string> = {
  un: 'Unidade',
  par: 'Par',
  jg: 'Jogo',
  kit: 'Kit',
  L: 'Litro',
  m: 'Metro',
  kg: 'Quilo',
  fr: 'Frasco',
  tb: 'Tubo',
  cx: 'Caixa',
  sv: 'Serviço',
  h: 'Hora',
}

/** Identificador estável: depende só do nome, então a ordem do catálogo pode mudar. */
export const identificar = (prefixo: string, nome: string) =>
  `${prefixo}-${nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/["”]/g, 'pol')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}`

export const montarCodigo = (prefixo: string, sequencia: number) => `${prefixo}-${String(sequencia).padStart(3, '0')}`
