/** Os 15 testes obrigatórios do projeto, na ordem do briefing. */
import { comecarOrcamento, esperarReais, etapa, expect, finalizar, imagemDoOrcamento, imagemPronta, incluirAvulso, lerPng, orcamentoPronto, preencherCliente, preencherItem, preencherVeiculo, recebidosNaFolha, simularFolhaDoIphone, test, total } from './apoio'

test('01. Cadastro de cliente', async ({ app: { pagina: p, ir } }) => {
  await ir('/clientes')
  await p.getByRole('button', { name: 'Novo cliente' }).first().click()
  // A folha abre com os campos à vista, sem precisar rolar.
  for (const campo of ['Nome completo', 'Telefone']) await expect(p.getByLabel(campo, { exact: true })).toBeInViewport({ ratio: 1 })
  await p.getByRole('button', { name: 'Salvar cliente' }).click()
  await expect(p.getByText('Informe o nome')).toBeVisible()

  await p.getByLabel('Nome completo').fill('Ana Beatriz de Teste')
  await p.getByLabel('Telefone', { exact: true }).fill('33988887777')
  await p.getByLabel(/^CPF ou CNPJ/).fill('11111111111')
  await p.getByRole('button', { name: 'Salvar cliente' }).click()
  await expect(p.getByRole('alert').filter({ hasText: /CPF/ })).toBeVisible()
  // CPF de teste, com dígitos verificadores corretos.
  await p.getByLabel(/^CPF ou CNPJ/).fill('52998224725')
  await p.getByLabel(/^E-mail/).fill('ana@exemplo.com.br')
  await p.getByRole('button', { name: 'Salvar cliente' }).click()

  await expect(p.getByRole('dialog')).toBeHidden()
  await ir('/clientes')
  for (const busca of ['ana beatriz', '8888-7777', 'beatriz teste']) {
    await p.getByRole('searchbox').fill(busca)
    await expect(p.getByRole('link', { name: /Ana Beatriz de Teste/ })).toBeVisible()
  }
})

test('02. Cadastro de veículo', async ({ app: { pagina: p, ir } }) => {
  await ir('/clientes')
  await p.getByRole('button', { name: 'Novo cliente' }).first().click()
  await preencherCliente(p, 'Bruno de Teste', '33977776666')
  await expect(p.getByRole('heading', { name: 'Bruno de Teste' })).toBeVisible()
  // Um cliente pode ter vários veículos.
  for (const v of [
    { placa: 'abc-1d23', marca: 'Toyota', modelo: 'Hilux', ano: '2019', motor: '2.8 16V Turbo', km: '120000' },
    { placa: 'XYZ9876', marca: 'Volkswagen', modelo: 'Gol', ano: '2012' },
  ]) {
    await p.getByRole('button', { name: 'Adicionar veículo' }).click()
    await preencherVeiculo(p, v)
    await expect(p.getByRole('dialog')).toBeHidden()
  }
  await expect(p.getByText('Toyota Hilux')).toBeVisible()
  await expect(p.getByText('Volkswagen Gol')).toBeVisible()

  await ir('/veiculos')
  await p.getByRole('searchbox').fill('abc1d23')
  await p.getByRole('link', { name: /Toyota Hilux/ }).click()
  await expect(p.getByText('2.8 16V Turbo')).toBeVisible()
  await expect(p.getByText('120.000 km')).toBeVisible()
  await expect(p.getByText('Bruno de Teste')).toBeVisible()
})

test('03. Cadastro de peça', async ({ app: { pagina: p, ir } }) => {
  await ir('/catalogo')
  await p.getByRole('button', { name: 'Nova peça' }).click()
  await p.getByLabel('Nome comercial').fill('Pastilha dianteira de teste')
  await p.getByLabel('Categoria', { exact: true }).selectOption({ index: 6 })
  await p.getByLabel('Marca', { exact: true }).fill('Marca Teste')
  await p.getByLabel('Custo', { exact: true }).fill('8000')
  await p.getByLabel('Preço de venda').fill('14000')
  await p.getByLabel(/^Código original/).fill('oem-teste-01')
  await p.getByRole('button', { name: 'Salvar peça' }).click()
  await expect(p.getByRole('button', { name: 'Salvar peça' })).toBeHidden()

  await ir('/catalogo')
  for (const busca of ['pastilha teste', 'OEMTESTE01', 'marca teste']) {
    await p.getByRole('searchbox').fill(busca)
    await expect(p.getByRole('link', { name: /Pastilha dianteira de teste/ }).first()).toContainText('140,00')
  }
})

