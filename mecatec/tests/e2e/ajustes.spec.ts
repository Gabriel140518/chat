/** Configurações, catálogo próprio e atalhos: cada botão dessas telas precisa fazer o que promete. */
import path from 'node:path'
import type { Page } from '@playwright/test'
import { comecarOrcamento, criarSenha, digitarSenha, documentoEmitido, expect, imagemDoOrcamento, orcamentoPronto, preencherCliente, preencherVeiculo, test } from './apoio'

/** Quadrado de uma cor só, para reconhecer depois na imagem do orçamento. */
async function quadrado(p: Page, cor: string) {
  const dados = await p.evaluate((c) => {
    const tela = document.createElement('canvas')
    tela.width = tela.height = 400
    const ctx = tela.getContext('2d')!
    ctx.fillStyle = c
    ctx.fillRect(0, 0, 400, 400)
    return tela.toDataURL('image/png').split(',')[1]!
  }, cor)
  return { name: 'imagem.png', mimeType: 'image/png', buffer: Buffer.from(dados, 'base64') }
}

/** Cor de um ponto da imagem do orçamento, com a posição medida no arquivo. */
const cor = (p: Page, x: number, y: number) =>
  imagemDoOrcamento(p).evaluate(
    (img: HTMLImageElement, ponto) => {
      const tela = document.createElement('canvas')
      tela.width = tela.height = 1
      const ctx = tela.getContext('2d')!
      ctx.drawImage(img, -ponto.x, -ponto.y)
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
      return { r: r!, g: g!, b: b! }
    },
    { x, y },
  )

test('Logotipo, cor e fundo escolhidos entram na imagem', async ({ app: { pagina: p, ir } }) => {
  await ir('/configuracoes/aparencia')
  await p.getByLabel('Arquivo do logotipo').setInputFiles(await quadrado(p, '#ff00ff'))
  await expect(p.getByRole('radio', { name: 'Logotipo enviado' })).toBeChecked()
  await p.getByRole('radio', { name: 'Laranja mecânico' }).click()
  await p.getByRole('radio', { name: 'Grafite' }).click()
  await expect(p.getByAltText('Prévia do orçamento com valores fictícios')).toBeVisible()

  await ir('/')
  await orcamentoPronto(p)
  expect(await cor(p, 477, 280), 'logotipo enviado').toEqual({ r: 255, g: 0, b: 255 })
  const faixa = await cor(p, 20, 700)
  expect(faixa.r, 'faixa alaranjada').toBeGreaterThan(faixa.b)
  const papel = await cor(p, 20, 900)
  expect(Math.max(papel.r, papel.g, papel.b), 'fundo escuro').toBeLessThan(40)
})

test('Padrões definidos uma vez entram em todo orçamento novo', async ({ app: { pagina: p, ir } }) => {
  await ir('/configuracoes/orcamento')
  await p.getByLabel('Validade padrão').fill('15')
  await p.getByLabel('Condições de pagamento').fill('Pix ou cartão em 3 vezes')
  await p.getByLabel('Política de garantia').fill('Garantia de teste')
  await p.getByLabel('Mensagem de rodapé').fill('Volte sempre, de teste')
  await p.getByLabel('Próximo número').fill('250')
  await ir('/')
  await orcamentoPronto(p)
  await expect(p.getByRole('heading', { name: 'Orçamento 00250' })).toBeVisible()
  const emitido = await documentoEmitido(p)
  for (const texto of ['Pix ou cartão em 3 vezes', 'Garantia de teste', 'Volte sempre, de teste']) expect(emitido).toContain(texto)
  const { emissao, validade } = JSON.parse(emitido) as { emissao: string; validade: string }
  expect((Date.parse(validade) - Date.parse(emissao)) / 86_400_000).toBe(15)
})

