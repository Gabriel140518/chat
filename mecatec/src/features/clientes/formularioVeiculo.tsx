import { useMemo, useState } from 'react'
import { useDados } from '@/app/dados'
import { CILINDRADAS, COMBUSTIVEIS, MARCAS, TRANSMISSOES } from '@/catalogo/veiculos'
import { salvarVeiculo } from '@/data/repositorio'
import { normalizar } from '@/domain/busca'
import { novoId } from '@/domain/orcamento'
import type { ID, Veiculo } from '@/domain/tipos'
import { normalizarPlaca, somenteDigitos, tipoDePlaca } from '@/domain/validacao'
import { avisarErro } from '@/ui/avisos'
import { Aviso, Botao, cx } from '@/ui/base'
import { AreaTexto, CampoTexto, irParaErro, Selecao } from '@/ui/campos'
import { Folha } from '@/ui/folha'

export function veiculoVazio(clienteId: ID, busca = ''): Veiculo {
  const placa = normalizarPlaca(busca)
  return {
    id: novoId(),
    clienteId,
    marca: '',
    modelo: '',
    versao: '',
    anoFabricacao: '',
    anoModelo: '',
    motorizacao: '',
    cilindrada: '',
    combustivel: '',
    transmissao: '',
    quilometragem: null,
    placa: tipoDePlaca(placa) ? placa : '',
    chassi: '',
    codigoMotor: '',
    observacoes: '',
    criadoEm: '',
    atualizadoEm: '',
  }
}

/** Botões de escolha rápida abaixo de um campo: um toque em vez de digitar. */
export function Atalhos({ opcoes, valor, aoEscolher, rotulo }: { opcoes: readonly string[]; valor: string; aoEscolher: (v: string) => void; rotulo: string }) {
  return (
    <div role="group" aria-label={rotulo} className="rolagem-lateral mt-2 gap-2">
      {opcoes.map((o) => (
        <button key={o} type="button" aria-pressed={valor === o} onClick={() => aoEscolher(valor === o ? '' : o)} className={cx('min-h-11 shrink-0 rounded-sm border px-3 text-sm font-medium whitespace-nowrap', valor === o ? 'border-destaque bg-destaque/15 text-destaque' : 'border-linha2 bg-chapa2 text-suave')}>
          {o}
        </button>
      ))}
    </div>
  )
}

const comoOpcoes = (lista: readonly string[], atual: string) => (atual && !lista.includes(atual) ? [...lista, atual] : lista).map((v) => ({ valor: v, nome: v }))

