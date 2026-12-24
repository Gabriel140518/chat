/** Telas de clientes e veículos. */
import { Car, MessageCircle, Pencil, Phone, Plus, Trash2, UserRound, Users } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useBuscaLembrada, useConsulta, useDados } from '@/app/dados'
import { banco } from '@/data/banco'
import { excluirCliente, excluirVeiculo } from '@/data/repositorio'
import { buscarClientes, normalizar } from '@/domain/busca'
import { formatarMoeda } from '@/domain/dinheiro'
import { anoDoVeiculo, motorDoVeiculo, nomeDoVeiculo } from '@/domain/orcamento'
import type { Cliente, Orcamento, Veiculo } from '@/domain/tipos'
import { formatarDocumento, formatarQuilometragem, formatarTelefone, linkWhatsApp, normalizarPlaca } from '@/domain/validacao'
import { avisar, avisarErro, confirmar } from '@/ui/avisos'
import { Botao, BotaoExterno, BotaoIcone, BotaoLink, Linha, Lista, Placa, Secao, Selo, Vazio } from '@/ui/base'
import { Busca } from '@/ui/campos'
import { Pagina, useVoltar } from '@/ui/layout'
import { LinhaOrcamento } from '../orcamentos/comum'
import { clienteVazio, FolhaCliente } from './formularioCliente'
import { FolhaVeiculo, veiculoVazio } from './formularioVeiculo'

const PAGINA = 60

/** Mostra a lista aos poucos, para telas longas continuarem leves. */
export function ListaProgressiva<T>({ itens, children }: { itens: readonly T[]; children: (item: T) => ReactNode }) {
  const [limite, setLimite] = useState(PAGINA)
  return (
    <>
      <Lista>{itens.slice(0, limite).map(children)}</Lista>
      {itens.length > limite && (
        <Botao tom="contorno" largo className="mt-3" onClick={() => setLimite(limite + PAGINA * 2)}>
          Mostrar mais ({itens.length - limite})
        </Botao>
      )}
    </>
  )
}

export function resumoDoVeiculo(v: Veiculo | Orcamento['veiculo']) {
  return v ? [anoDoVeiculo(v), motorDoVeiculo(v), formatarQuilometragem(v.quilometragem)].filter(Boolean).join(' · ') : ''
}

export function LinhaCliente({ cliente, veiculos, para, aoTocar }: { cliente: Cliente; veiculos: Veiculo[]; para?: string; aoTocar?: () => void }) {
  return (
    <Linha
      para={para}
      aoTocar={aoTocar}
      seta={Boolean(para)}
      titulo={cliente.nome}
      detalhe={
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <span className="tabular-nums">{formatarTelefone(cliente.telefone || cliente.whatsapp) || 'Sem telefone'}</span>
          {veiculos.slice(0, 3).map((v) => (v.placa ? <Placa key={v.id} texto={v.placa} /> : <span key={v.id}>{v.modelo}</span>))}
          {veiculos.length > 3 && <span>+{veiculos.length - 3}</span>}
        </span>
      }
    />
  )
}

export function TelaClientes() {
  const { clientes, veiculos } = useDados()
  const [busca, setBusca] = useBuscaLembrada('clientes')
  const [novo, setNovo] = useState<Cliente | null>(null)
  const navegar = useNavigate()
  const achados = useMemo(() => buscarClientes(clientes, veiculos, busca), [clientes, veiculos, busca])

  return (
    <Pagina
      titulo="Clientes"
      acao={<BotaoIcone icone={Plus} rotulo="Novo cliente" className="text-destaque" tamanho={26} onClick={() => setNovo(clienteVazio(busca))} />}
      fixo={<Busca valor={busca} aoMudar={setBusca} rotulo="Buscar cliente" exemplo="Nome, telefone ou placa" />}
    >
      {achados.length ? (
        <ListaProgressiva itens={achados}>{(r) => <LinhaCliente key={r.cliente.id} cliente={r.cliente} veiculos={r.veiculo ? [r.veiculo] : r.veiculos} para={`/clientes/${r.cliente.id}`} />}</ListaProgressiva>
      ) : (
        <Vazio icone={<Users size={38} aria-hidden />} titulo={busca ? `Nenhum cliente para “${busca}”` : 'Nenhum cliente cadastrado'} acao={<Botao icone={Plus} onClick={() => setNovo(clienteVazio(busca))}>Cadastrar cliente</Botao>}>
          {busca ? 'A busca aceita nome, telefone, CPF ou CNPJ, placa e modelo do veículo.' : 'Cadastre aqui ou durante o orçamento. Os dois caminhos gravam no mesmo lugar.'}
        </Vazio>
      )}
      {novo && <FolhaCliente inicial={novo} aoFechar={() => setNovo(null)} aoSalvar={(c) => navegar(`/clientes/${c.id}`)} />}
    </Pagina>
  )
}

