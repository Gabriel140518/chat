/**
 * Bloqueio de acesso do aparelho: senha numérica, com Face ID ou Touch ID opcional.
 * É uma trava de tela, não criptografia: impede o uso por quem pega o iPhone
 * desbloqueado. A senha nunca é gravada, só um resumo (PBKDF2 com sal).
 */
import { banco, gravarMeta, lerMeta } from './banco'
import { deBase64, emBase64 } from './backup'

export interface Bloqueio {
  sal: string
  iteracoes: number
  senha: string
  recuperacao: string
  /** Credencial do Face ID ou Touch ID, quando ativada. */
  biometria: string
  /** Minutos fora do aplicativo até pedir a senha de novo. */
  minutos: number
  tentativas: number
  /** Instante, em milissegundos, até quando novas tentativas ficam suspensas. */
  suspensoAte: number
}

const ITERACOES = 210_000
const CHAVE = 'bloqueio'
export const TENTATIVAS_LIVRES = 5

export const senhaValida = (s: string) => /^\d{4,8}$/.test(s)
/** Sequências e repetições, que qualquer pessoa tentaria primeiro. */
export const senhaFraca = (s: string) => /^(\d)\1+$/.test(s) || '01234567890'.includes(s) || '09876543210'.includes(s)

async function resumir(texto: string, sal: string, iteracoes: number): Promise<string> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(texto), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: deBase64(sal), iterations: iteracoes }, base, 256)
  return emBase64(new Uint8Array(bits))
}

/** Sem letras e números que se confundem (0/O, 1/I/L). */
function gerarCodigo(): string {
  const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const sorteio = crypto.getRandomValues(new Uint32Array(12))
  return [...sorteio].map((n, i) => (i && i % 4 === 0 ? '-' : '') + letras[n % letras.length]).join('')
}

const normalizarCodigo = (t: string) => t.toUpperCase().replace(/[^A-Z0-9]/g, '')

export const lerBloqueio = () => lerMeta<Bloqueio | null>(CHAVE, null)

/** Define ou troca a senha e devolve o código de recuperação, mostrado uma única vez. */
export async function definirSenha(senha: string, minutos = 5): Promise<string> {
  if (!senhaValida(senha)) throw new Error('A senha precisa ter de 4 a 8 números.')
  const atual = await lerBloqueio()
  const sal = emBase64(crypto.getRandomValues(new Uint8Array(16)))
  const codigo = gerarCodigo()
  const [resumoSenha, resumoCodigo] = await Promise.all([resumir(senha, sal, ITERACOES), resumir(normalizarCodigo(codigo), sal, ITERACOES)])
  await gravarMeta(CHAVE, {
    sal, iteracoes: ITERACOES, senha: resumoSenha, recuperacao: resumoCodigo,
    biometria: atual?.biometria ?? '', minutos: atual?.minutos ?? minutos, tentativas: 0, suspensoAte: 0,
  } satisfies Bloqueio)
  return codigo
}

export const removerBloqueio = () => banco.meta.delete(CHAVE)

export async function ajustarBloqueio(mudanca: Partial<Pick<Bloqueio, 'minutos' | 'biometria'>>): Promise<void> {
  await banco.transaction('rw', banco.meta, async () => {
    const atual = await lerBloqueio()
    if (atual) await gravarMeta(CHAVE, { ...atual, ...mudanca })
  })
}

export type ResultadoSenha = { ok: true } | { ok: false; restantes: number; suspensoAte: number }

/** Depois de cinco erros, a espera dobra a cada nova falha: 30 s, 1 min, 2 min, até 1 h. */
export async function conferirSenha(texto: string, tipo: 'senha' | 'recuperacao' = 'senha', agora = Date.now()): Promise<ResultadoSenha> {
  const b = await lerBloqueio()
  if (!b) return { ok: true }
  if (agora < b.suspensoAte) return { ok: false, restantes: 0, suspensoAte: b.suspensoAte }
  const certo = (await resumir(tipo === 'senha' ? texto : normalizarCodigo(texto), b.sal, b.iteracoes)) === b[tipo]
  const tentativas = certo ? 0 : b.tentativas + 1
  const excesso = tentativas - TENTATIVAS_LIVRES
  const suspensoAte = excesso >= 0 ? agora + Math.min(30_000 * 2 ** excesso, 3_600_000) : 0
  await gravarMeta(CHAVE, { ...b, tentativas, suspensoAte })
  return certo ? { ok: true } : { ok: false, restantes: Math.max(0, TENTATIVAS_LIVRES - tentativas), suspensoAte }
}

// Biometria do aparelho (Face ID ou Touch ID)

export async function biometriaDisponivel(): Promise<boolean> {
  try {
    return Boolean(await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable())
  } catch {
    return false
  }
}

export async function ativarBiometria(): Promise<boolean> {
  const credencial = (await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'MECATEC' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'MECATEC', displayName: 'MECATEC' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null
  if (!credencial) return false
  await ajustarBloqueio({ biometria: emBase64(new Uint8Array(credencial.rawId)) })
  return true
}

export async function conferirBiometria(id: string): Promise<boolean> {
  const desafio = crypto.getRandomValues(new Uint8Array(32))
  const resposta = (await navigator.credentials.get({
    publicKey: {
      challenge: desafio,
      allowCredentials: [{ type: 'public-key', id: deBase64(id), transports: ['internal'] }],
      userVerification: 'required',
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null
  if (!resposta) return false
  const dados = new Uint8Array((resposta.response as AuthenticatorAssertionResponse).authenticatorData)
  // O bit 2 confirma que a pessoa foi verificada (rosto, digital ou código do aparelho).
  if (!(dados[32]! & 0x04)) return false
  const b = await lerBloqueio()
  if (b) await gravarMeta(CHAVE, { ...b, tentativas: 0, suspensoAte: 0 })
  return true
}
