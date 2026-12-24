/** Garantias além das 15 obrigatórias: dados preservados, privacidade, bloqueio e acessibilidade. */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { comecarOrcamento, criarSenha, digitarSenha, documentoEmitido, esperarReais, etapa, expect, finalizar, imagemPronta, incluirAvulso, orcamentoPronto, preencherCliente, recebidosNaFolha, simularFolhaDoIphone, test } from './apoio'

const documento = (nome: string) => path.join(import.meta.dirname, 'documentos', nome)

test('Atualizar o aplicativo preserva os dados', async ({ app: { pagina: p, ir, internet, publicarVersao } }) => {
  await ir('/clientes')
  await p.getByRole('button', { name: 'Novo cliente' }).first().click()
  await preencherCliente(p, 'Cliente Antes da Atualização', '33999990000')
  await expect(p.getByRole('heading', { name: 'Cliente Antes da Atualização' })).toBeVisible()
  await p.waitForFunction(() => navigator.serviceWorker.controller)

  await ir('/configuracoes/sobre')
  const procurar = p.getByRole('button', { name: 'Procurar atualização' })
  await procurar.click()
  await expect(p.getByText('Você já está na versão mais recente.')).toBeVisible()
  await internet(false)
  await procurar.click()
  await expect(p.getByText('Sem conexão agora. Tente mais tarde.')).toBeVisible()
  await internet(true)

  await publicarVersao(2)
  await procurar.click()
  const recarregou = p.waitForEvent('load')
  await p.getByRole('button', { name: 'Atualizar', exact: true }).click()
  await recarregou
  await expect(p.locator('meta[name="versao-de-teste"]')).toHaveAttribute('content', '2')
  await expect.poll(() => p.evaluate(async () => (await caches.keys()).filter((c) => c !== 'mecatec-ocr'))).toHaveLength(1)
  await ir('/clientes')
  await expect(p.getByRole('link', { name: /Cliente Antes da Atualização/ })).toBeVisible()
})

test('Bloqueio por senha, com código de recuperação', async ({ app: { pagina: p, ir } }) => {
  await ir('/configuracoes/seguranca')
  await p.getByRole('button', { name: 'Criar senha' }).click()
  await digitarSenha(p, '1234', 'Continuar')
  await expect(p.getByText('Muito fácil de adivinhar')).toBeVisible()
  await p.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click()
  const codigo = await criarSenha(p, '2580')

  await p.reload()
  const trava = p.getByRole('dialog', { name: 'MECATEC bloqueado' })
  await expect(trava).toBeVisible()
  await digitarSenha(p, '9999', 'Entrar')
  await expect(trava).toBeVisible()
  await digitarSenha(p, '2580', 'Entrar')
  await expect(trava).toBeHidden()

  await p.reload()
  await p.getByRole('button', { name: /Esqueci a senha/ }).click()
  await p.getByLabel('Código de recuperação').fill(codigo)
  await p.getByRole('button', { name: /Liberar|Recuperar|Entrar/ }).last().click()
  await expect(trava).toBeHidden()
})