const Dado = ({ nome, children }: { nome: string; children: ReactNode }) =>
  children ? (
    <div className="min-w-0">
      <dt className="text-xs text-fraca">{nome}</dt>
      <dd className="mt-0.5 font-medium break-words">{children}</dd>
    </div>
  ) : null

function Historico({ orcamentos }: { orcamentos: Orcamento[] | undefined }) {
  if (!orcamentos) return null
  const aprovados = orcamentos.filter((o) => o.status === 'aprovado' || o.status === 'concluido')
  const total = aprovados.reduce((s, o) => s + o.total, 0)
  return (
    <Secao titulo="Histórico de orçamentos" acao={total > 0 && <span className="text-sm text-fraca">Aprovados: <strong className="numeros text-tinta">{formatarMoeda(total)}</strong></span>}>
      {orcamentos.length ? <ListaProgressiva itens={orcamentos}>{(o) => <LinhaOrcamento key={o.id} orcamento={o} semCliente />}</ListaProgressiva> : <p className="text-sm text-fraca">Nenhum orçamento ainda.</p>}
    </Secao>
  )
}

const maisRecentes = (l: Orcamento[]) => l.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))

export function TelaCliente() {
  const { id = '' } = useParams()
  const { clientes, veiculos } = useDados()
  const cliente = clientes.find((c) => c.id === id)
  const dele = veiculos.filter((v) => v.clienteId === id)
  const orcamentos = useConsulta(`cliente:${id}`, () => banco.orcamentos.where('clienteId').equals(id).toArray().then(maisRecentes))
  const [editando, setEditando] = useState(false)
  const [novoVeiculo, setNovoVeiculo] = useState<Veiculo | null>(null)
  const voltar = useVoltar('/clientes')

  if (!cliente)
    return (
      <Pagina titulo="Cliente" voltar="/clientes">
        <Vazio titulo="Cliente não encontrado" acao={<BotaoLink to="/clientes" tom="contorno">Ver clientes</BotaoLink>} />
      </Pagina>
    )

  async function excluir() {
    const sim = await confirmar({
      titulo: `Excluir ${cliente!.nome}?`,
      texto: `${dele.length ? `${dele.length === 1 ? 'O veículo também sai' : `Os ${dele.length} veículos também saem`} do cadastro. ` : ''}Os orçamentos já feitos continuam no histórico.`,
      confirmar: 'Excluir cliente',
      perigo: true,
    })
    if (!sim) return
    try {
      const desfazer = await excluirCliente(id)
      voltar()
      avisar('Cliente excluído.', { acao: { nome: 'Desfazer', executar: desfazer } })
    } catch (erro) {
      avisarErro('Não foi possível excluir.', erro)
    }
  }

  const zap = cliente.whatsapp || cliente.telefone
  return (
    <Pagina titulo={cliente.nome} voltar="/clientes" acao={<BotaoIcone icone={Pencil} rotulo="Editar cliente" tamanho={21} onClick={() => setEditando(true)} />}>
      <div className="chapa p-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Dado nome="Telefone">{formatarTelefone(cliente.telefone)}</Dado>
          {cliente.whatsapp !== cliente.telefone && <Dado nome="WhatsApp">{formatarTelefone(cliente.whatsapp)}</Dado>}
          <Dado nome="CPF ou CNPJ">{formatarDocumento(cliente.documento)}</Dado>
          <Dado nome="E-mail">{cliente.email}</Dado>
          <div className="col-span-2 grid gap-3 empty:hidden">
            <Dado nome="Endereço">{cliente.endereco}</Dado>
            <Dado nome="Observações da oficina">{cliente.observacoes && <span className="whitespace-pre-wrap">{cliente.observacoes}</span>}</Dado>
          </div>
        </dl>
        {zap ? (
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <BotaoExterno icone={MessageCircle} href={linkWhatsApp(zap)}>
              WhatsApp
            </BotaoExterno>
            <BotaoExterno icone={Phone} href={`tel:+55${cliente.telefone || zap}`} target="_self">
              Ligar
            </BotaoExterno>
          </div>
        ) : (
          <p className="text-sm text-fraca">Sem telefone cadastrado.</p>
        )}
      </div>
      <BotaoLink to={`/orcamentos/novo/editar?cliente=${id}`} largo icone={Plus} className="mt-4">
        Novo orçamento
      </BotaoLink>
      <Secao titulo="Veículos" acao={<Botao tom="texto" tamanho="p" icone={Plus} aria-label="Adicionar veículo" onClick={() => setNovoVeiculo(veiculoVazio(id))}>Adicionar</Botao>}>
        {dele.length ? (
          <Lista>
            {dele.map((v) => (
              <Linha key={v.id} para={`/veiculos/${v.id}`} titulo={nomeDoVeiculo(v)} detalhe={resumoDoVeiculo(v)} fim={<Placa texto={v.placa} />} />
            ))}
          </Lista>
        ) : (
          <p className="text-sm text-fraca">Nenhum veículo cadastrado para este cliente.</p>
        )}
      </Secao>
      <Historico orcamentos={orcamentos} />
      <Botao tom="perigo" largo icone={Trash2} className="mt-9" onClick={() => void excluir()}>
        Excluir cliente
      </Botao>
      {editando && <FolhaCliente inicial={cliente} aoFechar={() => setEditando(false)} aoSalvar={() => avisar('Cadastro atualizado.')} />}
      {novoVeiculo && <FolhaVeiculo inicial={novoVeiculo} aoFechar={() => setNovoVeiculo(null)} aoSalvar={() => avisar('Veículo cadastrado.')} />}
    </Pagina>
  )
}

