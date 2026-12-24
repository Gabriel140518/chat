/** Cadastro completo da peça. */
import { Camera, CirclePlus, ShieldCheck, ShieldQuestion, Sparkles, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useParams, useSearchParams } from 'react-router'
import { useDados } from '@/app/dados'
import { UNIDADES } from '@/catalogo/modelo'
import { MARCAS } from '@/catalogo/veiculos'
import { banco } from '@/data/banco'
import { codigoEmUso, excluirPeca, proximoCodigo, salvarPeca } from '@/data/repositorio'
import { margemPraticada, precoSugerido } from '@/domain/calculo'
import { formatarMoeda, formatarPercentual } from '@/domain/dinheiro'
import { novoId } from '@/domain/orcamento'
import type { Aplicacao, ID, Peca } from '@/domain/tipos'
import { somenteDigitos } from '@/domain/validacao'
import { avisar, avisarErro, confirmar } from '@/ui/avisos'
import { Botao, BotaoLink, Linha, Lista, Secao, Vazio } from '@/ui/base'
import { AreaTexto, CampoDinheiro, CampoTexto, Chave, irParaErro, Selecao } from '@/ui/campos'
import { Folha } from '@/ui/folha'
import { reduzirImagem } from '@/ui/imagem'
import { Pagina, useVoltar } from '@/ui/layout'
import { useProtegerSaida } from '@/ui/saida'

const pecaVazia = (categoriaId: ID, nome: string): Peca => ({
  id: novoId(), nome, categoriaId, subcategoria: '', codigoInterno: '', codigoOEM: '', codigoFabricante: '', marca: '', descricao: '', aplicacao: '',
  aplicacoes: [], unidade: 'un', medida: '', rosca: '', diametro: '', custo: null, preco: null, fornecedorId: '', observacoes: '', sinonimos: '',
  temFoto: false, base: false, usos: 0, criadoEm: '', atualizadoEm: '',
})

export function TelaPeca() {
  const { id = 'novo' } = useParams()
  const [parametros] = useSearchParams()
  const { state } = useLocation() as { state: { nome?: string } | null }
  const { categorias } = useDados()
  const [inicial, setInicial] = useState<{ peca: Peca; foto: string | null } | null | undefined>(undefined)

  useEffect(() => {
    if (id === 'novo') {
      const categoria = categorias.find((c) => c.id === parametros.get('categoria')) ?? categorias.find((c) => c.tipo === 'peca')
      setInicial({ peca: pecaVazia(categoria?.id ?? '', state?.nome ?? ''), foto: null })
      return
    }
    void Promise.all([banco.pecas.get(id), banco.fotos.get(id)]).then(([peca, foto]) => setInicial(peca ? { peca, foto: foto?.imagem ?? null } : null))
  }, [id])

  if (inicial === undefined) return null
  if (!inicial)
    return (
      <Pagina titulo="Peça" voltar="/catalogo">
        <Vazio titulo="Peça não encontrada" acao={<BotaoLink to="/catalogo" tom="contorno">Ver catálogo</BotaoLink>} />
      </Pagina>
    )
  return <Formulario key={inicial.peca.id} {...inicial} />
}

