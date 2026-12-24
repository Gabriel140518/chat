/** Ajustes gravados na hora: orçamento, preços, aparência, categorias e fornecedores. */
import { Building2, Check, CirclePlus, ImageUp, Truck } from 'lucide-react'
import { useRef, useState } from 'react'
import { CORES_SUGERIDAS } from '@/app/aparencia'
import { useCatalogo } from '@/app/catalogo'
import { useDados } from '@/app/dados'
import emblema from '@/assets/brand/emblema-anterior.webp'
import assinatura from '@/assets/brand/horizontal-assinatura-prata.svg'
import horizontal from '@/assets/brand/horizontal-institucional-prata.svg'
import { orcamentoDeDemonstracao } from '@/data/demonstracao'
import { atualizarConfiguracoes, excluirCategoria, excluirFornecedor, salvarCategoria, salvarFornecedor } from '@/data/repositorio'
import { precoSugerido } from '@/domain/calculo'
import { formatarMoeda } from '@/domain/dinheiro'
import { montarDocumento, novoId } from '@/domain/orcamento'
import type { Categoria, Configuracoes, Fornecedor, TipoCatalogo } from '@/domain/tipos'
import { formatarItens, formatarTelefone, normalizarTelefone, somenteDigitos, telefoneValido } from '@/domain/validacao'
import { avisar, avisarErro, confirmar } from '@/ui/avisos'
import { Botao, BotaoIcone, cx, Girando, Linha, Lista, Secao, Selo, Vazio } from '@/ui/base'
import { AreaTexto, CampoDecimal, CampoDinheiro, CampoTexto, Chave, irParaErro, Segmentos } from '@/ui/campos'
import { Folha } from '@/ui/folha'
import { IconeCategoria, NOMES_DE_ICONE } from '@/ui/icones'
import { reduzirImagem } from '@/ui/imagem'
import { Pagina } from '@/ui/layout'
import { Atalhos } from '../clientes/formularioVeiculo'
import { useImagens } from '../orcamentos/useImagens'

type Parte = 'orcamento' | 'precos' | 'cores' | 'logotipo'

/** Estado local para digitar sem atraso; cada mudança já vai para o banco. */
function useAjuste<K extends Parte>(parte: K) {
  const { config } = useDados()
  const [valor, setValor] = useState<Configuracoes[K]>(config[parte])
  const mudar = (novo: Partial<Configuracoes[K]>) => {
    setValor((v) => ({ ...v, ...novo }))
    atualizarConfiguracoes((c) => ({ ...c, [parte]: { ...c[parte], ...novo } })).catch((e) => avisarErro('Não foi possível gravar o ajuste.', e))
  }
  return [valor, mudar] as const
}

const SalvoNaHora = () => <p className="mt-6 text-center text-xs text-fraca">Os ajustes são gravados na hora.</p>

export function TelaAjusteOrcamento() {
  const [o, mudar] = useAjuste('orcamento')
  return (
    <Pagina titulo="Padrões do orçamento" voltar="/configuracoes">
      <div className="grid gap-5">
        <div>
          <CampoTexto rotulo="Validade padrão" valor={o.validadeDias ? String(o.validadeDias) : ''} aoMudar={(t) => mudar({ validadeDias: Math.min(Number(somenteDigitos(t).slice(0, 3)), 365) })} inputMode="numeric" fim={<span className="pr-1 text-sm text-fraca">dias</span>} />
          <Atalhos rotulo="Validades" opcoes={['5 dias', '7 dias', '10 dias', '15 dias', '30 dias']} valor={`${o.validadeDias} dias`} aoEscolher={(v) => v && mudar({ validadeDias: Number.parseInt(v) })} />
        </div>
        <AreaTexto rotulo="Condições de pagamento" linhas={2} valor={o.pagamento} aoMudar={(pagamento) => mudar({ pagamento })} placeholder="Escreva aqui as formas de pagamento que a oficina aceita" />
        <AreaTexto rotulo="Política de garantia" linhas={2} valor={o.garantia} aoMudar={(garantia) => mudar({ garantia })} placeholder="Escreva aqui a garantia da oficina" dica="Confira o prazo legal com seu contador ou advogado antes de definir." />
        <AreaTexto rotulo="Mensagem de rodapé" linhas={2} valor={o.mensagem} aoMudar={(mensagem) => mudar({ mensagem })} />
        <AreaTexto rotulo="Frase institucional" linhas={2} valor={o.frase} aoMudar={(frase) => mudar({ frase })} />
        <Chave titulo="Mostrar código das peças ao cliente" detalhe="Desligado, o código aparece só no aplicativo." ligada={o.mostrarCodigo} aoMudar={(mostrarCodigo) => mudar({ mostrarCodigo })} />
        <CampoTexto rotulo="Próximo número" valor={String(o.proximoNumero)} aoMudar={(t) => mudar({ proximoNumero: Math.max(1, Number(somenteDigitos(t).slice(0, 6))) })} inputMode="numeric" dica="Útil para continuar uma numeração que já existe. Números já usados são pulados." />
      </div>
      <SalvoNaHora />
    </Pagina>
  )
}

