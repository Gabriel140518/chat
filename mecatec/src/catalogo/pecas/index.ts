import type { CategoriaPecas } from '../modelo'
import { ALIMENTACAO } from './alimentacao'
import { ARREFECIMENTO } from './arrefecimento'
import { CONEXOES } from './conexoes'
import { DIESEL } from './diesel'
import { ELETRICA } from './eletrica'
import { FREIOS } from './freios'
import { MOTOR } from './motor'
import { SUSPENSAO } from './suspensao'
import { TRANSMISSAO } from './transmissao'

export const CATALOGO_PECAS: CategoriaPecas[] = [MOTOR, ALIMENTACAO, DIESEL, ARREFECIMENTO, TRANSMISSAO, SUSPENSAO, FREIOS, ELETRICA, CONEXOES]
