/**
 * Busca local do catálogo e dos clientes: ignora acentos, plural e ordem das
 * palavras, entende medidas e roscas ("m12 x 1,5", "1/4 npt", "10 mm") e tolera
 * pequenos erros de digitação quando não há resultado exato.
 */
import type { Categoria, Cliente, DadosVeiculo, Peca, Servico, Veiculo } from './tipos'
import { normalizarPlaca, somenteDigitos } from './validacao'

export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[×✕]/g, 'x')
    .replace(/["”“″'’´`]/g, '')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\bm\s+(\d)/g, 'm$1')
    .replace(/(\d)\s*x\s*(?=\d)/g, '$1x')
    .replace(/(\d)\s+(mm|cm|ml|w|v|a|ah)\b/g, '$1$2')
    .replace(/(\dw)[\s-]+(\d)/g, '$1$2')
    .replace(/[^a-z0-9./+\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const VAZIAS = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'para', 'por', 'e', 'a', 'o', 'em', 'no', 'na', 'um', 'uma'])

/** Reduz plurais comuns; basta ser igual dos dois lados da comparação. */
export function singular(t: string): string {
  if (t.length < 4 || /\d/.test(t)) return t
  return t
    .replace(/(oes|aes)$/, 'ao')
    .replace(/ais$/, 'al')
    .replace(/eis$/, 'el')
    .replace(/ois$/, 'ol')
    .replace(/uis$/, 'ul')
    .replace(/ns$/, 'm')
    .replace(/([rz])es$/, '$1')
    .replace(/([^s])s$/, '$1')
}

export function separarTermos(texto: string): string[] {
  return normalizar(texto)
    .split(/[\s]+|(?<=[a-z])[-/](?=[a-z])/)
    .map((t) => singular(t.replace(/^[.\-/]+|[.\-/]+$/g, '')))
    .filter(Boolean)
}

interface Campo {
  peso: number
  termos: string[]
}

export interface Indexado<T> {
  item: T
  campos: Campo[]
  nome: string
  /** Tudo sem espaços, para casar "dot4" com "DOT 4" e "5w30" com "5W-30". */
  compacto: string
  usos: number
}

function indexar<T>(item: T, nome: string, usos: number, campos: [number, string][]): Indexado<T> {
  return {
    item,
    nome: normalizar(nome),
    usos,
    campos: campos.filter(([, t]) => t).map(([peso, t]) => ({ peso, termos: [...new Set(separarTermos(t))] })),
    compacto: normalizar(campos.map(([, t]) => t).join(' ')).replace(/[\s-]/g, ''),
  }
}

export function indexarPeca(p: Peca, categoria?: Categoria): Indexado<Peca> {
  return indexar(p, p.nome, p.usos, [
    [10, p.nome],
    [12, [p.codigoInterno, p.codigoOEM, p.codigoFabricante].join(' ')],
    [8, [p.medida, p.rosca, p.diametro].join(' ')],
    [7, p.sinonimos],
    [5, p.marca],
    [4, p.aplicacoes.map((a) => [a.marca, a.modelo, a.motor, a.anoInicial, a.anoFinal].join(' ')).join(' ')],
    [3, [p.subcategoria, categoria?.nome ?? ''].join(' ')],
    [2, p.aplicacao],
    [1, p.descricao],
  ])
}

export function indexarServico(s: Servico, categoria?: Categoria): Indexado<Servico> {
  return indexar(s, s.nome, s.usos, [
    [10, s.nome],
    [7, s.sinonimos],
    [3, categoria?.nome ?? ''],
    [1, s.descricao],
  ])
}

function distanciaMaxima(a: string, b: string, limite: number): boolean {
  if (Math.abs(a.length - b.length) > limite) return false
  let anterior = Array.from({ length: b.length + 1 }, (_, i) => i)
  let antes: number[] = []
  for (let i = 1; i <= a.length; i++) {
    const atual = [i]
    let menor = i
    for (let j = 1; j <= b.length; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min(anterior[j]! + 1, atual[j - 1]! + 1, anterior[j - 1]! + custo)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, antes[j - 2]! + 1)
      atual[j] = v
      menor = Math.min(menor, v)
    }
    if (menor > limite) return false
    antes = anterior
    anterior = atual
  }
  return anterior[b.length]! <= limite
}

function pontuarTermo(termo: string, doc: Indexado<unknown>, aproximado: boolean): number {
  let melhor = 0
  for (const { peso, termos } of doc.campos) {
    if (peso <= melhor) continue
    for (const t of termos) {
      let p = 0
      if (t === termo) p = peso
      else if (t.startsWith(termo)) p = peso * (termo.length === 1 ? 0.3 : 0.75)
      else if (termo.length >= 4 && t.includes(termo)) p = peso * 0.4
      else if (aproximado && termo.length >= 4 && peso >= 3 && !/\d/.test(termo)) {
        const limite = termo.length >= 7 ? 2 : 1
        if (distanciaMaxima(termo, t, limite) || (t.length > termo.length && distanciaMaxima(termo, t.slice(0, termo.length), 1)))
          p = peso * 0.35
      }
      if (p > melhor) melhor = p
    }
  }
  // "dot4", "5w30", "semieixo": grafias coladas. Siglas curtas só com letras dariam falso positivo.
  if (!melhor && termo.length >= (/\d/.test(termo) ? 3 : 5) && doc.compacto.includes(termo.replace(/-/g, ''))) melhor = 1.5
  return melhor
}

export interface OpcoesBusca<T> {
  /** Soma pontos a itens relevantes para o contexto, como o veículo do orçamento. */
  bonus?: (item: T) => number
  limite?: number
}

/** Todos os termos precisam casar. Sem resultado exato, tenta de novo aceitando erros. */
export function buscar<T>(indice: readonly Indexado<T>[], consulta: string, opcoes: OpcoesBusca<T> = {}): T[] {
  const { bonus, limite = Infinity } = opcoes
  const brutos = separarTermos(consulta)
  const uteis = brutos.filter((t) => !VAZIAS.has(t))
  const termos = uteis.length ? uteis : brutos

  if (!termos.length) {
    return indice
      .map((d) => ({ d, p: d.usos * 2 + (bonus?.(d.item) ?? 0) }))
      .sort((a, b) => b.p - a.p)
      .slice(0, limite)
      .map((x) => x.d.item)
  }

  const frase = normalizar(consulta)
  const rodar = (aproximado: boolean) => {
    const achados: { d: Indexado<T>; p: number }[] = []
    for (const d of indice) {
      let soma = 0
      let casou = true
      for (const termo of termos) {
        const p = pontuarTermo(termo, d, aproximado)
        if (!p) {
          casou = false
          break
        }
        soma += p
      }
      if (!casou) continue
      soma /= termos.length
      if (d.nome === frase) soma += 8
      else if (d.nome.startsWith(frase)) soma += 4
      soma += Math.log2(1 + d.usos) + (bonus?.(d.item) ?? 0)
      // Entre equivalentes, o nome mais curto costuma ser o item principal.
      soma -= Math.min(d.nome.length, 80) / 200
      achados.push({ d, p: soma })
    }
    return achados
  }

  let achados = rodar(false)
  if (!achados.length) achados = rodar(true)
  return achados
    .sort((a, b) => b.p - a.p || a.d.nome.localeCompare(b.d.nome))
    .slice(0, limite)
    .map((x) => x.d.item)
}

export interface ResultadoCliente {
  cliente: Cliente
  veiculos: Veiculo[]
  /** Veículo encontrado pela placa ou pelo modelo digitado. */
  veiculo?: Veiculo
}

/** Localiza clientes por nome, telefone, documento, placa ou veículo. */
export function buscarClientes(clientes: readonly Cliente[], veiculos: readonly Veiculo[], consulta: string): ResultadoCliente[] {
  const porCliente = new Map<string, Veiculo[]>()
  for (const v of veiculos) {
    const lista = porCliente.get(v.clienteId)
    if (lista) lista.push(v)
    else porCliente.set(v.clienteId, [v])
  }
  const termos = separarTermos(consulta)
  const digitos = somenteDigitos(consulta)
  const placa = normalizarPlaca(consulta)
  const base = clientes.map((cliente) => ({ cliente, veiculos: porCliente.get(cliente.id) ?? [] }))
  if (!termos.length) return base

  const achados: (ResultadoCliente & { pontos: number })[] = []
  for (const r of base) {
    const nome = separarTermos(r.cliente.nome)
    let pontos = 0
    let veiculo: Veiculo | undefined

    if (placa.length >= 3) {
      veiculo = r.veiculos.find((v) => v.placa && v.placa.startsWith(placa))
      if (veiculo) pontos = veiculo.placa === placa ? 100 : 60
    }
    if (!pontos && digitos.length >= 4 && digitos.length >= consulta.replace(/\s/g, '').length - 4) {
      const numeros = [r.cliente.telefone, r.cliente.whatsapp, r.cliente.documento].map(somenteDigitos)
      if (numeros.some((n) => n.includes(digitos))) pontos = 70
    }
    if (!pontos && termos.every((t) => nome.some((n) => n.startsWith(t)))) {
      pontos = 50 + (nome[0]?.startsWith(termos[0]!) ? 10 : 0)
    }
    if (!pontos) {
      veiculo = r.veiculos.find((v) => {
        const texto = separarTermos([v.marca, v.modelo, v.versao, ...nome].join(' '))
        return termos.every((t) => texto.some((x) => x.startsWith(t)))
      })
      if (veiculo) pontos = 30
    }
    if (pontos) achados.push({ ...r, veiculo, pontos })
  }
  return achados
    .sort((a, b) => b.pontos - a.pontos || a.cliente.nome.localeCompare(b.cliente.nome))
    .map(({ pontos: _p, ...r }) => r)
}

export type Compatibilidade = 'verificada' | 'informada' | null

/** Compara as aplicações cadastradas da peça com o veículo do orçamento. */
export function compatibilidade(peca: Pick<Peca, 'aplicacoes'>, veiculo: DadosVeiculo | null): Compatibilidade {
  if (!veiculo?.modelo) return null
  const marca = normalizar(veiculo.marca)
  const modelo = normalizar(veiculo.modelo)
  const motor = normalizar([veiculo.motorizacao, veiculo.cilindrada].join(' '))
  const ano = Number(veiculo.anoModelo || veiculo.anoFabricacao) || null
  let melhor: Compatibilidade = null
  for (const a of peca.aplicacoes) {
    if (a.marca && normalizar(a.marca) !== marca) continue
    const m = normalizar(a.modelo)
    if (!m || !(modelo === m || modelo.startsWith(`${m} `) || m.startsWith(`${modelo} `))) continue
    if (a.motor && motor && !separarTermos(a.motor).some((t) => /\d/.test(t) && motor.includes(t))) continue
    if (ano && a.anoInicial && ano < Number(a.anoInicial)) continue
    if (ano && a.anoFinal && ano > Number(a.anoFinal)) continue
    if (a.verificada) return 'verificada'
    melhor = 'informada'
  }
  return melhor
}
