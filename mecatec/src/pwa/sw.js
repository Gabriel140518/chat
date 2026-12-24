/**
 * Service Worker do MECATEC. Guarda o aplicativo inteiro na primeira visita e passa a
 * abri-lo do próprio aparelho, com ou sem internet. A versão e a lista de arquivos são
 * preenchidas na compilação (scripts/vite-pwa.ts).
 */
const VERSAO = '__VERSAO__'
const ARQUIVOS = ['__ARQUIVOS__']
const PREFIXO = 'mecatec-'
const CACHE = PREFIXO + VERSAO
/** Leitor de documentos: grande e raro, só é guardado depois do primeiro uso. */
const CACHE_OCR = `${PREFIXO}ocr`

/** Nome com resumo do conteúdo: se o nome é igual, o arquivo é igual. */
const imutavel = (caminho) => /^assets\/.+-[\w-]{8,}\.\w+$/.test(caminho)

async function guardar(cache, caminho) {
  const fixo = imutavel(caminho)
  // Em uma atualização, só baixa o que mudou.
  const antigo = fixo && (await caches.match(caminho, { ignoreVary: true }))
  // A versão no endereço impede que um servidor intermediário entregue a página antiga.
  const resposta = antigo || (await (fixo ? fetch(caminho) : fetch(`${caminho}?v=${VERSAO}`, { cache: 'reload' })))
  if (!resposta.ok) throw new Error(`${resposta.status} em ${caminho}`)
  // O Safari recusa páginas guardadas a partir de um redirecionamento.
  const limpa = resposta.redirected ? new Response(await resposta.blob(), { headers: resposta.headers }) : resposta
  await cache.put(caminho, limpa)
}

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => Promise.all(ARQUIVOS.map((a) => guardar(cache, a)))))
})

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      for (const nome of await caches.keys()) {
        if (nome.startsWith(PREFIXO) && nome !== CACHE && nome !== CACHE_OCR) await caches.delete(nome)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (evento) => {
  if (evento.data === 'ativar') self.skipWaiting()
})

async function responder(pedido) {
  const cache = await caches.open(CACHE)
  if (pedido.mode === 'navigate') return (await cache.match('index.html')) || fetch(pedido)
  const guardado = await cache.match(pedido, { ignoreSearch: true, ignoreVary: true })
  if (guardado) return guardado
  if (!new URL(pedido.url).pathname.includes('/ocr/')) return fetch(pedido)
  const ocr = await caches.open(CACHE_OCR)
  const leitor = await ocr.match(pedido, { ignoreVary: true })
  if (leitor) return leitor
  const resposta = await fetch(pedido)
  if (resposta.ok) await ocr.put(pedido, resposta.clone())
  return resposta
}

self.addEventListener('fetch', (evento) => {
  const { request } = evento
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  evento.respondWith(responder(request))
})