test('Margem e hora técnica sugerem o preço, e o catálogo aprende', async ({ app: { pagina: p, ir } }) => {
  await ir('/configuracoes/precos')
  await p.getByLabel('Percentual sugerido').fill('50')
  await expect(p.getByText(/preço sugerido de R\$\s150,00/)).toBeVisible()
  await p.getByLabel('Hora técnica').fill('12000')

  await ir('/catalogo/servicos/novo')
  await p.getByLabel('Nome do serviço').fill('Serviço por tempo')
  await p.getByLabel('Tempo estimado').fill('1')
  await p.getByLabel('Minutos').fill('30')
  await p.getByRole('button', { name: /^Usar R\$\s180,00/ }).click()
  await expect(p.getByLabel('Valor da mão de obra')).toHaveValue('180,00')
  await p.getByRole('button', { name: 'Salvar serviço' }).click()
  await expect(p.getByRole('button', { name: 'Salvar serviço' })).toBeHidden()

  await ir('/')
  await comecarOrcamento(p)
  await p.getByLabel('Buscar peça').fill('filtro de oleo blindado')
  const primeiro = p.locator('main li button').first()
  await expect(primeiro).toContainText('Sem preço')
  await primeiro.click()
  const folha = p.getByRole('dialog')
  await folha.getByRole('button', { name: /Código, marca e custo interno/ }).click()
  await folha.getByLabel(/^Custo unitário/).fill('10000')
  await folha.getByRole('button', { name: /^Usar R\$\s150,00/ }).click()
  await expect(folha.getByRole('switch', { name: /Gravar este preço no catálogo/ })).toBeChecked()
  await folha.getByRole('button', { name: 'Adicionar ao orçamento' }).click()
  await expect(folha).toBeHidden()

  // Na próxima vez, a peça já vem com o preço.
  await p.getByLabel('Buscar peça').fill('filtro de oleo blindado')
  await expect(p.locator('main li button').first()).toContainText('150,00')
})

test('Categoria própria gera código e protege os itens', async ({ app: { pagina: p, ir } }) => {
  await ir('/configuracoes/categorias')
  await p.getByRole('button', { name: 'Nova categoria' }).click()
  const folha = p.getByRole('dialog')
  const salvar = folha.getByRole('button', { name: 'Salvar' })
  await salvar.click()
  await expect(folha.getByText('Informe o nome.')).toBeVisible()
  await folha.getByLabel('Nome', { exact: true }).fill('Acessórios de teste')
  await folha.getByLabel('Prefixo do código').fill('mot')
  await salvar.click()
  await expect(folha.getByText('Outra categoria já usa este prefixo.')).toBeVisible()
  await folha.getByLabel('Prefixo do código').fill('ace')
  await salvar.click()
  await expect(folha).toBeHidden()

  await ir('/catalogo/pecas/novo')
  await p.getByLabel('Nome comercial').fill('Tapete de teste')
  await p.getByLabel('Categoria', { exact: true }).selectOption({ label: 'Acessórios de teste' })
  await p.getByRole('button', { name: 'Salvar peça' }).click()
  await expect(p.getByRole('button', { name: 'Salvar peça' })).toBeHidden()
  await ir('/catalogo')
  await p.getByRole('searchbox').fill('tapete teste')
  await expect(p.getByRole('link', { name: /Tapete de teste/ })).toContainText('ACE-001')

  await ir('/configuracoes/categorias')
  await p.getByRole('button', { name: /Acessórios de teste/ }).click()
  await folha.getByRole('button', { name: 'Excluir' }).click()
  await expect(p.getByText('A categoria tem 1 item.')).toBeVisible()
})

test('Fornecedor ligado à peça, com exclusão que dá para desfazer', async ({ app: { pagina: p, ir } }) => {
  await ir('/configuracoes/fornecedores')
  await p.getByRole('button', { name: 'Cadastrar fornecedor' }).click()
  const folha = p.getByRole('dialog')
  await folha.getByLabel('Nome', { exact: true }).fill('Distribuidora de Teste')
  await folha.getByLabel('Telefone ou WhatsApp').fill('3333334444')
  await folha.getByRole('button', { name: 'Salvar' }).click()
  await expect(folha).toBeHidden()

  await ir('/catalogo/pecas/novo')
  await p.getByLabel('Nome comercial').fill('Peça do fornecedor')
  await p.getByLabel('Fornecedor').selectOption({ label: 'Distribuidora de Teste' })
  await p.getByRole('button', { name: 'Salvar peça' }).click()
  await expect(p.getByRole('button', { name: 'Salvar peça' })).toBeHidden()

  await ir('/configuracoes/fornecedores')
  const linha = p.getByRole('button', { name: /Distribuidora de Teste/ })
  await expect(linha).toContainText('1 peça')
  await linha.click()
  await folha.getByRole('button', { name: 'Excluir' }).click()
  await p.getByRole('button', { name: 'Excluir fornecedor' }).click()
  await expect(p.getByText('Nenhum fornecedor cadastrado')).toBeVisible()
  await p.getByRole('button', { name: 'Desfazer' }).click()
  await expect(linha).toContainText('1 peça')
})

