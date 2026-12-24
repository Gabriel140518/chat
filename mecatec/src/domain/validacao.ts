/** Validação e formatação de documentos, telefones, placas e datas do Brasil. */
import type { DataLocal, Endereco } from './tipos'

export const somenteDigitos = (t: string) => t.replace(/\D/g, '')
export const somenteAlfanumericos = (t: string) => t.toUpperCase().replace(/[^0-9A-Z]/g, '')

function digitoModulo11(valores: number[], pesos: number[]): number {
  const resto = valores.reduce((soma, v, i) => soma + v * pesos[i]!, 0) % 11
  return resto < 2 ? 0 : 11 - resto
}

export function cpfValido(texto: string): boolean {
  const d = somenteDigitos(texto)
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false
  const n = [...d].map(Number)
  const dv1 = digitoModulo11(n.slice(0, 9), [10, 9, 8, 7, 6, 5, 4, 3, 2])
  const dv2 = digitoModulo11(n.slice(0, 10), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2])
  return dv1 === n[9] && dv2 === n[10]
}

/**
 * Aceita o CNPJ numérico e o alfanumérico, emitido desde julho de 2026: as doze
 * primeiras posições podem ter letras, e cada caractere vale seu código ASCII menos 48.
 */
export function cnpjValido(texto: string): boolean {
  const c = somenteAlfanumericos(texto)
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false
  const n = [...c].map((x) => x.charCodeAt(0) - 48)
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const dv1 = digitoModulo11(n.slice(0, 12), pesos.slice(1))
  const dv2 = digitoModulo11(n.slice(0, 13), pesos)
  return dv1 === n[12] && dv2 === n[13]
}

export function formatarCpf(texto: string): string {
  const d = somenteDigitos(texto).slice(0, 11)
  return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2')
}

export function formatarCnpj(texto: string): string {
  const c = somenteAlfanumericos(texto).slice(0, 14)
  const p = [c.slice(0, 2), c.slice(2, 5), c.slice(5, 8), c.slice(8, 12), c.slice(12, 14)]
  let s = p[0]!
  if (p[1]) s += `.${p[1]}`
  if (p[2]) s += `.${p[2]}`
  if (p[3]) s += `/${p[3]}`
  if (p[4]) s += `-${p[4]}`
  return s
}

/** Formata conforme o tamanho: até 11 dígitos é CPF, acima disso é CNPJ. */
export function formatarDocumento(texto: string): string {
  const c = somenteAlfanumericos(texto)
  return c.length <= 11 && /^\d*$/.test(c) ? formatarCpf(c) : formatarCnpj(c)
}

export function documentoValido(texto: string): boolean {
  const c = somenteAlfanumericos(texto)
  return c.length === 11 ? cpfValido(c) : cnpjValido(c)
}

/** Telefone guardado só com dígitos, sem o 55. */
export function normalizarTelefone(texto: string): string {
  const d = somenteDigitos(texto)
  return (d.length === 12 || d.length === 13) && d.startsWith('55') ? d.slice(2) : d
}

export function telefoneValido(texto: string): boolean {
  const d = normalizarTelefone(texto)
  return /^[1-9][1-9](9\d{8}|[2-5]\d{7})$/.test(d)
}

export function formatarTelefone(texto: string): string {
  const d = normalizarTelefone(texto).slice(0, 13)
  if (d.length > 11) return d
  if (d.length <= 2) return d ? `(${d}` : ''
  const ddd = d.slice(0, 2)
  const resto = d.slice(2)
  const corte = d.length === 11 ? 5 : 4
  return resto.length <= corte ? `(${ddd}) ${resto}` : `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`
}

/** Endereço de conversa no WhatsApp. */
export function linkWhatsApp(telefone: string, mensagem = ''): string {
  const texto = mensagem ? `?text=${encodeURIComponent(mensagem)}` : ''
  return `https://wa.me/55${normalizarTelefone(telefone)}${texto}`
}

export const normalizarPlaca = (t: string) => somenteAlfanumericos(t).slice(0, 7)

/** Mercosul: ABC1D23. Anterior: ABC-1234. */
export function tipoDePlaca(texto: string): 'mercosul' | 'anterior' | null {
  const p = normalizarPlaca(texto)
  if (/^[A-Z]{3}\d[A-Z]\d{2}$/.test(p)) return 'mercosul'
  if (/^[A-Z]{3}\d{4}$/.test(p)) return 'anterior'
  return null
}

export function formatarPlaca(texto: string): string {
  const p = normalizarPlaca(texto)
  return tipoDePlaca(p) === 'anterior' ? `${p.slice(0, 3)}-${p.slice(3)}` : p
}

export function formatarCep(texto: string): string {
  const d = somenteDigitos(texto).slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

export const emailValido = (t: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t.trim())

export function linhasDoEndereco(e: Endereco): string[] {
  const rua = [e.logradouro, e.numero].filter(Boolean).join(', ')
  const primeira = [rua, e.complemento, e.bairro].filter(Boolean).join(', ')
  const cidade = [e.cidade, e.uf].filter(Boolean).join('/')
  const segunda = [cidade, e.cep && `CEP ${formatarCep(e.cep)}`].filter(Boolean).join(' · ')
  return [primeira, segunda].filter(Boolean)
}

export function hoje(agora = new Date()): DataLocal {
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`
}

export function somarDias(data: DataLocal, dias: number): DataLocal {
  const [a, m, d] = data.split('-').map(Number) as [number, number, number]
  // Meio-dia evita qualquer efeito de mudança de fuso ou horário de verão.
  return hoje(new Date(a, m - 1, d + dias, 12))
}

export function formatarData(data: DataLocal | string): string {
  const [a, m, d] = (data.length > 10 ? hoje(new Date(data)) : data).split('-')
  return `${d}/${m}/${a}`
}

export function formatarInstante(instante: string): string {
  const d = new Date(instante)
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${formatarData(hoje(d))} às ${dois(d.getHours())}:${dois(d.getMinutes())}`
}

const MESES = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ')

/** "2026-12" vira "dezembro de 2026". */
export function formatarMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number) as [number, number]
  return `${MESES[m - 1]} de ${a}`
}

export function somarMeses(mes: string, delta: number): string {
  const [a, m] = mes.split('-').map(Number) as [number, number]
  const d = new Date(a, m - 1 + delta, 1, 12)
  return hoje(d).slice(0, 7)
}

export function formatarQuilometragem(km: number | null): string {
  return km === null ? '' : `${km.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}\u00a0km`
}

export const formatarItens = (n: number) => `${n} ${n === 1 ? 'item' : 'itens'}`

/** "90" minutos vira "1 h 30 min". */
export function formatarDuracao(minutos: number): string {
  const h = Math.floor(minutos / 60)
  const m = minutos % 60
  return [h && `${h}\u00a0h`, m && `${m}\u00a0min`].filter(Boolean).join(' ') || '0\u00a0min'
}