export function TelaPrecos() {
  const [p, mudar] = useAjuste('precos')
  const exemplo = p.margem === null ? null : precoSugerido(10_000, p.margem, p.modo)
  return (
    <Pagina titulo="Preços e margem" voltar="/configuracoes">
      <div className="grid gap-5">
        <div>
          <p className="mb-1.5 text-sm font-medium text-suave">Como calcular</p>
          <Segmentos rotulo="Como calcular" valor={p.modo} aoMudar={(modo) => mudar({ modo })} opcoes={[{ valor: 'markup', nome: 'Acréscimo no custo' }, { valor: 'margem', nome: 'Margem na venda' }]} />
        </div>
        <CampoDecimal rotulo="Percentual sugerido" casas={2} sufixo="%" maximo={p.modo === 'margem' ? 9_900 : 100_000} valor={p.margem} aoMudar={(margem) => mudar({ margem })} />
        <p className="chapa p-4 text-sm text-suave tabular-nums">
          {exemplo === null ? 'Defina o percentual para ver o exemplo. Sem ele, o aplicativo não sugere preço de peça.' : <>Peça com custo de {formatarMoeda(10_000)}: preço sugerido de <strong className="text-tinta">{formatarMoeda(exemplo)}</strong>, com {formatarMoeda(exemplo - 10_000)} de margem bruta.</>}
        </p>
        <CampoDinheiro rotulo="Hora técnica" valor={p.horaTecnica} aoMudar={(horaTecnica) => mudar({ horaTecnica })} dica="Usada para sugerir a mão de obra pelo tempo estimado do serviço." />
      </div>
      <SalvoNaHora />
    </Pagina>
  )
}

const LOGOS = [
  { modo: 'horizontal', nome: 'Marca oficial', imagem: horizontal },
  { modo: 'assinatura', nome: 'Marca com assinatura', imagem: assinatura },
  { modo: 'emblema', nome: 'Emblema anterior', imagem: emblema },
] as const