test('Cópia de segurança protegida e restauração', async ({ app: { pagina: p, ir } }) => {
  await ir('/clientes')
  await p.getByRole('button', { name: 'Novo cliente' }).first().click()
  await preencherCliente(p, 'Cliente da Cópia', '33999990000')
  await expect(p.getByRole('heading', { name: 'Cliente da Cópia' })).toBeVisible()

  await ir('/configuracoes/backup')
  await p.getByRole('switch', { name: /Proteger com senha/ }).click()
  await p.getByLabel('Senha do arquivo').fill('senha-de-teste')
  await p.getByRole('button', { name: 'Gerar cópia' }).click()
  const [baixado] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Guardar arquivo' }).click()])
  const copia = { name: 'copia.json', mimeType: 'application/json', buffer: await readFile(await baixado.path()) }

  await ir('/clientes')
  await p.getByRole('link', { name: /Cliente da Cópia/ }).click()
  await p.getByRole('button', { name: 'Excluir cliente' }).click()
  await p.getByRole('dialog').getByRole('button', { name: /Excluir/ }).click()
  await expect(p.getByText('Nenhum cliente cadastrado')).toBeVisible()

  await ir('/configuracoes/backup')
  await p.getByLabel('Arquivo de cópia de segurança').setInputFiles(copia)
  await p.getByRole('dialog').getByLabel('Senha do arquivo').fill('senha-de-teste')
  await p.getByRole('button', { name: 'Abrir arquivo', exact: true }).click()
  await p.getByRole('radio', { name: /Substituir tudo/ }).click()
  await p.getByRole('button', { name: 'Substituir tudo', exact: true }).click()
  await expect(p.getByText(/Cópia restaurada/)).toBeVisible()
  await ir('/clientes')
  await expect(p.getByRole('link', { name: /Cliente da Cópia/ })).toBeVisible()

  // Restaurou o arquivo errado? Dá para voltar ao que havia antes.
  await ir('/configuracoes/backup')
  await p.getByRole('button', { name: 'Desfazer última restauração' }).click()
  await p.getByRole('button', { name: 'Voltar aos dados anteriores' }).click()
  await expect(p.getByText('Dados anteriores recuperados.')).toBeVisible()
  await ir('/clientes')
  await expect(p.getByText('Nenhum cliente cadastrado')).toBeVisible()
})

for (const [tipo, arquivo] of [['PDF', 'ccmei-ficticio.pdf'], ['foto', 'ccmei-ficticio.png']] as const) {
  test(`Importação do documento da empresa em ${tipo}`, async ({ app: { pagina: p, ir } }) => {
    test.slow()
    await ir('/configuracoes/empresa')
    await p.getByLabel('Documento da empresa').setInputFiles(documento(arquivo))
    await expect(p.getByText('CCMEI lido.')).toBeVisible({ timeout: 60_000 })
    await expect(p.getByLabel('Nome empresarial')).toHaveValue('11.222.333 FULANO DE TAL EXEMPLO')
    await expect(p.getByLabel('CNPJ', { exact: true })).toHaveValue('11.222.333/0001-81')
    await expect(p.getByLabel('Logradouro')).toHaveValue('AVENIDA DO EXEMPLO')
    await expect(p.getByLabel('Cidade')).toHaveValue('BELO HORIZONTE')
    // O telefone não consta no CCMEI: o que já estava cadastrado permanece.
    await expect(p.getByLabel('WhatsApp')).toHaveValue('(33) 99942-2127')
    // O CPF do titular é ignorado de propósito.
    expect(await p.content()).not.toMatch(/529\.?982/)
  })
}

test('Orçamento longo vira várias páginas, compartilhadas juntas', async ({ app: { pagina: p } }) => {
  test.slow()
  await orcamentoPronto(p)
  // Multiplica os itens direto no banco: digitar 45 itens não acrescenta nada ao teste.
  await p.evaluate(async () => {
    const banco = await new Promise<IDBDatabase>((ok, erro) => {
      const pedido = indexedDB.open('mecatec')
      pedido.onsuccess = () => ok(pedido.result)
      pedido.onerror = () => erro(pedido.error)
    })
    const loja = banco.transaction('orcamentos', 'readwrite').objectStore('orcamentos')
    await new Promise<void>((ok) => {
      loja.getAll().onsuccess = (e) => {
        const o = (e.target as IDBRequest).result.find((x: { demonstracao: boolean }) => !x.demonstracao)
        o.itens = Array.from({ length: 15 }, (_, n) => o.itens.map((i: { id: string; descricao: string }) => ({ ...i, id: `${i.id}-${n}`, descricao: `${i.descricao} ${n + 1}` }))).flat()
        loja.put(o).onsuccess = () => ok()
      }
    })
    banco.close()
  })
  await p.reload()
  await p.getByRole('button', { name: 'GERAR ORÇAMENTO PNG' }).click()
  await imagemPronta(p)
  await expect(p.getByText(/^\d+ páginas$/)).toBeVisible()
  await simularFolhaDoIphone(p, 'cancelar')
  await p.getByRole('button', { name: 'COMPARTILHAR NO WHATSAPP' }).click()
  const [recebido] = await recebidosNaFolha(p)
  expect(recebido!.arquivos.length).toBeGreaterThan(1)
  expect(recebido!.arquivos.every((a) => a.tipo === 'image/png')).toBe(true)
})

