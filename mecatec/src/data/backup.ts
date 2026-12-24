/**
 * Cópia de segurança em um único arquivo JSON, com senha opcional (AES-GCM, chave
 * derivada por PBKDF2). A senha de acesso do aplicativo não entra na cópia.
 */
import { configuracoesPadrao } from '@/config/padroes'
import type { Configuracoes, Orcamento } from '@/domain/tipos'
import { hoje } from '@/domain/validacao'
import { banco, gravarMeta, lerMeta } from './banco'

export const FORMATO_BACKUP = 1
const TABELAS = ['clientes', 'veiculos', 'pecas', 'servicos', 'categorias', 'fornecedores', 'orcamentos', 'configuracoes', 'fotos'] as const
type Tabela = (typeof TABELAS)[number]
type Registro = { id: string } & Record<string, unknown>
export type DadosBackup = Record<Tabela, Registro[]>

export interface Backup {
  aplicativo: 'MECATEC'
  formato: number
  versaoApp: string
  geradoEm: string
  dados: DadosBackup
  catalogo: { versao: number; entregues: string[] }
}

interface BackupCifrado extends Omit<Backup, 'dados' | 'catalogo'> {
  cifrado: { sal: string; iv: string; iteracoes: number; conteudo: string }
}

export type Resumo = Record<'clientes' | 'veiculos' | 'orcamentos' | 'pecas' | 'servicos' | 'fornecedores' | 'fotos', number> & { geradoEm: string }

const ITERACOES = 310_000
/** Acima disso o arquivo certamente está danificado. */
const MAXIMO_DE_ITENS = 2000

export function emBase64(bytes: Uint8Array): string {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

export function deBase64(texto: string): Uint8Array<ArrayBuffer> {
  const s = atob(texto)
  const bytes = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i)
  return bytes
}

async function derivarChave(senha: string, sal: Uint8Array<ArrayBuffer>, iteracoes: number) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha.normalize('NFKC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteracoes }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

export async function montarBackup(): Promise<Backup> {
  const listas = await banco.transaction('r', banco.tables, () => Promise.all(TABELAS.map((t) => banco.table(t).toArray())))
  return {
    aplicativo: 'MECATEC',
    formato: FORMATO_BACKUP,
    versaoApp: __VERSAO_APP__,
    geradoEm: new Date().toISOString(),
    dados: Object.fromEntries(TABELAS.map((t, i) => [t, listas[i]])) as DadosBackup,
    catalogo: await lerMeta('catalogo', { versao: 0, entregues: [] }),
  }
}

export async function gerarArquivo(senha = ''): Promise<File> {
  const backup = await montarBackup()
  let conteudo: Backup | BackupCifrado = backup
  if (senha) {
    const sal = crypto.getRandomValues(new Uint8Array(16))
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const chave = await derivarChave(senha, sal, ITERACOES)
    const { dados, catalogo, ...cabecalho } = backup
    const cifrado = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, new TextEncoder().encode(JSON.stringify({ dados, catalogo })))
    conteudo = { ...cabecalho, cifrado: { sal: emBase64(sal), iv: emBase64(iv), iteracoes: ITERACOES, conteudo: emBase64(new Uint8Array(cifrado)) } }
  }
  const quando = new Date(backup.geradoEm)
  const carimbo = `${hoje(quando)}-${String(quando.getHours()).padStart(2, '0')}h${String(quando.getMinutes()).padStart(2, '0')}`
  return new File([JSON.stringify(conteudo)], `MECATEC-backup-${carimbo}${senha ? '-protegido' : ''}.json`, { type: 'application/json' })
}

export class ErroDeBackup extends Error {}
/** O arquivo é válido, mas foi protegido com senha. */
export class SenhaNecessaria extends Error {}

