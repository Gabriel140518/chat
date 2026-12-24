/**
 * Interpreta o texto do CCMEI ou do Comprovante de Inscrição no CNPJ.
 * Recebe palavras com posição (PDF ou leitura de imagem) ou texto colado.
 * O CPF do titular é ignorado de propósito: o orçamento não precisa dele.
 */
import { cnpjValido, formatarCnpj, normalizarTelefone, somenteAlfanumericos, somenteDigitos } from './validacao'

export interface Palavra {
  texto: string
  x0: number
  x1: number
  y0: number
  y1: number
}

export interface DadosImportados {
  documento: 'CCMEI' | 'Comprovante do CNPJ' | 'Documento'
  nomeEmpresarial?: string
  nomeFantasia?: string
  cnpj?: string
  situacao?: string
  cep?: string
  logradouro?: string
  numero?: string
  complemento?: string
  bairro?: string
  cidade?: string
  uf?: string
  telefone?: string
  email?: string
  /** Pontos que pedem conferência antes de salvar. */
  avisos: string[]
}

type CampoTexto = Exclude<keyof DadosImportados, 'avisos' | 'documento'>

const ROTULOS: [CampoTexto | null, string[]][] = [
  ['nomeEmpresarial', ['nome empresarial']],
  ['nomeFantasia', ['titulo do estabelecimento (nome de fantasia)', 'titulo do estabelecimento', 'nome de fantasia', 'nome fantasia']],
  ['cnpj', ['numero de inscricao', 'cnpj']],
  ['situacao', ['situacao cadastral vigente', 'situacao cadastral']],
  ['cep', ['cep']],
  ['logradouro', ['logradouro']],
  ['numero', ['numero']],
  ['complemento', ['complemento']],
  ['bairro', ['bairro/distrito', 'bairro']],
  ['cidade', ['municipio']],
  ['uf', ['uf']],
  ['email', ['endereco eletronico', 'e-mail', 'email']],
  ['telefone', ['telefone']],
  // Rótulos vizinhos: servem só para delimitar colunas.
  [null, ['nome civil', 'nome do empresario']],
  [null, ['cpf']],
  [null, ['data de abertura']],
  [null, ['data da situacao cadastral']],
  [null, ['capital social']],
  [null, ['porte']],
  [null, ['motivo de situacao cadastral']],
]

const limpar = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')

interface Rotulo {
  campo: CampoTexto | null
  linha: number
  x0: number
  x1: number
}

export function agruparLinhas(palavras: readonly Palavra[]): Palavra[][] {
  const linhas: { centro: number; altura: number; itens: Palavra[] }[] = []
  for (const p of [...palavras].filter((w) => w.texto.trim()).sort((a, b) => a.y0 + a.y1 - (b.y0 + b.y1))) {
    const centro = (p.y0 + p.y1) / 2
    const altura = p.y1 - p.y0
    const linha = linhas.find((l) => Math.abs(l.centro - centro) < Math.max(l.altura, altura) * 0.55)
    if (linha) {
      linha.itens.push(p)
      linha.centro = linha.itens.reduce((s, i) => s + (i.y0 + i.y1) / 2, 0) / linha.itens.length
      linha.altura = Math.max(linha.altura, altura)
    } else linhas.push({ centro, altura, itens: [p] })
  }
  return linhas.sort((a, b) => a.centro - b.centro).map((l) => l.itens.sort((a, b) => a.x0 - b.x0))
}

/** Localiza os rótulos conhecidos dentro de uma linha, preferindo os mais longos. */
function acharRotulos(linha: Palavra[], indice: number): Rotulo[] {
  const achados: Rotulo[] = []
  const usadas = new Set<number>()
  const candidatos = ROTULOS.flatMap(([campo, nomes]) => nomes.map((nome) => ({ campo, partes: nome.split(' ') }))).sort(
    (a, b) => b.partes.length - a.partes.length,
  )
  const textos = linha.map((p) => limpar(p.texto).replace(/[:.]$/, ''))
  for (const { campo, partes } of candidatos) {
    for (let i = 0; i + partes.length <= linha.length; i++) {
      if (partes.some((parte, k) => usadas.has(i + k) || textos[i + k] !== parte)) continue
      partes.forEach((_, k) => usadas.add(i + k))
      achados.push({ campo, linha: indice, x0: linha[i]!.x0, x1: linha[i + partes.length - 1]!.x1 })
    }
  }
  // Uma linha que é majoritariamente texto corrido não é linha de rótulos.
  return usadas.size * 2 >= linha.length ? achados.sort((a, b) => a.x0 - b.x0) : []
}

