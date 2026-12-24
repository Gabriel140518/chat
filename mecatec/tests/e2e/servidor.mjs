/**
 * Servidor dos testes de ponta a ponta. Publica a pasta dist/ como o GitHub Pages:
 * dentro de um subcaminho, com cache de 10 minutos e 404 para o que não existe.
 *
 * Cada teste usa um endereço só dele (/t-xxxx/) e pode, sem afetar os outros:
 *  - derrubar a conexão, como um iPhone sem sinal;
 *  - publicar uma versão nova do aplicativo.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

export const PORTA = 4179
const RAIZ = path.resolve(import.meta.dirname, '../../dist')
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.gz': 'application/gzip',
}

/** @type {Map<string, { ligado: boolean, versao: number }>} */
const enderecos = new Map()
const estadoDe = (nome) => enderecos.get(nome) ?? { ligado: true, versao: 1 }

function publicar(nome, versao) {
  const arquivo = path.join(RAIZ, nome)
  if (!arquivo.startsWith(RAIZ) || !fs.existsSync(arquivo) || !fs.statSync(arquivo).isFile()) return null
  const corpo = fs.readFileSync(arquivo)
  if (versao === 1) return corpo
  if (nome === 'sw.js') return corpo.toString().replace(/const VERSAO = "(\w+)"/, `const VERSAO = "$1v${versao}"`)
  if (nome === 'index.html') return corpo.toString().replace('</head>', `<meta name="versao-de-teste" content="${versao}"></head>`)
  return corpo
}

http
  .createServer((pedido, resposta) => {
    const url = new URL(pedido.url ?? '/', 'http://localhost')
    const [, endereco = '', ...resto] = decodeURIComponent(url.pathname).split('/')
    if (endereco === '_controle') {
      const nome = resto[0] ?? ''
      const estado = { ...estadoDe(nome) }
      if (url.searchParams.has('ligado')) estado.ligado = url.searchParams.get('ligado') === 'sim'
      if (url.searchParams.has('versao')) estado.versao = Number(url.searchParams.get('versao'))
      enderecos.set(nome, estado)
      resposta.writeHead(200).end('ok')
      return
    }
    const { ligado, versao } = estadoDe(endereco)
    if (!ligado) {
      pedido.socket.destroy()
      return
    }
    const nome = resto.join('/') || 'index.html'
    const corpo = publicar(nome, versao)
    if (corpo === null) {
      resposta.writeHead(404).end('404')
      return
    }
    resposta.writeHead(200, {
      'Content-Type': TIPOS[path.extname(nome)] ?? 'application/octet-stream',
      'Cache-Control': 'max-age=600',
      Vary: 'Accept-Encoding',
    })
    resposta.end(corpo)
  })
  .listen(PORTA, () => console.log(`Aplicativo de teste em http://localhost:${PORTA}/t-manual/`))