const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** Lê e confere o arquivo inteiro antes de qualquer gravação. */
export async function lerArquivo(texto: string, senha = ''): Promise<Backup> {
  let bruto: unknown
  try {
    bruto = JSON.parse(texto)
  } catch {
    throw new ErroDeBackup('Este arquivo não é uma cópia de segurança válida.')
  }
  if (!ehObjeto(bruto) || bruto.aplicativo !== 'MECATEC') throw new ErroDeBackup('Este arquivo não é uma cópia de segurança do MECATEC.')
  if (typeof bruto.formato !== 'number' || bruto.formato > FORMATO_BACKUP) throw new ErroDeBackup('A cópia foi feita em uma versão mais nova. Atualize o aplicativo e tente de novo.')

  if (ehObjeto(bruto.cifrado)) {
    if (!senha) throw new SenhaNecessaria()
    const c = bruto.cifrado as unknown as BackupCifrado['cifrado']
    try {
      if (!(c.iteracoes > 0 && c.iteracoes <= 5_000_000)) throw new Error()
      const chave = await derivarChave(senha, deBase64(c.sal), c.iteracoes)
      const aberto = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deBase64(c.iv) }, chave, deBase64(c.conteudo))
      Object.assign(bruto, JSON.parse(new TextDecoder().decode(aberto)))
    } catch {
      throw new ErroDeBackup('Senha incorreta ou arquivo danificado.')
    }
  }
  return conferir(bruto)
}

function conferir(bruto: Record<string, unknown>): Backup {
  if (!ehObjeto(bruto.dados)) throw new ErroDeBackup('A cópia está incompleta.')
  const dados = {} as DadosBackup
  for (const tabela of TABELAS) {
    const lista = bruto.dados[tabela] ?? []
    if (!Array.isArray(lista)) throw new ErroDeBackup(`A cópia está danificada na parte "${tabela}".`)
    const ids = new Set<string>()
    for (const r of lista) {
      if (!ehObjeto(r) || typeof r.id !== 'string' || !r.id || ids.has(r.id)) throw new ErroDeBackup(`A cópia está danificada na parte "${tabela}".`)
      ids.add(r.id)
    }
    dados[tabela] = lista as Registro[]
  }
  for (const o of dados.orcamentos) if (!orcamentoIntegro(o)) throw new ErroDeBackup('Há um orçamento danificado na cópia. Nada foi alterado.')
  for (const x of [...dados.pecas, ...dados.servicos]) {
    if (typeof x.nome !== 'string' || ![x.preco, x.custo ?? null].every(valorIntegro)) throw new ErroDeBackup('Há um item de catálogo danificado na cópia. Nada foi alterado.')
  }
  const c = bruto.catalogo
  return {
    aplicativo: 'MECATEC',
    formato: bruto.formato as number,
    versaoApp: String(bruto.versaoApp ?? ''),
    geradoEm: String(bruto.geradoEm ?? ''),
    dados,
    catalogo: ehObjeto(c) && typeof c.versao === 'number' && Array.isArray(c.entregues) ? { versao: c.versao, entregues: c.entregues.map(String) } : { versao: 0, entregues: [] },
  }
}

const valorIntegro = (v: unknown) => v === null || (Number.isSafeInteger(v) && (v as number) >= 0)

function orcamentoIntegro(o: Registro): boolean {
  return (
    Number.isSafeInteger(o.numero) &&
    Number.isSafeInteger(o.total) &&
    typeof o.status === 'string' &&
    typeof o.data === 'string' &&
    ehObjeto(o.condicoes) &&
    Array.isArray(o.versoes) &&
    Array.isArray(o.historico) &&
    Array.isArray(o.itens) &&
    o.itens.length <= MAXIMO_DE_ITENS &&
    o.itens.every((i) => ehObjeto(i) && typeof i.id === 'string' && (i.tipo === 'peca' || i.tipo === 'servico') && Number.isSafeInteger(i.quantidade) && Number.isSafeInteger(i.unitario) && valorIntegro(i.custo ?? null))
  )
}

export function resumir({ dados, geradoEm }: Backup): Resumo {
  const n = (t: Tabela) => dados[t].length
  return { geradoEm, clientes: n('clientes'), veiculos: n('veiculos'), orcamentos: n('orcamentos'), pecas: n('pecas'), servicos: n('servicos'), fornecedores: n('fornecedores'), fotos: n('fotos') }
}

export type ModoRestauracao = 'substituir' | 'mesclar'

export interface ResultadoRestauracao {
  gravados: number
  mantidos: number
  /** Orçamentos diferentes com o mesmo número, possível ao juntar dois aparelhos. */
  numerosRepetidos: number[]
}

