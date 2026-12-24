/**
 * Diagramação do orçamento. Tudo é medido antes de desenhar: cada trecho vira um bloco
 * com altura conhecida, e os blocos são distribuídos em uma ou mais páginas. A página
 * nunca passa da proporção em que o WhatsApp ainda mantém o texto legível.
 */
import { formatarMoeda, formatarQuantidade } from '@/domain/dinheiro'
import { anoDoVeiculo, formatarNumero, motorDoVeiculo, nomeDoVeiculo } from '@/domain/orcamento'
import type { DocumentoOrcamento, LinhaDocumento } from '@/domain/tipos'
import { formatarCnpj, formatarData, formatarDocumento, formatarItens, formatarPlaca, formatarQuilometragem, formatarTelefone, linhasDoEndereco, normalizarTelefone, tipoDePlaca } from '@/domain/validacao'
import { chanfrado, type Ctx, escrever, escreverEspacado, faceta, fio, type Icone, icone, lamina, type Letra, medir, quebrar, risco, simbolo } from './desenho'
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

export function diagramar(ctx: Ctx, doc: DocumentoOrcamento, tema: Tema, recursos: Recursos): Pagina[] {
  const numero = formatarNumero(doc.numero, doc.demonstracao)

  // Cabeçalho da primeira página

  const cabecalho = (): Bloco => {
    const { empresa } = doc
    const margem = 46
    const corte = 716
    const largura = 540
    // Logotipo oficial é uma faixa; emblema e imagem enviada são mais altos.
    const escala = Math.min(500 / recursos.logoLargura, 150 / recursos.logoAltura)
    const logo = { l: recursos.logoLargura * escala, a: recursos.logoAltura * escala }
    const linhas: { texto: string; altura: number; letra: Letra; icone?: Icone; nota?: string }[] = []
    const incluir = (texto: string, altura: number, letra: Letra) =>
      quebrar(ctx, texto, letra, largura).forEach((t) => linhas.push({ texto: t, altura, letra }))

    if (empresa.nomeEmpresarial) incluir(empresa.nomeEmpresarial, 32, { peso: 600, tamanho: 22.5, cor: ESCURO.texto })
    if (empresa.nomeFantasiaOficial && empresa.nomeFantasia) incluir(`Nome fantasia: ${empresa.nomeFantasia}`, 29, { peso: 500, tamanho: 21, cor: ESCURO.suave })
    if (empresa.cnpj) incluir(`CNPJ ${formatarCnpj(empresa.cnpj)}`, 31, { peso: 500, tamanho: 21, cor: ESCURO.suave })
    for (const l of linhasDoEndereco(empresa.endereco)) incluir(l, 29, { tamanho: 20.5, cor: ESCURO.suave })
    const contatos: typeof linhas = []
    const zap = empresa.whatsapp || empresa.telefone
    if (zap) contatos.push({ texto: formatarTelefone(zap), altura: 44, letra: { familia: 'mono', peso: 700, tamanho: 27, cor: ESCURO.texto }, icone: 'telefone', nota: empresa.whatsapp ? 'WhatsApp' : '' })
    if (empresa.telefone && normalizarTelefone(empresa.telefone) !== normalizarTelefone(zap))
      contatos.push({ texto: formatarTelefone(empresa.telefone), altura: 34, letra: { familia: 'mono', peso: 500, tamanho: 22, cor: ESCURO.suave }, icone: 'telefone' })
    if (empresa.email) contatos.push({ texto: empresa.email, altura: 32, letra: { peso: 500, tamanho: 21, cor: ESCURO.suave }, icone: 'email' })

    const somar = (l: typeof linhas) => l.reduce((s, i) => s + i.altura, 0)
    const texto = somar(linhas) + (contatos.length ? 8 + somar(contatos) : 0)
    const altura = Math.max(logo.a + 24 + texto, 232) + margem * 2

    return {
      altura,
      desenhar(c, y) {
        c.fillStyle = ESCURO.preto
        c.fillRect(0, y, LARGURA, altura)
        faceta(c, corte, y, LARGURA, altura, ESCURO.grafite)
        fio(c, corte, y, altura, tema.destaque)

        c.drawImage(recursos.logo, M, y + margem, logo.l, logo.a)
        let cy = y + margem + logo.a + 24
        for (const i of linhas) {
          escrever(c, i.texto, M, cy, i.altura, i.letra)
          cy += i.altura
        }
        cy += 8
        for (const i of contatos) {
          const lado = i.letra.tamanho * 0.9
          if (i.icone) icone(c, i.icone, M, cy + (i.altura - lado) / 2, lado, tema.sobrePreto, 2)
          const usado = escrever(c, i.texto, M + lado + 13, cy, i.altura, i.letra, { caber: largura - lado - 13 })
          if (i.nota) escrever(c, i.nota, M + lado + 13 + usado + 16, cy, i.altura, { peso: 500, tamanho: 20.5, cor: tema.sobrePreto })
          cy += i.altura
        }

        const direita = LARGURA - M
        escrever(c, 'Orçamento', direita, y + margem - 6, 54, { familia: 'display', peso: 300, tamanho: 49, cor: ESCURO.texto }, { alinhar: 'right' })
        escreverEspacado(c, 'DE SERVIÇOS AUTOMOTIVOS', direita, y + margem + 52, 26, { peso: 500, tamanho: 16.5, cor: ESCURO.suave }, 1.9, 'right')
        escrever(c, `Nº ${numero}`, direita, y + margem + 92, 42, { familia: 'mono', peso: 700, tamanho: 32, cor: tema.sobrePreto }, { alinhar: 'right' })
        if (doc.versao > 1) escrever(c, `Versão ${doc.versao}`, direita, y + margem + 131, 28, { peso: 500, tamanho: 20.5, cor: ESCURO.suave }, { alinhar: 'right' })
        const datas: [string, string][] = [['Emissão', doc.emissao], ['Válido até', doc.validade]]
        datas.forEach(([rotulo, data], i) => {
          const topo = y + altura - margem - (2 - i) * 34 + 4
          const l = escrever(c, formatarData(data), direita, topo, 30, { familia: 'mono', peso: 500, tamanho: 22, cor: ESCURO.texto }, { alinhar: 'right' })
          escrever(c, rotulo, direita - l - 14, topo, 30, { tamanho: 20.5, cor: ESCURO.fraca }, { alinhar: 'right' })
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

  const coluna = (largura: number, titulo: string, nome: string, campos: CampoTexto[], placaDoVeiculo = '', topoNome = 42) => {
    const letraNome: Letra = { peso: 600, tamanho: 28, cor: tema.tinta }
    const linhasNome = quebrar(ctx, nome, letraNome, largura)
    const letraRotulo: Letra = { tamanho: 18.5, cor: tema.fraca }
    const letraValor: Letra = { peso: 500, tamanho: 22, cor: tema.tinta }
    const colunas = Math.max(1, Math.min(3, campos.length))
    const larguraCampo = (largura - (colunas - 1) * 16) / colunas
    const fileiras: { campos: (CampoTexto & { linhas: string[] })[]; altura: number }[] = []
    for (let i = 0; i < campos.length; i += colunas) {
      const f = campos.slice(i, i + colunas).map((v) => ({ ...v, linhas: quebrar(ctx, v.valor, letraValor, larguraCampo) }))
      fileiras.push({ campos: f, altura: 25 + Math.max(...f.map((v) => v.linhas.length)) * 28 + 10 })
    }
    return {
      altura: topoNome + linhasNome.length * 36 + 10 + fileiras.reduce((s, f) => s + f.altura, 0),
      desenhar(c: Ctx, x: number, y: number) {
        escreverEspacado(c, titulo, x, y + 4, 30, { peso: 600, tamanho: 18.5, cor: tema.sobrePapel }, 2.6)
        if (placaDoVeiculo) desenharPlaca(c, placaDoVeiculo, x + largura - 172, y)
        let cy = y + topoNome
        for (const l of linhasNome) {
          escrever(c, l, x, cy, 36, letraNome)
          cy += 36
        }
        cy += 10
        for (const f of fileiras) {
          f.campos.forEach((v, i) => {
            const cx = x + i * (larguraCampo + 16)
            escrever(c, v.rotulo, cx, cy, 24, letraRotulo)
            v.linhas.forEach((l, k) => escrever(c, l, cx, cy + 25 + k * 28, 28, letraValor))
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
    c.strokeStyle = ESCURO.grafite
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
    escrever(c, formatarPlaca(texto), x + l / 2, y + topo, a - topo, { familia: 'mono', peso: 700, tamanho: 29, cor: '#101114' }, { alinhar: 'center', caber: l - 18 })
  }

  const identificacao = (): Bloco => {
    const { cliente, veiculo } = doc
    const camposCliente: CampoTexto[] = []
    const telefone = cliente.whatsapp || cliente.telefone
    if (telefone) camposCliente.push({ rotulo: 'Telefone', valor: formatarTelefone(telefone) })
    if (cliente.documento) camposCliente.push({ rotulo: cliente.documento.length > 11 ? 'CNPJ' : 'CPF', valor: formatarDocumento(cliente.documento) })
    const vao = 56
    const largura = veiculo ? (U - vao) / 2 : U
    const topo = veiculo?.placa ? 60 : 42
    const p1 = coluna(largura, 'CLIENTE', cliente.nome, camposCliente, '', topo)
    const p2 =
      veiculo &&
      coluna(
        largura, 'VEÍCULO', nomeDoVeiculo(veiculo),
        [
          { rotulo: 'Ano', valor: anoDoVeiculo(veiculo) },
          { rotulo: veiculo.motorizacao || veiculo.cilindrada ? 'Motorização' : 'Combustível', valor: motorDoVeiculo(veiculo) },
          { rotulo: 'Quilometragem', valor: formatarQuilometragem(veiculo.quilometragem) },
        ].filter((v) => v.valor),
        veiculo.placa, topo,
      )
    const altura = Math.max(p1.altura, p2 ? p2.altura : 0)
    return {
      altura: altura + 38,
      desenhar(c, y) {
        p1.desenhar(c, M, y + 38)
        if (!p2) return
        risco(c, M + largura + vao / 2, y + 42, M + largura + vao / 2, y + 38 + altura - 8, tema.linha)
        p2.desenhar(c, M + largura + vao, y + 38)
      },
    }
  }

  // Tabelas

  const X = M + 18
  const DIREITA_TOTAL = LARGURA - M - 18
  const DIREITA_UNITARIO = DIREITA_TOTAL - 174
  const DIREITA_QTD = DIREITA_UNITARIO - 164
  const LARGURA_DESCRICAO = DIREITA_QTD - 98 - X

  const titulo = (texto: string, direita = ''): Bloco => ({
    altura: 82,
    comProximo: true,
    desenhar(c, y) {
      const topo = y + 30
      lamina(c, M + 2, topo + 14, 28, tema.destaque, 7)
      escreverEspacado(c, texto, M + 46, topo, 42, { familia: 'display', peso: 600, tamanho: 22.5, cor: tema.tinta }, 1.8)
      if (direita) escrever(c, direita, LARGURA - M, topo, 42, { tamanho: 20.5, cor: tema.fraca }, { alinhar: 'right' })
    },
  })

  const cabecalhoDaTabela = (): Bloco => ({
    altura: 44,
    comProximo: true,
    desenhar(c, y) {
      c.fillStyle = tema.faixa
      c.fillRect(M, y, U, 44)
      const l: Letra = { peso: 600, tamanho: 17.5, cor: '#E8EAED' }
      escreverEspacado(c, 'DESCRIÇÃO', X, y, 44, l, 1.2)
      escreverEspacado(c, 'QTD.', DIREITA_QTD, y, 44, l, 1.2, 'right')
      escreverEspacado(c, 'UNITÁRIO', DIREITA_UNITARIO, y, 44, l, 1.2, 'right')
      escreverEspacado(c, 'TOTAL', DIREITA_TOTAL, y, 44, l, 1.2, 'right')
    },
  })

  const linhaDaTabela = (item: LinhaDocumento, indice: number, servico: boolean): Bloco => {
    const letra: Letra = { peso: 500, tamanho: 24, cor: tema.tinta }
    const menor: Letra = { tamanho: 19.5, cor: tema.fraca }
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
        if (desconto) escrever(c, desconto, X, cy, 27, { peso: 500, tamanho: 19.5, cor: tema.desconto }, { caber: LARGURA_DESCRICAO })

        const quantidade = `${formatarQuantidade(item.quantidade)}${servico || item.unidade === 'sv' ? '' : ` ${item.unidade}`}`
        const valor: Letra = { familia: 'mono', peso: 500, tamanho: 21.5, cor: tema.suave }
        escrever(c, quantidade, DIREITA_QTD, y + 14, 32, valor, { alinhar: 'right', caber: 92 })
        escrever(c, formatarMoeda(item.unitario), DIREITA_UNITARIO, y + 14, 32, valor, { alinhar: 'right', caber: 154 })
        escrever(c, formatarMoeda(item.total), DIREITA_TOTAL, y + 14, 32, { ...valor, peso: 700, tamanho: 22.5, cor: tema.tinta }, { alinhar: 'right', caber: 164 })
        if (desconto) {
          const riscado: Letra = { familia: 'mono', peso: 500, tamanho: 18.5, cor: tema.fraca }
          const l = escrever(c, formatarMoeda(item.bruto), DIREITA_TOTAL, y + 46, 27, riscado, { alinhar: 'right' })
          risco(c, DIREITA_TOTAL - l - 2, y + 59.5, DIREITA_TOTAL + 2, y + 59.5, tema.fraca, 1.6)
        }
      },
    }
  }

  const tabela = (nome: string, itens: LinhaDocumento[], servico: boolean): Bloco[] => {
    if (!itens.length) return []
    const repetir = [titulo(`${nome} (CONTINUAÇÃO)`), cabecalhoDaTabela()]
    return [titulo(nome, formatarItens(itens.length)), cabecalhoDaTabela(), ...itens.map((item, i) => ({ ...linhaDaTabela(item, i, servico), repetir }))]
  }

  // Resumo financeiro

  const resumo = (): Bloco => {
    const t = doc.totais
    const linhas: { rotulo: string; valor: string; cor?: string }[] = [
      { rotulo: 'Total de peças', valor: formatarMoeda(t.pecas) },
      { rotulo: 'Total de mão de obra', valor: formatarMoeda(t.servicos) },
      { rotulo: 'Subtotal', valor: formatarMoeda(t.subtotal), cor: ESCURO.texto },
    ]
    if (t.descontoItens > 0) linhas.push({ rotulo: 'Descontos nos itens', valor: `- ${formatarMoeda(t.descontoItens)}`, cor: '#8FD6A8' })
    if (t.descontoGeral > 0)
      linhas.push({ rotulo: `Desconto${t.descontoGeralRotulo ? ` (${t.descontoGeralRotulo})` : ''}`, valor: `- ${formatarMoeda(t.descontoGeral)}`, cor: '#8FD6A8' })
    const passo = 43
    const altura = 28 + linhas.length * passo + 14 + 118
    return {
      altura: altura + 36,
      // Total: único bloco preto do corpo, com o símbolo na faceta grafite.
      desenhar(c, y) {
        const topo = y + 36
        c.fillStyle = ESCURO.preto
        c.fillRect(M, topo, U, altura)
        c.save()
        c.beginPath()
        c.rect(M, topo, U, altura)
        c.clip()
        const corte = M + 318
        c.fillStyle = ESCURO.grafite
        c.fillRect(M, topo, U, altura)
        faceta(c, corte, topo, LARGURA, altura, ESCURO.preto)
        const largura = 180
        simbolo(c, M + (318 - altura / 8 - largura) / 2, topo + (altura - largura / 2) / 2, largura, '#5F636A', '#7D6B49')
        c.restore()
        if (tema.papel !== '#FFFFFF') {
          c.strokeStyle = tema.linha
          c.lineWidth = 1.5
          c.strokeRect(M, topo, U, altura)
        }

        const x = corte + 40
        const direita = LARGURA - M - 30
        linhas.forEach((l, i) => {
          const ly = topo + 28 + i * passo
          const valor: Letra = { familia: 'mono', peso: 500, tamanho: 22.5, cor: l.cor ?? ESCURO.texto }
          const usado = escrever(c, l.valor, direita, ly, passo, valor, { alinhar: 'right' })
          escrever(c, l.rotulo, x, ly, passo, { peso: 500, tamanho: 21.5, cor: l.cor ?? ESCURO.suave }, { caber: direita - x - usado - 14 })
        })
        const base = topo + 28 + linhas.length * passo + 10
        c.fillStyle = tema.destaque
        c.fillRect(x, base, direita - x, 2)
        const rotulo: Letra = { peso: 600, tamanho: 18.5, cor: tema.sobrePreto }
        escreverEspacado(c, 'TOTAL DO', x, base + 32, 28, rotulo, 2.4)
        escreverEspacado(c, 'ORÇAMENTO', x, base + 60, 28, rotulo, 2.4)
        escrever(c, formatarMoeda(t.total), direita, base + 20, 80, { familia: 'display', peso: 600, tamanho: 52, cor: ESCURO.texto }, { alinhar: 'right', caber: direita - x - 176 })
      },
    }
  }

  // Condições e textos

  const condicoes = (): Bloco[] => {
    const { validadeDias, prazo, pagamento, garantia, observacoes } = doc.condicoes
    const letra: Letra = { tamanho: 22, cor: tema.suave }
    const recuo = 318
    const dias = validadeDias === 1 ? '1 dia' : `${validadeDias} dias`
    const itens = [
      ['Validade do orçamento', `${dias}, até ${formatarData(doc.validade)}`],
      ['Prazo estimado', prazo],
      ['Condições de pagamento', pagamento],
      ['Garantia', garantia],
      ['Observações', observacoes],
    ].filter(([, texto]) => texto!.trim()) as [string, string][]
    // Uma linha por bloco: texto longo continua na página seguinte sem cortar.
    return [
      titulo('CONDIÇÕES'),
      ...itens.flatMap(([rotulo, texto]) => {
        const linhas = quebrar(ctx, texto, letra, U - recuo)
        return linhas.map((linha, i): Bloco => ({
          altura: i === linhas.length - 1 ? 44 : 31,
          colado: i > 0,
          comProximo: i === 0 && linhas.length > 1,
          desenhar(c, y) {
            if (!i) escrever(c, rotulo, M, y, 31, { peso: 600, tamanho: 21.5, cor: tema.tinta }, { caber: recuo - 18 })
            escrever(c, linha, M + recuo, y, 31, letra)
          },
        }))
      }),
    ]
  }

  /** Fecho da página: as duas lâminas do símbolo e a mensagem da oficina. */
  const agradecimento = (): Bloco[] => {
    if (!doc.mensagem.trim()) return []
    const letra: Letra = { peso: 600, tamanho: 23.5, cor: tema.tinta }
    const linhas = quebrar(ctx, doc.mensagem, letra, U - 80)
    return [
      {
        altura: 66 + linhas.length * 34,
        desenhar(c, y) {
          lamina(c, LARGURA / 2 - 74, y + 26, 62, tema.destaque, 5)
          lamina(c, LARGURA / 2 + 74, y + 26, 62, tema.destaque, 5, -1)
          linhas.forEach((t, i) => escrever(c, t, LARGURA / 2, y + 66 + i * 34, 34, letra, { alinhar: 'center' }))
        },
      },
    ]
  }

  const cabecalhoCompacto = (): Bloco => ({
    altura: 112,
    desenhar(c, y) {
      c.fillStyle = ESCURO.preto
      c.fillRect(0, y, LARGURA, 112)
      faceta(c, LARGURA - 150, y, LARGURA, 112, ESCURO.grafite)
      fio(c, LARGURA - 150, y, 112, tema.destaque)
      simbolo(c, M, y + 34, 88, ESCURO.suave, '#C6A66A')
      const x = M + 116
      escrever(c, `Orçamento Nº ${numero}${doc.versao > 1 ? ` · versão ${doc.versao}` : ''}`, x, y + 20, 36, { familia: 'display', peso: 600, tamanho: 25, cor: ESCURO.texto })
      const final = [doc.veiculo && nomeDoVeiculo(doc.veiculo), doc.veiculo?.placa && formatarPlaca(doc.veiculo.placa)].filter(Boolean).join(' · ')
      const letra: Letra = { peso: 500, tamanho: 20.5, cor: ESCURO.suave }
      const partes = [doc.cliente.nome, final].filter(Boolean)
      const util = (LARGURA - 150 - 48 - x - (partes.length - 1) * 26) / partes.length
      // Cada parte usa o que a outra não precisar; o excesso termina em reticências.
      const larguras = partes.map((p) => medir(c, p, letra))
      let cx = x
      partes.forEach((p, i) => {
        const sobra = Math.max(0, util - (larguras[1 - i] ?? util))
        if (i) {
          escrever(c, '·', cx + 9, y + 57, 30, letra)
          cx += 26
        }
        cx += escrever(c, p, cx, y + 57, 30, letra, { caber: util + sobra, minimo: 0.95 })
      })
    },
  })

  const rodape = (c: Ctx, y: number, pagina: number, paginas: number) => {
    c.fillStyle = ESCURO.preto
    c.fillRect(0, y, LARGURA, RODAPE)
    // Aba dourada na borda, na inclinação da marca.
    fio(c, M, y - 4, 8, tema.destaque, 88)
    const letra: Letra = { peso: 500, tamanho: 21.5, cor: ESCURO.texto }
    const largura = 76
    const texto = paginas > 1 ? `Página ${pagina} de ${paginas}` : ''
    const usado = texto ? medir(c, texto, letra) + 26 : 0
    const util = U - largura - 22 - usado
    const l = Math.min(medir(c, doc.frase, letra), util)
    const x = texto ? M : (LARGURA - l - largura - 22) / 2
    simbolo(c, x, y + (RODAPE - largura / 2) / 2 + 2, largura, ESCURO.suave, '#C6A66A')
    escrever(c, doc.frase, x + largura + 22, y + 2, RODAPE, letra, { caber: util })
    if (texto) escrever(c, texto, LARGURA - M, y + 2, RODAPE, { ...letra, cor: tema.sobrePreto }, { alinhar: 'right' })
  }

  // Distribuição em páginas

  const corpo: Bloco[] = [
    identificacao(),
    ...tabela('PEÇAS E COMPONENTES', doc.pecas, false),
    ...tabela('SERVIÇOS E MÃO DE OBRA', doc.servicos, true),
    resumo(),
    ...condicoes(),
    ...agradecimento(),
  ]
  const abertura = [cabecalho(), ...(doc.demonstracao ? [avisoDeDemonstracao()] : [])]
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
      escrever(c, 'DEMONSTRAÇÃO', 0, -60, 120, { familia: 'display', peso: 600, tamanho: 112, cor: MARCA_DAGUA(tema) }, { alinhar: 'center' })
      c.restore()
    }
    c.restore()
  }
}
