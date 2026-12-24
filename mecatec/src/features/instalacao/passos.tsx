/** Instruções para colocar o MECATEC na Tela de Início do iPhone. */
import { CircleCheck, Compass, Download, Ellipsis, Share, SquarePlus } from 'lucide-react'
import type { ReactNode } from 'react'
import { estaEmbutido, estaInstalado, useConvite } from '@/app/instalacao'
import { ehIOS } from '@/documento/compartilhar'
import { avisar } from '@/ui/avisos'
import { Aviso, Botao } from '@/ui/base'

/** Aparência da tecla do iPhone que a pessoa precisa procurar. */
const Tecla = ({ children }: { children: ReactNode }) => <span className="mx-0.5 inline-flex items-center gap-1.5 rounded-sm border border-linha2 bg-chapa3 px-2 py-0.5 align-middle text-sm font-semibold text-tinta">{children}</span>

const Nota = ({ children }: { children: ReactNode }) => <span className="mt-1 block">{children}</span>

const PASSOS: { titulo: string; detalhe: ReactNode }[] = [
  { titulo: 'Abra o endereço do aplicativo no Safari', detalhe: <>É o navegador do iPhone, com o ícone de bússola <Compass size={17} className="inline align-text-bottom" aria-hidden />. Links abertos dentro do WhatsApp não servem.</> },
  { titulo: 'Toque em Compartilhar', detalhe: <>Na barra do Safari: <Tecla><Share size={16} aria-hidden />Compartilhar</Tecla><Nota>Se o botão não aparecer, toque antes nos três pontos <Tecla><Ellipsis size={16} aria-hidden /></Tecla></Nota></> },
  { titulo: 'Selecione Adicionar à Tela de Início', detalhe: <>Role a lista até encontrar <Tecla><SquarePlus size={16} aria-hidden />Adicionar à Tela de Início</Tecla><Nota>Se o iPhone oferecer abrir como app, deixe essa chave ligada.</Nota></> },
  { titulo: 'Confirme a instalação', detalhe: <>No canto da tela: <Tecla>Adicionar</Tecla><Nota>O ícone MECATEC aparece na Tela de Início. Abra sempre por ele.</Nota></> },
]

export function PassosDeInstalacao() {
  const convite = useConvite()
  if (estaInstalado())
    return (
      <Aviso tom="ok" icone={CircleCheck}>
        <strong className="text-tinta">O MECATEC já está instalado</strong> e aberto como aplicativo neste aparelho.
      </Aviso>
    )
  return (
    <>
      {estaEmbutido() && (
        <div className="mb-4">
          <Aviso tom="alerta" icone={Compass}>
            Você abriu o link dentro de outro aplicativo. Toque nos três pontos ou no ícone de bússola e escolha <strong className="text-tinta">Abrir no Safari</strong>.
          </Aviso>
        </div>
      )}
      {convite && (
        <Botao largo icone={Download} className="mb-4" onClick={() => void convite().then((sim) => sim && avisar('MECATEC instalado.'))}>
          Instalar agora
        </Botao>
      )}
      <ol className="chapa divide-y divide-linha">
        {PASSOS.map((p, i) => (
          <li key={p.titulo} className="flex gap-3.5 px-4 py-4">
            <span className="chanfro grid size-9 shrink-0 place-items-center bg-linear-to-b from-[color-mix(in_srgb,var(--destaque-acao)_82%,#fff)] to-(--destaque-acao) font-display text-sm font-bold text-white" aria-hidden>
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="block leading-snug font-semibold">{p.titulo}</span>
              <span className="mt-1 block text-sm leading-relaxed text-fraca">{p.detalhe}</span>
            </span>
          </li>
        ))}
      </ol>
      {ehIOS() && <p className="mt-4 text-sm text-fraca">Instale antes de cadastrar: o iPhone guarda os dados do Safari e os do aplicativo instalado em lugares separados.</p>}
    </>
  )
}