test('Compatibilidade só vale com a fonte informada', async ({ app: { pagina: p, ir } }) => {
  await ir('/catalogo/pecas/novo')
  await p.getByLabel('Nome comercial').fill('Peça com aplicação')
  await p.getByLabel('Arquivo da foto').setInputFiles(await quadrado(p, '#336699'))
  await expect(p.getByAltText('Foto da peça')).toBeVisible()
  await p.getByRole('button', { name: 'Adicionar', exact: true }).click()
  const folha = p.getByRole('dialog')
  await folha.getByLabel('Marca do veículo').fill('Fiat')
  await folha.getByLabel('Modelo', { exact: true }).fill('Strada')
  await folha.getByRole('switch', { name: /Aplicação verificada/ }).click()
  await folha.getByRole('button', { name: 'Salvar aplicação' }).click()
  await expect(folha.getByText('Diga onde a aplicação foi conferida.')).toBeVisible()
  await folha.getByLabel('Fonte da informação').fill('Catálogo de teste')
  await folha.getByRole('button', { name: 'Salvar aplicação' }).click()
  await expect(p.getByText('Fonte: Catálogo de teste')).toBeVisible()
  await p.getByRole('button', { name: 'Salvar peça' }).click()
  await expect(p.getByRole('button', { name: 'Salvar peça' })).toBeHidden()

  await ir('/catalogo')
  await p.getByRole('searchbox').fill('peca com aplicacao')
  await p.getByRole('link', { name: /Peça com aplicação/ }).click()
  await expect(p.getByText('Fonte: Catálogo de teste')).toBeVisible()
  await expect(p.getByAltText('Foto da peça')).toBeVisible()
})

test('Do cadastro ao orçamento em um toque', async ({ app: { pagina: p, ir } }) => {
  await ir('/clientes')
  await p.getByRole('button', { name: 'Novo cliente' }).first().click()
  await preencherCliente(p, 'Gilda de Teste', '33999990000')
  await expect(p.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\/5533999990000/)
  await expect(p.getByRole('link', { name: 'Ligar' })).toHaveAttribute('href', 'tel:+5533999990000')
  await p.getByRole('button', { name: 'Adicionar veículo' }).click()
  await preencherVeiculo(p, { placa: 'TST1A23', marca: 'Fiat', modelo: 'Strada' })
  await p.getByRole('link', { name: /Fiat Strada/ }).click()
  await p.getByRole('main').getByRole('link', { name: 'Novo orçamento' }).click()
  // Cliente e veículo já escolhidos: falta só confirmar a quilometragem de hoje.
  await p.getByLabel('Quilometragem atual').fill('80100')
  await p.getByRole('button', { name: 'Peças', exact: true }).click()
  await expect(p.getByLabel('Buscar peça')).toBeVisible()
})

test('Trocar de campo depressa não joga o número no campo errado', async ({ app: { pagina: p } }) => {
  await comecarOrcamento(p)
  await p.getByLabel('Buscar peça').fill('Peça digitada depressa')
  await p.getByRole('button', { name: 'Usar “Peça digitada depressa”' }).click()
  const folha = p.getByRole('dialog')
  const quantidade = folha.getByLabel('Quantidade', { exact: true })
  const preco = folha.getByLabel('Preço unitário')
  await expect(preco).toBeFocused()
  // Entra e sai do campo antes de o próximo quadro ser desenhado, nos dois sentidos.
  for (const [um, outro] of [[quantidade, preco], [preco, quantidade]] as const) {
    await um.evaluate((a, b) => new Promise<void>((pronto) => {
      a.focus()
      ;(b as HTMLElement).focus()
      requestAnimationFrame(() => requestAnimationFrame(() => pronto()))
    }), await outro.elementHandle())
    await expect(outro).toBeFocused()
  }
})

