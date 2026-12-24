import { comOpacidade, legivelSobre } from '@/domain/cores'

/** Paleta da marca para as partes sempre escuras: cabeçalho, total e rodapé. */
export const ESCURO = { preto: '#08090B', grafite: '#17191D', texto: '#F7F7F5', suave: '#C7CBD0', fraca: '#9BA1A9' }

export interface Tema {
  papel: string
  zebra: string
  linha: string
  tinta: string
  suave: string
  fraca: string
  /** Cabeçalho das tabelas. */
  faixa: string
  /** Cor de destaque como foi escolhida: fios e lâminas. */
  destaque: string
  /** A mesma cor, legível em letra pequena sobre o papel e sobre o preto. */
  sobrePapel: string
  sobrePreto: string
  desconto: string
}

export function criarTema(destaque: string, modo: 'claro' | 'grafite'): Tema {
  const comum = { destaque, sobrePreto: legivelSobre(destaque, ESCURO.grafite, 5.5) }
  return modo === 'claro'
    ? { ...comum, papel: '#FFFFFF', zebra: '#F5F5F3', linha: '#DDDEDF', tinta: '#08090B', suave: '#3E424A', fraca: '#63676F', faixa: ESCURO.grafite, sobrePapel: legivelSobre(destaque, '#FFFFFF', 5), desconto: '#1B7A45' }
    : { ...comum, papel: '#0E0F12', zebra: '#14161A', linha: '#2D3138', tinta: ESCURO.texto, suave: ESCURO.suave, fraca: ESCURO.fraca, faixa: '#262A30', sobrePapel: legivelSobre(destaque, '#14161A', 5.5), desconto: '#74C893' }
}

export const MARCA_DAGUA = (tema: Tema) => comOpacidade(tema.papel === '#FFFFFF' ? '#C22B34' : '#FF7A82', 0.1)
