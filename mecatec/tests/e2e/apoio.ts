/** Passos que os testes repetem, escritos como a pessoa usa o aplicativo. */
import { expect, test as base, type Locator, type Page } from '@playwright/test'

export { expect }

export interface Aplicativo {
  pagina: Page
  /** Endereço exclusivo deste teste. */
  endereco: string
  /** Vai para uma tela sem recarregar o aplicativo. */
  ir: (rota: string) => Promise<void>
  /** Corta ou religa a conexão, como um iPhone sem sinal. */
  internet: (ligada: boolean) => Promise<void>
  publicarVersao: (versao: number) => Promise<void>
}

/** Páginas cuja conexão o próprio teste cortou. */
const semConexao = new WeakSet<Page>()

export const test = base.extend<{ app: Aplicativo; erros: string[] }>({
  /** Qualquer erro no console reprova o teste. */
  erros: [
    async ({ page, browserName }, usar) => {
      const erros: string[] = []
      page.on('console', (m) => {
        // O WebKit registra cada pedido que falha por falta de conexão e cada busca de versão
        // nova que não deu certo. O aplicativo trata as duas situações.
        const esperado = browserName === 'webkit' && m.text().startsWith('Failed to load resource') && (semConexao.has(page) || m.location().url.endsWith('/sw.js'))
        if (m.type() === 'error' && !esperado) erros.push(`${m.text()} ${m.location().url}`.trim())
      })
      page.on('pageerror', (e) => erros.push(e.stack ?? e.message))
      await usar(erros)
      expect(erros, 'erros no console').toEqual([])
    },
    { auto: true },
  ],
  app: async ({ page, context, browserName, baseURL, request }, usar) => {
    // Endereço novo a cada execução: o servidor pode ter ficado ligado desde a rodada anterior.
    const nome = `t-${crypto.randomUUID().slice(0, 13)}`
    const endereco = `${baseURL}${nome}/`
    const controlar = (parametros: string) => request.get(`${baseURL}_controle/${nome}?${parametros}`)
    await page.goto(endereco)
    // No iPhone, a primeira tela ensina a instalar; a segunda confere os dados da empresa.
    await page.getByRole('button', { name: 'Usar no navegador por enquanto' }).click()
    await page.getByRole('button', { name: 'ESTÁ TUDO CERTO' }).click()
    await expect(page.getByRole('button', { name: 'NOVO ORÇAMENTO', exact: true })).toBeVisible()
    await usar({
      pagina: page,
      endereco,
      ir: (rota) => page.evaluate((r) => void (location.hash = r), rota),
      internet: async (ligada) => {
        semConexao[ligada ? 'delete' : 'add'](page)
        await controlar(`ligado=${ligada ? 'sim' : 'nao'}`)
        // No WebKit, o modo offline do Playwright recusa até a página que o Service Worker
        // entrega do aparelho. Lá, vale só o servidor fora do ar, que é a falha real.
        if (browserName === 'chromium') await context.setOffline(!ligada)
      },
      publicarVersao: async (versao) => void (await controlar(`versao=${versao}`)),
    })
  },
})

export const total = (p: Page) => p.locator('[data-teste="total"]')

/** Compara um valor em reais sem se importar com os espaços especiais da formatação. */
export async function esperarReais(alvo: Locator, texto: string) {
  await expect(alvo).toHaveText(new RegExp(`^${texto.replace(/[.$]/g, '\\$&').replace(/ /g, '\\s')}$`))
}

export async function preencherCliente(p: Page, nome: string, telefone: string) {
  await p.getByLabel('Nome completo').fill(nome)
  await p.getByLabel('Telefone', { exact: true }).fill(telefone)
  await p.getByRole('button', { name: 'Salvar cliente' }).click()
  await expect(p.getByRole('dialog')).toBeHidden()
}

export async function preencherVeiculo(p: Page, v: { placa: string; marca: string; modelo: string; ano?: string; motor?: string; km?: string }) {
  await p.getByLabel('Placa').fill(v.placa)
  await p.getByLabel('Marca', { exact: true }).fill(v.marca)
  await p.getByLabel('Modelo', { exact: true }).fill(v.modelo)
  if (v.ano) await p.getByLabel('Ano de fabricação').fill(v.ano)
  if (v.motor) await p.getByLabel('Motorização').fill(v.motor)
  if (v.km) await p.getByLabel('Quilometragem').fill(v.km)
  await p.getByRole('button', { name: 'Salvar veículo' }).click()
  await expect(p.getByRole('dialog')).toBeHidden()
}

/** Abre um orçamento novo com cliente e veículo, já na etapa das peças. */
export async function comecarOrcamento(p: Page, nome = 'Cliente de Teste') {
  await p.getByRole('button', { name: 'NOVO ORÇAMENTO', exact: true }).click()
  await p.getByRole('button', { name: 'Cadastrar novo cliente' }).click()
  await preencherCliente(p, nome, '33999990000')
  await p.getByRole('button', { name: 'Cadastrar veículo' }).click()
  await preencherVeiculo(p, { placa: 'TST1A23', marca: 'Fiat', modelo: 'Strada', ano: '2020', motor: '1.4 8V Fire', km: '78500' })
  await expect(p.getByLabel('Buscar peça')).toBeVisible()
}

interface Item {
  nome: string
  /** Só números, dos centavos para cima, como se digita no aplicativo. */
  preco: string
  quantidade?: string
  desconto?: { tipo: '%' | 'R$'; valor: string }
}