function Formulario({ peca: inicial, foto: fotoInicial }: { peca: Peca; foto: string | null }) {
  const { config, categorias, fornecedores } = useDados()
  const nova = !inicial.criadoEm
  const [p, setP] = useState(inicial)
  const [foto, setFoto] = useState(fotoInicial)
  const [aplicacao, setAplicacao] = useState<Aplicacao | null>(null)
  const [tentou, setTentou] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [sugerido, setSugerido] = useState('')
  const [codigoRepetido, setCodigoRepetido] = useState('')
  const encerrado = useRef(false)
  const voltar = useVoltar('/catalogo')
  const mudar = (parte: Partial<Peca>) => setP((x) => ({ ...x, ...parte }))
  useProtegerSaida(() => !encerrado.current && (JSON.stringify(p) !== JSON.stringify(inicial) || foto !== fotoInicial))

  const categoria = categorias.find((c) => c.id === p.categoriaId)
  useEffect(() => {
    if (categoria && !p.codigoInterno) void proximoCodigo(categoria).then(setSugerido)
  }, [categoria, p.codigoInterno])

  const { precos } = config
  const sugestao = p.custo && precos.margem !== null ? precoSugerido(p.custo, precos.margem, precos.modo) : null
  const margem = p.custo && p.preco ? margemPraticada(p.custo, p.preco, precos.modo) : null
  const semNome = !p.nome.trim()

  async function salvar() {
    setTentou(true)
    if (semNome || !p.categoriaId) {
      irParaErro()
      return avisar('Informe o nome e a categoria da peça.', { tom: 'erro' })
    }
    setOcupado(true)
    try {
      const igual = await codigoEmUso(p.codigoInterno, p.id)
      if (igual) {
        setCodigoRepetido(`Este código já é de “${igual.nome}”.`)
        avisar('O código interno já está em uso.', { tom: 'erro' })
        return setOcupado(false)
      }
      await salvarPeca({ ...p, nome: p.nome.trim().replace(/\s+/g, ' ') }, foto === fotoInicial ? undefined : foto)
      encerrado.current = true
      avisar(nova ? 'Peça cadastrada.' : 'Peça atualizada.')
      voltar()
    } catch (erro) {
      setOcupado(false)
      avisarErro('Não foi possível salvar a peça.', erro)
    }
  }

  async function excluir() {
    if (!(await confirmar({ titulo: `Excluir ${inicial.nome}?`, texto: 'Os orçamentos que já usaram esta peça não mudam.', confirmar: 'Excluir peça', perigo: true }))) return
    try {
      const desfazer = await excluirPeca(p.id)
      encerrado.current = true
      voltar()
      avisar('Peça excluída.', { acao: { nome: 'Desfazer', executar: desfazer } })
    } catch (erro) {
      avisarErro('Não foi possível excluir.', erro)
    }
  }

  return (
    <Pagina
      titulo={nova ? 'Nova peça' : 'Peça'}
      voltar="/catalogo"
      rodape={
        <Botao largo ocupado={ocupado} onClick={() => void salvar()}>
          Salvar peça
        </Botao>
      }
    >
      <div className="grid gap-4">
        <div className="flex items-start gap-3.5">
          <CampoFoto foto={foto} aoMudar={setFoto} />
          <div className="min-w-0 flex-1">
            <AreaTexto rotulo="Nome comercial" linhas={2} valor={p.nome} aoMudar={(nome) => mudar({ nome: nome.replace(/\n/g, ' ') })} erro={tentou && semNome && 'Informe o nome.'} autoCapitalize="sentences" />
          </div>
        </div>
        <Selecao rotulo="Categoria" valor={p.categoriaId} aoMudar={(categoriaId) => mudar({ categoriaId, subcategoria: '' })} opcoes={categorias.filter((c) => c.tipo === 'peca').map((c) => ({ valor: c.id, nome: c.nome }))} />
        <CampoTexto rotulo="Subcategoria" valor={p.subcategoria} aoMudar={(subcategoria) => mudar({ subcategoria })} sugestoes={categoria?.subcategorias} autoCapitalize="sentences" />
        <CampoTexto rotulo="Marca" valor={p.marca} aoMudar={(marca) => mudar({ marca })} autoCapitalize="words" autoCorrect="off" />
      </div>

      <Secao titulo="Custo e preço de venda">
        <div className="chapa grid gap-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <CampoDinheiro rotulo="Custo" valor={p.custo} aoMudar={(custo) => mudar({ custo })} />
            <CampoDinheiro rotulo="Preço de venda" valor={p.preco} aoMudar={(preco) => mudar({ preco })} />
          </div>
          {sugestao !== null && sugestao !== p.preco && (
            <Botao tom="contorno" tamanho="p" icone={Sparkles} className="text-destaque!" onClick={() => mudar({ preco: sugestao })}>
              Usar {formatarMoeda(sugestao)} ({precos.modo === 'markup' ? 'custo +' : 'margem de'} {formatarPercentual(precos.margem!)})
            </Botao>
          )}
          <p className="text-sm text-fraca">
            {margem !== null ? (
              <>
                {precos.modo === 'markup' ? 'Acréscimo sobre o custo' : 'Margem sobre a venda'}: <strong className={margem < 0 ? 'text-erro' : 'text-tinta'}>{formatarPercentual(margem, 1)}</strong>. Lucro por unidade: <strong className="numeros text-tinta">{formatarMoeda(p.preco! - p.custo!)}</strong>.
              </>
            ) : (
              'Informe custo e preço para ver a margem. O custo nunca aparece para o cliente.'
            )}
          </p>
          <Selecao rotulo="Fornecedor" valor={p.fornecedorId} aoMudar={(fornecedorId) => mudar({ fornecedorId })} vazio={fornecedores.length ? 'Sem fornecedor' : 'Nenhum fornecedor cadastrado'} opcoes={fornecedores.map((f) => ({ valor: f.id, nome: f.nome }))} />
        </div>
      </Secao>

      <Secao titulo="Códigos">
        <div className="grid gap-4">
          <CampoTexto rotulo="Código interno" valor={p.codigoInterno} aoMudar={(v) => { mudar({ codigoInterno: v.toUpperCase() }); setCodigoRepetido('') }} erro={codigoRepetido} placeholder={sugerido} dica={p.codigoInterno ? undefined : 'Em branco, o aplicativo usa o próximo da sequência.'} autoCapitalize="characters" autoCorrect="off" spellCheck={false} />
          <CampoTexto rotulo="Código original (OEM)" opcional valor={p.codigoOEM} aoMudar={(v) => mudar({ codigoOEM: v.toUpperCase() })} autoCapitalize="characters" autoCorrect="off" spellCheck={false} />
          <CampoTexto rotulo="Código do fabricante" opcional valor={p.codigoFabricante} aoMudar={(v) => mudar({ codigoFabricante: v.toUpperCase() })} autoCapitalize="characters" autoCorrect="off" spellCheck={false} />
        </div>
      </Secao>

      <Secao titulo="Dados técnicos">
        <div className="grid gap-4">
          <AreaTexto rotulo="Descrição técnica" valor={p.descricao} aoMudar={(descricao) => mudar({ descricao })} />
          <div className="grid grid-cols-2 gap-3">
            <Selecao rotulo="Unidade" valor={p.unidade} aoMudar={(unidade) => mudar({ unidade })} opcoes={Object.entries(UNIDADES).filter(([u]) => u !== 'sv' && u !== 'h').map(([valor, nome]) => ({ valor, nome }))} />
            <CampoTexto rotulo="Medida" valor={p.medida} aoMudar={(medida) => mudar({ medida })} autoCorrect="off" />
            <CampoTexto rotulo="Rosca" valor={p.rosca} aoMudar={(rosca) => mudar({ rosca })} autoCorrect="off" placeholder="M12x1,5" />
            <CampoTexto rotulo="Diâmetro" valor={p.diametro} aoMudar={(diametro) => mudar({ diametro })} autoCorrect="off" placeholder="10 mm" />
          </div>
          <CampoTexto rotulo="Aplicação" valor={p.aplicacao} aoMudar={(v) => mudar({ aplicacao: v })} dica="Onde a peça trabalha, por exemplo: freio dianteiro." />
        </div>
      </Secao>

      <Secao titulo="Veículos compatíveis" acao={<Botao tom="texto" tamanho="p" icone={CirclePlus} onClick={() => setAplicacao({ id: novoId(), marca: '', modelo: '', motor: '', anoInicial: '', anoFinal: '', fonte: '', verificada: false })}>Adicionar</Botao>}>
        {p.aplicacoes.length ? (
          <Lista>
            {p.aplicacoes.map((a) => (
              <Linha
                key={a.id}
                aoTocar={() => setAplicacao(a)}
                icone={a.verificada ? <ShieldCheck size={24} className="shrink-0 text-ok" aria-label="Verificada" /> : <ShieldQuestion size={24} className="shrink-0 text-alerta" aria-label="A conferir" />}
                titulo={[a.marca, a.modelo].filter(Boolean).join(' ')}
                detalhe={[a.motor, a.anoInicial && `${a.anoInicial} a ${a.anoFinal || 'atual'}`, a.verificada ? `Fonte: ${a.fonte}` : 'A conferir'].filter(Boolean).join(' · ')}
              />
            ))}
          </Lista>
        ) : (
          <p className="text-sm text-fraca">Nenhuma aplicação cadastrada. O aplicativo não presume compatibilidade: cadastre só o que foi conferido em catálogo do fabricante, código OEM ou na própria peça.</p>
        )}
      </Secao>

      <Secao titulo="Outros">
        <div className="grid gap-4">
          <CampoTexto rotulo="Termos de busca" opcional valor={p.sinonimos} aoMudar={(sinonimos) => mudar({ sinonimos })} dica="Nomes populares e apelidos, separados por espaço." autoCapitalize="none" />
          <AreaTexto rotulo="Observações" opcional linhas={2} valor={p.observacoes} aoMudar={(observacoes) => mudar({ observacoes })} />
        </div>
      </Secao>

      {!nova && (
        <Botao tom="perigo" largo icone={Trash2} className="mt-9" onClick={() => void excluir()}>
          Excluir peça
        </Botao>
      )}
      {aplicacao && (
        <FolhaAplicacao
          inicial={aplicacao}
          existente={p.aplicacoes.some((a) => a.id === aplicacao.id)}
          aoFechar={() => setAplicacao(null)}
          aoRemover={() => mudar({ aplicacoes: p.aplicacoes.filter((a) => a.id !== aplicacao.id) })}
          aoSalvar={(a) => mudar({ aplicacoes: p.aplicacoes.some((x) => x.id === a.id) ? p.aplicacoes.map((x) => (x.id === a.id ? a : x)) : [...p.aplicacoes, a] })}
        />
      )}
    </Pagina>
  )
}