const semInformacao = (t: string) => !t || /^[*\s.-]+$/.test(t)

function completar(bruto: Partial<Record<CampoTexto, string>>, textoInteiro: string): DadosImportados {
  const plano = limpar(textoInteiro)
  const documento: DadosImportados['documento'] = plano.includes('microempreendedor individual')
    ? 'CCMEI'
    : /comprovante de inscricao|cadastro nacional da pessoa juridica/.test(plano)
      ? 'Comprovante do CNPJ'
      : 'Documento'
  const r: DadosImportados = { documento, avisos: [] }
  const definir = (campo: CampoTexto, valor?: string) => {
    const v = valor?.replace(/\s+/g, ' ').trim()
    if (v && !semInformacao(v)) r[campo] = v
  }

  definir('nomeEmpresarial', bruto.nomeEmpresarial)
  definir('nomeFantasia', bruto.nomeFantasia)
  definir('situacao', bruto.situacao)
  definir('logradouro', bruto.logradouro)
  definir('numero', bruto.numero)
  definir('complemento', bruto.complemento)
  definir('bairro', bruto.bairro)
  definir('cidade', bruto.cidade)

  // CNPJ e CEP têm formato próprio: valem mais que a posição na página.
  const cnpj =
    textoInteiro.match(/\b[0-9A-Z]{2}\s?\.\s?[0-9A-Z]{3}\s?\.\s?[0-9A-Z]{3}\s?\/\s?[0-9A-Z]{4}\s?-\s?\d{2}\b/)?.[0] ?? bruto.cnpj
  if (cnpj) {
    r.cnpj = formatarCnpj(cnpj)
    if (!cnpjValido(cnpj)) r.avisos.push('Os dígitos do CNPJ não conferem: corrija antes de salvar.')
  }
  const cep = bruto.cep?.match(/\d{2}\.?\d{3}-?\s?\d{3}/)?.[0] ?? textoInteiro.match(/\b\d{2}\.?\d{3}-\d{3}\b(?!-)/)?.[0]
  if (cep) r.cep = somenteDigitos(cep)

  const uf = somenteAlfanumericos(bruto.uf ?? '').slice(0, 2)
  if (UFS.includes(uf)) r.uf = uf

  const email = (bruto.email ?? textoInteiro).match(/[^\s@*]+@[^\s@*]+\.[^\s@*]+/)?.[0]
  if (email) r.email = email.toLowerCase()
  const telefone = bruto.telefone?.match(/\(?\d{2}\)?\s?\d{4,5}-?\s?\d{4}/)?.[0]
  if (telefone) r.telefone = normalizarTelefone(telefone)

  if (r.nomeFantasia && /^consta|^data /i.test(r.nomeFantasia)) delete r.nomeFantasia
  if (r.situacao && !/^ativa/i.test(r.situacao)) r.avisos.push(`Situação cadastral informada: ${r.situacao}.`)
  if (!r.cnpj) r.avisos.push('CNPJ não localizado no documento.')
  if (!r.nomeEmpresarial) r.avisos.push('Nome empresarial não localizado no documento.')
  if (!r.logradouro || !r.cidade) r.avisos.push('Endereço incompleto: confira os campos.')
  if (!r.nomeFantasia) r.avisos.push('O documento não traz nome fantasia registrado.')
  return r
}

