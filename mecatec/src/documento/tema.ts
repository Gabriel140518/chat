import { comOpacidade, legivelSobre, misturar } from '@/domain/cores'

export interface Tema {
  papel: string
  painel: string
  zebra: string
  linha: string
  tinta: string
  suave: string
  fraca: string
  destaque: string
  /** Faixa do título e cabeçalho das tabelas. */
  faixa: [string, string]
  sobreFaixa: string
  placa: [string, string, string]
  desconto: string
}

/** O cabeçalho é sempre escuro, para o logotipo aparecer como foi desenhado. */
export const ESCURO = { topo: '#161D27', base: '#080B10', texto: '#FFFFFF', suave: '#C3CDD9', fraca: '#93A1B3' }

export function criarTema(destaque: string, modo: 'claro' | 'grafite'): Tema {
  const faixa: [string, string] = [misturar(destaque, '#020A1E', 0.62), misturar(destaque, '#020714', 0.86)]
  const comum = {
    faixa,
    sobreFaixa: legivelSobre(misturar(destaque, '#FFFFFF', 0.45), faixa[0], 6),
    placa: [misturar(destaque, '#03123A', 0.5), misturar(destaque, '#020A22', 0.8), '#01050F'] as Tema['placa'],
  }
  return modo === 'claro'
    ? {
        ...comum, papel: '#FFFFFF', painel: '#F4F6F9', zebra: '#F7F9FB', linha: '#D8DFE7', tinta: '#0E131A', suave: '#465262', fraca: '#5F6C7D',
        destaque: legivelSobre(destaque, '#F4F6F9', 5), desconto: '#1B7A45',
      }
    : {
        ...comum, papel: '#0E1218', painel: '#161C25', zebra: '#131820', linha: '#2B3442', tinta: '#F4F6F9', suave: '#C3CDD9', fraca: '#98A5B6',
        destaque: legivelSobre(destaque, '#161C25', 6), desconto: '#5ED69A',
      }
}

export const MARCA_DAGUA = (tema: Tema) => comOpacidade(tema.papel === '#FFFFFF' ? '#C22B34' : '#FF7A82', 0.1)