export function TelaVeiculos() {
  const { clientes, veiculos } = useDados()
  const [busca, setBusca] = useBuscaLembrada('veiculos')
  const donos = useMemo(() => new Map(clientes.map((c) => [c.id, c.nome])), [clientes])
  const achados = useMemo(() => {
    const termos = normalizar(busca).split(' ').filter(Boolean)
    const placa = normalizarPlaca(busca)
    return veiculos
      .filter((v) => {
        if (!termos.length || (placa.length >= 3 && v.placa.startsWith(placa))) return true
        const texto = normalizar([nomeDoVeiculo(v), anoDoVeiculo(v), motorDoVeiculo(v), donos.get(v.clienteId) ?? ''].join(' '))
        return termos.every((t) => texto.includes(t))
      })
      .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))
  }, [veiculos, busca, donos])

  return (
    <Pagina titulo="Veículos" voltar="/" fixo={<Busca valor={busca} aoMudar={setBusca} rotulo="Buscar veículo" exemplo="Placa, modelo ou cliente" />}>
      {achados.length ? (
        <ListaProgressiva itens={achados}>{(v) => <Linha key={v.id} para={`/veiculos/${v.id}`} titulo={nomeDoVeiculo(v)} detalhe={[anoDoVeiculo(v), donos.get(v.clienteId)].filter(Boolean).join(' · ')} fim={<Placa texto={v.placa} />} />}</ListaProgressiva>
      ) : (
        <Vazio icone={<Car size={38} aria-hidden />} titulo={busca ? `Nenhum veículo para “${busca}”` : 'Nenhum veículo cadastrado'} acao={!busca && <BotaoLink to="/clientes" tom="contorno">Ir para clientes</BotaoLink>}>
          {busca ? 'Confira a placa ou tente só o modelo.' : 'O veículo é cadastrado dentro do cliente ou durante o orçamento.'}
        </Vazio>
      )}
    </Pagina>
  )
}

