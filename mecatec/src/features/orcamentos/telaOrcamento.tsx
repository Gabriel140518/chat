/** Orçamento emitido: imagem, compartilhamento, situação, versões e histórico. */
import { ChevronDown, Copy, Download, FileImage, History, ImageOff, MessageCircle, PencilLine, Share2, SquarePen, ThumbsDown, ThumbsUp, Trash2, ZoomIn } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useConsulta, useDados } from '@/app/dados'
import { banco } from '@/data/banco'
import { excluirOrcamento, salvarOrcamento } from '@/data/repositorio'
import { baixarArquivos, compartilharArquivos, ehIOS, mensagemDoOrcamento, podeCompartilhar } from '@/documento/compartilhar'
import { formatarMoeda } from '@/domain/dinheiro'
import { assinar, duplicar, emitirVersao, formatarNumero, marcarExportada, montarDocumento, mudarStatus, nomeDoVeiculo, ORDEM_STATUS, STATUS, STATUS_DECIDIDO } from '@/domain/orcamento'
import type { Orcamento, StatusOrcamento, VersaoOrcamento } from '@/domain/tipos'
import { formatarData, formatarInstante, formatarTelefone, linkWhatsApp } from '@/domain/validacao'
import { avisar, avisarErro, confirmar } from '@/ui/avisos'
import { Aviso, Botao, BotaoExterno, BotaoLink, cx, Etiqueta, EtiquetaStatus, Girando, Linha, Lista, Placa, Secao, Vazio } from '@/ui/base'
import { Opcao } from '@/ui/campos'
import { Folha } from '@/ui/folha'
import { Pagina, useVoltar } from '@/ui/layout'
import { BotaoMarca } from '@/ui/botaoMarca'
import { Visualizador } from '@/ui/visualizador'
import { estaVencido } from './comum'
import { PainelInterno } from './etapaValores'
import { useImagens } from './useImagens'

export function TelaOrcamento() {
  const { id = '' } = useParams()
  const consulta = useConsulta(`orcamento:${id}`, async () => (await banco.orcamentos.get(id)) ?? null)
  if (consulta === undefined) return null
  if (!consulta)
    return (
      <Pagina titulo="Orçamento" voltar="/orcamentos">
        <Vazio titulo="Orçamento não encontrado" acao={<BotaoLink to="/orcamentos" tom="contorno">Ver orçamentos</BotaoLink>} />
      </Pagina>
    )
  return <Detalhe key={id} o={consulta} />
}