/** Junta padrões atuais com o que veio da cópia, para cópias antigas não deixarem campos faltando. */
function completarConfiguracoes(c: Registro | undefined): Configuracoes {
  const p = configuracoesPadrao()
  const v = (c ?? {}) as Partial<Configuracoes>
  return {
    ...p,
    ...v,
    id: 'app',
    empresa: { ...p.empresa, ...v.empresa, endereco: { ...p.empresa.endereco, ...v.empresa?.endereco } },
    logotipo: { ...p.logotipo, ...v.logotipo },
    cores: { ...p.cores, ...v.cores },
    orcamento: { ...p.orcamento, ...v.orcamento },
    precos: { ...p.precos, ...v.precos },
  }
}

export async function restaurar(backup: Backup, modo: ModoRestauracao): Promise<ResultadoRestauracao> {
  const anterior = modo === 'substituir' ? JSON.stringify(await montarBackup()) : null
  const r: ResultadoRestauracao = { gravados: 0, mantidos: 0, numerosRepetidos: [] }

  await banco.transaction('rw', banco.tables, async () => {
    if (anterior) await gravarMeta('antesDaRestauracao', { em: new Date().toISOString(), conteudo: anterior })
    for (const nome of TABELAS) {
      const tabela = banco.table<Registro, string>(nome)
      const recebidos = backup.dados[nome]
      if (nome === 'configuracoes') {
        if (modo === 'substituir') await tabela.put(completarConfiguracoes(recebidos[0]) as unknown as Registro)
        continue
      }
      if (modo === 'substituir') {
        await tabela.clear()
        await tabela.bulkAdd(recebidos)
        r.gravados += recebidos.length
        continue
      }
      const atuais = new Map((await tabela.toArray()).map((x) => [x.id, x]))
      const gravar = recebidos.filter((x) => {
        const atual = atuais.get(x.id)
        // Na dúvida, vale o que já está no aparelho.
        return !atual || String(x.atualizadoEm ?? '') > String(atual.atualizadoEm ?? '')
      })
      await tabela.bulkPut(gravar)
      r.gravados += gravar.length
      r.mantidos += recebidos.length - gravar.length
    }

    const orcamentos: Orcamento[] = await banco.orcamentos.toArray()
    const vistos = new Set<number>()
    const repetidos = new Set<number>()
    for (const o of orcamentos) {
      if (!o.numero) continue
      if (vistos.has(o.numero)) repetidos.add(o.numero)
      vistos.add(o.numero)
    }
    r.numerosRepetidos = [...repetidos].sort((a, b) => a - b)

    const config = (await banco.configuracoes.get('app'))!
    const maior = Math.max(0, ...vistos)
    if (config.orcamento.proximoNumero <= maior) {
      await banco.configuracoes.put({ ...config, orcamento: { ...config.orcamento, proximoNumero: maior + 1 } })
    }
    const catalogo = await lerMeta('catalogo', { versao: 0, entregues: [] as string[] })
    await gravarMeta('catalogo', {
      versao: modo === 'substituir' ? backup.catalogo.versao : Math.max(catalogo.versao, backup.catalogo.versao),
      entregues: modo === 'substituir' ? backup.catalogo.entregues : [...new Set([...catalogo.entregues, ...backup.catalogo.entregues])],
    })
    await gravarMeta('demonstracaoCriada', true)
  })
  return r
}

export async function copiaAnterior(): Promise<{ em: string } | null> {
  const c = await lerMeta<{ em: string } | null>('antesDaRestauracao', null)
  return c && { em: c.em }
}

/** Volta ao estado de antes da última restauração por substituição. */
export async function desfazerRestauracao(): Promise<boolean> {
  const c = await lerMeta<{ em: string; conteudo: string } | null>('antesDaRestauracao', null)
  if (!c) return false
  const backup = await lerArquivo(c.conteudo)
  await restaurar(backup, 'substituir')
  await banco.meta.delete('antesDaRestauracao')
  return true
}

export const registrarBackup = () => gravarMeta('ultimoBackup', new Date().toISOString())
export const ultimoBackup = () => lerMeta<string | null>('ultimoBackup', null)
