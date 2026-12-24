/**
 * Diagramação do orçamento. Tudo é medido antes de desenhar: cada trecho vira um bloco
 * com altura conhecida, e os blocos são distribuídos em uma ou mais páginas. A página
 * nunca passa da proporção em que o WhatsApp ainda mantém o texto legível.
 */
import { formatarMoeda, formatarQuantidade } from '@/domain/dinheiro'
import { anoDoVeiculo, formatarNumero, motorDoVeiculo, nomeDoVeiculo } from '@/domain/orcamento'
import type { DocumentoOrcamento, LinhaDocumento } from '@/domain/tipos'
import { formatarCnpj, formatarData, formatarDocumento, formatarItens, formatarPlaca, formatarQuilometragem, formatarTelefone, linhasDoEndereco, normalizarTelefone, tipoDePlaca } from '@/domain/validacao'
import { comOpacidade } from '@/domain/cores'
import {
  chanfrado, type Ctx, engrenagem, escrever, escreverEspacado, horizontal, type Icone, icone, type Letra, medir, placa, quebrar, risco, vertical,
} from './desenho'
import { ESCURO, MARCA_DAGUA, type Tema } from './tema'

export const LARGURA = 1080
/** Altura em que a página vira. O WhatsApp reduz a imagem para 1600 px no lado maior. */
export const ALTURA_MAXIMA = 2200
/** Folga para o orçamento caber inteiro em uma página, em vez de virar só com o rodapé. */
const ALTURA_PAGINA_UNICA = 2440
const M = 48
const U = LARGURA - 2 * M
const RODAPE = 104

export interface Recursos {
  logo: CanvasImageSource
  logoLargura: number
  logoAltura: number
  simbolo: CanvasImageSource
}

interface Bloco {
  altura: number
  desenhar: (ctx: Ctx, y: number) => void
  /** Não pode ficar no fim da página separado do bloco seguinte. */
  comProximo?: boolean
  /** Cabeçalho redesenhado quando a página vira antes deste bloco. */
  repetir?: Bloco[]
  /** Não tem margem própria em cima: precisa de respiro no começo da página. */
  colado?: boolean
}

export interface Pagina {
  altura: number
  desenhar: (ctx: Ctx) => void
}

const CROMADO = ['#93A2B4', '#E6EBF1', '#7B8A9D', '#C3CDD8', '#56657A']