test('Aprovação atualiza o painel; demonstração não conta', async ({ app: { pagina: p, ir } }) => {
  await esperarReais(p.locator('[data-teste="valor-orcado"]'), 'R$ 0,00')
  await orcamentoPronto(p)
  await p.getByRole('button', { name: /^Situação:/ }).click()
  await p.getByRole('radio', { name: 'Aprovado' }).click()
  await ir('/')
  await esperarReais(p.locator('[data-teste="valor-orcado"]'), 'R$ 1.150,00')
  await esperarReais(p.locator('[data-teste="valor-aprovado"]'), 'R$ 1.150,00')
  await expect(p.getByRole('link', { name: /DEMO/ })).toBeVisible()
})

test('Duplicar, excluir e desfazer', async ({ app: { pagina: p, ir } }) => {
  await orcamentoPronto(p)
  await p.getByRole('button', { name: /^Duplicar/ }).click()
  await expect(p.getByRole('heading', { name: /00002/ })).toBeVisible()
  await finalizar(p)
  await p.getByRole('button', { name: /^Excluir/ }).click()
  await p.getByRole('dialog').getByRole('button', { name: 'Excluir orçamento' }).click()
  await p.getByRole('button', { name: 'Desfazer' }).click()
  await ir('/orcamentos')
  await expect(p.getByRole('link', { name: /00001/ })).toBeVisible()
  await expect(p.getByRole('link', { name: /00002/ })).toBeVisible()
})

test('Custo e margem ficam só na oficina', async ({ app: { pagina: p } }) => {
  await comecarOrcamento(p)
  await p.getByLabel('Buscar peça').fill('Radiador de teste')
  await p.getByRole('button', { name: 'Usar “Radiador de teste”' }).click()
  const folha = p.getByRole('dialog')
  await folha.getByLabel('Preço unitário').fill('20000')
  await folha.getByRole('button', { name: /Código, marca e custo interno/ }).click()
  await folha.getByLabel(/^Custo unitário/).fill('12345')
  await folha.getByRole('button', { name: 'Adicionar ao orçamento' }).click()
  await expect(folha).toBeHidden()
  await incluirAvulso(p, 'peca', { nome: 'Mangueira de teste', preco: '1000' })
  await etapa(p, 5)
  await expect(p.getByText('Custo total das peças')).toBeHidden()
  await p.getByRole('button', { name: /Resultado da oficina/ }).click()
  await expect(p.getByText('Custo total das peças')).toBeVisible()
  await finalizar(p)
  // O que vai para a imagem é este documento: nele não existe custo nem margem.
  const emitido = await documentoEmitido(p)
  expect(emitido).toContain('Radiador de teste')
  expect(emitido).not.toMatch(/12345|custo|margem|resultado/i)
})

test('Acessibilidade das telas principais', async ({ app: { pagina: p, ir } }) => {
  test.slow()
  await orcamentoPronto(p)
  const id = p.url().split('/').at(-1)
  for (const tela of [`/orcamentos/${id}`, `/orcamentos/${id}/editar`, '/', '/orcamentos', '/clientes', '/catalogo', '/catalogo/pecas/novo', '/configuracoes', '/configuracoes/empresa', '/configuracoes/aparencia', '/configuracoes/backup', '/configuracoes/instalar']) {
    await ir(tela)
    await expect(p.locator('h1, h2').first()).toBeVisible()
    await p.waitForTimeout(500)
    const { violations } = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`), tela).toEqual([])
  }
})