test('Digitar assim que toca no campo não perde o primeiro algarismo', async ({ app: { pagina: p } }) => {
  await comecarOrcamento(p)
  await p.getByLabel('Buscar peça').fill('Óleo digitado depressa')
  await p.getByRole('button', { name: 'Usar “Óleo digitado depressa”' }).click()
  const folha = p.getByRole('dialog')
  // A primeira tecla chega antes de o próximo quadro ser desenhado, como em um iPhone lento.
  const digitarDepressa = async (rotulo: string, primeira: string, resto: string) => {
    await folha.getByLabel(rotulo, { exact: true }).evaluate((campo, tecla) => new Promise<void>((pronto) => {
      ;(campo as HTMLElement).focus()
      document.execCommand('insertText', false, tecla)
      requestAnimationFrame(() => requestAnimationFrame(() => pronto()))
    }), primeira)
    await p.keyboard.type(resto)
  }
  await digitarDepressa('Quantidade', '4', ',5')
  await digitarDepressa('Preço unitário', '5', '290')
  await expect(folha.getByLabel('Quantidade', { exact: true })).toHaveValue('4,5')
  await expect(folha.getByLabel('Preço unitário')).toHaveValue('52,90')
  await expect(folha).toContainText('238,05')
})

test('A senha volta a ser pedida depois do tempo fora, sem perder o que estava aberto', async ({ app: { pagina: p, ir } }) => {
  await ir('/configuracoes/seguranca')
  await criarSenha(p, '2580')
  await ir('/clientes')
  await p.getByRole('button', { name: 'Novo cliente' }).first().click()
  await p.getByLabel('Nome completo').fill('Cadastro pela metade')

  const sairPor = (minutos: number) =>
    p.evaluate((ms) => {
      let estado = 'hidden'
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => estado })
      document.dispatchEvent(new Event('visibilitychange'))
      const agora = Date.now
      Date.now = () => agora() + ms
      estado = 'visible'
      document.dispatchEvent(new Event('visibilitychange'))
    }, minutos * 60_000)
  const trava = p.getByRole('dialog', { name: 'MECATEC bloqueado' })
  await sairPor(1)
  await p.waitForTimeout(300)
  await expect(trava).toBeHidden()
  await sairPor(6)
  await expect(trava).toBeVisible()
  await digitarSenha(p, '2580', 'Entrar')
  await expect(trava).toBeHidden()
  await expect(p.getByLabel('Nome completo')).toHaveValue('Cadastro pela metade')
})

test('Texto colado do documento preenche a empresa, e nada é gravado sem confirmar', async ({ app: { pagina: p, ir } }) => {
  await ir('/configuracoes/empresa')
  const cnpj = p.getByLabel('CNPJ', { exact: true })
  await p.getByRole('button', { name: 'Colar o texto do documento' }).click()
  await p.getByLabel(/^Texto copiado/).fill('Certificado da Condição de\nMicroempreendedor Individual\nCNPJ\n11.222.333/0001-81\nNome Empresarial\n11.222.333 FULANO DE TAL EXEMPLO\nMunicípio\nBELO HORIZONTE\nUF\nMG')
  await p.getByRole('button', { name: 'Usar este texto' }).click()
  await expect(p.getByText('CCMEI lido.')).toBeVisible()
  await expect(cnpj).toHaveValue('11.222.333/0001-81')

  await p.getByRole('button', { name: 'Voltar' }).click()
  await p.getByRole('button', { name: 'Sair sem salvar' }).click()
  await expect(cnpj).toBeHidden()
  await ir('/configuracoes/empresa')
  await expect(cnpj).toHaveValue('40.057.463/0001-04')
})

test('Leitor de fotos funciona sem internet depois do primeiro uso', async ({ app: { pagina: p, ir, internet } }) => {
  test.slow()
  const ler = async () => {
    await p.getByLabel('Documento da empresa').setInputFiles(path.join(import.meta.dirname, 'documentos', 'ccmei-ficticio.png'))
    await expect(p.getByText('CCMEI lido.')).toBeVisible({ timeout: 60_000 })
  }
  await p.waitForFunction(() => navigator.serviceWorker.controller)
  await ir('/configuracoes/empresa')
  await ler()
  await internet(false)
  await p.reload()
  await ler()
})
