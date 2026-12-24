/** Dados oficiais da empresa, com importação do CCMEI ou do comprovante do CNPJ. */
import { ClipboardPaste, FileUp, ShieldCheck } from 'lucide-react'
import { useRef, useState } from 'react'
import { useDados } from '@/app/dados'
import { atualizarConfiguracoes } from '@/data/repositorio'
import { type DadosImportados, interpretarTexto } from '@/domain/documentoEmpresa'
import type { Empresa } from '@/domain/tipos'
import { cnpjValido, emailValido, formatarCep, formatarCnpj, formatarTelefone, normalizarTelefone, somenteAlfanumericos, somenteDigitos, telefoneValido } from '@/domain/validacao'
import { avisar, avisarErro } from '@/ui/avisos'
import { Aviso, Botao, Girando, Secao } from '@/ui/base'
import { AreaTexto, CampoTexto, Chave, irParaErro } from '@/ui/campos'
import { Folha } from '@/ui/folha'
import { Pagina, useVoltar } from '@/ui/layout'
import { useProtegerSaida } from '@/ui/saida'

/** Só substitui o que o documento trouxe; telefone e e-mail digitados são mantidos. */
export function aplicarImportacao(e: Empresa, d: DadosImportados): Empresa {
  const endereco = { ...e.endereco }
  for (const campo of ['cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'uf'] as const) {
    const valor = d[campo]
    // Um endereço novo não herda o complemento do antigo.
    if (valor !== undefined || (campo === 'complemento' && d.logradouro)) endereco[campo] = valor ?? ''
  }
  return {
    ...e,
    nomeEmpresarial: d.nomeEmpresarial ?? e.nomeEmpresarial,
    nomeFantasia: d.nomeFantasia || e.nomeFantasia,
    nomeFantasiaOficial: Boolean(d.nomeFantasia),
    cnpj: d.cnpj ? somenteAlfanumericos(d.cnpj) : e.cnpj,
    telefone: e.telefone || normalizarTelefone(d.telefone ?? ''),
    whatsapp: e.whatsapp || normalizarTelefone(d.telefone ?? ''),
    email: e.email || (d.email ?? '').toLowerCase(),
    endereco,
    origem: d.documento,
  }
}

export function errosDaEmpresa(e: Empresa) {
  return {
    nomeEmpresarial: !e.nomeEmpresarial.trim() && 'Informe o nome empresarial como está no CNPJ.',
    cnpj: !cnpjValido(e.cnpj) && 'CNPJ não confere. Revise os números.',
    telefone: Boolean(e.telefone) && !telefoneValido(e.telefone) && 'Confira o número com DDD.',
    whatsapp: !telefoneValido(e.whatsapp) && 'O WhatsApp aparece no orçamento. Confira o número com DDD.',
    email: Boolean(e.email) && !emailValido(e.email) && 'E-mail incompleto.',
    cep: Boolean(e.endereco.cep) && e.endereco.cep.length !== 8 && 'O CEP tem 8 números.',
    uf: Boolean(e.endereco.uf) && e.endereco.uf.length !== 2 && 'Use a sigla.',
    cidade: !e.endereco.cidade.trim() && 'Informe a cidade.',
  }
}

export function ImportarDocumento({ aoImportar }: { aoImportar: (d: DadosImportados) => void }) {
  const entrada = useRef<HTMLInputElement>(null)
  const [progresso, setProgresso] = useState<{ texto: string; parte: number } | null>(null)
  const [colando, setColando] = useState(false)
  const [texto, setTexto] = useState('')
  const concluir = (d: DadosImportados) => {
    if (!d.cnpj && !d.nomeEmpresarial) return avisar('Não encontrei os dados da empresa neste documento.', { tom: 'erro' })
    aoImportar(d)
  }
  return (
    <div className="grid gap-2.5">
      <Botao tom="contorno" largo icone={FileUp} disabled={Boolean(progresso)} onClick={() => entrada.current?.click()}>
        Importar documento da empresa
      </Botao>
      {progresso ? (
        <div role="status" className="flex items-center gap-3 rounded-md border border-linha bg-chapa px-4 py-3 text-sm">
          <Girando />
          <span className="flex-1">{progresso.texto}</span>
          <span className="text-fraca tabular-nums">{Math.round(progresso.parte * 100)}%</span>
        </div>
      ) : (
        <Botao tom="texto" tamanho="p" icone={ClipboardPaste} onClick={() => setColando(true)}>
          Colar o texto do documento
        </Botao>
      )}
      <p className="flex items-start gap-2 text-xs text-fraca">
        <ShieldCheck size={16} className="mt-px shrink-0" aria-hidden />
        <span>CCMEI ou comprovante do CNPJ, em PDF ou foto. A leitura acontece neste aparelho: o arquivo não é enviado nem guardado, e o CPF do titular é ignorado.</span>
      </p>
      <input
        ref={entrada}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        aria-label="Documento da empresa"
        onChange={async (e) => {
          const arquivo = e.target.files?.[0]
          e.target.value = ''
          if (!arquivo) return
          setProgresso({ texto: 'Abrindo o documento', parte: 0 })
          try {
            const { lerDocumento } = await import('./lerDocumento')
            concluir(await lerDocumento(arquivo, (t, parte) => setProgresso({ texto: t, parte })))
          } catch (erro) {
            avisarErro(navigator.onLine ? 'Não foi possível ler este arquivo. Tente outra foto ou cole o texto.' : 'O leitor de documentos precisa de internet na primeira vez. Tente de novo com conexão.', erro)
          } finally {
            setProgresso(null)
          }
        }}
      />
      {colando && (
        <Folha
          titulo="Colar texto do documento"
          aoFechar={() => setColando(false)}
          rodape={(fechar) => (
            <Botao
              largo
              disabled={!texto.trim()}
              onClick={() => {
                concluir(interpretarTexto(texto))
                fechar()
              }}
            >
              Usar este texto
            </Botao>
          )}
        >
          <AreaTexto rotulo="Texto copiado do CCMEI ou do comprovante" linhas={8} valor={texto} aoMudar={setTexto} data-foco="" />
        </Folha>
      )}
    </div>
  )
}

export function CamposDaEmpresa({ empresa: e, aoMudar, mostrarErros }: { empresa: Empresa; aoMudar: (e: Empresa) => void; mostrarErros: boolean }) {
  const erros = errosDaEmpresa(e)
  const erro = (campo: keyof typeof erros) => (mostrarErros ? erros[campo] : null)
  const mudar = (parte: Partial<Empresa>) => aoMudar({ ...e, ...parte })
  const local = (parte: Partial<Empresa['endereco']>) => aoMudar({ ...e, endereco: { ...e.endereco, ...parte } })
  return (
    <>
      <div className="grid gap-4">
        <AreaTexto rotulo="Nome empresarial" linhas={1} valor={e.nomeEmpresarial} aoMudar={(v) => mudar({ nomeEmpresarial: v.replace(/\n/g, ' ') })} erro={erro('nomeEmpresarial')} dica="Exatamente como está no CNPJ. No MEI, costuma começar com números." autoCapitalize="characters" />
        <CampoTexto rotulo="CNPJ" valor={formatarCnpj(e.cnpj)} aoMudar={(v) => mudar({ cnpj: somenteAlfanumericos(v).slice(0, 14) })} erro={erro('cnpj')} autoCapitalize="characters" inputMode={/[A-Z]/.test(e.cnpj) ? 'text' : 'decimal'} />
        <CampoTexto rotulo="Nome fantasia" valor={e.nomeFantasia} aoMudar={(nomeFantasia) => mudar({ nomeFantasia })} />
        <Chave titulo="Nome fantasia consta no cadastro do CNPJ" detalhe={e.nomeFantasiaOficial ? 'O orçamento mostra “Nome fantasia” ao lado do nome empresarial.' : 'Desligado, MECATEC aparece só como marca, no logotipo.'} ligada={e.nomeFantasiaOficial} aoMudar={(nomeFantasiaOficial) => mudar({ nomeFantasiaOficial })} />
      </div>
      <Secao titulo="Contato">
        <div className="grid gap-4">
          <CampoTexto rotulo="WhatsApp" valor={formatarTelefone(e.whatsapp)} aoMudar={(v) => mudar({ whatsapp: somenteDigitos(v).slice(0, 11), ...(e.telefone === e.whatsapp ? { telefone: somenteDigitos(v).slice(0, 11) } : {}) })} erro={erro('whatsapp')} type="tel" inputMode="tel" />
          <CampoTexto rotulo="Telefone" valor={formatarTelefone(e.telefone)} aoMudar={(v) => mudar({ telefone: somenteDigitos(v).slice(0, 11) })} erro={erro('telefone')} type="tel" inputMode="tel" dica="Se for diferente do WhatsApp, os dois aparecem no orçamento." />
          <CampoTexto rotulo="E-mail" opcional valor={e.email} aoMudar={(email) => mudar({ email })} erro={erro('email')} type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" />
        </div>
      </Secao>
      <Secao titulo="Endereço">
        <div className="grid grid-cols-6 gap-3">
          <CampoTexto className="col-span-4" rotulo="Logradouro" valor={e.endereco.logradouro} aoMudar={(logradouro) => local({ logradouro })} />
          <CampoTexto className="col-span-2" rotulo="Número" valor={e.endereco.numero} aoMudar={(numero) => local({ numero })} />
          <CampoTexto className="col-span-3" rotulo="Bairro" valor={e.endereco.bairro} aoMudar={(bairro) => local({ bairro })} />
          <CampoTexto className="col-span-3" rotulo="Complemento" valor={e.endereco.complemento} aoMudar={(complemento) => local({ complemento })} />
          <CampoTexto className="col-span-4" rotulo="Cidade" valor={e.endereco.cidade} aoMudar={(cidade) => local({ cidade })} erro={erro('cidade')} />
          <CampoTexto className="col-span-2" rotulo="UF" valor={e.endereco.uf} aoMudar={(uf) => local({ uf: uf.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) })} erro={erro('uf')} autoCapitalize="characters" />
          <CampoTexto className="col-span-6" rotulo="CEP" valor={formatarCep(e.endereco.cep)} aoMudar={(cep) => local({ cep: somenteDigitos(cep).slice(0, 8) })} erro={erro('cep')} inputMode="numeric" />
        </div>
      </Secao>
    </>
  )
}