export function FolhaVeiculo({ inicial, aoSalvar, aoFechar }: { inicial: Veiculo; aoSalvar?: (v: Veiculo) => void; aoFechar: () => void }) {
  const { clientes, veiculos } = useDados()
  const novo = !inicial.criadoEm
  const [v, setV] = useState(inicial)
  const [tentou, setTentou] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const mudar = (parte: Partial<Veiculo>) => setV((x) => ({ ...x, ...parte }))
  const limite = new Date().getFullYear() + 1

  // As marcas que a oficina mais atende vêm primeiro.
  const marcas = useMemo(() => {
    const vezes = new Map<string, number>()
    for (const x of veiculos) if (x.marca) vezes.set(x.marca, (vezes.get(x.marca) ?? 0) + 1)
    return [...new Set([...[...vezes].sort((a, b) => b[1] - a[1]).map(([m]) => m), ...Object.keys(MARCAS)])]
  }, [veiculos])
  const marcasVisiveis = marcas.filter((m) => m === v.marca || !v.marca || normalizar(m).startsWith(normalizar(v.marca)))
  const modelos = useMemo(() => {
    const marca = normalizar(v.marca)
    if (!marca) return []
    const daOficina = veiculos.filter((x) => normalizar(x.marca) === marca).map((x) => x.modelo)
    const conhecidos = Object.entries(MARCAS).find(([m]) => normalizar(m) === marca)?.[1] ?? []
    return [...new Set([...daOficina, ...conhecidos])]
  }, [veiculos, v.marca])
  // Enquanto se digita, os atalhos mostram só os modelos que começam igual.
  const modelosVisiveis = modelos.filter((m) => m === v.modelo || !v.modelo || normalizar(m).startsWith(normalizar(v.modelo)))

  const anoRuim = (ano: string) => ano && (ano.length !== 4 || Number(ano) < 1920 || Number(ano) > limite) && `Use um ano entre 1920 e ${limite}.`
  const erros = {
    marca: !v.marca.trim() && 'Informe a marca.',
    modelo: !v.modelo.trim() && 'Informe o modelo.',
    placa: v.placa && !tipoDePlaca(v.placa) && 'Placa incompleta: use ABC1D23 ou ABC1234.',
    anoFabricacao: anoRuim(v.anoFabricacao),
    anoModelo: anoRuim(v.anoModelo),
    chassi: v.chassi && v.chassi.length !== 17 && 'O chassi tem 17 caracteres.',
  }
  const mostrar = (campo: keyof typeof erros) => (tentou ? erros[campo] : null)
  const repetido = tipoDePlaca(v.placa) ? veiculos.find((x) => x.id !== v.id && x.placa === v.placa) : undefined
  const dono = repetido && clientes.find((c) => c.id === repetido.clienteId)

  async function salvar(fechar: () => void) {
    setTentou(true)
    if (Object.values(erros).some(Boolean)) return irParaErro()
    setOcupado(true)
    try {
      const limpo = { ...v, marca: v.marca.trim(), modelo: v.modelo.trim(), versao: v.versao.trim(), motorizacao: v.motorizacao.trim(), cilindrada: v.cilindrada.trim() }
      const salvo = await salvarVeiculo(limpo)
      aoSalvar?.(salvo)
      fechar()
    } catch (erro) {
      setOcupado(false)
      avisarErro('Não foi possível salvar o veículo.', erro)
    }
  }

  return (
    <Folha
      titulo={novo ? 'Novo veículo' : 'Editar veículo'}
      mudou={JSON.stringify(v) !== JSON.stringify(inicial)}
      aoFechar={aoFechar}
      rodape={(fechar) => (
        <Botao largo ocupado={ocupado} onClick={() => void salvar(fechar)}>
          Salvar veículo
        </Botao>
      )}
    >
      <div className="grid gap-4">
        <CampoTexto rotulo="Placa" valor={v.placa} aoMudar={(p) => mudar({ placa: normalizarPlaca(p) })} erro={mostrar('placa')} autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder="ABC1D23" className="[&_input]:font-display [&_input]:text-lg [&_input]:tracking-wider" {...(novo && !inicial.placa ? { 'data-foco': '' } : {})} />
        {repetido && (
          <Aviso tom="alerta">
            Esta placa já está cadastrada{dono ? <> para <strong className="text-tinta">{dono.nome}</strong></> : ''}: {repetido.marca} {repetido.modelo}.
          </Aviso>
        )}
        <div>
          <CampoTexto rotulo="Marca" valor={v.marca} aoMudar={(marca) => mudar({ marca })} erro={mostrar('marca')} autoCapitalize="words" autoCorrect="off" />
          {marcasVisiveis.length > 0 && <Atalhos rotulo="Marcas" opcoes={marcasVisiveis} valor={v.marca} aoEscolher={(marca) => mudar({ marca })} />}
        </div>
        <div>
          <CampoTexto rotulo="Modelo" valor={v.modelo} aoMudar={(modelo) => mudar({ modelo })} erro={mostrar('modelo')} autoCapitalize="words" autoCorrect="off" placeholder="Strada, Hilux, Onix" />
          {modelosVisiveis.length > 0 && <Atalhos rotulo="Modelos" opcoes={modelosVisiveis} valor={v.modelo} aoEscolher={(modelo) => mudar({ modelo })} />}
        </div>
        <CampoTexto rotulo="Versão" opcional valor={v.versao} aoMudar={(versao) => mudar({ versao })} autoCapitalize="words" autoCorrect="off" placeholder="Volcano, SRV, LTZ" />
        <div className="grid grid-cols-2 gap-3">
          <CampoTexto rotulo="Ano de fabricação" valor={v.anoFabricacao} aoMudar={(t) => mudar({ anoFabricacao: somenteDigitos(t).slice(0, 4) })} onBlur={() => v.anoFabricacao.length === 4 && !v.anoModelo && mudar({ anoModelo: v.anoFabricacao })} erro={mostrar('anoFabricacao')} inputMode="numeric" />
          <CampoTexto rotulo="Ano do modelo" valor={v.anoModelo} aoMudar={(t) => mudar({ anoModelo: somenteDigitos(t).slice(0, 4) })} erro={mostrar('anoModelo')} inputMode="numeric" />
        </div>
        <CampoTexto rotulo="Motorização" valor={v.motorizacao} aoMudar={(motorizacao) => mudar({ motorizacao })} autoCorrect="off" placeholder="1.4 8V Fire, 2.8 16V Turbo" />
        <div>
          <CampoTexto rotulo="Cilindrada" valor={v.cilindrada} aoMudar={(cilindrada) => mudar({ cilindrada })} inputMode="decimal" />
          <Atalhos rotulo="Cilindradas" opcoes={CILINDRADAS} valor={v.cilindrada} aoEscolher={(cilindrada) => mudar({ cilindrada })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Selecao rotulo="Combustível" valor={v.combustivel} aoMudar={(combustivel) => mudar({ combustivel })} opcoes={comoOpcoes(COMBUSTIVEIS, v.combustivel)} vazio="Selecione" />
          <Selecao rotulo="Transmissão" valor={v.transmissao} aoMudar={(transmissao) => mudar({ transmissao })} opcoes={comoOpcoes(TRANSMISSOES, v.transmissao)} vazio="Selecione" />
        </div>
        <CampoQuilometragem valor={v.quilometragem} aoMudar={(quilometragem) => mudar({ quilometragem })} />
        <CampoTexto rotulo="Código do motor" opcional valor={v.codigoMotor} aoMudar={(t) => mudar({ codigoMotor: t.toUpperCase() })} autoCapitalize="characters" autoCorrect="off" spellCheck={false} />
        <CampoTexto rotulo="Chassi" opcional valor={v.chassi} aoMudar={(t) => mudar({ chassi: t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17) })} erro={mostrar('chassi')} autoCapitalize="characters" autoCorrect="off" spellCheck={false} />
        <AreaTexto rotulo="Observações" opcional dica="Só para a oficina. Não aparece no orçamento." valor={v.observacoes} aoMudar={(observacoes) => mudar({ observacoes })} linhas={2} />
      </div>
    </Folha>
  )
}

export function CampoQuilometragem({ valor, aoMudar, rotulo = 'Quilometragem' }: { valor: number | null; aoMudar: (km: number | null) => void; rotulo?: string }) {
  return (
    <CampoTexto
      rotulo={rotulo}
      valor={valor === null ? '' : valor.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
      aoMudar={(t) => {
        const d = somenteDigitos(t).slice(0, 7)
        aoMudar(d ? Number(d) : null)
      }}
      inputMode="numeric"
      fim={<span className="text-sm text-fraca">km</span>}
    />
  )
}
