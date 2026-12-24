/** Cadastro do serviço e da mão de obra. */
import { Sparkles, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useParams, useSearchParams } from 'react-router'
import { useDados } from '@/app/dados'
import { banco } from '@/data/banco'
import { excluirServico, salvarServico } from '@/data/repositorio'
import { maoDeObraSugerida } from '@/domain/calculo'
import { formatarMoeda } from '@/domain/dinheiro'
import { novoId } from '@/domain/orcamento'
import type { Servico } from '@/domain/tipos'
import { formatarDuracao, somenteDigitos } from '@/domain/validacao'
import { avisar, avisarErro, confirmar } from '@/ui/avisos'
import { Botao, BotaoLink, Vazio } from '@/ui/base'
import { AreaTexto, CampoDinheiro, CampoTexto, irParaErro, Selecao } from '@/ui/campos'
import { Pagina, useVoltar } from '@/ui/layout'
import { useProtegerSaida } from '@/ui/saida'

export function TelaServico() {
  const { id = 'novo' } = useParams()
  const [parametros] = useSearchParams()
  const { state } = useLocation() as { state: { nome?: string } | null }
  const { categorias } = useDados()
  const [inicial, setInicial] = useState<Servico | null | undefined>(undefined)

  useEffect(() => {
    if (id !== 'novo') return void banco.servicos.get(id).then((s) => setInicial(s ?? null))
    const categoria = categorias.find((c) => c.id === parametros.get('categoria')) ?? categorias.find((c) => c.tipo === 'servico')
    setInicial({ id: novoId(), nome: state?.nome ?? '', descricao: '', categoriaId: categoria?.id ?? '', tempoMinutos: null, preco: null, observacoes: '', sinonimos: '', base: false, usos: 0, criadoEm: '', atualizadoEm: '' })
  }, [id])

  if (inicial === undefined) return null
  if (!inicial)
    return (
      <Pagina titulo="Serviço" voltar="/catalogo?tipo=servico">
        <Vazio titulo="Serviço não encontrado" acao={<BotaoLink to="/catalogo?tipo=servico" tom="contorno">Ver catálogo</BotaoLink>} />
      </Pagina>
    )
  return <Formulario key={inicial.id} inicial={inicial} />
}

function Formulario({ inicial }: { inicial: Servico }) {
  const { config, categorias } = useDados()
  const novo = !inicial.criadoEm
  const [s, setS] = useState(inicial)
  const [tentou, setTentou] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const encerrado = useRef(false)
  const voltar = useVoltar('/catalogo?tipo=servico')
  const mudar = (parte: Partial<Servico>) => setS((x) => ({ ...x, ...parte }))
  useProtegerSaida(() => !encerrado.current && JSON.stringify(s) !== JSON.stringify(inicial))

  const horas = s.tempoMinutos === null ? '' : String(Math.floor(s.tempoMinutos / 60))
  const minutos = s.tempoMinutos === null ? '' : String(s.tempoMinutos % 60)
  const tempo = (h: string, m: string) => {
    const [hd, md] = [somenteDigitos(h).slice(0, 3), somenteDigitos(m).slice(0, 2)]
    mudar({ tempoMinutos: hd || md ? Number(hd) * 60 + Math.min(Number(md), 59) : null })
  }
  const { horaTecnica } = config.precos
  const sugestao = s.tempoMinutos && horaTecnica ? maoDeObraSugerida(s.tempoMinutos, horaTecnica) : null

  async function salvar() {
    setTentou(true)
    if (!s.nome.trim() || !s.categoriaId) {
      irParaErro()
      return avisar('Informe o nome e a categoria do serviço.', { tom: 'erro' })
    }
    setOcupado(true)
    try {
      await salvarServico({ ...s, nome: s.nome.trim().replace(/\s+/g, ' ') })
      encerrado.current = true
      avisar(novo ? 'Serviço cadastrado.' : 'Serviço atualizado.')
      voltar()
    } catch (erro) {
      setOcupado(false)
      avisarErro('Não foi possível salvar o serviço.', erro)
    }
  }

  async function excluir() {
    if (!(await confirmar({ titulo: `Excluir ${inicial.nome}?`, texto: 'Os orçamentos que já usaram este serviço não mudam.', confirmar: 'Excluir serviço', perigo: true }))) return
    try {
      const desfazer = await excluirServico(s.id)
      encerrado.current = true
      voltar()
      avisar('Serviço excluído.', { acao: { nome: 'Desfazer', executar: desfazer } })
    } catch (erro) {
      avisarErro('Não foi possível excluir.', erro)
    }
  }

  return (
    <Pagina
      titulo={novo ? 'Novo serviço' : 'Serviço'}
      voltar="/catalogo?tipo=servico"
      rodape={
        <Botao largo ocupado={ocupado} onClick={() => void salvar()}>
          Salvar serviço
        </Botao>
      }
    >
      <div className="grid gap-4">
        <AreaTexto rotulo="Nome do serviço" linhas={1} valor={s.nome} aoMudar={(nome) => mudar({ nome: nome.replace(/\n/g, ' ') })} erro={tentou && !s.nome.trim() && 'Informe o nome.'} autoCapitalize="sentences" />
        <Selecao rotulo="Categoria" valor={s.categoriaId} aoMudar={(categoriaId) => mudar({ categoriaId })} opcoes={categorias.filter((c) => c.tipo === 'servico').map((c) => ({ valor: c.id, nome: c.nome }))} />
        <AreaTexto rotulo="Descrição" valor={s.descricao} aoMudar={(descricao) => mudar({ descricao })} />
        <div className="chapa grid gap-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <CampoTexto rotulo="Tempo estimado" valor={horas} aoMudar={(h) => tempo(h, minutos)} inputMode="numeric" fim={<span className="text-sm text-fraca">h</span>} />
            <CampoTexto rotulo="Minutos" valor={minutos} aoMudar={(m) => tempo(horas, m)} inputMode="numeric" fim={<span className="text-sm text-fraca">min</span>} />
          </div>
          <CampoDinheiro destaque rotulo="Valor da mão de obra" valor={s.preco} aoMudar={(preco) => mudar({ preco })} />
          {sugestao !== null && sugestao !== s.preco && (
            <Botao tom="contorno" tamanho="p" icone={Sparkles} className="text-destaque!" onClick={() => mudar({ preco: sugestao })}>
              Usar {formatarMoeda(sugestao)} ({formatarDuracao(s.tempoMinutos!)} de hora técnica)
            </Botao>
          )}
          {!horaTecnica && <p className="text-xs text-fraca">Com a hora técnica definida em Configurações, o aplicativo sugere este valor pelo tempo.</p>}
        </div>
        <CampoTexto rotulo="Termos de busca" opcional valor={s.sinonimos} aoMudar={(sinonimos) => mudar({ sinonimos })} dica="Nomes populares e apelidos, separados por espaço." autoCapitalize="none" />
        <AreaTexto rotulo="Observações" opcional linhas={2} valor={s.observacoes} aoMudar={(observacoes) => mudar({ observacoes })} />
      </div>
      {!novo && (
        <Botao tom="perigo" largo icone={Trash2} className="mt-9" onClick={() => void excluir()}>
          Excluir serviço
        </Botao>
      )}
    </Pagina>
  )
}
