/** Última barreira: se uma tela quebrar, os dados continuam salvos e há como sair dela. */
import { TriangleAlert } from 'lucide-react'
import { Component, type ReactNode } from 'react'
import { useRouteError } from 'react-router'
import { Botao } from '@/ui/base'

export function TelaDeFalha({ erro, titulo = 'Algo saiu do esperado' }: { erro?: unknown; titulo?: string }) {
  const detalhe = erro instanceof Error ? `${erro.name}: ${erro.message}` : String(erro ?? '')
  return (
    <div className="mx-auto grid min-h-dvh max-w-md content-center justify-items-center gap-4 px-6 text-center">
      <TriangleAlert size={44} className="text-alerta" aria-hidden />
      <h1 className="font-display text-xl font-semibold">{titulo}</h1>
      <p className="text-suave">Seus dados continuam gravados neste aparelho. Volte ao início e tente de novo.</p>
      <Botao
        largo
        onClick={() => {
          window.location.hash = '#/'
          window.location.reload()
        }}
      >
        Voltar ao início
      </Botao>
      {detalhe && (
        <details className="w-full text-left text-xs text-fraca">
          <summary className="min-h-11 cursor-pointer py-3">Detalhe técnico</summary>
          <code className="block overflow-x-auto rounded-md bg-chapa p-3 break-words">{detalhe}</code>
        </details>
      )}
    </div>
  )
}

export function FalhaDeRota() {
  const erro = useRouteError()
  console.error(erro)
  return <TelaDeFalha erro={erro} />
}

export class Barreira extends Component<{ children: ReactNode }, { erro: unknown }> {
  state = { erro: null as unknown }
  static getDerivedStateFromError(erro: unknown) {
    return { erro }
  }
  componentDidCatch(erro: unknown) {
    console.error(erro)
  }
  render() {
    return this.state.erro ? <TelaDeFalha erro={this.state.erro} /> : this.props.children
  }
}