test('04. Cadastro de serviço', async ({ app: { pagina: p, ir } }) => {
  await ir('/catalogo?tipo=servico')
  await p.getByRole('button', { name: 'Novo serviço' }).click()
  await p.getByLabel('Nome do serviço').fill('Revisão completa de teste')
  await p.getByLabel('Categoria', { exact: true }).selectOption({ index: 1 })
  await p.getByLabel('Tempo estimado').fill('1')
  await p.getByLabel('Minutos').fill('30')
  await p.getByLabel('Valor da mão de obra').fill('25000')
  await p.getByRole('button', { name: 'Salvar serviço' }).click()
  await expect(p.getByRole('button', { name: 'Salvar serviço' })).toBeHidden()

  await ir('/catalogo?tipo=servico')
  await p.getByRole('searchbox').fill('revisao teste')
  const achado = p.getByRole('link', { name: /Revisão completa de teste/ })
  await expect(achado).toContainText('250,00')
  await expect(achado).toContainText('1 h 30')
})

test('05. Adição de múltiplas peças', async ({ app: { pagina: p } }) => {
  await comecarOrcamento(p)
  // Do catálogo inicial, que vem sem preço: o aplicativo pede o valor antes de incluir.
  for (const [busca, preco] of [['filtro de oleo', '4500'], ['vela de ignicao', '3200'], ['correia dentada', '18990']] as const) {
    await p.getByLabel('Buscar peça').fill(busca)
    await p.locator('main li button').first().click()
    await preencherItem(p, 'peca', { preco })
  }
  await incluirAvulso(p, 'peca', { nome: 'Peça sem cadastro', preco: '1000', quantidade: '3' })
  await etapa(p, 5)
  await expect(p.locator('main ul.chapa > li')).toHaveCount(4)
  await esperarReais(total(p), 'R$ 296,90')

  // Remover uma peça atualiza o total na hora.
  await p.getByRole('button', { name: 'Editar Peça sem cadastro' }).click()
  await p.getByRole('button', { name: 'Remover item' }).click()
  await esperarReais(total(p), 'R$ 266,90')
})

test('06. Adição de múltiplos serviços', async ({ app: { pagina: p } }) => {
  await comecarOrcamento(p)
  await etapa(p, 4)
  for (const [busca, preco] of [['troca de oleo', '8000'], ['alinhamento', '12000']] as const) {
    await p.getByLabel('Buscar serviço').fill(busca)
    await p.locator('main li button').first().click()
    await preencherItem(p, 'servico', { preco })
  }
  await incluirAvulso(p, 'servico', { nome: 'Serviço sem cadastro', preco: '5050' })
  await etapa(p, 5)
  await expect(p.locator('main ul.chapa > li')).toHaveCount(3)
  await esperarReais(total(p), 'R$ 250,50')
})

test('07. Cálculo automático', async ({ app: { pagina: p } }) => {
  await comecarOrcamento(p)
  // Quantidade quebrada: 4,5 x 52,90 = 238,05. E dízima: 3 x 33,33 = 99,99.
  await incluirAvulso(p, 'peca', { nome: 'Óleo de teste', preco: '5290', quantidade: '4,5' })
  await incluirAvulso(p, 'peca', { nome: 'Peça de teste', preco: '3333', quantidade: '3' })
  await etapa(p, 4)
  await incluirAvulso(p, 'servico', { nome: 'Serviço de teste', preco: '10' })
  await etapa(p, 5)
  await esperarReais(total(p), 'R$ 338,14')
  // Nenhum botão de calcular: mudar a quantidade já refaz a conta.
  await p.getByRole('listitem').filter({ hasText: 'Peça de teste' }).getByRole('button', { name: 'Aumentar quantidade' }).click()
  await esperarReais(total(p), 'R$ 371,47')
  await esperarReais(p.locator('[data-teste="total-corrente"]'), 'R$ 371,47')
})

test('08. Desconto percentual', async ({ app: { pagina: p } }) => {
  await comecarOrcamento(p)
  await incluirAvulso(p, 'peca', { nome: 'Peça com desconto', preco: '20000', desconto: { tipo: '%', valor: '10' } })
  await etapa(p, 4)
  await incluirAvulso(p, 'servico', { nome: 'Serviço cheio', preco: '10000' })
  await etapa(p, 5)
  await esperarReais(total(p), 'R$ 280,00')

  const geral = p.getByRole('radiogroup', { name: 'Desconto geral' })
  await geral.getByRole('radio', { name: '%' }).click()
  await p.getByLabel('Desconto geral em percentual').fill('12,5')
  await esperarReais(total(p), 'R$ 245,00')
  await p.getByRole('radiogroup', { name: 'Base do desconto' }).getByRole('radio', { name: /peças/i }).click()
  await esperarReais(total(p), 'R$ 257,50')
  // Nunca passa de 100%.
  await p.getByLabel('Desconto geral em percentual').fill('150')
  await esperarReais(total(p), 'R$ 100,00')
})

