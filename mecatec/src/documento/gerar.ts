/** Transforma o documento em imagens PNG de alta resolução. */
import emblema from '@/assets/brand/emblema-anterior.webp'
import assinatura from '@/assets/brand/horizontal-assinatura-prata.svg?raw'
import horizontal from '@/assets/brand/horizontal-institucional-prata.svg?raw'
import type { Configuracoes, DocumentoOrcamento } from '@/domain/tipos'
import { FAMILIAS } from './desenho'
import { diagramar, LARGURA, type Recursos } from './diagramar'
import { criarTema } from './tema'

export interface PaginaGerada {
  arquivo: File
  largura: number
  altura: number
}

/** 2160 px de largura: nítido na tela e ainda dentro do limite de canvas do iPhone. */
const ESCALA = 2
const PESOS = { texto: [400, 500, 600, 700], display: [300, 600], mono: [500, 700] }

async function carregarFontes() {
  const pedidos = (Object.keys(PESOS) as (keyof typeof PESOS)[]).flatMap((f) => PESOS[f].map((p) => document.fonts.load(`${p} 24px ${FAMILIAS[f]}`, 'Açã0123')))
  const carregadas = await Promise.all(pedidos)
  if (carregadas.some((c) => !c.length)) throw new Error('As fontes do documento não carregaram.')
}

async function carregarImagem(src: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

/** O Safari rasteriza o SVG no tamanho declarado: aumentar antes evita borrão. */
async function carregarSvg(texto: string, largura: number): Promise<{ img: HTMLImageElement; largura: number; altura: number }> {
  const [, , l = '1', a = '1'] = texto.match(/viewBox="([^"]+)"/)?.[1]?.split(/[\s,]+/) ?? []
  const altura = Math.round((largura * Number(a)) / Number(l))
  const fixo = texto.replace(/<svg /, `<svg width="${largura}" height="${altura}" `)
  const img = await carregarImagem(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(fixo)}`)
  return { img, largura, altura }
}

async function carregarRecursos({ logotipo }: Configuracoes): Promise<Recursos> {
  const proprio = logotipo.modo === 'proprio' && logotipo.imagem
  if (proprio || logotipo.modo === 'emblema') {
    const img = await carregarImagem(proprio || emblema)
    return { logo: img, logoLargura: img.naturalWidth, logoAltura: img.naturalHeight }
  }
  const { img, largura, altura } = await carregarSvg(logotipo.modo === 'assinatura' ? assinatura : horizontal, 1200)
  return { logo: img, logoLargura: largura, logoAltura: altura }
}

/** Nome sem acentos nem espaços, seguro em qualquer aplicativo. */
export function nomeDoArquivo(doc: DocumentoOrcamento, pagina: number, paginas: number): string {
  const numero = doc.demonstracao ? 'DEMONSTRACAO' : String(doc.numero).padStart(5, '0')
  const versao = doc.versao > 1 ? `-v${doc.versao}` : ''
  const parte = paginas > 1 ? `-pagina-${pagina}-de-${paginas}` : ''
  return `MECATEC-Orcamento-${numero}${versao}${parte}.png`
}

export async function gerarImagens(doc: DocumentoOrcamento, config: Configuracoes): Promise<PaginaGerada[]> {
  const [recursos] = await Promise.all([carregarRecursos(config), carregarFontes()])
  const tema = criarTema(config.cores.destaque, config.cores.documento)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Este navegador não permite gerar a imagem.')
  const paginas = diagramar(ctx, doc, tema, recursos)
  const geradas: PaginaGerada[] = []
  for (const [i, pagina] of paginas.entries()) {
    canvas.width = LARGURA * ESCALA
    canvas.height = pagina.altura * ESCALA
    ctx.setTransform(ESCALA, 0, 0, ESCALA, 0, 0)
    ctx.imageSmoothingQuality = 'high'
    pagina.desenhar(ctx)
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'))
    if (!blob) throw new Error('Não foi possível montar a imagem. Feche outros aplicativos e tente de novo.')
    geradas.push({
      arquivo: new File([blob], nomeDoArquivo(doc, i + 1, paginas.length), { type: 'image/png' }),
      largura: canvas.width,
      altura: canvas.height,
    })
  }
  // Libera a memória do canvas na hora: o iPhone limita o total por página.
  canvas.width = canvas.height = 0
  return geradas
}