/** Inclui um item avulso, sem cadastro prévio, na etapa aberta. */
export async function incluirAvulso(p: Page, tipo: 'peca' | 'servico', item: Item) {
  await p.getByLabel(tipo === 'peca' ? 'Buscar peça' : 'Buscar serviço').fill(item.nome)
  await p.getByRole('button', { name: `Usar “${item.nome}”` }).click()
  await preencherItem(p, tipo, item)
}

export async function preencherItem(p: Page, tipo: 'peca' | 'servico', item: Omit<Item, 'nome'>) {
  const folha = p.getByRole('dialog')
  if (item.quantidade) await folha.getByLabel('Quantidade', { exact: true }).fill(item.quantidade)
  await folha.getByLabel(tipo === 'peca' ? 'Preço unitário' : 'Valor da mão de obra').fill(item.preco)
  if (item.desconto) {
    await folha.getByRole('radio', { name: item.desconto.tipo, exact: true }).click()
    await folha.getByLabel(`Desconto neste item em ${item.desconto.tipo === '%' ? 'percentual' : 'reais'}`).fill(item.desconto.valor)
  }
  await folha.getByRole('button', { name: 'Adicionar ao orçamento' }).click()
  await expect(folha).toBeHidden()
}

export const etapa = (p: Page, n: number) => p.getByRole('button', { name: new RegExp(`Etapa ${n}`) }).click()

/** Toca em FINALIZAR e espera a imagem ficar pronta. */
export async function finalizar(p: Page) {
  await etapa(p, 6)
  await p.getByRole('button', { name: /FINALIZAR ORÇAMENTO/ }).click()
  await imagemPronta(p)
}

export const imagemDoOrcamento = (p: Page) => p.getByRole('button', { name: /^Ampliar o orçamento/ }).locator('img')

export async function imagemPronta(p: Page) {
  await expect(imagemDoOrcamento(p)).toBeVisible({ timeout: 20_000 })
}

/** Orçamento completo e finalizado, com total de R$ 1.150,00. */
export async function orcamentoPronto(p: Page, nome?: string) {
  await comecarOrcamento(p, nome)
  await incluirAvulso(p, 'peca', { nome: 'Kit de correia de teste', preco: '40000' })
  await incluirAvulso(p, 'peca', { nome: 'Bomba de teste', preco: '15000', quantidade: '2' })
  await etapa(p, 4)
  await incluirAvulso(p, 'servico', { nome: 'Troca de teste', preco: '45000' })
  await finalizar(p)
}

/** Troca a folha de compartilhamento do iPhone por uma que registra o que recebeu. */
export async function simularFolhaDoIphone(p: Page, resposta: 'concluir' | 'cancelar') {
  await p.evaluate((r) => {
    const w = window as unknown as { recebidos: unknown[] }
    w.recebidos = []
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d: ShareData) => Boolean(d.files?.length) })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (d: ShareData) => {
        // O iOS só abre a folha se a chamada vier direto do toque.
        w.recebidos.push({ campos: Object.keys(d), noToque: navigator.userActivation?.isActive ?? true, arquivos: d.files?.map((f) => ({ nome: f.name, tipo: f.type, tamanho: f.size })) })
        if (r === 'cancelar') throw new DOMException('Share canceled', 'AbortError')
      },
    })
  }, resposta)
}

export const recebidosNaFolha = (p: Page) =>
  p.evaluate(() => (window as unknown as { recebidos: { campos: string[]; noToque: boolean; arquivos: { nome: string; tipo: string; tamanho: number }[] }[] }).recebidos)

/** Digita no teclado numérico do aplicativo e toca no botão de baixo. */
export async function digitarSenha(p: Page, senha: string, confirmar: string) {
  for (const numero of senha) await p.getByRole('button', { name: numero, exact: true }).click()
  await p.getByRole('button', { name: confirmar, exact: true }).click()
}

/** Cria a senha de acesso e devolve o código de recuperação. */
export async function criarSenha(p: Page, senha: string) {
  await p.getByRole('button', { name: 'Criar senha' }).click()
  await digitarSenha(p, senha, 'Continuar')
  await digitarSenha(p, senha, 'Confirmar')
  const codigo = await p.locator('[data-teste="codigo-recuperacao"]').innerText()
  await p.getByRole('button', { name: 'Já anotei' }).click()
  return codigo
}

/** Texto do documento que deu origem à imagem do orçamento, como está gravado no aparelho. */
export const documentoEmitido = (p: Page) =>
  p.evaluate(
    () =>
      new Promise<string>((ok) => {
        indexedDB.open('mecatec').onsuccess = (e) => {
          const banco = (e.target as IDBOpenDBRequest).result
          banco.transaction('orcamentos').objectStore('orcamentos').getAll().onsuccess = (r) => {
            const lista = (r.target as IDBRequest).result as { demonstracao: boolean; versoes: { documento: unknown }[] }[]
            banco.close()
            ok(JSON.stringify(lista.find((o) => !o.demonstracao)!.versoes[0]!.documento))
          }
        }
      }),
  )

/** Lê largura e altura no cabeçalho de um arquivo PNG. */
export function lerPng(bytes: Buffer) {
  expect([...bytes.subarray(0, 8)], 'assinatura PNG').toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  return { largura: bytes.readUInt32BE(16), altura: bytes.readUInt32BE(20) }
}
