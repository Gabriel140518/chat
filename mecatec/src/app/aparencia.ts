/** Deriva da cor escolhida os tons da interface, garantindo contraste de leitura. */
import { DESTAQUE_PADRAO } from '@/config/padroes'
import { corValida, legivelSobre } from '@/domain/cores'

export const CORES_SUGERIDAS = [
  { nome: 'Dourado', cor: DESTAQUE_PADRAO },
  { nome: 'Prata', cor: '#C7CBD0' },
  { nome: 'Azul elétrico', cor: '#2F8FFF' },
  { nome: 'Laranja', cor: '#F47A1F' },
  { nome: 'Vermelho', cor: '#E5383B' },
  { nome: 'Verde', cor: '#1FA971' },
]

export function aplicarAparencia(destaque: string) {
  const cor = corValida(destaque) ? destaque : DESTAQUE_PADRAO
  const raiz = document.documentElement.style
  raiz.setProperty('--destaque-puro', cor)
  // Legível até sobre a superfície mais clara, a dos itens pressionados.
  raiz.setProperty('--destaque-texto', legivelSobre(cor, '#24272D', 5))
}