function Detalhe({ o }: { o: Orcamento }) {
  const { config } = useDados()
  const navegar = useNavigate()
  const voltar = useVoltar('/orcamentos')
  const [escolhida, setEscolhida] = useState<number | null>(null)
  const [ampliada, setAmpliada] = useState(false)
  const [mudandoStatus, setMudandoStatus] = useState(false)
  const [semCompartilhar, setSemCompartilhar] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const ultima = o.versoes.at(-1)
  const versao: VersaoOrcamento | undefined = o.versoes.find((v) => v.versao === escolhida) ?? ultima
  const antiga = Boolean(versao && ultima && versao.versao !== ultima.versao)
  const { paginas, erro, tentarDeNovo } = useImagens(versao?.documento, `${o.id}|${versao?.versao}|${versao?.assinatura}|${versao?.documento.emissao}`)
  const titulo = `Orçamento ${formatarNumero(o.numero, o.demonstracao)}`
  // Só o que está em elaboração pode ter mudanças fora da imagem.
  const desatualizada = Boolean(ultima) && o.status === 'elaboracao' && assinar(montarDocumento(o, config, ultima!.versao)) !== ultima!.assinatura

  const gravar = async (novo: Orcamento) => {
    try {
      await salvarOrcamento(novo)
      return true
    } catch (e) {
      avisarErro('Não foi possível gravar a mudança.', e)
      return false
    }
  }

  async function definirStatus(status: StatusOrcamento) {
    if (status === o.status) return
    if (await gravar(mudarStatus(o, status))) avisar(`Situação: ${STATUS[status].nome}.`, { acao: { nome: 'Desfazer', executar: () => gravar(o) } })
  }

  async function gerar() {
    setOcupado(true)
    await gravar(emitirVersao(o, config).orcamento)
    setEscolhida(null)
    setOcupado(false)
  }

  /** A versão que saiu do aplicativo fica congelada; uma edição futura cria a próxima. */
  async function registrarSaida() {
    const salva = marcarExportada(o, versao!.versao)
    await gravar(salva)
    return salva
  }

  async function perguntarEnvio(salva: Orcamento) {
    if (salva.status !== 'elaboracao' || antiga) return
    const enviado = await confirmar({
      titulo: 'O cliente recebeu o orçamento?',
      texto: 'O iPhone não informa ao aplicativo se a mensagem foi mesmo enviada. Confirme só se você concluiu o envio.',
      confirmar: 'Sim, marcar como enviado',
      cancelar: 'Ainda não',
    })
    if (enviado) await gravar(mudarStatus(salva, 'enviado'))
  }

  async function compartilhar(paraSalvar: boolean) {
    const arquivos = paginas!.map((p) => p.arquivo)
    if (paraSalvar && !ehIOS()) {
      baixarArquivos(arquivos)
      await registrarSaida()
      return avisar(arquivos.length > 1 ? 'Imagens baixadas.' : 'Imagem baixada.')
    }
    try {
      const resultado = await compartilharArquivos(arquivos)
      if (resultado === 'indisponivel') return setSemCompartilhar(true)
      if (resultado === 'cancelado') return
      const salva = await registrarSaida()
      if (!paraSalvar) await perguntarEnvio(salva)
    } catch (e) {
      console.error(e)
      setSemCompartilhar(true)
    }
  }

  async function editar() {
    if (STATUS_DECIDIDO.has(o.status)) {
      const sim = await confirmar({
        titulo: `Editar um orçamento ${STATUS[o.status].nome.toLowerCase()}?`,
        texto: 'Se algo mudar, ele volta para “Em elaboração” e a próxima imagem será uma nova versão. A versão atual continua no histórico.',
        confirmar: 'Editar orçamento',
      })
      if (!sim) return
    }
    navegar(`/orcamentos/${o.id}/editar`)
  }

  async function copiar() {
    const novo = { ...duplicar(o, config), etapa: 4 }
    try {
      await salvarOrcamento(novo)
      navegar(`/orcamentos/${novo.id}/editar`)
      avisar('Cópia criada. Revise cliente, veículo e valores.')
    } catch (e) {
      avisarErro('Não foi possível duplicar.', e)
    }
  }

  async function excluir() {
    const saiu = o.versoes.some((v) => v.exportadaEm)
    if (!(await confirmar({ titulo: `Excluir o ${titulo.toLowerCase()}?`, texto: saiu ? 'Este orçamento já saiu do aplicativo. Se ele não vale mais, prefira a situação “Cancelado”, que mantém o histórico.' : 'As versões e o histórico dele também são removidos.', confirmar: 'Excluir orçamento', perigo: true }))) return
    try {
      const desfazer = await excluirOrcamento(o.id)
      voltar()
      avisar('Orçamento excluído.', { acao: { nome: 'Desfazer', executar: desfazer } })
    } catch (e) {
      avisarErro('Não foi possível excluir.', e)
    }
  }

  const zap = o.cliente?.whatsapp || o.cliente?.telefone
  const conversa = versao && linkWhatsApp(zap || '', mensagemDoOrcamento(versao.documento))

  return (
    <Pagina titulo={titulo} voltar="/orcamentos">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setMudandoStatus(true)} aria-label={`Situação: ${STATUS[o.status].nome}. Alterar`} className="flex min-h-11 items-center gap-1 active:opacity-70">
          <EtiquetaStatus status={o.status} className="min-h-9! px-3! text-sm!" />
          <ChevronDown size={18} className="text-fraca" aria-hidden />
        </button>
        {estaVencido(o) && <Etiqueta tom="erro">Vencido em {formatarData(ultima!.documento.validade)}</Etiqueta>}
        {o.demonstracao && <Etiqueta tom="alerta">Demonstração</Etiqueta>}
      </div>
      <div className="mt-2 mb-4 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">{o.cliente?.nome ?? 'Cliente a definir'}</p>
          <p className="text-sm text-fraca">{[o.veiculo && nomeDoVeiculo(o.veiculo), versao && `versão ${versao.versao} de ${formatarData(versao.documento.emissao)}`].filter(Boolean).join(' · ')}</p>
        </div>
        {o.veiculo?.placa && <Placa texto={o.veiculo.placa} />}
      </div>

      {antiga && (
        <div className="mb-4">
          <Aviso tom="alerta" icone={History} acao={<Botao tom="texto" tamanho="p" className="-my-2" onClick={() => setEscolhida(null)}>Ver atual</Botao>}>
            Esta é a versão {versao!.versao}, já substituída.
          </Aviso>
        </div>
      )}
      {(desatualizada || !versao) && (
        <div className="chapa mb-4 grid gap-3 p-4">
          <p className="text-sm text-suave">{versao ? 'Há mudanças que ainda não estão na imagem abaixo.' : 'Este orçamento ainda não tem imagem.'}</p>
          <BotaoMarca baixo icone={FileImage} ocupado={ocupado} onClick={() => void gerar()}>
            GERAR ORÇAMENTO PNG
          </BotaoMarca>
        </div>
      )}

      {versao && (
        <>
          <button type="button" disabled={!paginas} onClick={() => setAmpliada(true)} aria-label={paginas ? `Ampliar o orçamento, ${paginas.length} ${paginas.length === 1 ? 'página' : 'páginas'}` : undefined} className="relative block h-[min(46dvh,430px)] w-full overflow-hidden rounded-lg border border-linha2 bg-chapa2">
            {paginas ? (
              <>
                <img src={paginas[0]!.url} alt={`${titulo}, página 1`} className="surge absolute inset-x-0 top-0 w-full" />
                <span className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/75 to-transparent" aria-hidden />
                <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-sm bg-black/70 px-2.5 py-1.5 text-sm font-semibold text-white">
                  <ZoomIn size={17} aria-hidden />
                  {paginas.length > 1 ? `${paginas.length} páginas` : 'Ampliar'}
                </span>
              </>
            ) : erro ? (
              <span className="grid h-full place-content-center justify-items-center gap-3 px-6 text-sm text-suave">
                <ImageOff size={34} aria-hidden />
                Não foi possível montar a imagem.
              </span>
            ) : (
              <span role="status" className="grid h-full place-content-center justify-items-center gap-3 text-sm text-suave">
                <Girando tamanho={30} />
                Gerando a imagem
              </span>
            )}
          </button>
          {erro ? (
            <Botao largo tom="contorno" className="mt-4" onClick={tentarDeNovo}>
              Tentar de novo
            </Botao>
          ) : (
            <div className="mt-4 grid gap-2.5">
              <BotaoMarca icone={Share2} disabled={!paginas} onClick={() => void compartilhar(false)}>
                COMPARTILHAR NO WHATSAPP
              </BotaoMarca>
              <div className="grid grid-cols-2 gap-2.5">
                <Botao tom="contorno" icone={Download} disabled={!paginas} className="px-2! text-sm!" onClick={() => void compartilhar(true)}>
                  SALVAR IMAGEM
                </Botao>
                <Botao tom="contorno" icone={ZoomIn} disabled={!paginas} className="px-2! text-sm!" onClick={() => setAmpliada(true)}>
                  VISUALIZAR
                </Botao>
              </div>
              <Botao tom="contorno" icone={SquarePen} className="text-sm!" onClick={() => void editar()}>
                EDITAR ORÇAMENTO
              </Botao>
              {ehIOS() && <p className="text-center text-xs text-fraca">Para guardar em Fotos, toque em SALVAR IMAGEM e escolha “Salvar Imagem” na folha do iPhone.</p>}
            </div>
          )}
        </>
      )}
      {!versao && (
        <Botao tom="contorno" largo icone={SquarePen} onClick={() => void editar()}>
          Continuar editando
        </Botao>
      )}

      {(o.status === 'enviado' || o.status === 'aguardando') && (
        <Secao titulo="Resposta do cliente">
          <div className="grid grid-cols-2 gap-2.5">
            <Botao tom="contorno" icone={ThumbsUp} className="text-ok!" onClick={() => void definirStatus('aprovado')}>
              Aprovou
            </Botao>
            <Botao tom="contorno" icone={ThumbsDown} className="text-erro!" onClick={() => void definirStatus('recusado')}>
              Recusou
            </Botao>
          </div>
        </Secao>
      )}

      <PainelInterno orcamento={o} />

      {o.versoes.length > 1 && (
        <Secao titulo="Versões">
          <Lista>
            {o.versoes.toReversed().map((v) => (
              <Linha
                key={v.versao}
                aoTocar={() => {
                  setEscolhida(v.versao)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                selecionada={v.versao === versao?.versao}
                titulo={`Versão ${v.versao}`}
                detalhe={`${formatarInstante(v.emitidaEm)} · ${v.exportadaEm ? 'saiu do aplicativo' : 'só neste aparelho'}`}
                fim={<span className="numeros font-semibold">{formatarMoeda(v.documento.totais.total)}</span>}
              />
            ))}
          </Lista>
        </Secao>
      )}

      <Secao titulo="Andamento">
        <ol className="chapa relative px-4 py-3.5">
          {o.historico.toReversed().map((h, i) => (
            <li key={`${h.em}${h.status}`} className="relative flex gap-3.5 pb-4 last:pb-0">
              <span className={cx('relative z-10 mt-1.5 size-3 shrink-0 rounded-full border-2', i ? 'border-linha2 bg-chapa' : 'border-destaque bg-destaque')} aria-hidden />
              {i < o.historico.length - 1 && <span className="absolute top-3 bottom-[-0.4rem] left-[5px] w-0.5 bg-linha" aria-hidden />}
              <span>
                <span className="block text-sm font-semibold">{STATUS[h.status].nome}</span>
                <span className="block text-xs text-fraca">{[formatarInstante(h.em), h.nota].filter(Boolean).join(' · ')}</span>
              </span>
            </li>
          ))}
        </ol>
      </Secao>

      <Secao titulo="Mais ações">
        <Lista>
          <Linha icone={<Copy size={22} className="text-destaque" aria-hidden />} titulo="Duplicar" detalhe="Aproveita itens e condições em um novo orçamento" aoTocar={() => void copiar()} />
          {zap && conversa && (
            <li>
              <a href={conversa} target="_blank" rel="noreferrer" className="flex min-h-16 items-center gap-3.5 px-4 py-3 active:bg-chapa3">
                <MessageCircle size={22} className="text-destaque" aria-hidden />
                <span>
                  <span className="block font-semibold">Abrir conversa com {o.cliente!.nome.split(' ')[0]}</span>
                  <span className="mt-0.5 block text-sm text-fraca">{formatarTelefone(zap)}, com um resumo já escrito</span>
                </span>
              </a>
            </li>
          )}
          <Linha icone={<PencilLine size={22} className="text-destaque" aria-hidden />} titulo="Mudar situação" detalhe={STATUS[o.status].nome} aoTocar={() => setMudandoStatus(true)} />
          <Linha icone={<Trash2 size={22} className="text-erro" aria-hidden />} titulo={<span className="text-erro">Excluir</span>} aoTocar={() => void excluir()} />
        </Lista>
      </Secao>

      {ampliada && paginas && <Visualizador imagens={paginas} titulo={titulo} aoFechar={() => setAmpliada(false)} />}
      {mudandoStatus && (
        <Folha titulo="Situação do orçamento" aoFechar={() => setMudandoStatus(false)}>
          {(fechar) => (
            <div role="radiogroup" aria-label="Situação" className="grid gap-2">
              {ORDEM_STATUS.map((s) => (
                <Opcao
                  key={s}
                  marcada={s === o.status}
                  titulo={STATUS[s].nome}
                  aoTocar={() => {
                    void definirStatus(s)
                    fechar()
                  }}
                />
              ))}
            </div>
          )}
        </Folha>
      )}
      {semCompartilhar && paginas && (
        <Folha titulo="Enviar pelo WhatsApp" aoFechar={() => setSemCompartilhar(false)}>
          <div className="grid gap-3">
            <p className="text-suave">{podeCompartilhar(paginas.map((p) => p.arquivo)) ? 'O compartilhamento não abriu desta vez.' : 'Este navegador não compartilha imagens direto com outros aplicativos.'} Salve a imagem, abra a conversa e anexe o arquivo.</p>
            <Botao
              largo
              icone={Download}
              onClick={() => {
                baixarArquivos(paginas.map((p) => p.arquivo))
                void registrarSaida()
              }}
            >
              Salvar imagem
            </Botao>
            {zap && (
              <BotaoExterno largo tamanho="m" icone={MessageCircle} href={conversa}>
                Abrir conversa
              </BotaoExterno>
            )}
            {o.status === 'elaboracao' && (
              <Botao
                largo
                tom="contorno"
                onClick={() => {
                  setSemCompartilhar(false)
                  void definirStatus('enviado')
                }}
              >
                Já enviei ao cliente
              </Botao>
            )}
          </div>
        </Folha>
      )}
    </Pagina>
  )
}
