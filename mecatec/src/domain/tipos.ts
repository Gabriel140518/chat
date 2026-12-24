/**
 * Vocabulário do sistema. Convenções:
 *  - dinheiro é sempre inteiro, em centavos;
 *  - quantidade é sempre inteira, em milésimos (1,5 L = 1500);
 *  - percentual é sempre inteiro, em centésimos de ponto (7,5% = 750).
 * Nenhum valor monetário circula em ponto flutuante.
 */

export type ID = string
/** Instante em ISO 8601, por exemplo 2026-12-23T15:26:00.000Z. */
export type Instante = string
/** Data local, por exemplo 2026-12-23. */
export type DataLocal = string

export interface Endereco {
  cep: string
  logradouro: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  uf: string
}

export interface Empresa {
  /** Exatamente como consta no cadastro do CNPJ. */
  nomeEmpresarial: string
  nomeFantasia: string
  /** Só é apresentado como "nome fantasia" quando consta no cadastro oficial. */
  nomeFantasiaOficial: boolean
  cnpj: string
  endereco: Endereco
  telefone: string
  whatsapp: string
  email: string
  /** De onde vieram os dados: CCMEI, comprovante do CNPJ ou digitação. */
  origem: string
  confirmadaEm?: Instante
}

export interface Cliente {
  id: ID
  nome: string
  documento: string
  telefone: string
  whatsapp: string
  email: string
  endereco: string
  observacoes: string
  criadoEm: Instante
  atualizadoEm: Instante
  demonstracao?: boolean
}

export interface Veiculo {
  id: ID
  clienteId: ID
  marca: string
  modelo: string
  versao: string
  anoFabricacao: string
  anoModelo: string
  motorizacao: string
  cilindrada: string
  combustivel: string
  transmissao: string
  quilometragem: number | null
  placa: string
  chassi: string
  codigoMotor: string
  observacoes: string
  criadoEm: Instante
  atualizadoEm: Instante
  demonstracao?: boolean
}

export interface Aplicacao {
  id: ID
  marca: string
  modelo: string
  motor: string
  anoInicial: string
  anoFinal: string
  /** Catálogo, código OEM ou conferência que sustenta a aplicação. */
  fonte: string
  verificada: boolean
}

export interface Peca {
  id: ID
  nome: string
  categoriaId: ID
  subcategoria: string
  codigoInterno: string
  codigoOEM: string
  codigoFabricante: string
  marca: string
  descricao: string
  aplicacao: string
  aplicacoes: Aplicacao[]
  unidade: string
  medida: string
  rosca: string
  diametro: string
  custo: number | null
  preco: number | null
  fornecedorId: ID
  observacoes: string
  /** Nomes populares e termos de busca. */
  sinonimos: string
  temFoto: boolean
  /** Verdadeiro para itens que vieram com o aplicativo. */
  base: boolean
  usos: number
  criadoEm: Instante
  atualizadoEm: Instante
}

export interface Servico {
  id: ID
  nome: string
  descricao: string
  categoriaId: ID
  tempoMinutos: number | null
  preco: number | null
  observacoes: string
  sinonimos: string
  base: boolean
  usos: number
  criadoEm: Instante
  atualizadoEm: Instante
}

export type TipoCatalogo = 'peca' | 'servico'

export interface Categoria {
  id: ID
  tipo: TipoCatalogo
  nome: string
  /** Prefixo do código interno das peças, por exemplo MOT. */
  prefixo: string
  icone: string
  subcategorias: string[]
  ordem: number
  base: boolean
}

export interface Fornecedor {
  id: ID
  nome: string
  telefone: string
  whatsapp: string
  email: string
  observacoes: string
  criadoEm: Instante
  atualizadoEm: Instante
}

export type TipoDesconto = 'percentual' | 'valor'

/** Percentual em centésimos de ponto ou valor em centavos, conforme o tipo. */
export interface Desconto {
  tipo: TipoDesconto
  quantia: number
}

export type BaseDesconto = 'tudo' | 'pecas' | 'servicos'

export interface DescontoGeral extends Desconto {
  base: BaseDesconto
}

