/**
 * Plugin do Vite que:
 *  1. publica em /ocr os arquivos do leitor de imagens (tesseract), sem depender de CDN;
 *  2. gera o Service Worker com a lista exata de arquivos e uma versão calculada do conteúdo;
 *  3. grava na página a política de segurança: nada é carregado nem enviado para fora.
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

const OCR: Record<string, string> = {
  'worker.min.js': 'node_modules/tesseract.js/dist/worker.min.js',
  'tesseract-core-simd-lstm.wasm.js': 'node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  'por.traineddata.gz': 'node_modules/@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz',
}

/** Baixados sob demanda (ou só pelo iOS na instalação): ficam fora do pré-carregamento. */
const FORA_DO_PRECACHE = [/^splash\//, /^ocr\//, /\.map$/, /^sw\.js$/, /^\./]

const POLITICA = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

function listar(dir: string, base = dir): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const completo = path.join(dir, item.name)
    return item.isDirectory() ? listar(completo, base) : [path.relative(base, completo).split(path.sep).join('/')]
  })
}

export function pwa(): Plugin {
  let raiz = process.cwd()
  let saida = 'dist'
  return {
    name: 'mecatec-pwa',
    configResolved(config) {
      raiz = config.root
      saida = path.resolve(config.root, config.build.outDir)
    },
    transformIndexHtml: {
      order: 'post',
      handler: (html, { server }) => (server ? html : html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${POLITICA}" />`)),
    },
    configureServer(servidor) {
      servidor.middlewares.use((req, res, next) => {
        const nome = req.url?.split('?')[0]?.match(/\/ocr\/([\w.-]+)$/)?.[1]
        const origem = nome ? OCR[nome] : undefined
        if (!origem) return next()
        res.setHeader('Content-Type', nome!.endsWith('.js') ? 'text/javascript' : 'application/octet-stream')
        fs.createReadStream(path.join(raiz, origem)).pipe(res)
      })
    },
    closeBundle() {
      if (!fs.existsSync(saida)) return
      fs.mkdirSync(path.join(saida, 'ocr'), { recursive: true })
      for (const [nome, origem] of Object.entries(OCR)) {
        fs.copyFileSync(path.join(raiz, origem), path.join(saida, 'ocr', nome))
      }
      const arquivos = listar(saida).filter((a) => !FORA_DO_PRECACHE.some((r) => r.test(a))).sort()
      const hash = createHash('sha256')
      for (const a of arquivos) hash.update(a).update(fs.readFileSync(path.join(saida, a)))
      const versao = hash.digest('hex').slice(0, 12)
      const modelo = fs.readFileSync(path.join(raiz, 'src/pwa/sw.js'), 'utf8')
      fs.writeFileSync(
        path.join(saida, 'sw.js'),
        modelo.replace("'__VERSAO__'", JSON.stringify(versao)).replace("['__ARQUIVOS__']", JSON.stringify(arquivos)),
      )
    },
  }
}
