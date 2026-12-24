import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { banco, gravarMeta, lerMeta } from '@/data/banco'
import { ErroDeBackup, SenhaNecessaria, desfazerRestauracao, gerarArquivo, lerArquivo, montarBackup, restaurar, resumir } from '@/data/backup'
import { conferirSenha, definirSenha, lerBloqueio, removerBloqueio, senhaFraca, senhaValida } from '@/data/bloqueio'
import { atualizarConfiguracoes, codigoEmUso, excluirCategoria, excluirCliente, excluirFornecedor, excluirOrcamento, excluirPeca, proximoCodigo, registrarUso, salvarCliente, salvarFornecedor, salvarOrcamento, salvarPeca, salvarVeiculo } from '@/data/repositorio'
import { atualizarCatalogo, prepararBanco } from '@/data/semear'
import { emitirVersao, marcarExportada, novoId, orcamentoVazio } from '@/domain/orcamento'
import type { Cliente, Orcamento, Veiculo } from '@/domain/tipos'

const config = async () => (await banco.configuracoes.get('app'))!
const cliente = (nome = 'Cliente Teste'): Cliente => ({ id: novoId(), nome, documento: '', telefone: '33900000001', whatsapp: '', email: '', endereco: '', observacoes: '', criadoEm: '', atualizadoEm: '' })
const veiculo = (clienteId: string): Veiculo => ({ id: novoId(), clienteId, marca: 'Marca', modelo: 'Teste', versao: '', anoFabricacao: '', anoModelo: '2020', motorizacao: '', cilindrada: '', combustivel: '', transmissao: '', quilometragem: null, placa: 'ABC1D23', chassi: '', codigoMotor: '', observacoes: '', criadoEm: '', atualizadoEm: '' })
const rascunho = async (): Promise<Orcamento> => ({
  ...orcamentoVazio(await config()),
  itens: [{ id: novoId(), tipo: 'peca', catalogoId: '', descricao: 'Item', codigo: '', marca: '', unidade: 'un', quantidade: 1000, unitario: 1000, desconto: null, custo: 500 }],
  total: 1000,
})

beforeEach(async () => {
  await banco.delete()
  await prepararBanco()
})

describe('preparação do banco', () => {
  it('traz catálogo, configurações e uma única demonstração, sem repetir', async () => {
    await prepararBanco()
    expect(await banco.pecas.count()).toBeGreaterThan(1000)
    expect(await banco.categorias.count()).toBe(30)
    const orcamentos = await banco.orcamentos.toArray()
    expect(orcamentos).toHaveLength(1)
    expect(orcamentos[0]).toMatchObject({ demonstracao: true, numero: 0 })
    expect(orcamentos[0]!.condicoes.observacoes).toMatch(/demonstração/i)
    expect(await banco.clientes.count()).toBe(0)
    expect((await config()).orcamento.proximoNumero).toBe(1)
  })

  it('não recria a demonstração nem itens excluídos', async () => {
    const [demo] = await banco.orcamentos.toArray()
    await excluirOrcamento(demo!.id)
    const peca = (await banco.pecas.toCollection().first())!
    await excluirPeca(peca.id)
    // Simula uma versão nova do catálogo.
    const meta = await lerMeta('catalogo', { versao: 0, entregues: [] as string[] })
    const ausente = (await banco.pecas.toArray())[10]!
    await banco.pecas.delete(ausente.id)
    await gravarMeta('catalogo', { versao: 0.5, entregues: meta.entregues.filter((id) => id !== ausente.id) })
    await prepararBanco()
    expect(await banco.orcamentos.count()).toBe(0)
    expect(await banco.pecas.get(peca.id)).toBeUndefined()
    // O item que ainda não tinha sido entregue chega com código novo, sem repetir.
    const novo = (await banco.pecas.get(ausente.id))!
    expect(novo.nome).toBe(ausente.nome)
    expect(await banco.pecas.where('codigoInterno').equals(novo.codigoInterno).count()).toBe(1)
  })

  it('não sobrescreve preço e nome alterados pela oficina ao atualizar o catálogo', async () => {
    const peca = (await banco.pecas.toCollection().first())!
    await salvarPeca({ ...peca, nome: 'Nome da oficina', preco: 12345 })
    const meta = await lerMeta('catalogo', { versao: 0, entregues: [] as string[] })
    await gravarMeta('catalogo', { ...meta, versao: 0.5 })
    await atualizarCatalogo()
    expect(await banco.pecas.get(peca.id)).toMatchObject({ nome: 'Nome da oficina', preco: 12345 })
  })
})

