import { type CategoriaPecas, grupo } from '../modelo'

const NOTA_DOT = 'Absorve umidade: usar embalagem lacrada e respeitar o prazo de troca.'

export const FREIOS: CategoriaPecas = {
  id: 'cat-freios', prefixo: 'FRE', nome: 'Sistema de freios', icone: 'freios',
  grupos: [
    grupo('Pastilhas', 'Freio a disco', [
      ['Pastilha de freio dianteira', 'jg', 'Jogo para o eixo dianteiro. Conferir formato, sistema da pinça e sensor de desgaste.', 'pastilha dianteira lona disco'],
      ['Pastilha de freio traseira', 'jg', 'Jogo para o eixo traseiro. Conferir freio de estacionamento integrado.', 'pastilha traseira'],
      ['Sensor de desgaste da pastilha', 'un', 'Aciona aviso no painel.', 'sensor pastilha'],
      ['Kit de fixação da pastilha', 'kit', 'Molas, pinos e grampos antirruído.', 'mola pino pastilha antirruido'],
    ]),
    grupo('Discos de freio', 'Freio a disco', [
      ['Disco de freio dianteiro ventilado', 'un', 'Trocar aos pares. Conferir diâmetro, espessura mínima e número de furos.', 'disco dianteiro'],
      ['Disco de freio dianteiro sólido', 'un', 'Trocar aos pares. Conferir diâmetro, espessura mínima e número de furos.', 'disco dianteiro solido'],
      ['Disco de freio traseiro', 'un', 'Trocar aos pares. Conferir versão com cubo ou tambor interno.', 'disco traseiro'],
      ['Par de discos de freio dianteiros', 'par', 'Conjunto para o eixo dianteiro.', 'discos dianteiros'],
      ['Par de discos de freio traseiros', 'par', 'Conjunto para o eixo traseiro.', 'discos traseiros'],
      ['Defletor do disco de freio', 'un', 'Chapa de proteção contra detritos.', 'espelho protetor disco'],
    ]),
    grupo('Tambores', 'Freio a tambor', [
      ['Tambor de freio traseiro', 'un', 'Conferir diâmetro máximo gravado e furação.', 'tambor campana'],
      ['Tambor de freio com cubo', 'un', 'Conjunto com alojamento de rolamento.', 'tambor cubo campana'],
    ]),
    grupo('Sapatas e lonas', 'Freio a tambor', [
      ['Sapata de freio com lona', 'jg', 'Jogo para o eixo traseiro. Conferir diâmetro e largura.', 'patim lona sapata'],
      ['Kit de reparo da sapata', 'kit', 'Molas, travas e pinos.', 'mola sapata patim kit'],
      ['Regulador automático do freio', 'un', 'Compensa o desgaste da lona. Informar o lado.', 'regulador catraca sapata'],
      ['Espelho do freio traseiro', 'un', 'Base de fixação das sapatas.', 'prato espelho freio'],
    ]),
    grupo('Cilindros de freio', 'Acionamento hidráulico', [
      ['Cilindro de roda', 'un', 'Conferir diâmetro do êmbolo. Vazamento contamina as lonas.', 'burrinho cilindro roda'],
      ['Cilindro mestre de freio', 'un', 'Conferir diâmetro e número de saídas. Sangrar todo o sistema após a troca.', 'cilindro mestre burrinho mestre'],
      ['Reparo do cilindro mestre', 'kit', 'Gaxetas e vedações.', 'reparo cilindro mestre'],
      ['Reservatório do fluido de freio', 'un', 'Reservatório com sensor de nível.', 'reservatorio freio'],
      ['Válvula equalizadora de frenagem', 'un', 'Limita a pressão no eixo traseiro.', 'proporcionadora equalizadora sensivel carga'],
    ]),
    grupo('Servo-freio', 'Assistência de frenagem', [
      ['Servo-freio', 'un', 'Pedal duro com o motor ligado pode indicar falha.', 'hidrovacuo servo'],
      ['Válvula de retenção do servo-freio', 'un', 'Mantém o vácuo no servo.', 'valvula hidrovacuo'],
      ['Mangueira de vácuo do servo-freio', 'un', 'Liga o servo ao coletor ou à bomba de vácuo.', 'mangueira hidrovacuo'],
    ]),
    grupo('Pinças de freio', 'Freio a disco', [
      ['Pinça de freio dianteira', 'un', 'Conferir lado e diâmetro do êmbolo.', 'caliper pinca dianteira'],
      ['Pinça de freio traseira', 'un', 'Conferir lado e acionamento do freio de estacionamento.', 'caliper pinca traseira'],
      ['Reparo da pinça de freio', 'kit', 'Vedações e guarda-pó do êmbolo.', 'reparo pinca anel guarda po'],
      ['Pino guia da pinça', 'kit', 'Pinos deslizantes com coifas.', 'pino deslizante pinca'],
      ['Êmbolo da pinça de freio', 'un', 'Pistão da pinça. Conferir diâmetro.', 'pistao pinca'],
      ['Parafuso sangrador', 'un', 'Conferir rosca. Capa de proteção evita travamento.', 'sangrador freio'],
    ]),
    grupo('Flexíveis e tubos', 'Linha hidráulica', [
      ['Flexível de freio dianteiro', 'un', 'Conferir comprimento e terminais. Trocar se houver trincas ou inchaço.', 'mangueira freio flexivel'],
      ['Flexível de freio traseiro', 'un', 'Conferir comprimento e terminais.', 'mangueira freio flexivel'],
      ['Tubo rígido de freio', 'm', 'Tubo metálico para linha hidráulica. Diâmetro externo mais comum: 4,75 mm.', 'cano freio tubo', { diametro: '4,75 mm' }],
      ['Porca do tubo de freio', 'un', 'Niple de fixação do tubo. Conferir rosca e tipo de flange.', 'niple conexao tubo freio'],
    ]),
    grupo('ABS e estabilidade', 'Controle eletrônico de frenagem', [
      ['Sensor de ABS dianteiro', 'un', 'Conferir lado, comprimento do cabo e conector.', 'sensor roda abs'],
      ['Sensor de ABS traseiro', 'un', 'Conferir lado, comprimento do cabo e conector.', 'sensor roda abs'],
      ['Anel dentado do ABS', 'un', 'Conferir número de dentes e diâmetro.', 'roda fonica abs reluctor'],
      ['Módulo do ABS', 'un', 'Unidade eletrônica. Pode exigir codificação.', 'central abs modulo'],
      ['Unidade hidráulica do ABS', 'un', 'Conjunto de válvulas e bomba. Exige sangria com equipamento.', 'bomba abs hcu'],
    ]),
    grupo('Fluidos de freio', 'Linha hidráulica', [
      ['Fluido de freio DOT 3', 'fr', `Fluido à base de glicol. ${NOTA_DOT}`, 'oleo freio dot3', { medida: 'DOT 3' }],
      ['Fluido de freio DOT 4', 'fr', `Fluido à base de glicol. ${NOTA_DOT}`, 'oleo freio dot4', { medida: 'DOT 4' }],
      ['Fluido de freio DOT 4 de baixa viscosidade', 'fr', `Indicado para sistemas com ABS e controle de estabilidade que o especificam. ${NOTA_DOT}`, 'dot4 lv esp', { medida: 'DOT 4 LV' }],
      ['Fluido de freio DOT 5.1', 'fr', `Fluido à base de glicol. Não confundir com DOT 5, que é de silicone. ${NOTA_DOT}`, 'oleo freio dot5.1', { medida: 'DOT 5.1' }],
      ['Limpador de freios em spray', 'fr', 'Remove óleo e pó de discos, tambores e pinças.', 'limpa freio spray'],
    ]),
    grupo('Freio de estacionamento', 'Freio de mão', [
      ['Cabo do freio de mão', 'un', 'Conferir comprimento e lado.', 'cabo estacionamento'],
      ['Alavanca do freio de mão', 'un', 'Conjunto com catraca.', 'alavanca estacionamento'],
      ['Atuador elétrico do freio de estacionamento', 'un', 'Motor montado na pinça. Exige equipamento para recolher o êmbolo.', 'epb freio eletronico'],
      ['Interruptor da luz de freio', 'un', 'Aciona as luzes ao pisar no pedal.', 'cebolinha freio interruptor pedal'],
    ]),
  ],
}
