import type { Configuracoes } from '@/domain/tipos'
import { EMPRESA_INICIAL } from './empresa'

/** Dourado champanhe da paleta oficial. */
export const DESTAQUE_PADRAO = '#C6A66A'

/**
 * Ponto de partida das configurações. Só há valor onde o pedido definiu um texto ou
 * onde o aplicativo não funciona sem ele (validade). Condições de pagamento, garantia,
 * margem e hora técnica ficam em branco até a oficina decidir.
 */
export function configuracoesPadrao(): Configuracoes {
  return {
    id: 'app',
    empresa: structuredClone(EMPRESA_INICIAL),
    logotipo: { modo: 'horizontal', imagem: '' },
    cores: { destaque: DESTAQUE_PADRAO, documento: 'claro' },
    orcamento: {
      validadeDias: 10,
      pagamento: '',
      garantia: '',
      mensagem: 'Agradecemos a preferência e a confiança.',
      frase: 'MECATEC — Precisão, confiança e qualidade em cada serviço.',
      proximoNumero: 1,
      mostrarCodigo: false,
    },
    precos: { margem: null, modo: 'markup', horaTecnica: null },
  }
}
