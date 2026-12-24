import { type CategoriaPecas, grupo, type LinhaPeca } from '../modelo'

/** Cores padronizadas dos fusíveis de lâmina (ISO 8820). */
const LAMINA: [string, string][] = [
  ['3 A', 'violeta'], ['5 A', 'bege'], ['7,5 A', 'marrom'], ['10 A', 'vermelho'], ['15 A', 'azul'],
  ['20 A', 'amarelo'], ['25 A', 'transparente'], ['30 A', 'verde'], ['40 A', 'laranja'],
]
const MAXI: [string, string][] = [['20 A', 'amarelo'], ['30 A', 'verde'], ['40 A', 'laranja'], ['50 A', 'vermelho'], ['60 A', 'azul'], ['70 A', 'marrom'], ['80 A', 'transparente']]

const fusivel = (tipo: string, sinonimos: string) => ([corrente, cor]: [string, string]): LinhaPeca => [
  `Fusível ${tipo} ${corrente}`, 'un', `Corpo ${cor}. Substituir sempre pela mesma corrente e investigar a causa da queima.`, `${sinonimos} ${cor}`, { medida: corrente },
]

const lampada = (nome: string, potencia: string, uso: string, sinonimos = ''): LinhaPeca => [
  `Lâmpada ${nome} 12 V ${potencia}`, 'un', uso, `${nome.startsWith('H') ? 'farol ' : ''}${sinonimos}`.trim(), { medida: potencia },
]

const bateria = (ah: number): LinhaPeca => [
  `Bateria 12 V ${ah} Ah`, 'un', 'Conferir posição dos polos, dimensões e corrente de partida (CCA). Recolher a bateria usada.', 'bateria carro acumulador', { medida: `${ah} Ah` },
]

const cabo = (bitola: string, uso: string): LinhaPeca => [
  `Cabo elétrico automotivo ${bitola} mm²`, 'm', uso, 'fio cabo flexivel fiacao', { medida: `${bitola} mm²`, diametro: `${bitola} mm²` },
]

