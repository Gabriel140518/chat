import { useState } from 'react'
import { useDados } from '@/app/dados'
import { salvarCliente } from '@/data/repositorio'
import { novoId } from '@/domain/orcamento'
import type { Cliente } from '@/domain/tipos'
import { documentoValido, emailValido, formatarDocumento, formatarTelefone, normalizarTelefone, somenteAlfanumericos, somenteDigitos, telefoneValido } from '@/domain/validacao'
import { avisarErro } from '@/ui/avisos'
import { Aviso, Botao } from '@/ui/base'
import { AreaTexto, CampoTexto, Chave, irParaErro } from '@/ui/campos'
import { Folha } from '@/ui/folha'

/** Aproveita o que foi digitado na busca: números viram telefone, letras viram nome. */
export function clienteVazio(busca = ''): Cliente {
  const digitos = somenteDigitos(busca)
  const ehTelefone = digitos.length >= 8 && digitos.length >= busca.replace(/\s/g, '').length - 4
  return {
    id: novoId(),
    nome: ehTelefone ? '' : busca.trim(),
    documento: '',
    telefone: ehTelefone ? normalizarTelefone(busca) : '',
    whatsapp: '',
    email: '',
    endereco: '',
    observacoes: '',
    criadoEm: '',
    atualizadoEm: '',
  }
}

export function FolhaCliente({ inicial, aoSalvar, aoFechar }: { inicial: Cliente; aoSalvar?: (c: Cliente) => void; aoFechar: () => void }) {
  const { config, clientes } = useDados()
  const novo = !inicial.criadoEm
  const [c, setC] = useState(inicial)
  const [mesmoNumero, setMesmoNumero] = useState(novo || !inicial.whatsapp || inicial.whatsapp === inicial.telefone)
  const [tentou, setTentou] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const mudar = (parte: Partial<Cliente>) => setC((x) => ({ ...x, ...parte }))
  const ddd = normalizarTelefone(config.empresa.telefone).slice(0, 2)

  // Número digitado sem DDD recebe o da oficina.
  const completar = (campo: 'telefone' | 'whatsapp') => () => {
    const d = normalizarTelefone(c[campo])
    if (ddd && (d.length === 8 || d.length === 9)) mudar({ [campo]: ddd + d })
  }

  const erros = {
    nome: !c.nome.trim() && 'Informe o nome do cliente.',
    telefone: c.telefone && !telefoneValido(c.telefone) && 'Confira o número com DDD.',
    whatsapp: !mesmoNumero && c.whatsapp && !telefoneValido(c.whatsapp) && 'Confira o número com DDD.',
    documento: c.documento && !documentoValido(c.documento) && 'CPF ou CNPJ não confere. Revise os números ou deixe em branco.',
    email: c.email && !emailValido(c.email) && 'E-mail incompleto.',
  }
  const mostrar = (campo: keyof typeof erros) => (tentou ? erros[campo] : null)
  const repetido =
    c.telefone.length >= 10
      ? clientes.find((x) => x.id !== c.id && (x.telefone === c.telefone || x.whatsapp === c.telefone))
      : c.documento.length >= 11
        ? clientes.find((x) => x.id !== c.id && x.documento === c.documento)
        : undefined

  async function salvar(fechar: () => void) {
    setTentou(true)
    if (Object.values(erros).some(Boolean)) return irParaErro()
    setOcupado(true)
    try {
      const salvo = await salvarCliente({ ...c, nome: c.nome.trim().replace(/\s+/g, ' '), email: c.email.trim(), endereco: c.endereco.trim(), whatsapp: mesmoNumero ? c.telefone : c.whatsapp })
      aoSalvar?.(salvo)
      fechar()
    } catch (erro) {
      setOcupado(false)
      avisarErro('Não foi possível salvar o cliente.', erro)
    }
  }

  return (
    <Folha
      titulo={novo ? 'Novo cliente' : 'Editar cliente'}
      mudou={JSON.stringify(c) !== JSON.stringify(inicial)}
      aoFechar={aoFechar}
      rodape={(fechar) => (
        <Botao largo ocupado={ocupado} onClick={() => void salvar(fechar)}>
          Salvar cliente
        </Botao>
      )}
    >
      <div className="grid gap-4">
        <CampoTexto rotulo="Nome completo" valor={c.nome} aoMudar={(nome) => mudar({ nome })} erro={mostrar('nome')} autoCapitalize="words" autoComplete="off" enterKeyHint="next" {...(novo && !inicial.nome ? { 'data-foco': '' } : {})} />
        <CampoTexto rotulo="Telefone" valor={formatarTelefone(c.telefone)} aoMudar={(v) => mudar({ telefone: somenteDigitos(v).slice(0, 13) })} onBlur={completar('telefone')} erro={mostrar('telefone')} type="tel" inputMode="tel" dica={ddd ? `Sem DDD, o aplicativo usa ${ddd}.` : undefined} />
        {repetido && (
          <Aviso tom="alerta">
            Já existe um cadastro com este {c.telefone.length >= 10 ? 'telefone' : 'documento'}: <strong className="text-tinta">{repetido.nome}</strong>.
          </Aviso>
        )}
        <Chave titulo="O WhatsApp é o mesmo número" ligada={mesmoNumero} aoMudar={setMesmoNumero} />
        {!mesmoNumero && <CampoTexto rotulo="WhatsApp" valor={formatarTelefone(c.whatsapp)} aoMudar={(v) => mudar({ whatsapp: somenteDigitos(v).slice(0, 13) })} onBlur={completar('whatsapp')} erro={mostrar('whatsapp')} type="tel" inputMode="tel" />}
        <CampoTexto rotulo="CPF ou CNPJ" opcional valor={formatarDocumento(c.documento)} aoMudar={(v) => mudar({ documento: somenteAlfanumericos(v).slice(0, 14) })} erro={mostrar('documento')} inputMode={/[a-z]/i.test(c.documento) ? 'text' : 'decimal'} autoCapitalize="characters" />
        <CampoTexto rotulo="E-mail" opcional valor={c.email} aoMudar={(email) => mudar({ email })} erro={mostrar('email')} type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" />
        <CampoTexto rotulo="Endereço" opcional valor={c.endereco} aoMudar={(endereco) => mudar({ endereco })} autoCapitalize="words" />
        <AreaTexto rotulo="Observações" opcional dica="Só para a oficina. Não aparece no orçamento." valor={c.observacoes} aoMudar={(observacoes) => mudar({ observacoes })} linhas={2} />
      </div>
    </Folha>
  )
}
