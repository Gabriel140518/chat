/**
 * Gera, a partir dos originais em /brand, os ícones do aplicativo e as telas de
 * abertura do iPhone. Uso: npm run marca
 * Só é preciso rodar de novo quando a marca mudar: os arquivos gerados são versionados.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import UPNG from 'upng-js'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ler = (arquivo, mime) =>
  `data:${mime};base64,${fs.readFileSync(path.join(raiz, 'brand', arquivo)).toString('base64')}`

// O ícone oficial ocupa o quadrado inteiro e deixa o símbolo na área segura: serve também de maskable.
const icone = ler('icone-aplicativo.svg', 'image/svg+xml')
const logotipo = ler('principal-assinatura-metalico.svg', 'image/svg+xml')

const ICONES = [
  ['icons/apple-touch-icon-120.png', 120, icone],
  ['icons/apple-touch-icon-152.png', 152, icone],
  ['icons/apple-touch-icon-167.png', 167, icone],
  ['icons/apple-touch-icon.png', 180, icone],
  ['icons/favicon-32.png', 32, icone],
  ['icons/icon-192.png', 192, icone],
  ['icons/icon-512.png', 512, icone],
  ['icons/icon-maskable-512.png', 512, icone],
]

/** Largura e altura em pontos, densidade e modelos atendidos (retrato). */
export const TELAS = [
  [375, 667, 2], // SE 2 e 3, 8
  [414, 736, 3], // 8 Plus
  [375, 812, 3], // X, XS, 11 Pro, 12 mini, 13 mini
  [414, 896, 2], // XR, 11
  [414, 896, 3], // XS Max, 11 Pro Max
  [390, 844, 3], // 12, 13, 14, 16e
  [428, 926, 3], // 12 e 13 Pro Max, 14 Plus
  [393, 852, 3], // 14 Pro, 15, 16
  [430, 932, 3], // 14 Pro Max, 15 Plus, 16 Plus
  [402, 874, 3], // 16 Pro, 17, 17 Pro
  [420, 912, 3], // Air
  [440, 956, 3], // 16 Pro Max, 17 Pro Max
]

const navegador = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
)

for (const [destino, lado, origem] of ICONES) {
  const pagina = await navegador.newPage({ viewport: { width: lado, height: lado } })
  await pagina.setContent(
    `<style>*{margin:0}body{background:#08090B}img{display:block;width:${lado}px;height:${lado}px}</style><img src="${origem}">`,
  )
  await pagina.locator('img').evaluate((img) => img.decode())
  await pagina.screenshot({ path: path.join(raiz, 'public', destino) })
  await pagina.close()
}

for (const [w, h, dpr] of TELAS) {
  const pagina = await navegador.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr })
  // Mesmo fundo e mesma posição da abertura em index.html, para a transição não "piscar".
  await pagina.setContent(
    `<style>*{margin:0}body{height:${h}px;background:#08090B;display:grid;place-items:center}img{width:min(76vw,320px)}</style><img src="${logotipo}">`,
  )
  await pagina.locator('img').evaluate((img) => img.decode())
  // Paleta de 255 cores: um terço do tamanho, sem perda visível.
  const imagem = UPNG.decode(await pagina.screenshot())
  const compactada = UPNG.encode([UPNG.toRGBA8(imagem)[0]], imagem.width, imagem.height, 255)
  fs.writeFileSync(path.join(raiz, 'public', 'splash', `splash-${w}x${h}@${dpr}x.png`), Buffer.from(compactada))
  await pagina.close()
}

await navegador.close()
fs.copyFileSync(path.join(raiz, 'brand', 'icone-aplicativo.svg'), path.join(raiz, 'public', 'icons', 'favicon.svg'))
console.log(`Marca gerada: ${ICONES.length} ícones e ${TELAS.length} telas de abertura.`)