export function TelaAparencia() {
  const { config } = useDados()
  const [cores, mudarCores] = useAjuste('cores')
  const [logo, mudarLogo] = useAjuste('logotipo')
  const entrada = useRef<HTMLInputElement>(null)
  const [documento] = useState(() => montarDocumento(orcamentoDeDemonstracao(config), config, 1))
  const { paginas } = useImagens(documento, 'previa')
  const cartao = (ativo: boolean) => cx('relative grid h-26 place-items-center overflow-hidden rounded-md border bg-fundo p-3', ativo ? 'border-destaque ring-1 ring-destaque' : 'border-linha2')
  // Medida pelo cartão: com altura em percentual dentro da grade, o Safari corta a imagem.
  const miniatura = 'absolute inset-0 size-full object-contain p-3'
  return (
    <Pagina titulo="Aparência" voltar="/configuracoes">
      <Secao className="mt-0!" titulo="Logotipo do orçamento">
        <div role="radiogroup" aria-label="Logotipo" className="grid grid-cols-2 gap-2.5">
          {LOGOS.map((l) => (
            <button key={l.modo} type="button" role="radio" aria-checked={logo.modo === l.modo} aria-label={l.nome} className={cartao(logo.modo === l.modo)} onClick={() => mudarLogo({ modo: l.modo })}>
              <img src={l.imagem} alt="" className={miniatura} />
            </button>
          ))}
          {logo.imagem && (
            <button type="button" role="radio" aria-checked={logo.modo === 'proprio'} aria-label="Logotipo enviado" className={cartao(logo.modo === 'proprio')} onClick={() => mudarLogo({ modo: 'proprio' })}>
              <img src={logo.imagem} alt="" className={miniatura} />
            </button>
          )}
          <button type="button" className={cx(cartao(false), 'content-center gap-1.5 border-dashed text-sm text-suave')} onClick={() => entrada.current?.click()}>
            <ImageUp size={24} aria-hidden />
            {logo.imagem ? 'Trocar imagem' : 'Enviar outro logotipo'}
          </button>
        </div>
        <p className="mt-2 text-xs text-fraca">O cabeçalho do orçamento é escuro: prefira imagem com fundo transparente.</p>
        <input
          ref={entrada}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label="Arquivo do logotipo"
          onChange={(e) => {
            const arquivo = e.target.files?.[0]
            e.target.value = ''
            if (arquivo) reduzirImagem(arquivo, 1200, 'image/png').then((imagem) => mudarLogo({ modo: 'proprio', imagem }), (erro) => avisarErro('Não foi possível abrir esta imagem.', erro))
          }}
        />
      </Secao>
      <Secao titulo="Cor de destaque">
        <div role="radiogroup" aria-label="Cor de destaque" className="grid grid-cols-3 gap-2.5">
          {CORES_SUGERIDAS.map(({ nome, cor }) => {
            const ativa = cores.destaque.toUpperCase() === cor
            return (
              <button key={cor} type="button" role="radio" aria-checked={ativa} onClick={() => mudarCores({ destaque: cor })} className={cx('chapa grid justify-items-center gap-1.5 px-1 py-3 text-xs', ativa && 'border-destaque!')}>
                <span className="faceta grid size-10 place-items-center text-fundo [--alto:2.5rem]" style={{ background: cor }}>
                  {ativa && <Check size={22} strokeWidth={3} aria-hidden />}
                </span>
                {nome}
              </button>
            )
          })}
        </div>
        <label className="chapa mt-2.5 flex min-h-14 items-center gap-3 px-4 text-sm font-medium">
          <span className="flex-1">Outra cor</span>
          <span className="numeros text-fraca">{cores.destaque.toUpperCase()}</span>
          <input type="color" value={cores.destaque} onChange={(e) => mudarCores({ destaque: e.target.value })} className="h-9 w-12 rounded-sm border border-linha2 bg-transparent" />
        </label>
        <p className="mt-2 text-xs text-fraca">Entra nos detalhes: ícones ativos, links e marcas do orçamento. O tom é ajustado para continuar legível.</p>
      </Secao>
      <Secao titulo="Fundo do orçamento">
        <Segmentos rotulo="Fundo do orçamento" valor={cores.documento} aoMudar={(d) => mudarCores({ documento: d })} opcoes={[{ valor: 'claro', nome: 'Claro' }, { valor: 'grafite', nome: 'Grafite' }]} />
        <div className="mt-3 overflow-hidden rounded-lg border border-linha2 bg-chapa2">
          {paginas ? (
            <img src={paginas[0]!.url} alt="Prévia do orçamento com valores fictícios" className="w-full" />
          ) : (
            <span className="grid h-60 place-items-center text-fraca">
              <Girando tamanho={28} />
            </span>
          )}
        </div>
        <p className="mt-2 text-xs text-fraca">Prévia com valores fictícios.</p>
      </Secao>
    </Pagina>
  )
}

export function TelaCategorias() {
  const { categorias } = useDados()
  const catalogo = useCatalogo()
  const [tipo, setTipo] = useState<TipoCatalogo>('peca')
  const [editando, setEditando] = useState<Categoria | null>(null)
  const doTipo = categorias.filter((c) => c.tipo === tipo)
  const quantos = (id: string) => (catalogo?.[tipo] ?? []).filter((d) => d.item.categoriaId === id).length
  return (
    <Pagina
      titulo="Categorias"
      voltar="/configuracoes"
      acao={<BotaoIcone icone={CirclePlus} rotulo="Nova categoria" className="text-destaque" onClick={() => setEditando({ id: novoId(), tipo, nome: '', prefixo: '', icone: tipo === 'peca' ? 'peca' : 'servico', subcategorias: [], ordem: (doTipo.at(-1)?.ordem ?? 0) + 1, base: false })} />}
      fixo={<Segmentos rotulo="Tipo" valor={tipo} aoMudar={setTipo} opcoes={[{ valor: 'peca', nome: 'Peças' }, { valor: 'servico', nome: 'Serviços' }]} />}
    >
      <Lista>
        {doTipo.map((c) => (
          <Linha key={c.id} aoTocar={() => setEditando(c)} seta icone={<Selo><IconeCategoria nome={c.icone} /></Selo>} titulo={c.nome} detalhe={[formatarItens(quantos(c.id)), c.prefixo && `código ${c.prefixo}`].filter(Boolean).join(' · ')} />
        ))}
      </Lista>
      {editando && <FolhaCategoria key={editando.id} inicial={editando} existente={categorias.some((c) => c.id === editando.id)} aoFechar={() => setEditando(null)} />}
    </Pagina>
  )
}