export function diagramar(ctx: Ctx, doc: DocumentoOrcamento, tema: Tema, recursos: Recursos): Pagina[] {
  const numero = formatarNumero(doc.numero, doc.demonstracao)

  // Cabeçalho da primeira página

  const cabecalho = (): Bloco => {
    const { empresa } = doc
    const caixa = { x: M - 6, l: 392, a: 214 }
    const x = M + 392 + 34
    const largura = LARGURA - M - x
    const linhas: { texto: string; altura: number; letra: Letra; icone?: Icone; nota?: string }[] = []
    const incluir = (texto: string, altura: number, letra: Letra) =>
      quebrar(ctx, texto, letra, largura).forEach((t) => linhas.push({ texto: t, altura, letra }))

    if (empresa.nomeEmpresarial) incluir(empresa.nomeEmpresarial, 34, { peso: 600, tamanho: 27, cor: ESCURO.texto })
    if (empresa.nomeFantasiaOficial && empresa.nomeFantasia) incluir(`Nome fantasia: ${empresa.nomeFantasia}`, 29, { peso: 500, tamanho: 22, cor: ESCURO.suave })
    if (empresa.cnpj) incluir(`CNPJ ${formatarCnpj(empresa.cnpj)}`, 32, { peso: 500, tamanho: 23, cor: ESCURO.suave })
    for (const l of linhasDoEndereco(empresa.endereco)) incluir(l, 29, { tamanho: 21.5, cor: ESCURO.suave })
    const contatos: typeof linhas = []
    const zap = empresa.whatsapp || empresa.telefone
    if (zap) contatos.push({ texto: formatarTelefone(zap), altura: 46, letra: { familia: 'display', peso: 700, tamanho: 30, cor: ESCURO.texto }, icone: 'telefone', nota: empresa.whatsapp ? 'WhatsApp' : '' })
    if (empresa.telefone && normalizarTelefone(empresa.telefone) !== normalizarTelefone(zap))
      contatos.push({ texto: formatarTelefone(empresa.telefone), altura: 34, letra: { peso: 600, tamanho: 23, cor: ESCURO.suave }, icone: 'telefone' })
    if (empresa.email) contatos.push({ texto: empresa.email, altura: 32, letra: { peso: 500, tamanho: 21.5, cor: ESCURO.suave }, icone: 'email' })

    const somar = (l: typeof linhas) => l.reduce((s, i) => s + i.altura, 0)
    const texto = somar(linhas) + (contatos.length ? 10 + somar(contatos) : 0)
    const altura = Math.max(caixa.a, texto) + 66

    return {
      altura,
      desenhar(c, y) {
        c.fillStyle = vertical(c, y, altura, [ESCURO.topo, ESCURO.base])
        c.fillRect(0, y, LARGURA, altura)
        c.save()
        c.beginPath()
        c.rect(0, y, LARGURA, altura)
        c.clip()
        c.strokeStyle = 'rgba(255,255,255,.045)'
        c.lineWidth = 3
        engrenagem(c, LARGURA - 70, y + altura * 0.46, 250)
        c.stroke()
        engrenagem(c, LARGURA - 390, y + altura + 40, 132, 10)
        c.stroke()
        c.restore()

        // O logotipo ocupa a caixa sem deformar.
        const escala = Math.min(caixa.l / recursos.logoLargura, caixa.a / recursos.logoAltura)
        const [l, a] = [recursos.logoLargura * escala, recursos.logoAltura * escala]
        c.drawImage(recursos.logo, caixa.x + (caixa.l - l) / 2, y + (altura - a) / 2, l, a)

        const barra = c.createLinearGradient(0, y + 44, 0, y + altura - 44)
        barra.addColorStop(0, 'rgba(255,255,255,0)')
        barra.addColorStop(0.5, comOpacidade(tema.sobreFaixa, 0.75))
        barra.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = barra
        c.fillRect(x - 20, y + 44, 2, altura - 88)

        let cy = y + (altura - texto) / 2
        for (const i of linhas) {
          escrever(c, i.texto, x, cy, i.altura, i.letra)
          cy += i.altura
        }
        cy += 10
        for (const i of contatos) {
          const lado = i.letra.tamanho * 0.92
          if (i.icone) icone(c, i.icone, x, cy + (i.altura - lado) / 2, lado, tema.sobreFaixa, 2)
          const usado = escrever(c, i.texto, x + lado + 13, cy, i.altura, i.letra, { caber: largura - lado - 13 })
          if (i.nota) escrever(c, i.nota, x + lado + 13 + usado + 16, cy, i.altura, { peso: 500, tamanho: 21.5, cor: tema.sobreFaixa })
          cy += i.altura
        }
      },
    }
  }

  const faixaDoTitulo = (): Bloco => {
    const altura = 124
    return {
      altura,
      desenhar(c, y) {
        c.fillStyle = horizontal(c, 0, LARGURA, tema.faixa)
        c.fillRect(0, y, LARGURA, altura)
        c.fillStyle = horizontal(c, 0, LARGURA, ['#8797AA', '#F2F5F9', tema.sobreFaixa, tema.faixa[0]])
        c.fillRect(0, y, LARGURA, 4)

        escrever(c, 'ORÇAMENTO', M, y + 22, 50, { familia: 'display', peso: 700, tamanho: 45, cor: '#FFFFFF' })
        escreverEspacado(c, 'DE SERVIÇOS AUTOMOTIVOS', M + 2, y + 76, 28, { peso: 600, tamanho: 20.5, cor: tema.sobreFaixa }, 2.4)

        const campos: [string, string, Letra][] = [
          ['VÁLIDO ATÉ', formatarData(doc.validade), { peso: 600, tamanho: 27, cor: '#FFFFFF' }],
          ['EMISSÃO', formatarData(doc.emissao), { peso: 600, tamanho: 27, cor: '#FFFFFF' }],
          [doc.versao > 1 ? `Nº · VERSÃO ${doc.versao}` : 'NÚMERO', numero, { familia: 'display', peso: 700, tamanho: 34, cor: '#FFFFFF' }],
        ]
        let direita = LARGURA - M
        campos.forEach(([rotulo, valor, letra], i) => {
          const r: Letra = { peso: 600, tamanho: 18, cor: tema.sobreFaixa }
          const largura = Math.max(medir(c, valor, letra), medir(c, rotulo, r) + rotulo.length * 1.2)
          const x = direita - largura
          if (i) risco(c, direita + 22, y + 34, direita + 22, y + altura - 32, 'rgba(255,255,255,.22)')
          escreverEspacado(c, rotulo, x, y + 30, 24, r, 1.2)
          escrever(c, valor, x, y + 58, 40, letra)
          direita = x - 44
        })
      },
    }
  }

  const avisoDeDemonstracao = (): Bloco => ({
    altura: 50,
    desenhar(c, y) {
      c.fillStyle = '#8E1B23'
      c.fillRect(0, y, LARGURA, 50)
      escrever(c, 'DEMONSTRAÇÃO: cliente, veículo e valores fictícios, sem valor comercial', LARGURA / 2, y, 50, { peso: 600, tamanho: 23, cor: '#FFFFFF' }, { alinhar: 'center', caber: U })
    },
  })

  // Cliente e veículo

  interface CampoTexto {
    rotulo: string
    valor: string
  }

  const painel = (largura: number, nomeIcone: Icone, titulo: string, nome: string, campos: CampoTexto[], placaDoVeiculo = '') => {
    const interno = largura - 48
    const letraNome: Letra = { peso: 600, tamanho: 29, cor: tema.tinta }
    const linhasNome = quebrar(ctx, nome, letraNome, interno).slice(0, 3)
    const letraRotulo: Letra = { peso: 500, tamanho: 19, cor: tema.fraca }
    const letraValor: Letra = { peso: 600, tamanho: 23, cor: tema.tinta }
    const colunas = Math.max(1, Math.min(3, campos.length))
    const larguraCampo = (interno - (colunas - 1) * 14) / colunas
    const fileiras: { campos: (CampoTexto & { linhas: string[] })[]; altura: number }[] = []
    for (let i = 0; i < campos.length; i += colunas) {
      const f = campos.slice(i, i + colunas).map((v) => ({ ...v, linhas: quebrar(ctx, v.valor, letraValor, larguraCampo).slice(0, 2) }))
      fileiras.push({ campos: f, altura: 26 + Math.max(...f.map((v) => v.linhas.length)) * 29 + 10 })
    }
    const altura = 78 + linhasNome.length * 36 + 10 + fileiras.reduce((s, f) => s + f.altura, 0) + 10
    return {
      altura,
      desenhar(c: Ctx, x: number, y: number, total: number) {
        chanfrado(c, x, y, largura, total, 14)
        c.fillStyle = tema.painel
        c.fill()
        c.strokeStyle = tema.linha
        c.lineWidth = 1.5
        c.stroke()
        c.save()
        chanfrado(c, x, y, largura, total, 14)
        c.clip()
        c.fillStyle = tema.destaque
        c.fillRect(x, y, 6, total)
        c.restore()

        icone(c, nomeIcone, x + 24, y + 31, 28, tema.destaque, 2)
        escreverEspacado(c, titulo, x + 63, y + 24, 42, { peso: 700, tamanho: 20, cor: tema.destaque }, 2)
        if (placaDoVeiculo) desenharPlaca(c, placaDoVeiculo, x + largura - 24 - 172, y + 18)
        let cy = y + 78
        for (const l of linhasNome) {
          escrever(c, l, x + 24, cy, 36, letraNome)
          cy += 36
        }
        cy += 10
        for (const f of fileiras) {
          f.campos.forEach((v, i) => {
            const cx = x + 24 + i * (larguraCampo + 14)
            escrever(c, v.rotulo, cx, cy, 24, letraRotulo)
            v.linhas.forEach((l, k) => escrever(c, l, cx, cy + 25 + k * 29, 29, letraValor))
          })
          cy += f.altura
        }
      },
    }
  }

  const desenharPlaca = (c: Ctx, texto: string, x: number, y: number) => {
    const [l, a] = [172, 56]
    const mercosul = tipoDePlaca(texto) !== 'anterior'
    chanfrado(c, x, y, l, a, 7)
    c.fillStyle = mercosul ? '#FFFFFF' : '#C9CED6'
    c.fill()
    c.strokeStyle = '#1B222C'
    c.lineWidth = 2.5
    c.stroke()
    if (mercosul) {
      c.save()
      chanfrado(c, x, y, l, a, 7)
      c.clip()
      c.fillStyle = '#17408F'
      c.fillRect(x, y, l, 14)
      c.restore()
    }
    const topo = mercosul ? 14 : 0
    escrever(c, formatarPlaca(texto), x + l / 2, y + topo, a - topo, { familia: 'display', peso: 700, tamanho: 29, cor: '#10151D' }, { alinhar: 'center', caber: l - 18 })
  }

  const identificacao = (): Bloco => {
    const { cliente, veiculo } = doc
    const camposCliente: CampoTexto[] = []
    const telefone = cliente.whatsapp || cliente.telefone
    if (telefone) camposCliente.push({ rotulo: 'Telefone', valor: formatarTelefone(telefone) })
    if (cliente.documento) camposCliente.push({ rotulo: cliente.documento.length > 11 ? 'CNPJ' : 'CPF', valor: formatarDocumento(cliente.documento) })
    const largura = veiculo ? (U - 20) / 2 : U
    const p1 = painel(largura, 'cliente', 'CLIENTE', cliente.nome, camposCliente)
    const p2 =
      veiculo &&
      painel(
        largura, 'veiculo', 'VEÍCULO', nomeDoVeiculo(veiculo),
        [
          { rotulo: 'Ano', valor: anoDoVeiculo(veiculo) },
          { rotulo: veiculo.motorizacao || veiculo.cilindrada ? 'Motorização' : 'Combustível', valor: motorDoVeiculo(veiculo) },
          { rotulo: 'Quilometragem', valor: formatarQuilometragem(veiculo.quilometragem) },
        ].filter((v) => v.valor),
        veiculo.placa,
      )
    const altura = Math.max(p1.altura, p2 ? p2.altura : 0)
    return {
      altura: altura + 28,
      desenhar(c, y) {
        p1.desenhar(c, M, y + 28, altura)
        if (p2) p2.desenhar(c, M + largura + 20, y + 28, altura)
      },
    }
  }

  // Tabelas

  const X = M + 18
  const DIREITA_TOTAL = LARGURA - M - 18
  const DIREITA_UNITARIO = DIREITA_TOTAL - 174
  const DIREITA_QTD = DIREITA_UNITARIO - 158
  const LARGURA_DESCRICAO = DIREITA_QTD - 88 - X

  const titulo = (nomeIcone: Icone, texto: string, direita = ''): Bloco => ({
    altura: 82,
    comProximo: true,
    desenhar(c, y) {
      const topo = y + 30
      chanfrado(c, M, topo, 46, 42, 9)
      c.fillStyle = vertical(c, topo, 42, tema.faixa)
      c.fill()
      icone(c, nomeIcone, M + 10, topo + 8, 26, tema.sobreFaixa, 2)
      escrever(c, texto, M + 60, topo, 42, { familia: 'display', peso: 600, tamanho: 25, cor: tema.tinta })
      if (direita) escrever(c, direita, LARGURA - M, topo, 42, { peso: 500, tamanho: 21, cor: tema.fraca }, { alinhar: 'right' })
    },
  })

  const cabecalhoDaTabela = (): Bloco => ({
    altura: 42,
    comProximo: true,
    desenhar(c, y) {
      c.fillStyle = horizontal(c, M, U, tema.faixa)
      c.fillRect(M, y, U, 42)
      const l: Letra = { peso: 600, tamanho: 18.5, cor: '#FFFFFF' }
      escreverEspacado(c, 'DESCRIÇÃO', X, y, 42, l, 1.2)
      escreverEspacado(c, 'QTD.', DIREITA_QTD, y, 42, l, 1.2, 'right')
      escreverEspacado(c, 'UNITÁRIO', DIREITA_UNITARIO, y, 42, l, 1.2, 'right')
      escreverEspacado(c, 'TOTAL', DIREITA_TOTAL, y, 42, l, 1.2, 'right')
    },
  })

  const linhaDaTabela = (item: LinhaDocumento, indice: number, servico: boolean): Bloco => {
    const letra: Letra = { peso: 500, tamanho: 26, cor: tema.tinta }
    const menor: Letra = { tamanho: 20.5, cor: tema.fraca }
    const descricao = quebrar(ctx, item.descricao, letra, LARGURA_DESCRICAO)
    const extra = [item.marca, item.codigo && `Cód. ${item.codigo}`].filter(Boolean).join(' · ')
    const linhasExtra = extra ? quebrar(ctx, extra, menor, LARGURA_DESCRICAO) : []
    const desconto = item.desconto > 0 ? `Desconto${item.descontoRotulo ? ` de ${item.descontoRotulo}` : ''}: - ${formatarMoeda(item.desconto)}` : ''
    const esquerda = descricao.length * 32 + linhasExtra.length * 27 + (desconto ? 27 : 0)
    const altura = Math.max(esquerda, desconto ? 59 : 32) + 28
    return {
      altura,
      desenhar(c, y) {
        if (indice % 2) {
          c.fillStyle = tema.zebra
          c.fillRect(M, y, U, altura)
        }
        risco(c, M, y + altura, M + U, y + altura, tema.linha)
        let cy = y + 14
        for (const l of descricao) {
          escrever(c, l, X, cy, 32, letra)
          cy += 32
        }
        for (const l of linhasExtra) {
          escrever(c, l, X, cy, 27, menor)
          cy += 27
        }
        if (desconto) escrever(c, desconto, X, cy, 27, { peso: 500, tamanho: 20.5, cor: tema.desconto }, { caber: LARGURA_DESCRICAO })

        const quantidade = `${formatarQuantidade(item.quantidade)}${servico || item.unidade === 'sv' ? '' : ` ${item.unidade}`}`
        const valor: Letra = { peso: 500, tamanho: 25, cor: tema.suave }
        escrever(c, quantidade, DIREITA_QTD, y + 14, 32, valor, { alinhar: 'right', caber: 92 })
        escrever(c, formatarMoeda(item.unitario), DIREITA_UNITARIO, y + 14, 32, valor, { alinhar: 'right', caber: 148 })
        escrever(c, formatarMoeda(item.total), DIREITA_TOTAL, y + 14, 32, { peso: 700, tamanho: 26, cor: tema.tinta }, { alinhar: 'right', caber: 164 })
        if (desconto) {
          const riscado: Letra = { tamanho: 20.5, cor: tema.fraca }
          const l = escrever(c, formatarMoeda(item.bruto), DIREITA_TOTAL, y + 46, 27, riscado, { alinhar: 'right' })
          risco(c, DIREITA_TOTAL - l - 2, y + 59.5, DIREITA_TOTAL + 2, y + 59.5, tema.fraca, 1.6)
        }
      },
    }
  }

  const tabela = (nomeIcone: Icone, nome: string, itens: LinhaDocumento[], servico: boolean): Bloco[] => {
    if (!itens.length) return []
    const contagem = formatarItens(itens.length)
    const repetir = [titulo(nomeIcone, `${nome} (continuação)`), cabecalhoDaTabela()]
    return [titulo(nomeIcone, nome, contagem), cabecalhoDaTabela(), ...itens.map((item, i) => ({ ...linhaDaTabela(item, i, servico), repetir }))]
  }

  // Resumo financeiro

  const resumo = (): Bloco => {
    const t = doc.totais
    const linhas: { rotulo: string; valor: string; cor?: string; forte?: boolean }[] = [
      { rotulo: 'Total de peças', valor: formatarMoeda(t.pecas) },
      { rotulo: 'Total de mão de obra', valor: formatarMoeda(t.servicos) },
      { rotulo: 'Subtotal', valor: formatarMoeda(t.subtotal), forte: true },
    ]
    if (t.descontoItens > 0) linhas.push({ rotulo: 'Descontos nos itens', valor: `- ${formatarMoeda(t.descontoItens)}`, cor: tema.desconto })
    if (t.descontoGeral > 0)
      linhas.push({ rotulo: `Desconto${t.descontoGeralRotulo ? ` (${t.descontoGeralRotulo})` : ''}`, valor: `- ${formatarMoeda(t.descontoGeral)}`, cor: tema.desconto })
    const passo = 44
    const larguraLista = 478
    const altura = Math.max(linhas.length * passo + 24, 188)
    return {
      altura: altura + 30,
      desenhar(c, y) {
        const topo = y + 30
        chanfrado(c, M, topo, larguraLista, altura, 14)
        c.fillStyle = tema.painel
        c.fill()
        c.strokeStyle = tema.linha
        c.lineWidth = 1.5
        c.stroke()
        const inicio = topo + (altura - linhas.length * passo) / 2
        linhas.forEach((l, i) => {
          const ly = inicio + i * passo
          if (l.forte) risco(c, M + 24, ly, M + larguraLista - 24, ly, tema.linha)
          const valor: Letra = { peso: l.forte ? 700 : 600, tamanho: 24, cor: l.cor ?? tema.tinta }
          const larguraValor = medir(c, l.valor, valor)
          escrever(c, l.rotulo, M + 24, ly, passo, { peso: l.forte ? 600 : 500, tamanho: 23, cor: l.cor ?? tema.suave }, { caber: larguraLista - 48 - larguraValor - 14 })
          escrever(c, l.valor, M + larguraLista - 24, ly, passo, valor, { alinhar: 'right' })
        })

        // Total na placa hexagonal do logotipo.
        const x = M + larguraLista + 22
        const l = LARGURA - M - x
        const meio = Math.min(altura, 208)
        const py = topo + (altura - meio) / 2
        placa(c, x, py, l, meio)
        c.fillStyle = vertical(c, py, meio, CROMADO)
        c.fill()
        placa(c, x + 7, py + 7, l - 14, meio - 14)
        c.fillStyle = vertical(c, py, meio, tema.placa)
        c.fill()
        placa(c, x + 13, py + 13, l - 26, meio - 26)
        c.strokeStyle = comOpacidade(tema.sobreFaixa, 0.4)
        c.lineWidth = 1.5
        c.stroke()
        const rotulo = 'TOTAL DO ORÇAMENTO'
        const letra: Letra = { peso: 600, tamanho: 21, cor: tema.sobreFaixa }
        const larguraRotulo = medir(c, rotulo, letra) + (rotulo.length - 1) * 2
        const centro = x + l / 2
        escreverEspacado(c, rotulo, centro - larguraRotulo / 2, py + meio / 2 - 58, 30, letra, 2)
        escrever(c, formatarMoeda(t.total), centro, py + meio / 2 - 26, 80, { familia: 'display', peso: 700, tamanho: 60, cor: '#FFFFFF' }, { alinhar: 'center', caber: l - 92 })
      },
    }
  }

  // Condições e textos

  const condicoes = (): Bloco[] => {
    const { validadeDias, prazo, pagamento, garantia, observacoes } = doc.condicoes
    const letra: Letra = { peso: 500, tamanho: 23, cor: tema.tinta }
    const larguraCelula = (U - 20) / 2
    const util = larguraCelula - 24 - 40 - 20
    const dias = validadeDias === 1 ? '1 dia' : `${validadeDias} dias`
    const todas: { icone: Icone; rotulo: string; texto: string }[] = [
      { icone: 'validade', rotulo: 'Validade do orçamento', texto: `${dias}, até ${formatarData(doc.validade)}` },
      { icone: 'prazo', rotulo: 'Prazo estimado', texto: prazo },
      { icone: 'pagamento', rotulo: 'Condições de pagamento', texto: pagamento },
      { icone: 'garantia', rotulo: 'Garantia', texto: garantia },
    ]
    const curtas: ((typeof todas)[number] & { linhas: string[] })[] = []
    const longas: typeof todas = []
    for (const item of todas.filter((i) => i.texto.trim())) {
      const linhas = quebrar(ctx, item.texto, letra, util)
      if (linhas.length <= 4) curtas.push({ ...item, linhas })
      else longas.push(item)
    }
    if (observacoes.trim()) longas.push({ icone: 'observacoes', rotulo: 'Observações', texto: observacoes })

    const blocos: Bloco[] = []
    for (let i = 0; i < curtas.length; i += 2) {
      const par = curtas.slice(i, i + 2)
      const altura = Math.max(...par.map((p) => p.linhas.length)) * 30 + 26 + 30
      blocos.push({
        altura: altura + (i ? 14 : 24),
        desenhar(c, y) {
          const topo = y + (i ? 14 : 24)
          par.forEach((p, k) => {
            // Sozinha na fileira, a célula ocupa a largura toda.
            const l = par.length === 1 ? U : larguraCelula
            const x = M + k * (larguraCelula + 20)
            chanfrado(c, x, topo, l, altura, 12)
            c.fillStyle = tema.painel
            c.fill()
            c.strokeStyle = tema.linha
            c.lineWidth = 1.5
            c.stroke()
            icone(c, p.icone, x + 20, topo + 18, 27, tema.destaque, 2)
            escrever(c, p.rotulo, x + 64, topo + 16, 26, { peso: 500, tamanho: 19.5, cor: tema.fraca })
            p.linhas.forEach((t, n) => escrever(c, t, x + 64, topo + 43 + n * 30, 30, letra))
          })
        },
      })
    }
    for (const item of longas) {
      const linhas = quebrar(ctx, item.texto, letra, U - 44)
      const cabeca: Bloco = {
        altura: 66,
        comProximo: true,
        desenhar(c, y) {
          icone(c, item.icone, M, y + 32, 27, tema.destaque, 2)
          escrever(c, item.rotulo, M + 42, y + 30, 32, { peso: 700, tamanho: 22, cor: tema.tinta })
        },
      }
      blocos.push(cabeca, ...linhas.map((t): Bloco => ({ altura: 31, colado: true, desenhar: (c, y) => void escrever(c, t, M + 42, y, 31, { ...letra, peso: 400, cor: tema.suave }) })))
    }
    return blocos
  }

  const agradecimento = (): Bloco[] => {
    if (!doc.mensagem.trim()) return []
    const letra: Letra = { peso: 600, tamanho: 25, cor: tema.tinta }
    const linhas = quebrar(ctx, doc.mensagem, letra, U - 80)
    return [{ altura: 40 + linhas.length * 34, desenhar: (c, y) => linhas.forEach((t, i) => escrever(c, t, LARGURA / 2, y + 40 + i * 34, 34, letra, { alinhar: 'center' })) }]
  }

  const cabecalhoCompacto = (): Bloco => ({
    altura: 112,
    desenhar(c, y) {
      c.fillStyle = vertical(c, y, 112, [ESCURO.topo, ESCURO.base])
      c.fillRect(0, y, LARGURA, 112)
      c.fillStyle = horizontal(c, 0, LARGURA, ['#8797AA', '#F2F5F9', tema.sobreFaixa, tema.faixa[0]])
      c.fillRect(0, y + 108, LARGURA, 4)
      c.drawImage(recursos.simbolo, M - 8, y + 14, 82, 82)
      escrever(c, `ORÇAMENTO ${numero}${doc.versao > 1 ? ` · VERSÃO ${doc.versao}` : ''}`, M + 92, y + 20, 36, { familia: 'display', peso: 700, tamanho: 27, cor: '#FFFFFF' })
      const final = [doc.veiculo && nomeDoVeiculo(doc.veiculo), doc.veiculo?.placa && formatarPlaca(doc.veiculo.placa)].filter(Boolean).join(' · ')
      const letra: Letra = { peso: 500, tamanho: 21.5, cor: ESCURO.suave }
      const partes = [doc.cliente.nome, final].filter(Boolean)
      const util = (U - 92 - (partes.length - 1) * 26) / partes.length
      // Cada parte usa o que a outra não precisar; o excesso termina em reticências.
      const larguras = partes.map((p) => medir(c, p, letra))
      let x = M + 92
      partes.forEach((p, i) => {
        const sobra = Math.max(0, util - (larguras[1 - i] ?? util))
        if (i) {
          escrever(c, '·', x + 9, y + 57, 30, letra)
          x += 26
        }
        x += escrever(c, p, x, y + 57, 30, letra, { caber: util + sobra, minimo: 0.95 })
      })
    },
  })

  const rodape = (c: Ctx, y: number, pagina: number, paginas: number) => {
    c.fillStyle = vertical(c, y, RODAPE, [ESCURO.topo, ESCURO.base])
    c.fillRect(0, y, LARGURA, RODAPE)
    c.fillStyle = horizontal(c, 0, LARGURA, [tema.faixa[0], tema.sobreFaixa, '#F2F5F9', '#8797AA'])
    c.fillRect(0, y, LARGURA, 4)
    const letra: Letra = { peso: 600, tamanho: 23, cor: '#FFFFFF' }
    if (paginas === 1) {
      const util = U - 76
      const l = Math.min(medir(c, doc.frase, letra), util)
      const x = (LARGURA - l - 76) / 2
      c.drawImage(recursos.simbolo, x, y + 22, 62, 62)
      escrever(c, doc.frase, x + 76, y + 4, RODAPE - 4, letra, { caber: util })
      return
    }
    c.drawImage(recursos.simbolo, M - 6, y + 22, 62, 62)
    const texto = `Página ${pagina} de ${paginas}`
    const largura = medir(c, texto, { peso: 600, tamanho: 22 })
    escrever(c, doc.frase, M + 70, y + 4, RODAPE - 4, letra, { caber: U - 70 - largura - 24 })
    escrever(c, texto, LARGURA - M, y + 4, RODAPE - 4, { peso: 600, tamanho: 22, cor: tema.sobreFaixa }, { alinhar: 'right' })
  }

  // Distribuição em páginas

  const corpo: Bloco[] = [
    identificacao(),
    ...tabela('pecas', 'PEÇAS E COMPONENTES', doc.pecas, false),
    ...tabela('servicos', 'SERVIÇOS E MÃO DE OBRA', doc.servicos, true),
    resumo(),
    ...condicoes(),
    ...agradecimento(),
  ]
  const abertura = [cabecalho(), faixaDoTitulo(), ...(doc.demonstracao ? [avisoDeDemonstracao()] : [])]
  const total = [...abertura, ...corpo].reduce((s, b) => s + b.altura, RODAPE + 40)
  const limite = (total <= ALTURA_PAGINA_UNICA ? ALTURA_PAGINA_UNICA : ALTURA_MAXIMA) - RODAPE - 40
  const paginas: { blocos: Bloco[]; altura: number }[] = []
  const novaPagina = (topo: Bloco[]) => {
    const p = { blocos: [...topo], altura: topo.reduce((s, b) => s + b.altura, 0) }
    paginas.push(p)
    return p
  }
  let atual = novaPagina(abertura)
  let minimo = abertura.length
  corpo.forEach((bloco, i) => {
    let precisa = bloco.altura
    for (let j = i; corpo[j]!.comProximo && corpo[j + 1]; j++) precisa += corpo[j + 1]!.altura
    if (atual.altura + precisa > limite && atual.blocos.length > minimo) {
      const topo = [cabecalhoCompacto()]
      const inicio = bloco.repetir ?? (bloco.colado ? [{ altura: 30, desenhar: () => {} }] : [])
      minimo = topo.length + inicio.length
      atual = novaPagina([...topo, ...inicio])
    }
    atual.blocos.push(bloco)
    atual.altura += bloco.altura
  })

  return paginas.map((p, i) => {
    const altura = Math.ceil(p.altura + 40 + RODAPE)
    return {
      altura,
      desenhar(c) {
        c.fillStyle = tema.papel
        c.fillRect(0, 0, LARGURA, altura)
        let y = 0
        for (const b of p.blocos) {
          b.desenhar(c, y)
          y += b.altura
        }
        rodape(c, altura - RODAPE, i + 1, paginas.length)
        if (doc.demonstracao) marcaDagua(c, altura)
      },
    }
  })

  function marcaDagua(c: Ctx, altura: number) {
    c.save()
    c.translate(LARGURA / 2, 0)
    for (let y = 780; y < altura - RODAPE - 190; y += 560) {
      c.save()
      c.translate(0, y)
      c.rotate(-Math.PI / 9)
      escrever(c, 'DEMONSTRAÇÃO', 0, -60, 120, { familia: 'display', peso: 700, tamanho: 118, cor: MARCA_DAGUA(tema) }, { alinhar: 'center' })
      c.restore()
    }
    c.restore()
  }
}