export function TelaVeiculo() {
  const { id = '' } = useParams()
  const { clientes, veiculos } = useDados()
  const v = veiculos.find((x) => x.id === id)
  const dono = v && clientes.find((c) => c.id === v.clienteId)
  const orcamentos = useConsulta(`veiculo:${id}`, () => banco.orcamentos.where('veiculoId').equals(id).toArray().then(maisRecentes))
  const [editando, setEditando] = useState(false)
  const voltar = useVoltar('/veiculos')

  if (!v)
    return (
      <Pagina titulo="Veículo" voltar="/veiculos">
        <Vazio titulo="Veículo não encontrado" acao={<BotaoLink to="/veiculos" tom="contorno">Ver veículos</BotaoLink>} />
      </Pagina>
    )

  async function excluir() {
    if (!(await confirmar({ titulo: `Excluir ${nomeDoVeiculo(v!)}?`, texto: 'Os orçamentos já feitos para este veículo continuam no histórico.', confirmar: 'Excluir veículo', perigo: true }))) return
    try {
      const desfazer = await excluirVeiculo(id)
      voltar()
      avisar('Veículo excluído.', { acao: { nome: 'Desfazer', executar: desfazer } })
    } catch (erro) {
      avisarErro('Não foi possível excluir.', erro)
    }
  }

  return (
    <Pagina titulo={nomeDoVeiculo(v)} voltar="/veiculos" acao={<BotaoIcone icone={Pencil} rotulo="Editar veículo" tamanho={21} onClick={() => setEditando(true)} />}>
      <div className="chapa p-4">
        {v.placa && (
          <div className="mb-4">
            <Placa texto={v.placa} grande />
          </div>
        )}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Dado nome="Ano">{anoDoVeiculo(v)}</Dado>
          <Dado nome="Motorização">{v.motorizacao}</Dado>
          <Dado nome="Cilindrada">{v.cilindrada}</Dado>
          <Dado nome="Combustível">{v.combustivel}</Dado>
          <Dado nome="Transmissão">{v.transmissao}</Dado>
          <Dado nome="Quilometragem">{formatarQuilometragem(v.quilometragem)}</Dado>
          <Dado nome="Código do motor">{v.codigoMotor}</Dado>
          <div className="col-span-2 grid gap-3 empty:hidden">
            <Dado nome="Chassi">{v.chassi}</Dado>
            <Dado nome="Observações da oficina">{v.observacoes && <span className="whitespace-pre-wrap">{v.observacoes}</span>}</Dado>
          </div>
        </dl>
      </div>
      {dono && (
        <Lista className="mt-4">
          <Linha para={`/clientes/${dono.id}`} icone={<Selo><UserRound size={22} aria-hidden /></Selo>} titulo={dono.nome} detalhe={formatarTelefone(dono.telefone) || 'Proprietário'} />
        </Lista>
      )}
      <BotaoLink to={`/orcamentos/novo/editar?cliente=${v.clienteId}&veiculo=${id}`} largo icone={Plus} className="mt-4">
        Novo orçamento
      </BotaoLink>
      <Historico orcamentos={orcamentos} />
      <Botao tom="perigo" largo icone={Trash2} className="mt-9" onClick={() => void excluir()}>
        Excluir veículo
      </Botao>
      {editando && <FolhaVeiculo inicial={v} aoFechar={() => setEditando(false)} aoSalvar={() => avisar('Cadastro atualizado.')} />}
    </Pagina>
  )
}
