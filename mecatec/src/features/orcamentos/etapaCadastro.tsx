/** Etapas 1 e 2: cliente e veículo. */
import { Car, CircleCheck, Pencil, Plus, UserPlus, UserRound } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useDados } from '@/app/dados'
import { salvarVeiculo } from '@/data/repositorio'
import { buscarClientes } from '@/domain/busca'
import { nomeDoVeiculo } from '@/domain/orcamento'
import type { Cliente, Orcamento, Veiculo } from '@/domain/tipos'
import { formatarTelefone, tipoDePlaca } from '@/domain/validacao'
import { Botao, BotaoIcone, Linha, Lista, Placa, Selo, Vazio } from '@/ui/base'
import { Busca } from '@/ui/campos'
import { clienteVazio, FolhaCliente } from '../clientes/formularioCliente'
import { CampoQuilometragem, FolhaVeiculo, veiculoVazio } from '../clientes/formularioVeiculo'
import { LinhaCliente, resumoDoVeiculo } from '../clientes/telas'
import { comCliente, comVeiculo, type Mudar } from './useEditor'

interface Props {
  orcamento: Orcamento
  mudar: Mudar
  irPara: (etapa: number) => void
}

export function EtapaCliente({ orcamento: o, mudar, irPara }: Props) {
  const { clientes, veiculos } = useDados()
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState<Cliente | null>(null)
  const recentes = useMemo(() => [...clientes].sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)), [clientes])
  const achados = useMemo(() => buscarClientes(recentes, veiculos, busca).slice(0, busca ? 30 : 8), [recentes, veiculos, busca])
  const cadastro = clientes.find((c) => c.id === o.clienteId)

  function escolher(c: Cliente, encontrado?: Veiculo) {
    const dele = veiculos.filter((v) => v.clienteId === c.id)
    const veiculo = encontrado ?? (dele.length === 1 ? dele[0] : undefined)
    mudar((x) => {
      const novo = comCliente(x, c)
      return veiculo && !novo.veiculoId ? comVeiculo(novo, veiculo) : novo
    })
    irPara(1)
  }

  return (
    <>
      {o.cliente?.nome && (
        <Lista className="mb-4 border-destaque/50!">
          <Linha
            icone={<Selo><UserRound size={22} aria-hidden /></Selo>}
            titulo={o.cliente.nome}
            detalhe={formatarTelefone(o.cliente.telefone) || 'Sem telefone'}
            fim={cadastro ? <BotaoIcone icone={Pencil} rotulo="Editar cliente" tamanho={20} className="-my-2 -mr-2" onClick={() => setEditando(cadastro)} /> : <CircleCheck size={24} className="text-destaque" aria-hidden />}
          />
        </Lista>
      )}
      <Busca valor={busca} aoMudar={setBusca} rotulo="Buscar cliente" exemplo="Nome, telefone ou placa" />
      <Lista className="mt-3">
        <Linha icone={<Selo><UserPlus size={22} aria-hidden /></Selo>} titulo={busca && !achados.length ? `Cadastrar “${busca}”` : 'Cadastrar novo cliente'} aoTocar={() => setEditando(clienteVazio(tipoDePlaca(busca) ? '' : busca))} />
        {achados.map((r) => (
          <LinhaCliente key={r.cliente.id} cliente={r.cliente} veiculos={r.veiculo ? [r.veiculo] : r.veiculos} aoTocar={() => escolher(r.cliente, r.veiculo)} />
        ))}
      </Lista>
      {!busca && clientes.length > achados.length && <p className="mt-3 text-center text-sm text-fraca">Mostrando os mais recentes. Use a busca para achar os demais.</p>}
      {editando && (
        <FolhaCliente
          inicial={editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={(c) => {
            if (editando.criadoEm) mudar((x) => comCliente(x, c))
            else {
              setBusca('')
              escolher(c)
            }
          }}
        />
      )}
    </>
  )
}

export function EtapaVeiculo({ orcamento: o, mudar, irPara }: Props) {
  const { veiculos } = useDados()
  const [editando, setEditando] = useState<Veiculo | null>(null)
  const dele = veiculos.filter((v) => v.clienteId === o.clienteId)
  const cadastro = veiculos.find((v) => v.id === o.veiculoId)

  if (!o.clienteId)
    return (
      <Vazio icone={<UserRound size={38} aria-hidden />} titulo="Escolha o cliente primeiro" acao={<Botao onClick={() => irPara(0)}>Escolher cliente</Botao>}>
        O veículo fica ligado ao cadastro do cliente.
      </Vazio>
    )

  return (
    <>
      {dele.length > 0 && (
        <Lista>
          {dele.map((v) => (
            <Linha key={v.id} selecionada={v.id === o.veiculoId} aoTocar={() => mudar((x) => (x.veiculoId === v.id ? x : comVeiculo(x, v)))} titulo={nomeDoVeiculo(v)} detalhe={resumoDoVeiculo(v)} fim={<span className="flex items-center gap-2.5"><Placa texto={v.placa} />{v.id === o.veiculoId && <CircleCheck size={24} className="text-destaque" aria-hidden />}</span>} />
          ))}
        </Lista>
      )}
      {!dele.length && !o.veiculo && (
        <Vazio icone={<Car size={38} aria-hidden />} titulo={`${o.cliente?.nome.split(' ')[0]} ainda não tem veículo cadastrado`}>
          Cadastre com a placa, a marca e o modelo. O restante pode ficar para depois.
        </Vazio>
      )}
      {!cadastro && o.veiculo && (
        <Lista>
          <Linha titulo={nomeDoVeiculo(o.veiculo)} detalhe="Este veículo não está mais no cadastro, mas continua neste orçamento." fim={<Placa texto={o.veiculo.placa} />} />
        </Lista>
      )}
      <Botao tom={dele.length ? 'contorno' : 'acao'} largo icone={Plus} className="mt-3" onClick={() => setEditando(veiculoVazio(o.clienteId))}>
        {dele.length ? 'Outro veículo' : 'Cadastrar veículo'}
      </Botao>
      {cadastro && (
        <div className="chapa mt-5 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-display font-semibold">Entrada na oficina</h2>
            <Botao tom="texto" tamanho="p" icone={Pencil} onClick={() => setEditando(cadastro)}>
              Editar dados
            </Botao>
          </div>
          <CampoQuilometragem
            key={cadastro.id}
            rotulo="Quilometragem atual"
            valor={o.veiculo?.quilometragem ?? null}
            aoMudar={(quilometragem) => {
              mudar((x) => (x.veiculo ? { ...x, veiculo: { ...x.veiculo, quilometragem } } : x))
              void salvarVeiculo({ ...cadastro, quilometragem })
            }}
          />
        </div>
      )}
      {editando && (
        <FolhaVeiculo
          inicial={editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={(v) => {
            mudar((x) => comVeiculo(x, v))
            if (!editando.criadoEm) irPara(2)
          }}
        />
      )}
    </>
  )
}