function CampoFoto({ foto, aoMudar }: { foto: string | null; aoMudar: (f: string | null) => void }) {
  const entrada = useRef<HTMLInputElement>(null)
  return (
    <div className="w-25 shrink-0">
      <p className="mb-1.5 text-sm font-medium text-suave">Foto</p>
      <button type="button" onClick={() => entrada.current?.click()} aria-label={foto ? 'Trocar foto' : 'Adicionar foto'} className="grid size-25 place-items-center overflow-hidden rounded-md border border-dashed border-linha2 bg-chapa text-fraca active:bg-chapa3">
        {foto ? <img src={foto} alt="Foto da peça" className="size-full object-cover" /> : <Camera size={28} aria-hidden />}
      </button>
      {foto && (
        <button type="button" onClick={() => aoMudar(null)} className="min-h-11 w-full text-sm text-erro">
          Remover
        </button>
      )}
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Arquivo da foto"
        onChange={(e) => {
          const arquivo = e.target.files?.[0]
          e.target.value = ''
          if (arquivo) reduzirImagem(arquivo, 1000, 'image/jpeg').then(aoMudar, (erro) => avisarErro('Não foi possível abrir esta foto.', erro))
        }}
      />
    </div>
  )
}

function FolhaAplicacao({ inicial, existente, aoSalvar, aoRemover, aoFechar }: { inicial: Aplicacao; existente: boolean; aoSalvar: (a: Aplicacao) => void; aoRemover: () => void; aoFechar: () => void }) {
  const [a, setA] = useState(inicial)
  const [tentou, setTentou] = useState(false)
  const mudar = (parte: Partial<Aplicacao>) => setA((x) => ({ ...x, ...parte }))
  const erros = {
    modelo: !a.modelo.trim() && 'Informe o modelo.',
    anos: Boolean(a.anoInicial && a.anoFinal && Number(a.anoFinal) < Number(a.anoInicial)) && 'O ano final é anterior ao inicial.',
    fonte: a.verificada && !a.fonte.trim() && 'Diga onde a aplicação foi conferida.',
  }
  const ano = (t: string) => somenteDigitos(t).slice(0, 4)
  return (
    <Folha
      titulo={existente ? 'Editar aplicação' : 'Nova aplicação'}
      mudou={JSON.stringify(a) !== JSON.stringify(inicial)}
      aoFechar={aoFechar}
      rodape={(fechar) => (
        <div className="flex gap-2.5">
          {existente && (
            <Botao tom="perigo" aria-label="Remover aplicação" className="px-4!" onClick={() => { aoRemover(); fechar() }}>
              <Trash2 size={21} aria-hidden />
            </Botao>
          )}
          <Botao
            largo
            onClick={() => {
              setTentou(true)
              if (Object.values(erros).some(Boolean)) return irParaErro()
              aoSalvar({ ...a, marca: a.marca.trim(), modelo: a.modelo.trim(), motor: a.motor.trim(), fonte: a.fonte.trim() })
              fechar()
            }}
          >
            Salvar aplicação
          </Botao>
        </div>
      )}
    >
      <div className="grid gap-4">
        <CampoTexto rotulo="Marca do veículo" valor={a.marca} aoMudar={(marca) => mudar({ marca })} sugestoes={Object.keys(MARCAS)} autoCapitalize="words" autoCorrect="off" />
        <CampoTexto rotulo="Modelo" valor={a.modelo} aoMudar={(modelo) => mudar({ modelo })} sugestoes={MARCAS[a.marca]} erro={tentou && erros.modelo} autoCapitalize="words" autoCorrect="off" />
        <CampoTexto rotulo="Motorização" opcional valor={a.motor} aoMudar={(motor) => mudar({ motor })} autoCorrect="off" placeholder="1.4 8V Fire" />
        <div className="grid grid-cols-2 gap-3">
          <CampoTexto rotulo="Ano inicial" valor={a.anoInicial} aoMudar={(t) => mudar({ anoInicial: ano(t) })} inputMode="numeric" />
          <CampoTexto rotulo="Ano final" valor={a.anoFinal} aoMudar={(t) => mudar({ anoFinal: ano(t) })} inputMode="numeric" erro={tentou && erros.anos} placeholder="atual" />
        </div>
        <CampoTexto rotulo="Fonte da informação" valor={a.fonte} aoMudar={(fonte) => mudar({ fonte })} erro={tentou && erros.fonte} dica="Catálogo do fabricante, código OEM ou conferência na bancada." />
        <Chave titulo="Aplicação verificada" detalhe="Ligue só depois de conferir na fonte. Enquanto desligada, o orçamento mostra “a conferir”." ligada={a.verificada} aoMudar={(verificada) => mudar({ verificada })} />
      </div>
    </Folha>
  )
}
