/**
 * Lê o CCMEI ou o comprovante do CNPJ em PDF ou foto. Tudo acontece no aparelho: o
 * arquivo não é enviado a nenhum servidor nem fica guardado depois da leitura.
 */
import { type DadosImportados, interpretarPalavras, type Palavra } from '@/domain/documentoEmpresa'

export type Progresso = (texto: string, parte: number) => void

const LADO_IDEAL = 2200

async function palavrasDaImagem(imagem: HTMLCanvasElement, progresso: Progresso): Promise<Palavra[]> {
  progresso('Preparando o leitor', 0.05)
  const { createWorker } = await import('tesseract.js')
  const base = new URL('ocr/', document.baseURI).href
  const leitor = await createWorker('por', 1, {
    workerPath: `${base}worker.min.js`,
    corePath: `${base}tesseract-core-simd-lstm.wasm.js`,
    langPath: base.replace(/\/$/, ''),
    workerBlobURL: false,
    logger: (m) => m.status === 'recognizing text' && progresso('Lendo o documento', 0.2 + m.progress * 0.8),
  })
  try {
    const { data } = await leitor.recognize(imagem, {}, { blocks: true })
    return (data.blocks ?? [])
      .flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)))
      .map((w) => ({ texto: w.text, x0: w.bbox.x0, x1: w.bbox.x1, y0: w.bbox.y0, y1: w.bbox.y1 }))
  } finally {
    await leitor.terminate()
  }
}

/** Leva a foto ao tamanho em que o leitor acerta mais. */
async function comoCanvas(arquivo: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(arquivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const escala = Math.min(3, LADO_IDEAL / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * escala)
    canvas.height = Math.round(img.naturalHeight * escala)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function palavrasDoPdf(arquivo: Blob, progresso: Progresso): Promise<Palavra[]> {
  progresso('Abrindo o PDF', 0.1)
  const [pdfjs, { default: trabalhador }] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')])
  pdfjs.GlobalWorkerOptions.workerSrc = trabalhador
  const tarefa = pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) })
  const pdf = await tarefa.promise
  try {
    const palavras: Palavra[] = []
    let topoDaPagina = 0
    for (let n = 1; n <= Math.min(pdf.numPages, 3); n++) {
      const pagina = await pdf.getPage(n)
      const { height } = pagina.getViewport({ scale: 1 })
      for (const item of (await pagina.getTextContent()).items) {
        if (!('str' in item) || !item.str.trim()) continue
        const [, , , , x, y] = item.transform as [number, number, number, number, number, number]
        const y1 = topoDaPagina + height - y
        for (const m of item.str.matchAll(/\S+/g)) {
          const x0 = x + (m.index / item.str.length) * item.width
          palavras.push({ texto: m[0], x0, x1: x0 + (m[0].length / item.str.length) * item.width, y0: y1 - item.height, y1 })
        }
      }
      topoDaPagina += height
    }
    if (palavras.length > 12) return palavras
    // PDF digitalizado: não tem texto, só a foto da página.
    const pagina = await pdf.getPage(1)
    const original = pagina.getViewport({ scale: 1 })
    const viewport = pagina.getViewport({ scale: LADO_IDEAL / Math.max(original.width, original.height) })
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(viewport.width)
    canvas.height = Math.round(viewport.height)
    await pagina.render({ canvas, viewport }).promise
    return await palavrasDaImagem(canvas, progresso)
  } finally {
    await tarefa.destroy()
  }
}

export async function lerDocumento(arquivo: File, progresso: Progresso): Promise<DadosImportados> {
  const pdf = arquivo.type === 'application/pdf' || /\.pdf$/i.test(arquivo.name)
  return interpretarPalavras(pdf ? await palavrasDoPdf(arquivo, progresso) : await palavrasDaImagem(await comoCanvas(arquivo), progresso))
}