function FolhaCategoria({ inicial, existente, aoFechar }: { inicial: Categoria; existente: boolean; aoFechar: () => void }) {
  const { categorias } = useDados()
  const [c, setC] = useState(inicial)
  const [subs, setSubs] = useState(inicial.subcategorias.join('\n'))
  const [tentou, setTentou] = useState(false)
  const peca = c.tipo === 'peca'
  const erros = {
    nome: !c.nome.trim() && 'Informe o nome.',
    prefixo: peca && (c.prefixo.length < 2 ? 'Use de 2 a 4 letras.' : categorias.some((x) => x.id !== c.id && x.prefixo === c.prefixo) && 'Outra categoria já usa este prefixo.'),
  }
  return (
    <Folha
      titulo={existente ? 'Editar categoria' : 'Nova categoria'}
      mudou={subs !== inicial.subcategorias.join('\n') || JSON.stringify(c) !== JSON.stringify(inicial)}
      aoFechar={aoFechar}
      rodape={(fechar) => (
        <div className="flex gap-2.5">
          {existente && (
            <Botao
              tom="perigo"
              onClick={async () => {
                const itens = await excluirCategoria(c.id)
                if (itens) return avisar(`A categoria tem ${formatarItens(itens)}. Mova ou exclua antes.`, { tom: 'erro' })
                avisar('Categoria excluída.', { acao: { nome: 'Desfazer', executar: () => salvarCategoria(inicial) } })
                fechar()
              }}
            >
              Excluir
            </Botao>
          )}
          <Botao
            largo
            onClick={() => {
              setTentou(true)
              if (Object.values(erros).some(Boolean)) return irParaErro()
              salvarCategoria({ ...c, nome: c.nome.trim(), subcategorias: [...new Set(subs.split('\n').map((s) => s.trim()).filter(Boolean))] }).then(() => {
                avisar('Categoria salva.')
                fechar()
              }, (e) => avisarErro('Não foi possível salvar.', e))
            }}
          >
            Salvar
          </Botao>
        </div>
      )}
    >
      <div className="grid gap-4">
        <CampoTexto rotulo="Nome" valor={c.nome} aoMudar={(nome) => setC({ ...c, nome })} erro={tentou && erros.nome} autoCapitalize="sentences" />
        {peca && <CampoTexto rotulo="Prefixo do código" valor={c.prefixo} aoMudar={(t) => setC({ ...c, prefixo: t.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) })} erro={tentou && erros.prefixo} dica="Vira o início do código interno das próximas peças, como MOT-001." autoCapitalize="characters" autoCorrect="off" />}
        {peca && <AreaTexto rotulo="Subcategorias" linhas={5} valor={subs} aoMudar={setSubs} dica="Uma por linha." />}
        <div>
          <p className="mb-1.5 text-sm font-medium text-suave">Ícone</p>
          <div role="radiogroup" aria-label="Ícone" className="grid grid-cols-6 gap-2">
            {NOMES_DE_ICONE.map((n) => (
              <button key={n} type="button" role="radio" aria-checked={c.icone === n} aria-label={n} onClick={() => setC({ ...c, icone: n })} className={cx('grid aspect-square place-items-center rounded-md border', c.icone === n ? 'border-destaque bg-destaque/15 text-destaque' : 'border-linha text-suave')}>
                <IconeCategoria nome={n} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </Folha>
  )
}

export function TelaFornecedores() {
  const { fornecedores } = useDados()
  const catalogo = useCatalogo()
  const [editando, setEditando] = useState<Fornecedor | null>(null)
  const novo = () => setEditando({ id: novoId(), nome: '', telefone: '', whatsapp: '', email: '', observacoes: '', criadoEm: '', atualizadoEm: '' })
  const pecas = (id: string) => (catalogo?.peca ?? []).filter((d) => d.item.fornecedorId === id).length
  return (
    <Pagina titulo="Fornecedores" voltar="/configuracoes" acao={<BotaoIcone icone={CirclePlus} rotulo="Novo fornecedor" className="text-destaque" onClick={novo} />}>
      {fornecedores.length ? (
        <Lista>
          {fornecedores.map((f) => (
            <Linha key={f.id} aoTocar={() => setEditando(f)} seta icone={<Selo><Truck size={22} aria-hidden /></Selo>} titulo={f.nome} detalhe={[formatarTelefone(f.telefone), `${pecas(f.id)} ${pecas(f.id) === 1 ? 'peça' : 'peças'}`].filter(Boolean).join(' · ')} />
          ))}
        </Lista>
      ) : (
        <Vazio icone={<Building2 size={38} aria-hidden />} titulo="Nenhum fornecedor cadastrado" acao={<Botao onClick={novo}>Cadastrar fornecedor</Botao>}>
          Depois de cadastrar, escolha o fornecedor na ficha de cada peça.
        </Vazio>
      )}
      {editando && <FolhaFornecedor key={editando.id} inicial={editando} aoFechar={() => setEditando(null)} />}
    </Pagina>
  )
}

function FolhaFornecedor({ inicial, aoFechar }: { inicial: Fornecedor; aoFechar: () => void }) {
  const [f, setF] = useState(inicial)
  const [tentou, setTentou] = useState(false)
  const mudar = (parte: Partial<Fornecedor>) => setF((x) => ({ ...x, ...parte }))
  const erros = { nome: !f.nome.trim() && 'Informe o nome.', telefone: Boolean(f.telefone) && !telefoneValido(f.telefone) && 'Confira o número com DDD.' }
  const existente = Boolean(inicial.criadoEm)
  return (
    <Folha
      titulo={existente ? 'Editar fornecedor' : 'Novo fornecedor'}
      mudou={JSON.stringify(f) !== JSON.stringify(inicial)}
      aoFechar={aoFechar}
      rodape={(fechar) => (
        <div className="flex gap-2.5">
          {existente && (
            <Botao
              tom="perigo"
              onClick={async () => {
                if (!(await confirmar({ titulo: `Excluir ${inicial.nome}?`, texto: 'As peças ligadas a ele ficam sem fornecedor.', confirmar: 'Excluir fornecedor', perigo: true }))) return
                const desfazer = await excluirFornecedor(f.id)
                avisar('Fornecedor excluído.', { acao: { nome: 'Desfazer', executar: desfazer } })
                fechar()
              }}
            >
              Excluir
            </Botao>
          )}
          <Botao
            largo
            onClick={() => {
              setTentou(true)
              if (Object.values(erros).some(Boolean)) return irParaErro()
              salvarFornecedor({ ...f, nome: f.nome.trim() }).then(() => {
                avisar('Fornecedor salvo.')
                fechar()
              }, (e) => avisarErro('Não foi possível salvar.', e))
            }}
          >
            Salvar
          </Botao>
        </div>
      )}
    >
      <div className="grid gap-4">
        <CampoTexto rotulo="Nome" valor={f.nome} aoMudar={(nome) => mudar({ nome })} erro={tentou && erros.nome} autoCapitalize="words" />
        <CampoTexto rotulo="Telefone ou WhatsApp" valor={formatarTelefone(f.telefone)} aoMudar={(t) => mudar({ telefone: normalizarTelefone(t).slice(0, 11), whatsapp: normalizarTelefone(t).slice(0, 11) })} erro={tentou && erros.telefone} type="tel" inputMode="tel" />
        <CampoTexto rotulo="E-mail" opcional valor={f.email} aoMudar={(email) => mudar({ email })} type="email" inputMode="email" autoCapitalize="none" />
        <AreaTexto rotulo="Observações" opcional linhas={2} valor={f.observacoes} aoMudar={(observacoes) => mudar({ observacoes })} />
      </div>
    </Folha>
  )
}