describe('numeração', () => {
  it('é sequencial mesmo com gravações simultâneas', async () => {
    const lista = await Promise.all(Array.from({ length: 12 }, rascunho))
    const salvos = await Promise.all(lista.map(salvarOrcamento))
    expect(salvos.map((o) => o.numero).sort((a, b) => a - b)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1))
    expect((await config()).orcamento.proximoNumero).toBe(13)
  })

  it('mantém o número nas gravações seguintes, mesmo com cópia desatualizada', async () => {
    const o = await rascunho()
    const primeiro = await salvarOrcamento(o)
    const segundo = await salvarOrcamento({ ...o, total: 2000 })
    expect(segundo.numero).toBe(primeiro.numero)
  })

  it('reaproveita o número do último rascunho excluído e permite desfazer', async () => {
    const o = await salvarOrcamento(await rascunho())
    const desfazer = await excluirOrcamento(o.id)
    expect((await config()).orcamento.proximoNumero).toBe(o.numero)
    await desfazer()
    expect((await banco.orcamentos.get(o.id))!.numero).toBe(o.numero)
    expect((await salvarOrcamento(await rascunho())).numero).toBe(o.numero + 1)
  })

  it('não reaproveita número de orçamento já enviado', async () => {
    const o = await salvarOrcamento(await rascunho())
    const emitido = emitirVersao(o, await config())
    await salvarOrcamento(marcarExportada(emitido.orcamento, 1))
    await excluirOrcamento(o.id)
    expect((await salvarOrcamento(await rascunho())).numero).toBe(o.numero + 1)
  })

  it('ao desfazer, não duplica número já reutilizado', async () => {
    const o = await salvarOrcamento(await rascunho())
    const desfazer = await excluirOrcamento(o.id)
    const outro = await salvarOrcamento(await rascunho())
    expect(outro.numero).toBe(o.numero)
    await desfazer()
    const numeros = (await banco.orcamentos.toArray()).filter((x) => !x.demonstracao).map((x) => x.numero)
    expect(new Set(numeros).size).toBe(numeros.length)
  })
})

