/** Deriva da cor escolhida os tons da interface, garantindo contraste de leitura. */
import { DESTAQUE_PADRAO } from '@/config/padroes'
import { corValida, legivelSobre, misturar } from '@/domain/cores'

export const CORES_SUGERIDAS = [
  { nome: 'Azul elétrico', cor: DESTAQUE_PADRAO },
  { nome: 'Laranja mecânico', cor: '#F47A1F' },
  { nome: 'Vermelho freio', cor: '#E5383B' },
  { nome: 'Verde bancada', cor: '#1FA971' },
  { nome: 'Amarelo guincho', cor: '#E0A100' },
  { nome: 'Aço', cor: '#7C8DA3' },
]

export function aplicarAparencia(destaque: string) {
  const cor = corValida(destaque) ? destaque : DESTAQUE_PADRAO
  const raiz = document.documentElement.style
  raiz.setProperty('--destaque-puro', cor)
  raiz.setProperty('--destaque-texto', legivelSobre(cor, '#232C39', 5))
  // Fundo de botão com texto branco.
  raiz.setProperty('--destaque-acao', legivelSobre(cor, '#FFFFFF', 5))
  raiz.setProperty('--destaque-escuro', misturar(legivelSobre(cor, '#FFFFFF', 5), '#05070B', 0.6))
}