export function AvisosDaImportacao({ avisos, documento }: { avisos: string[]; documento: string }) {
  return (
    <Aviso tom={avisos.length ? 'alerta' : 'ok'}>
      <strong className="text-tinta">{documento} lido.</strong> Confira os campos antes de salvar.
      {avisos.length > 0 && (
        <ul className="mt-1.5 list-disc space-y-1 pl-4">
          {avisos.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
    </Aviso>
  )
}

export function TelaEmpresa() {
  const { config } = useDados()
  const [e, setE] = useState(config.empresa)
  const [importado, setImportado] = useState<DadosImportados | null>(null)
  const [tentou, setTentou] = useState(false)
  const encerrado = useRef(false)
  const voltar = useVoltar('/configuracoes')
  useProtegerSaida(() => !encerrado.current && JSON.stringify(e) !== JSON.stringify(config.empresa))

  async function salvar() {
    setTentou(true)
    if (Object.values(errosDaEmpresa(e)).some(Boolean)) {
      irParaErro()
      return avisar('Há campos para corrigir.', { tom: 'erro' })
    }
    try {
      await atualizarConfiguracoes((c) => ({ ...c, empresa: { ...e, confirmadaEm: new Date().toISOString() }, configuradoEm: c.configuradoEm ?? new Date().toISOString() }))
      encerrado.current = true
      avisar('Dados da empresa salvos.')
      voltar()
    } catch (erro) {
      avisarErro('Não foi possível salvar.', erro)
    }
  }

  return (
    <Pagina titulo="Dados da empresa" voltar="/configuracoes" rodape={<Botao largo onClick={() => void salvar()}>Salvar dados</Botao>}>
      <ImportarDocumento
        aoImportar={(d) => {
          setImportado(d)
          setE((x) => aplicarImportacao(x, d))
        }}
      />
      <div className="my-4">{importado ? <AvisosDaImportacao avisos={importado.avisos} documento={importado.documento} /> : <p className="text-sm text-fraca">Origem dos dados atuais: {e.origem || 'digitados aqui'}.</p>}</div>
      <CamposDaEmpresa empresa={e} aoMudar={setE} mostrarErros={tentou} />
      <p className="mt-5 text-sm text-fraca">Orçamentos já emitidos guardam os dados da época. A mudança vale para as próximas imagens.</p>
    </Pagina>
  )
}