test('09. Desconto em valor (R$)', async ({ app: { pagina: p } }) => {
  await comecarOrcamento(p)
  await incluirAvulso(p, 'peca', { nome: 'Peça com desconto', preco: '20000', desconto: { tipo: 'R$', valor: '1550' } })
  await etapa(p, 4)
  await incluirAvulso(p, 'servico', { nome: 'Serviço cheio', preco: '10000' })
  await etapa(p, 5)
  await esperarReais(total(p), 'R$ 284,50')

  await p.getByRole('radiogroup', { name: 'Desconto geral' }).getByRole('radio', { name: 'R$' }).click()
  await p.getByLabel('Desconto geral em reais').fill('5000')
  await esperarReais(total(p), 'R$ 234,50')
  // Só na mão de obra, um desconto maior que ela é limitado ao que existe.
  await p.getByRole('radiogroup', { name: 'Base do desconto' }).getByRole('radio', { name: /mão de obra/i }).click()
  await p.getByLabel('Desconto geral em reais').fill('30000')
  await esperarReais(total(p), 'R$ 184,50')
  await expect(p.getByRole('alert')).toBeVisible()
})

test('10. Geração do PNG', async ({ app: { pagina: p } }) => {
  await orcamentoPronto(p)
  const inicio = await imagemDoOrcamento(p).evaluate(async (img: HTMLImageElement) => [...new Uint8Array(await (await fetch(img.src)).arrayBuffer()).subarray(0, 32)])
  const { largura, altura } = lerPng(Buffer.from(inicio))
  expect(largura).toBe(2160)
  expect(altura).toBeGreaterThan(2000)
  // O iOS não desenha imagens com mais de 16,7 milhões de pontos.
  expect(largura * altura).toBeLessThan(16_777_216)

  await p.getByRole('button', { name: 'VISUALIZAR', exact: true }).click()
  await expect(p.getByRole('dialog').getByRole('img').first()).toBeVisible()
})

test('11. Compartilhamento no iOS', async ({ app: { pagina: p } }) => {
  await orcamentoPronto(p)
  const situacao = p.getByRole('button', { name: /^Situação:/ })
  const compartilhar = p.getByRole('button', { name: 'COMPARTILHAR NO WHATSAPP' })

  await simularFolhaDoIphone(p, 'cancelar')
  await compartilhar.click()
  await expect.poll(() => recebidosNaFolha(p)).toHaveLength(1)
  await expect(p.getByRole('dialog')).toBeHidden()
  await expect(situacao).toHaveText('Em elaboração')

  await simularFolhaDoIphone(p, 'concluir')
  await compartilhar.click()
  const pergunta = p.getByRole('dialog', { name: 'O cliente recebeu o orçamento?' })
  await expect(pergunta).toBeVisible()
  const [recebido] = await recebidosNaFolha(p)
  expect(recebido).toMatchObject({ campos: ['files'], noToque: true, arquivos: [{ nome: 'MECATEC-Orcamento-00001.png', tipo: 'image/png' }] })
  expect(recebido!.arquivos[0]!.tamanho).toBeGreaterThan(100_000)
  // Enquanto a pessoa não confirma, o aplicativo não afirma que enviou.
  await expect(situacao).toHaveText('Em elaboração')
  await pergunta.getByRole('button', { name: 'Sim, marcar como enviado' }).click()
  await expect(situacao).toHaveText('Enviado')
})

test('12. Salvamento do orçamento', async ({ app: { pagina: p, endereco } }) => {
  await comecarOrcamento(p, 'Carla de Teste')
  await incluirAvulso(p, 'peca', { nome: 'Peça salva sozinha', preco: '12345' })
  await expect(p.getByText('Salvo', { exact: true })).toBeVisible()
  // Fecha o aplicativo no meio do trabalho, sem tocar em nenhum botão de salvar.
  await p.goto('about:blank')
  await p.goto(endereco)
  await p.getByRole('link', { name: /Carla de Teste/ }).click()
  await expect(p.getByText('Peça salva sozinha')).toBeVisible()
  await esperarReais(p.locator('[data-teste="total-corrente"]'), 'R$ 123,45')
})