/** Usa a posição das palavras: cada valor fica na coluna do rótulo que está logo acima. */
export function interpretarPalavras(palavras: readonly Palavra[]): DadosImportados {
  const linhas = agruparLinhas(palavras)
  const rotulos = linhas.map(acharRotulos)
  const bruto: Partial<Record<CampoTexto, string>> = {}

  rotulos.forEach((daLinha, i) => {
    if (!daLinha.length) return
    const valores = linhas[i + 1]
    if (!valores || rotulos[i + 1]?.length) return
    daLinha.forEach((rotulo, k) => {
      if (!rotulo.campo || bruto[rotulo.campo]) return
      const folga = Math.max(6, (rotulo.x1 - rotulo.x0) * 0.15)
      const inicio = k === 0 ? -Infinity : rotulo.x0 - folga
      const fim = daLinha[k + 1] ? daLinha[k + 1]!.x0 - folga : Infinity
      const texto = valores
        .filter((p) => p.x0 >= inicio && p.x0 < fim)
        .map((p) => p.texto)
        .join(' ')
      if (texto) bruto[rotulo.campo] = texto
    })
  })
  return completar(bruto, linhas.map((l) => l.map((p) => p.texto).join(' ')).join('\n'))
}

/** Texto colado: rótulo em uma linha, valor na seguinte, ou várias colunas por linha. */
export function interpretarTexto(texto: string): DadosImportados {
  const linhas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const palavras: Palavra[] = []
  const bruto: Partial<Record<CampoTexto, string>> = {}

  const comoPalavras = (linha: string, y: number): Palavra[] => {
    let x = 0
    return linha.split(/\s+/).map((t) => {
      const p = { texto: t, x0: x, x1: x + t.length, y0: y, y1: y + 1 }
      x += t.length + 1
      return p
    })
  }

  for (let i = 0; i < linhas.length; i++) {
    const rotulos = acharRotulos(comoPalavras(linhas[i]!, i), i)
    palavras.push(...comoPalavras(linhas[i]!, i * 2))
    if (!rotulos.length) continue
    const seguintes: string[] = []
    for (let j = i + 1; j < linhas.length && seguintes.length < rotulos.length; j++) {
      if (acharRotulos(comoPalavras(linhas[j]!, j), j).length) break
      seguintes.push(linhas[j]!)
    }
    if (!seguintes.length) continue
    const guardar = (campo: CampoTexto | null | undefined, valor?: string) => {
      if (campo && valor && !bruto[campo]) bruto[campo] = valor
    }
    if (rotulos.length === 1) {
      guardar(rotulos[0]!.campo, seguintes[0])
    } else if (seguintes.length === rotulos.length) {
      rotulos.forEach((r, k) => guardar(r.campo, seguintes[k]))
    } else {
      const partes = seguintes[0]!.split(/\s{2,}|\t/)
      if (partes.length === rotulos.length) rotulos.forEach((r, k) => guardar(r.campo, partes[k]))
      else separarPorFormato(rotulos.map((r) => r.campo), seguintes[0]!, guardar)
    }
  }
  return completar(bruto, texto)
}

function separarPorFormato(
  campos: (CampoTexto | null)[],
  linha: string,
  guardar: (campo: CampoTexto | null, valor?: string) => void,
) {
  if (campos.includes('cep') && campos.includes('logradouro')) {
    const m = linha.match(/^(\d{2}\.?\d{3}-?\d{3})\s+(.+?)\s+(\d+\w?|S\/?N)$/i)
    if (m) {
      guardar('cep', m[1])
      guardar('logradouro', m[2])
      guardar('numero', m[3])
    }
    return
  }
  if (campos.includes('uf')) {
    const m = linha.match(/^(.*)\s([A-Z]{2})$/)
    if (!m) return
    guardar('uf', m[2])
    const resto = m[1]!.trim().split(' ')
    if (campos.includes('bairro') && resto.length === 2) {
      guardar('bairro', resto[0])
      guardar('cidade', resto[1])
    }
    return
  }
  const situacao = campos.includes('situacao') && linha.match(/^([A-Za-zÀ-ú]+)/)
  if (situacao) guardar('situacao', situacao[1])
}