export interface ItemOrcamento {
  id: ID
  tipo: TipoCatalogo
  /** Item do catálogo que deu origem à linha; vazio em itens avulsos. */
  catalogoId: ID
  descricao: string
  codigo: string
  marca: string
  unidade: string
  quantidade: number
  unitario: number
  desconto: Desconto | null
  /** Interno: nunca vai para o documento do cliente. */
  custo: number | null
}

export type StatusOrcamento =
  | 'elaboracao'
  | 'enviado'
  | 'aguardando'
  | 'aprovado'
  | 'recusado'
  | 'concluido'
  | 'cancelado'

export interface RegistroStatus {
  status: StatusOrcamento
  em: Instante
  nota?: string
}

export type DadosCliente = Pick<
  Cliente,
  'nome' | 'documento' | 'telefone' | 'whatsapp' | 'email' | 'endereco'
>
export type DadosVeiculo = Pick<
  Veiculo,
  | 'marca'
  | 'modelo'
  | 'versao'
  | 'anoFabricacao'
  | 'anoModelo'
  | 'motorizacao'
  | 'cilindrada'
  | 'combustivel'
  | 'transmissao'
  | 'quilometragem'
  | 'placa'
>

export interface CondicoesOrcamento {
  validadeDias: number
  prazo: string
  pagamento: string
  garantia: string
  observacoes: string
}

/** Linha do documento do cliente: por construção, não existe campo de custo aqui. */
export interface LinhaDocumento {
  descricao: string
  codigo: string
  marca: string
  unidade: string
  quantidade: number
  unitario: number
  bruto: number
  desconto: number
  /** Texto do desconto, por exemplo "10%". */
  descontoRotulo: string
  total: number
}

/** Tudo o que o cliente vê. É congelado a cada versão emitida. */
export interface DocumentoOrcamento {
  numero: number
  versao: number
  emissao: DataLocal
  validade: DataLocal
  empresa: Empresa
  cliente: DadosCliente
  veiculo: DadosVeiculo | null
  pecas: LinhaDocumento[]
  servicos: LinhaDocumento[]
  totais: {
    pecas: number
    servicos: number
    subtotal: number
    descontoItens: number
    descontoGeral: number
    descontoGeralRotulo: string
    descontoTotal: number
    total: number
  }
  condicoes: CondicoesOrcamento
  mensagem: string
  frase: string
  demonstracao: boolean
}

export interface VersaoOrcamento {
  versao: number
  emitidaEm: Instante
  /** Preenchido quando a imagem sai do aplicativo; a partir daí a versão é imutável. */
  exportadaEm?: Instante
  assinatura: string
  documento: DocumentoOrcamento
  /** Interno. */
  custo: number
}

export interface Orcamento {
  id: ID
  numero: number
  status: StatusOrcamento
  criadoEm: Instante
  atualizadoEm: Instante
  /** Data da última versão emitida; enquanto não há versão, a data de criação. */
  data: DataLocal
  clienteId: ID
  veiculoId: ID
  cliente: DadosCliente | null
  veiculo: DadosVeiculo | null
  itens: ItemOrcamento[]
  desconto: DescontoGeral | null
  condicoes: CondicoesOrcamento
  /** Resumo gravado para listas e indicadores. */
  total: number
  versoes: VersaoOrcamento[]
  historico: RegistroStatus[]
  etapa: number
  duplicadoDe?: number
  demonstracao?: boolean
}

export type ModoMargem = 'markup' | 'margem'

export interface Configuracoes {
  id: 'app'
  empresa: Empresa
  logotipo: { modo: 'horizontal' | 'assinatura' | 'emblema' | 'proprio'; imagem: string }
  cores: { destaque: string; documento: 'claro' | 'grafite' }
  orcamento: {
    validadeDias: number
    pagamento: string
    garantia: string
    mensagem: string
    frase: string
    proximoNumero: number
    /** Mostra o código das peças na imagem do cliente. */
    mostrarCodigo: boolean
  }
  precos: {
    margem: number | null
    modo: ModoMargem
    horaTecnica: number | null
  }
  configuradoEm?: Instante
}