test('13. Recuperação do histórico', async ({ app: { pagina: p, ir, endereco } }) => {
  await orcamentoPronto(p, 'Davi de Teste')
  await simularFolhaDoIphone(p, 'concluir')
  await p.getByRole('button', { name: 'SALVAR IMAGEM' }).click()

  // Editar depois que a imagem saiu cria a versão 2 e preserva a versão 1.
  await p.getByRole('button', { name: 'EDITAR ORÇAMENTO' }).click()
  await etapa(p, 5)
  await p.getByRole('listitem').filter({ hasText: 'Bomba de teste' }).getByRole('button', { name: 'Aumentar quantidade' }).click()
  await esperarReais(total(p), 'R$ 1.300,00')
  await finalizar(p)
  await expect(p.getByRole('button', { name: /Versão 2/ })).toContainText('1.300,00')
  await expect(p.getByRole('button', { name: /Versão 1/ })).toContainText('1.150,00')

  await p.goto(`${endereco}#/orcamentos`)
  await p.reload()
  for (const busca of ['davi', 'TST1A23', '00001', 'bomba de teste']) {
    await p.getByRole('searchbox').fill(busca)
    await expect(p.getByRole('link', { name: /00001/ })).toBeVisible()
  }
  await p.getByRole('searchbox').fill('nada parecido')
  await expect(p.getByRole('link', { name: /00001/ })).toBeHidden()
  await p.getByRole('searchbox').fill('davi')
  await p.getByRole('link', { name: /00001/ }).click()
  await p.getByRole('button', { name: /Versão 1/ }).click()
  await imagemPronta(p)
  await expect(p.getByText('Esta é a versão 1')).toBeVisible()

  await ir('/')
  await esperarReais(p.locator('[data-teste="valor-orcado"]'), 'R$ 1.300,00')
})

test('14. Funcionamento offline', async ({ app: { pagina: p, internet, ir, endereco } }) => {
  await p.waitForFunction(() => navigator.serviceWorker.controller)
  await internet(false)
  await p.goto('about:blank')
  await p.goto(endereco)
  await expect(p.getByRole('button', { name: 'NOVO ORÇAMENTO', exact: true })).toBeVisible()
  // A página veio da cópia guardada no aparelho, não do cache comum do navegador.
  expect(await p.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
  await orcamentoPronto(p, 'Eva Sem Internet')

  // Consulta e catálogo também funcionam depois de fechar e abrir de novo.
  await p.reload()
  await imagemPronta(p)
  await ir('/catalogo')
  await p.getByRole('searchbox').fill('radiador')
  await expect(p.getByRole('link', { name: /radiador/i }).first()).toBeVisible()
})

const APARELHOS = { 'iPhone SE com zoom': [320, 568], 'iPhone SE': [375, 667], 'iPhone 15': [393, 852], 'iPhone 16 Pro Max': [440, 956], 'iPhone deitado': [852, 393] } as const
const TELAS = ['/', '/orcamentos', '/orcamentos/novo/editar', '/clientes', '/veiculos', '/catalogo', '/catalogo?tipo=servico', '/catalogo/pecas/novo', '/catalogo/servicos/novo', '/configuracoes', '/configuracoes/empresa', '/configuracoes/orcamento', '/configuracoes/precos', '/configuracoes/aparencia', '/configuracoes/categorias', '/configuracoes/fornecedores', '/configuracoes/seguranca', '/configuracoes/backup', '/configuracoes/instalar', '/configuracoes/sobre']

for (const [aparelho, [largura, altura]] of Object.entries(APARELHOS)) {
  test(`15. Responsividade no iPhone: ${aparelho}`, async ({ app: { pagina: p, ir } }) => {
    await p.setViewportSize({ width: largura, height: altura })
    const problemas = () =>
      p.evaluate(() => {
        const saida: string[] = []
        const raiz = document.documentElement
        if (raiz.scrollWidth > raiz.clientWidth) saida.push(`rolagem lateral de ${raiz.scrollWidth - raiz.clientWidth} px`)
        for (const e of document.querySelectorAll('button, a[href], select, input:not([type=file])')) {
          const r = e.getBoundingClientRect()
          if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue
          if (Math.max(r.height, r.width) < 44 || Math.min(r.height, r.width) < 24) saida.push(`alvo pequeno (${Math.round(r.width)}x${Math.round(r.height)}): ${e.getAttribute('aria-label') ?? e.textContent?.slice(0, 40)}`)
        }
        return saida
      })
    for (const tela of TELAS) {
      await ir(tela)
      await expect(p.locator('h1, h2').first()).toBeVisible()
      await p.waitForTimeout(120)
      expect(await problemas(), tela).toEqual([])
    }
    await ir('/')
    await comecarOrcamento(p, 'Francisca Aparecida de Teste Nascimento')
    await incluirAvulso(p, 'peca', { nome: 'Kit de embreagem com atuador hidráulico de teste', preco: '99999999' })
    for (const n of [1, 2, 3, 4, 5]) {
      await etapa(p, n)
      await p.waitForTimeout(120)
      expect(await problemas(), `etapa ${n}`).toEqual([])
    }
    await finalizar(p)
    expect(await problemas(), 'orçamento pronto').toEqual([])
  })
}
