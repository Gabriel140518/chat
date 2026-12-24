/** Senha de acesso, Face ID e tempo de bloqueio. */
import { Copy, KeyRound, Lock, LockOpen, ScanFace } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useConsulta } from '@/app/dados'
import { ajustarBloqueio, ativarBiometria, biometriaDisponivel, conferirSenha, definirSenha, lerBloqueio, removerBloqueio, senhaFraca } from '@/data/bloqueio'
import { avisar, avisarErro } from '@/ui/avisos'
import { Aviso, Botao, Secao } from '@/ui/base'
import { Chave, Segmentos } from '@/ui/campos'
import { Folha } from '@/ui/folha'
import { Pagina } from '@/ui/layout'
import { TecladoNumerico } from '../bloqueio/bloqueio'

type Acao = 'criar' | 'trocar' | 'remover'

const TEMPOS = [
  { valor: '0', nome: 'Na hora' },
  { valor: '1', nome: '1 min' },
  { valor: '5', nome: '5 min' },
  { valor: '30', nome: '30 min' },
] as const

export function TelaSeguranca() {
  const bloqueio = useConsulta('bloqueio', lerBloqueio)
  const [acao, setAcao] = useState<Acao | null>(null)
  const [codigo, setCodigo] = useState('')
  const [temBiometria, setTemBiometria] = useState(false)
  useEffect(() => void biometriaDisponivel().then(setTemBiometria), [])

  if (bloqueio === undefined) return null
  return (
    <Pagina titulo="Proteção de acesso" voltar="/configuracoes">
      <Aviso tom={bloqueio ? 'ok' : 'info'} icone={bloqueio ? Lock : LockOpen}>
        <strong className="text-tinta">{bloqueio ? 'Senha ativada.' : 'Sem senha.'}</strong> {bloqueio ? 'O aplicativo pede a senha ao abrir.' : 'Quem pegar este aparelho desbloqueado vê clientes, custos e margens.'}
      </Aviso>
      <div className="mt-4 grid gap-2.5">
        {bloqueio ? (
          <>
            <Botao tom="contorno" largo icone={KeyRound} onClick={() => setAcao('trocar')}>
              Trocar senha
            </Botao>
            <Botao tom="perigo" largo icone={LockOpen} onClick={() => setAcao('remover')}>
              Remover senha
            </Botao>
          </>
        ) : (
          <Botao largo icone={Lock} onClick={() => setAcao('criar')}>
            Criar senha
          </Botao>
        )}
      </div>
      {bloqueio && (
        <>
          <Secao titulo="Pedir a senha de novo">
            <Segmentos rotulo="Tempo fora do aplicativo" valor={String(bloqueio.minutos) as (typeof TEMPOS)[number]['valor']} aoMudar={(m) => void ajustarBloqueio({ minutos: Number(m) })} opcoes={TEMPOS} />
            <p className="mt-2 text-xs text-fraca">Tempo fora do aplicativo até a senha ser pedida outra vez.</p>
          </Secao>
          {(temBiometria || bloqueio.biometria) && (
            <div className="chapa mt-5 px-4 py-1.5">
              <Chave
                titulo={<span className="flex items-center gap-2"><ScanFace size={21} className="text-destaque" aria-hidden />Face ID ou Touch ID</span>}
                detalhe="Alternativa à senha neste aparelho."
                ligada={Boolean(bloqueio.biometria)}
                aoMudar={async (ligar) => {
                  if (!ligar) return ajustarBloqueio({ biometria: '' })
                  try {
                    if (await ativarBiometria()) avisar('Face ID ou Touch ID ativado.')
                  } catch (erro) {
                    avisarErro('A ativação foi cancelada ou não é permitida neste endereço.', erro)
                  }
                }}
              />
            </div>
          )}
        </>
      )}
      <p className="mt-6 text-sm text-fraca">A senha trava a tela do aplicativo, mas não criptografa os dados gravados. A proteção principal continua sendo o código de bloqueio do iPhone.</p>
      {acao && <FolhaDaSenha acao={acao} aoFechar={() => setAcao(null)} aoCriar={setCodigo} />}
      {codigo && (
        <Folha
          titulo="Guarde este código"
          aoFechar={() => setCodigo('')}
          rodape={(fechar) => (
            <Botao largo onClick={fechar}>
              Já anotei
            </Botao>
          )}
        >
          <p className="text-suave">Se esquecer a senha, só este código libera o aplicativo. Ele não será mostrado de novo.</p>
          <p className="my-5 rounded-md border border-destaque/50 bg-destaque/10 py-5 text-center font-display text-xl font-bold tracking-wider select-all" data-teste="codigo-recuperacao">
            {codigo}
          </p>
          <Botao tom="contorno" largo icone={Copy} onClick={() => navigator.clipboard.writeText(codigo).then(() => avisar('Código copiado.'), () => avisar('Não foi possível copiar. Anote à mão.', { tom: 'info' }))}>
            Copiar código
          </Botao>
        </Folha>
      )}
    </Pagina>
  )
}

const TITULOS = { criar: 'Criar senha', trocar: 'Trocar senha', remover: 'Remover senha' }

function FolhaDaSenha({ acao, aoFechar, aoCriar }: { acao: Acao; aoFechar: () => void; aoCriar: (codigo: string) => void }) {
  const [passo, setPasso] = useState<'atual' | 'nova' | 'repetir'>(acao === 'criar' ? 'nova' : 'atual')
  const [valor, setValor] = useState('')
  const [nova, setNova] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [tremer, setTremer] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  const errar = (texto: string) => {
    setMensagem(texto)
    setTremer((n) => n + 1)
    setValor('')
  }

  async function enviar(fechar: () => void) {
    if (valor.length < 4 || ocupado) return
    if (passo === 'atual') {
      setOcupado(true)
      const r = await conferirSenha(valor)
      setOcupado(false)
      if (!r.ok) return errar(r.restantes ? 'Senha atual incorreta.' : 'Muitas tentativas. Aguarde um pouco.')
      if (acao === 'remover') {
        await removerBloqueio()
        avisar('Senha removida.')
        return fechar()
      }
      setPasso('nova')
    } else if (passo === 'nova') {
      if (senhaFraca(valor)) return errar('Muito fácil de adivinhar. Evite sequências e repetições.')
      setNova(valor)
      setPasso('repetir')
    } else {
      if (valor !== nova) {
        setPasso('nova')
        return errar('As senhas não são iguais. Comece de novo.')
      }
      setOcupado(true)
      try {
        const codigo = await definirSenha(nova)
        fechar()
        aoCriar(codigo)
      } catch (erro) {
        setOcupado(false)
        avisarErro('Não foi possível gravar a senha.', erro)
      }
      return
    }
    setMensagem('')
    setValor('')
  }

  return (
    <Folha titulo={TITULOS[acao]} aoFechar={aoFechar}>
      {(fechar) => (
        <>
          <p className="mb-5 min-h-12 text-center text-suave" aria-live="polite">
            {mensagem || (passo === 'atual' ? 'Digite a senha atual' : passo === 'nova' ? 'Escolha de 4 a 8 números' : 'Digite de novo para confirmar')}
          </p>
          <TecladoNumerico valor={valor} aoMudar={(v) => { setValor(v); setMensagem('') }} aoEnviar={() => void enviar(fechar)} tremer={tremer} ocupado={ocupado} rotulo={passo === 'repetir' ? 'Confirmar' : 'Continuar'} />
        </>
      )}
    </Folha>
  )
}
