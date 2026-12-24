/**
 * Dados oficiais da empresa, transcritos do Certificado da Condição de
 * Microempreendedor Individual (CCMEI) fornecido, mais o telefone informado.
 *
 * O CPF do titular consta no certificado, mas não é usado pelo aplicativo e por isso
 * não está aqui. O CCMEI não traz nome fantasia: MECATEC aparece como marca e só será
 * apresentado como "nome fantasia" se a opção for ligada nas configurações.
 */
import type { Empresa } from '@/domain/tipos'

export const EMPRESA_INICIAL: Empresa = {
  nomeEmpresarial: '40.057.463 GUSTAVO DOS SANTOS CARDOSO',
  nomeFantasia: 'MECATEC',
  nomeFantasiaOficial: false,
  cnpj: '40057463000104',
  endereco: {
    cep: '39600144',
    logradouro: 'RUA FLORIANO PEIXOTO',
    numero: '611',
    complemento: '',
    bairro: 'CENTRO',
    cidade: 'ARACUAI',
    uf: 'MG',
  },
  telefone: '33999422127',
  whatsapp: '33999422127',
  email: '',
  origem: 'CCMEI',
}