export const ELETRICA: CategoriaPecas = {
  id: 'cat-eletrica', prefixo: 'ELE', nome: 'Elétrica e eletrônica', icone: 'eletrica',
  grupos: [
    grupo('Alternadores', 'Sistema de carga', [
      ['Alternador', 'un', 'Conferir corrente nominal, polia e conector.', 'alternador gerador carga'],
      ['Alternador remanufaturado', 'un', 'Conjunto recondicionado, com garantia do fornecedor.', 'alternador recondicionado'],
      ['Placa retificadora do alternador', 'un', 'Ponte de diodos.', 'mesa retificadora ponte diodo'],
      ['Rolamento do alternador', 'un', 'Conferir código gravado.', 'rolamento alternador'],
      ['Jogo de escovas do alternador', 'jg', 'Escovas com ou sem porta-escovas.', 'carvao escova alternador'],
      ['Rotor do alternador', 'un', 'Verificar resistência e isolamento.', 'rotor induzido alternador'],
      ['Estator do alternador', 'un', 'Verificar continuidade entre fases.', 'estator bobina alternador'],
      ['Polia do alternador', 'un', 'Conferir número de canais e diâmetro.', 'polia alternador'],
    ]),
    grupo('Motores de partida', 'Sistema de partida', [
      ['Motor de partida', 'un', 'Conferir número de dentes, potência e fixação.', 'arranque motor partida'],
      ['Motor de partida remanufaturado', 'un', 'Conjunto recondicionado, com garantia do fornecedor.', 'arranque recondicionado'],
      ['Automático do motor de partida', 'un', 'Solenoide de engate e contato.', 'solenoide automatico chave magnetica'],
      ['Impulsor do motor de partida', 'un', 'Pinhão com roda livre. Conferir número de dentes.', 'bendix impulsor'],
      ['Jogo de escovas do motor de partida', 'jg', 'Escovas com ou sem suporte.', 'carvao escova arranque'],
      ['Induzido do motor de partida', 'un', 'Verificar coletor e isolamento.', 'induzido arranque'],
      ['Bucha do motor de partida', 'jg', 'Buchas de apoio do induzido.', 'bucha arranque'],
    ]),
    grupo('Baterias', 'Armazenamento de energia', [
      ...[40, 45, 50, 60, 70, 80, 90, 100].map(bateria),
      ['Bateria 12 V EFB para start-stop', 'un', 'Usar a tecnologia original do veículo. Pode exigir registro na central.', 'bateria efb start stop'],
      ['Bateria 12 V AGM para start-stop', 'un', 'Usar a tecnologia original do veículo. Pode exigir registro na central.', 'bateria agm start stop'],
      ['Terminal de bateria positivo', 'un', 'Conferir bitola do cabo.', 'terminal polo borne'],
      ['Terminal de bateria negativo', 'un', 'Conferir bitola do cabo.', 'terminal polo borne'],
      ['Cabo de bateria positivo', 'un', 'Conferir comprimento e bitola.', 'cabo positivo'],
      ['Cabo de aterramento', 'un', 'Cabo entre bateria, carroceria e motor. Mau contato gera falhas variadas.', 'cabo massa terra negativo malha'],
      ['Sensor de carga da bateria', 'un', 'Mede corrente e temperatura no polo negativo.', 'ibs sensor bateria'],
    ]),
    grupo('Reguladores de tensão', 'Sistema de carga', [
      ['Regulador de tensão do alternador', 'un', 'Conferir tensão de regulagem e encaixe.', 'regulador voltagem alternador'],
      ['Regulador de tensão com comunicação digital', 'un', 'Regulador comandado pela central, por protocolo LIN ou sinal modulado.', 'regulador lin alternador inteligente'],
    ]),
    grupo('Relés', 'Comando de cargas elétricas', [
      ['Relé auxiliar 4 terminais 12 V 40 A', 'un', 'Contato normalmente aberto. Terminais 30, 85, 86 e 87.', 'rele auxiliar 4 pinos', { medida: '40 A' }],
      ['Relé auxiliar 5 terminais 12 V 40 A', 'un', 'Contato reversor. Terminais 30, 85, 86, 87 e 87a.', 'rele auxiliar 5 pinos reversor', { medida: '40 A' }],
      ['Microrrelé 12 V 20 A', 'un', 'Relé compacto de caixa de fusíveis.', 'mini rele micro', { medida: '20 A' }],
      ['Relé da bomba de combustível', 'un', 'Conferir número e esquema gravado.', 'rele bomba'],
      ['Relé do eletroventilador', 'un', 'Conferir corrente.', 'rele ventoinha'],
      ['Relé do limpador de para-brisa', 'un', 'Relé temporizador.', 'rele temporizador limpador'],
      ['Relé de seta', 'un', 'Conferir compatibilidade com lâmpadas de LED.', 'rele pisca'],
      ['Soquete para relé', 'un', 'Base com terminais e chicote.', 'soquete base rele'],
    ]),
    grupo('Fusíveis', 'Proteção de circuitos', [
      ...LAMINA.map(fusivel('de lâmina', 'fusivel ato atc')),
      ...LAMINA.slice(1, 8).map(fusivel('mini de lâmina', 'fusivel mini apm')),
      ...MAXI.map(fusivel('maxi', 'fusivel maxi')),
      ['Porta-fusível', 'un', 'Suporte de linha com cabo.', 'porta fusivel'],
      ['Caixa de fusíveis', 'un', 'Central elétrica com ou sem módulo integrado.', 'caixa fusivel bsi bcm'],
    ]),
    grupo('Chicotes', 'Distribuição elétrica', [
      ['Chicote do motor', 'un', 'Conferir versão da central e dos conectores.', 'chicote injecao'],
      ['Chicote dos bicos injetores', 'un', 'Chicote interno ou externo dos injetores.', 'chicote injetor'],
      ['Chicote do alternador e partida', 'un', 'Cabos principais de carga e partida.', 'chicote alternador'],
      ['Chicote da porta', 'un', 'Rompimento na dobra é falha comum.', 'chicote porta sanfona'],
      ['Chicote do farol', 'un', 'Conectores e fiação do farol.', 'chicote farol'],
      ['Chicote para reboque', 'un', 'Ligação de tomada de reboque.', 'chicote engate tomada'],
      ['Tubo corrugado para chicote', 'm', 'Proteção da fiação.', 'conduite corrugado'],
    ]),
    grupo('Conectores elétricos', 'Reparo de chicotes', [
      ...['2', '3', '4', '6'].map((n): LinhaPeca => [`Conector automotivo selado ${n} vias`, 'un', 'Conjunto macho e fêmea com terminais e vedações.', 'plug superseal conector vias', { medida: `${n} vias` }]),
      ['Conector do sensor de rotação', 'un', 'Plugue de reparo com chicote curto.', 'plug soquete ckp'],
      ['Conector da sonda lambda', 'un', 'Plugue de reparo com chicote curto.', 'plug soquete sonda'],
      ['Conector da bobina de ignição', 'un', 'Plugue de reparo com chicote curto.', 'plug soquete bobina'],
      ['Soquete da lâmpada do farol', 'un', 'Conector cerâmico ou plástico. Derretimento indica mau contato.', 'soquete h4 h7 farol'],
      ['Emenda selada termorretrátil', 'un', 'Luva com solda e adesivo. Conferir bitola.', 'emenda solder termo retratil'],
    ]),
    grupo('Terminais elétricos', 'Montagem de chicotes', [
      ['Terminal olhal para parafuso M5', 'un', 'Conferir bitola do cabo.', 'terminal olhal', { medida: 'M5' }],
      ['Terminal olhal para parafuso M6', 'un', 'Conferir bitola do cabo.', 'terminal olhal', { medida: 'M6' }],
      ['Terminal olhal para parafuso M8', 'un', 'Conferir bitola do cabo.', 'terminal olhal', { medida: 'M8' }],
      ['Terminal olhal para parafuso M10', 'un', 'Conferir bitola do cabo.', 'terminal olhal', { medida: 'M10' }],
      ['Terminal faston fêmea 6,3 mm', 'un', 'Terminal de encaixe para relés e interruptores.', 'faston femea', { medida: '6,3 mm' }],
      ['Terminal faston macho 6,3 mm', 'un', 'Terminal de encaixe.', 'faston macho', { medida: '6,3 mm' }],
      ['Terminal faston fêmea 4,8 mm', 'un', 'Terminal de encaixe para circuitos leves.', 'faston femea', { medida: '4,8 mm' }],
      ['Luva termorretrátil', 'm', 'Isolamento de emendas. Informar diâmetro.', 'termo retratil espaguete'],
      ['Fita isolante automotiva', 'un', 'Fita para chicotes resistente a calor.', 'fita isolante tecido'],
    ]),
    grupo('Cabos elétricos', 'Fiação automotiva', [
      cabo('0,5', 'Sinais e sensores.'), cabo('0,75', 'Sinais e iluminação interna.'), cabo('1,0', 'Iluminação e comandos.'), cabo('1,5', 'Lanternas e acessórios.'),
      cabo('2,5', 'Faróis e cargas médias.'), cabo('4,0', 'Ventoinhas e cargas maiores.'), cabo('6,0', 'Alimentação de caixas de fusíveis.'), cabo('10', 'Alimentação principal.'),
      cabo('16', 'Carga e aterramento.'), cabo('25', 'Bateria e partida.'),
    ]),
    grupo('Sensores elétricos', 'Medição e segurança', [
      ['Sensor de estacionamento', 'un', 'Conferir cor, diâmetro e conector.', 'sensor re para-choque ultrassom'],
      ['Kit de sensor de estacionamento', 'kit', 'Sensores, módulo e sinalizador.', 'kit sensor re'],
      ['Sensor de chuva e luz', 'un', 'Montado no para-brisa.', 'sensor chuva crepuscular'],
      ['Sensor de impacto do airbag', 'un', 'Componente de segurança. Seguir o procedimento da montadora.', 'sensor colisao airbag'],
      ['Sensor de ângulo da direção', 'un', 'Exige calibração após a troca.', 'sas sensor volante'],
      ['Sensor de ABS universal de reparo', 'un', 'Conferir tipo ativo ou passivo antes de aplicar.', 'sensor abs roda'],
      ['Sensor de pressão dos pneus', 'un', 'Conferir frequência. Exige programação.', 'tpms sensor pneu'],
    ]),
    grupo('Atuadores elétricos', 'Comandos elétricos', [
      ['Atuador da trava da porta', 'un', 'Motor de travamento. Conferir número de fios.', 'motor trava eletrica'],
      ['Fechadura elétrica da porta', 'un', 'Conjunto com trava e microinterruptores.', 'fechadura porta'],
      ['Atuador da caixa de ar', 'un', 'Motor das portinholas de ventilação.', 'motor ar condicionado portinhola'],
      ['Bomba do lavador de para-brisa', 'un', 'Conferir número de saídas.', 'bombinha esguicho lavador'],
      ['Buzina', 'un', 'Conferir tom e conector.', 'buzina'],
    ]),
    grupo('Módulos e centrais', 'Gerenciamento eletrônico', [
      ['Central eletrônica do motor', 'un', 'Conferir número da peça e do programa. Exige codificação e, em muitos casos, imobilizador.', 'ecu ecm modulo injecao centralina'],
      ['Reparo da central eletrônica', 'un', 'Serviço especializado de componente. Solicitar laudo.', 'conserto ecu modulo'],
      ['Módulo de conforto', 'un', 'Controla travas, vidros e luzes.', 'bcm modulo carroceria'],
      ['Módulo de ignição', 'un', 'Comando das bobinas em sistemas separados.', 'modulo ignicao'],
      ['Módulo do airbag', 'un', 'Componente de segurança. Seguir o procedimento da montadora.', 'modulo airbag srs'],
      ['Módulo do vidro elétrico', 'un', 'Conferir função antiesmagamento.', 'modulo vidro'],
      ['Antena do imobilizador', 'un', 'Leitura do transponder da chave.', 'antena imobilizador'],
    ]),
    grupo('Bobinas de ignição', 'Sistema de ignição', [
      ['Bobina de ignição individual', 'un', 'Uma por cilindro. Trocar as velas junto quando estiverem gastas.', 'bobina caneta cop'],
      ['Bobina de ignição dupla', 'un', 'Conferir número de pinos e saídas.', 'bobina dis centelha perdida'],
      ['Bobina de ignição asfáltica', 'un', 'Sistemas com distribuidor.', 'bobina platinado distribuidor'],
      ['Distribuidor de ignição', 'un', 'Conferir tipo de sensor e avanço.', 'distribuidor'],
      ['Tampa do distribuidor', 'un', 'Verificar trincas e oxidação.', 'tampa distribuidor'],
      ['Rotor do distribuidor', 'un', 'Conferir valor da resistência interna.', 'rotor cachimbo distribuidor'],
      ['Platinado e condensador', 'kit', 'Sistemas de ignição convencional.', 'platinado condensador'],
    ]),
    grupo('Velas de ignição', 'Sistema de ignição', [
      ['Vela de ignição convencional', 'un', 'Conferir grau térmico, rosca e folga dos eletrodos.', 'vela ignicao niquel'],
      ['Vela de ignição de irídio', 'un', 'Maior durabilidade. Não ajustar a folga sem ferramenta própria.', 'vela iridium'],
      ['Vela de ignição de platina', 'un', 'Conferir grau térmico e aplicação.', 'vela platina'],
      ['Jogo de velas de ignição', 'jg', 'Conjunto para todos os cilindros.', 'velas jogo'],
    ]),
    grupo('Cabos de ignição', 'Sistema de ignição', [
      ['Jogo de cabos de ignição', 'jg', 'Conferir comprimento e resistência.', 'cabo vela'],
      ['Cabo da bobina', 'un', 'Ligação entre bobina e distribuidor.', 'cabo bobina'],
      ['Cachimbo da vela', 'jg', 'Terminal isolador da vela.', 'cachimbo terminal vela'],
    ]),
    grupo('Interruptores', 'Comandos internos', [
      ['Interruptor do vidro elétrico', 'un', 'Conferir número de teclas e pinos.', 'botao vidro'],
      ['Interruptor de luzes', 'un', 'Botão de faróis e lanternas.', 'botao farol'],
      ['Interruptor do pisca-alerta', 'un', 'Conferir pinos.', 'botao alerta'],
      ['Interruptor do ar-condicionado', 'un', 'Conferir pinos e iluminação.', 'botao ac'],
      ['Interruptor da porta', 'un', 'Aciona a luz interna.', 'cebolinha porta luz teto'],
    ]),
    grupo('Chaves', 'Comandos da coluna e ignição', [
      ['Chave de seta', 'un', 'Alavanca de setas e farol.', 'chave seta alavanca'],
      ['Chave do limpador', 'un', 'Alavanca do limpador e lavador.', 'chave limpador alavanca'],
      ['Comutador de ignição', 'un', 'Parte elétrica da ignição.', 'comutador partida miolo'],
      ['Cilindro de ignição com chaves', 'un', 'Conjunto mecânico. Pode exigir programação.', 'miolo ignicao'],
      ['Chave codificada', 'un', 'Exige programação do transponder.', 'chave canivete transponder telecomando'],
      ['Fita do airbag', 'un', 'Contato espiral do volante. Exige centralização.', 'cinta airbag hard disk clock spring'],
    ]),
    grupo('Lâmpadas', 'Iluminação', [
      lampada('H1', '55 W', 'Farol alto ou auxiliar. Não tocar no vidro.'),
      lampada('H3', '55 W', 'Farol auxiliar. Não tocar no vidro.', 'milha neblina'),
      lampada('H4', '60/55 W', 'Farol alto e baixo na mesma lâmpada. Não tocar no vidro.'),
      lampada('H7', '55 W', 'Farol alto ou baixo. Não tocar no vidro.'),
      lampada('H8', '35 W', 'Farol de neblina. Não tocar no vidro.', 'neblina'),
      lampada('H11', '55 W', 'Farol baixo ou neblina. Não tocar no vidro.', 'neblina'),
      lampada('HB3', '60 W', 'Farol alto, base 9005.', '9005'),
      lampada('HB4', '51 W', 'Farol baixo ou neblina, base 9006.', '9006'),
      lampada('P21W', '21 W', 'Um polo, para ré, freio ou seta.', '1 polo freio re'),
      lampada('P21/5W', '21/5 W', 'Dois polos, para freio e lanterna.', '2 polos freio lanterna'),
      lampada('PY21W', '21 W', 'Âmbar, para setas.', 'ambar pisca seta'),
      lampada('W5W', '5 W', 'Base de vidro, para lanternas e placa.', 'pingo t10 esmagada lanterna'),
      lampada('W16W', '16 W', 'Base de vidro, para ré e freio.', 't15 esmagada'),
      lampada('W21W', '21 W', 'Base de vidro, para freio e ré.', 't20 esmagada'),
      lampada('W21/5W', '21/5 W', 'Base de vidro de dois filamentos.', 't20 esmagada 2 polos'),
      lampada('R5W', '5 W', 'Base metálica, para lanternas.', '67 lanterna'),
      lampada('T4W', '4 W', 'Base metálica pequena, para lanterna de posição.', '69 lanterna'),
      lampada('C5W', '5 W', 'Tubular, para placa e luz de teto. Conferir comprimento.', 'torpedo teto placa'),
      ['Farol dianteiro', 'un', 'Conferir lado, tipo de lâmpada e regulagem.', 'farol'],
      ['Lanterna traseira', 'un', 'Conferir lado e versão.', 'lanterna sinaleira'],
      ['Lâmpada de xenônio', 'un', 'Conferir base e temperatura de cor. Verificar legalidade da aplicação.', 'xenon d1s d2s'],
    ]),
    grupo('Motores elétricos', 'Conforto e visibilidade', [
      ['Motor do limpador de para-brisa', 'un', 'Conferir número de pinos e fixação.', 'motor limpador'],
      ['Motor do limpador traseiro', 'un', 'Conferir eixo e fixação.', 'motor limpador vigia'],
      ['Mecanismo do limpador de para-brisa', 'un', 'Braços e articulações.', 'galhada limpador'],
      ['Motor do vidro elétrico', 'un', 'Conferir lado e número de dentes.', 'motor vidro'],
      ['Máquina do vidro elétrico', 'un', 'Mecanismo com ou sem motor.', 'maquina vidro elevador'],
      ['Motor da ventilação interna', 'un', 'Conferir sentido de giro.', 'ventilador interno ar forcado'],
      ['Resistência da ventilação interna', 'un', 'Falha elimina algumas velocidades.', 'resistor ventilador interno'],
      ['Palheta do limpador', 'par', 'Conferir comprimento e encaixe.', 'palheta borracha limpador'],
    ]),
  ],
}
