/**
 * Saída das imagens do aplicativo. No iPhone, a folha de compartilhamento do sistema é
 * o caminho para o WhatsApp e também para "Salvar Imagem" na Fototeca.
 */
import { formatarMoeda } from '@/domain/dinheiro'
import { formatarNumero } from '@/domain/orcamento'
import type { DocumentoOrcamento } from '@/domain/tipos'
import { formatarData } from '@/domain/validacao'

/**
 * - concluido: a folha do sistema foi encerrada com uma ação, o que não garante o envio;
 * - cancelado: a pessoa fechou a folha;
 * - indisponivel: o navegador não compartilha arquivos.
 */
export type ResultadoCompartilhar = 'concluido' | 'cancelado' | 'indisponivel'

export function podeCompartilhar(arquivos: File[]): boolean {
  try {
    return typeof navigator.share === 'function' && Boolean(navigator.canShare?.({ files: arquivos }))
  } catch {
    return false
  }
}

/** Precisa ser chamada direto no toque, com os arquivos já prontos: exigência do iOS. */
export async function compartilharArquivos(arquivos: File[]): Promise<ResultadoCompartilhar> {
  if (!podeCompartilhar(arquivos)) return 'indisponivel'
  try {
    // Só arquivos: com texto junto, o WhatsApp do iPhone pode descartar a imagem.
    await navigator.share({ files: arquivos })
    return 'concluido'
  } catch (erro) {
    if (erro instanceof DOMException && erro.name === 'AbortError') return 'cancelado'
    throw erro
  }
}

export function baixarArquivos(arquivos: File[]) {
  arquivos.forEach((arquivo, i) => {
    // Um intervalo entre os downloads evita que o navegador descarte os seguintes.
    setTimeout(() => {
      const url = URL.createObjectURL(arquivo)
      const a = document.createElement('a')
      a.href = url
      a.download = arquivo.name
      document.body.append(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    }, i * 400)
  })
}

export const ehIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Mensagem pronta para quem não consegue compartilhar a imagem direto. */
export function mensagemDoOrcamento(doc: DocumentoOrcamento): string {
  const veiculo = doc.veiculo ? ` para ${[doc.veiculo.marca, doc.veiculo.modelo].filter(Boolean).join(' ')}` : ''
  return [
    `Olá, ${doc.cliente.nome.split(' ')[0]}! Segue o orçamento ${formatarNumero(doc.numero, doc.demonstracao)}${veiculo}.`,
    `Total: ${formatarMoeda(doc.totais.total).replace(/\u00A0/g, ' ')}. Válido até ${formatarData(doc.validade)}.`,
  ].join('\n')
}