describe('cadastros', () => {
  it('exclui cliente com os veículos, preserva orçamentos e permite desfazer', async () => {
    const c = await salvarCliente(cliente())
    const v = await salvarVeiculo(veiculo(c.id))
    const o = await salvarOrcamento({ ...(await rascunho()), clienteId: c.id, veiculoId: v.id, cliente: c, veiculo: v })
    const desfazer = await excluirCliente(c.id)
    expect(await banco.clientes.count()).toBe(0)
    expect(await banco.veiculos.count()).toBe(0)
    expect((await banco.orcamentos.get(o.id))!.cliente!.nome).toBe('Cliente Teste')
    await desfazer()
    expect(await banco.veiculos.get(v.id)).toBeDefined()
  })

  it('gera o próximo código da categoria e detecta repetição', async () => {
    const categoria = (await banco.categorias.get('cat-freios'))!
    const codigo = await proximoCodigo(categoria)
    expect(codigo).toMatch(/^FRE-\d{3}$/)
    const modelo = (await banco.pecas.toCollection().first())!
    const nova = await salvarPeca({ ...modelo, id: 'nova', nome: 'Peça própria', categoriaId: categoria.id, codigoInterno: '', base: false }, 'data:image/png;base64,AAAA')
    expect(nova.codigoInterno).toBe(codigo)
    expect(nova.temFoto).toBe(true)
    expect(await codigoEmUso(codigo.toLowerCase(), 'outra')).toMatchObject({ id: 'nova' })
    expect(await codigoEmUso(codigo, 'nova')).toBeUndefined()
    await salvarPeca(nova, null)
    expect(await banco.fotos.get('nova')).toBeUndefined()
  })

  it('conta usos, protege categoria com itens e desvincula fornecedor', async () => {
    const peca = (await banco.pecas.toCollection().first())!
    await registrarUso('peca', peca.id)
    await registrarUso('peca', peca.id)
    expect((await banco.pecas.get(peca.id))!.usos).toBe(2)
    expect(await excluirCategoria(peca.categoriaId)).toBeGreaterThan(0)
    expect(await banco.categorias.get(peca.categoriaId)).toBeDefined()

    const f = await salvarFornecedor({ id: 'f1', nome: 'Fornecedor teste', telefone: '', whatsapp: '', email: '', observacoes: '', criadoEm: '', atualizadoEm: '' })
    await salvarPeca({ ...peca, fornecedorId: f.id })
    const desfazer = await excluirFornecedor(f.id)
    expect((await banco.pecas.get(peca.id))!.fornecedorId).toBe('')
    await desfazer()
    expect((await banco.pecas.get(peca.id))!.fornecedorId).toBe('f1')
  })
})

describe('cópia de segurança', () => {
  const preparar = async () => {
    const c = await salvarCliente(cliente('João Ação'))
    await salvarVeiculo(veiculo(c.id))
    const o = await salvarOrcamento({ ...(await rascunho()), clienteId: c.id, cliente: c })
    const e = emitirVersao(o, await config())
    await salvarOrcamento(marcarExportada(e.orcamento, 1))
    await atualizarConfiguracoes((x) => ({ ...x, orcamento: { ...x.orcamento, pagamento: 'Pix' } }))
    return { c, o }
  }
  const limpo = (b: Awaited<ReturnType<typeof montarBackup>>) => JSON.stringify(b.dados)

  it('exporta e restaura tudo, idêntico', async () => {
    const { c, o } = await preparar()
    const antes = await montarBackup()
    const arquivo = await gerarArquivo()
    expect(arquivo.name).toMatch(/^MECATEC-backup-\d{4}-\d\d-\d\d-\d\dh\d\d\.json$/)
    await banco.delete()
    await prepararBanco()
    const lido = await lerArquivo(await arquivo.text())
    expect(resumir(lido)).toMatchObject({ clientes: 1, veiculos: 1, orcamentos: 2 })
    await restaurar(lido, 'substituir')
    expect(limpo(await montarBackup())).toBe(limpo(antes))
    expect((await banco.clientes.get(c.id))!.nome).toBe('João Ação')
    expect((await banco.orcamentos.get(o.id))!.versoes[0]!.exportadaEm).toBeDefined()
    expect((await config()).orcamento.proximoNumero).toBe(2)
  })

  it('protege com senha e recusa senha errada', async () => {
    await preparar()
    const texto = await (await gerarArquivo('segredo-forte')).text()
    expect(texto).not.toContain('João')
    await expect(lerArquivo(texto)).rejects.toBeInstanceOf(SenhaNecessaria)
    await expect(lerArquivo(texto, 'errada')).rejects.toBeInstanceOf(ErroDeBackup)
    expect(resumir(await lerArquivo(texto, 'segredo-forte')).clientes).toBe(1)
  })

  it('não leva a senha de acesso do aparelho', async () => {
    await definirSenha('4821')
    const texto = await (await gerarArquivo()).text()
    expect(texto).not.toContain('bloqueio')
    expect(texto).not.toContain((await lerBloqueio())!.senha)
  })

  it('mescla mantendo o registro mais recente e sinaliza números repetidos', async () => {
    const { c, o } = await preparar()
    const copia = await lerArquivo(await (await gerarArquivo()).text())
    await new Promise((r) => setTimeout(r, 5))
    await salvarCliente({ ...c, nome: 'Nome atualizado depois' })
    copia.dados.clientes.push({ ...cliente('Só na cópia'), atualizadoEm: '2020-01-01' } as never)
    copia.dados.orcamentos.push({ ...copia.dados.orcamentos.find((x) => x.id === o.id)!, id: 'outro-aparelho' })
    const r = await restaurar(copia, 'mesclar')
    expect((await banco.clientes.get(c.id))!.nome).toBe('Nome atualizado depois')
    expect(await banco.clientes.count()).toBe(2)
    expect(r.numerosRepetidos).toEqual([o.numero])
    expect((await config()).orcamento.pagamento).toBe('Pix')
  })

  it('desfaz uma restauração por engano', async () => {
    const vazio = await lerArquivo(await (await gerarArquivo()).text())
    const { c } = await preparar()
    await restaurar(vazio, 'substituir')
    expect(await banco.clientes.count()).toBe(0)
    expect(await desfazerRestauracao()).toBe(true)
    expect((await banco.clientes.get(c.id))!.nome).toBe('João Ação')
    expect(await desfazerRestauracao()).toBe(false)
  })

  it.each([
    ['texto solto', 'olá'],
    ['outro aplicativo', '{"aplicativo":"OUTRO"}'],
    ['formato futuro', '{"aplicativo":"MECATEC","formato":99,"dados":{}}'],
    ['lista trocada por texto', '{"aplicativo":"MECATEC","formato":1,"dados":{"clientes":"x"}}'],
    ['registro sem id', '{"aplicativo":"MECATEC","formato":1,"dados":{"clientes":[{"nome":"x"}]}}'],
    ['orçamento com valor quebrado', '{"aplicativo":"MECATEC","formato":1,"dados":{"orcamentos":[{"id":"a","numero":1,"total":10.5}]}}'],
  ])('recusa arquivo inválido sem tocar nos dados: %s', async (_nome, texto) => {
    const antes = limpo(await montarBackup())
    await expect(lerArquivo(texto)).rejects.toBeInstanceOf(ErroDeBackup)
    expect(limpo(await montarBackup())).toBe(antes)
  })
})

describe('bloqueio de acesso', () => {
  it('confere a senha, limita tentativas e aceita o código de recuperação', async () => {
    const codigo = await definirSenha('4821')
    expect(codigo).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
    expect(JSON.stringify(await lerBloqueio())).not.toContain('4821')
    expect(await conferirSenha('4821')).toEqual({ ok: true })
    const inicio = 1_000_000
    for (let i = 4; i >= 1; i--) expect(await conferirSenha('0000', 'senha', inicio)).toEqual({ ok: false, restantes: i, suspensoAte: 0 })
    expect(await conferirSenha('0000', 'senha', inicio)).toEqual({ ok: false, restantes: 0, suspensoAte: inicio + 30_000 })
    // Durante a espera, nem a senha certa é avaliada.
    expect((await conferirSenha('4821', 'senha', inicio + 1000)).ok).toBe(false)
    expect(await conferirSenha('0000', 'senha', inicio + 31_000)).toMatchObject({ ok: false, suspensoAte: inicio + 31_000 + 60_000 })
    expect((await conferirSenha(codigo.toLowerCase().replace(/-/g, ' '), 'recuperacao', inicio + 200_000)).ok).toBe(true)
    expect((await lerBloqueio())!.tentativas).toBe(0)
    await removerBloqueio()
    expect(await conferirSenha('qualquer')).toEqual({ ok: true })
  })

  it('valida o formato e aponta senhas óbvias', () => {
    expect(['1234', '12345678'].every(senhaValida)).toBe(true)
    expect(['123', '123456789', 'abcd', ''].some(senhaValida)).toBe(false)
    expect(['1111', '1234', '4321', '456789'].every(senhaFraca)).toBe(true)
    expect(['4821', '9074'].some(senhaFraca)).toBe(false)
  })
})

vi.setConfig({ testTimeout: 20_000 })
