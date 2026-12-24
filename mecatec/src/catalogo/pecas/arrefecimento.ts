import { type CategoriaPecas, grupo } from '../modelo'

export const ARREFECIMENTO: CategoriaPecas = {
  id: 'cat-arrefecimento', prefixo: 'ARR', nome: 'Arrefecimento', icone: 'arrefecimento',
  grupos: [
    grupo('Radiadores', 'Troca de calor do motor', [
      ['Radiador de água', 'un', 'Conferir dimensões da colmeia, posição das saídas e versão com ou sem ar-condicionado.', 'radiador motor colmeia'],
      ['Radiador de água para câmbio automático', 'un', 'Versão com trocador de óleo integrado à caixa lateral.', 'radiador automatico trocador'],
      ['Caixa plástica do radiador', 'un', 'Tampa lateral com vedação, para reparo por recravação.', 'tampa lateral radiador'],
      ['Radiador do ar quente', 'un', 'Trocador do aquecimento interno. Vazamento molha o assoalho.', 'aquecedor interno radiador ar quente'],
      ['Coxim do radiador', 'jg', 'Apoios de borracha do radiador.', 'calco borracha radiador'],
      ['Bujão de dreno do radiador', 'un', 'Dreno plástico com vedação.', 'dreno torneira radiador'],
    ]),
    grupo('Reservatórios', 'Expansão do líquido', [
      ['Reservatório de expansão', 'un', 'Tanque de compensação. Fissuras aparecem com o sistema quente e pressurizado.', 'vaso expansao reservatorio agua'],
      ['Sensor de nível do reservatório', 'un', 'Avisa sobre nível baixo de líquido.', 'sensor nivel agua boia'],
      ['Suporte do reservatório de expansão', 'un', 'Fixação do reservatório.', 'suporte vaso'],
    ]),
    grupo('Bombas d’água', 'Circulação do líquido', [
      ['Bomba d’água', 'un', 'Conferir número de aletas, polia e vedação. Vazamento pelo furo de dreno indica selo gasto.', 'bomba agua arrefecimento'],
      ['Bomba d’água elétrica auxiliar', 'un', 'Circulação complementar em motores turbo e híbridos.', 'bomba agua eletrica turbo'],
      ['Junta da bomba d’água', 'un', 'Junta ou anel de vedação da bomba.', 'junta bomba agua oring'],
      ['Carcaça da bomba d’água', 'un', 'Corpo de montagem, quando separado da bomba.', 'carcaca bomba agua'],
    ]),
    grupo('Válvulas termostáticas', 'Controle de temperatura', [
      ['Válvula termostática', 'un', 'Conferir temperatura de abertura gravada na peça. Testar em água aquecida.', 'termostato valvula'],
      ['Válvula termostática com carcaça', 'un', 'Conjunto completo com vedação.', 'termostato cavalete completo'],
      ['Válvula termostática eletrônica', 'un', 'Abertura controlada pela central por meio de resistência.', 'termostato mapeado eletronico'],
      ['Carcaça da válvula termostática', 'un', 'Tampa ou cavalete de saída de água. Verificar trincas e empenamento.', 'cavalete agua carcaca flange'],
      ['Junta da válvula termostática', 'un', 'Vedação da carcaça.', 'oring termostato'],
    ]),
    grupo('Ventoinhas e eletroventiladores', 'Ventilação do radiador', [
      ['Eletroventilador completo', 'un', 'Motor, hélice e defletor. Conferir número de velocidades e potência.', 'ventoinha eletrica motor radiador'],
      ['Motor do eletroventilador', 'un', 'Motor elétrico sem hélice.', 'motor ventoinha'],
      ['Hélice da ventoinha', 'un', 'Conferir diâmetro, número de pás e sentido de giro.', 'helice radiador'],
      ['Embreagem viscosa da ventoinha', 'un', 'Acoplamento térmico, comum em picapes e diesel.', 'polia viscosa acoplamento'],
      ['Defletor do radiador', 'un', 'Direciona o ar pela colmeia.', 'defletor capa ventoinha'],
      ['Resistência do eletroventilador', 'un', 'Responsável pela primeira velocidade.', 'resistor ventoinha primeira velocidade'],
      ['Módulo de controle do eletroventilador', 'un', 'Controle eletrônico de velocidade.', 'modulo ventoinha pwm'],
    ]),
    grupo('Sensores de temperatura', 'Medição do líquido', [
      ['Sensor de temperatura da água', 'un', 'Sensor NTC lido pela central. Conferir pinos e rosca.', 'ect clt sensor motor'],
      ['Interruptor térmico do radiador', 'un', 'Cebolão que liga a ventoinha. Conferir temperatura gravada.', 'cebolao radiador interruptor'],
      ['Sensor do marcador de temperatura', 'un', 'Envia o sinal ao painel em sistemas separados.', 'cebolinha temperatura painel'],
    ]),
    grupo('Mangueiras de arrefecimento', 'Condução do líquido', [
      ['Mangueira superior do radiador', 'un', 'Mangueira conformada entre motor e radiador.', 'mangueira radiador entrada'],
      ['Mangueira inferior do radiador', 'un', 'Mangueira conformada entre radiador e bomba d’água.', 'mangueira radiador saida'],
      ['Mangueira do reservatório de expansão', 'un', 'Ligação do reservatório ao sistema.', 'mangueira vaso expansao'],
      ['Mangueira do ar quente', 'un', 'Alimentação ou retorno do radiador interno.', 'mangueira aquecedor'],
      ['Mangueira de desvio da bomba d’água', 'un', 'Circuito com termostática fechada.', 'bypass mangueira'],
      ['Mangueira de água do turbocompressor', 'un', 'Refrigeração do conjunto central da turbina.', 'mangueira agua turbina'],
    ]),
    grupo('Abraçadeiras de arrefecimento', 'Fixação de mangueiras de água', [
      ['Abraçadeira elástica para mangueira de água', 'un', 'Abraçadeira de mola, mantém o aperto com a variação de temperatura. Informar diâmetro.', 'abracadeira pressao mola'],
      ['Abraçadeira rosca sem-fim para radiador', 'un', 'Fita de aço com parafuso. Medidas detalhadas na categoria Conexões.', 'bracadeira sem fim'],
    ]),
    grupo('Tubulações de água', 'Condução rígida', [
      ['Tubo de água do motor', 'un', 'Tubo metálico ou plástico entre bomba e cabeçote.', 'cano agua tubo dagua'],
      ['Flange de água do cabeçote', 'un', 'Saída lateral ou traseira do cabeçote.', 'flange agua cachimbo'],
      ['Conexão plástica de arrefecimento', 'un', 'Conector ou derivação em T.', 'conector T agua'],
      ['Válvula do ar quente', 'un', 'Controla a passagem de líquido para o aquecedor.', 'torneira ar quente'],
    ]),
    grupo('Tampas', 'Pressurização do sistema', [
      ['Tampa do reservatório de expansão', 'un', 'Conferir pressão gravada. Tampa sem vedação causa superaquecimento.', 'tampa vaso'],
      ['Tampa do radiador', 'un', 'Conferir pressão gravada e profundidade da vedação.', 'tampa radiador pressao'],
    ]),
    grupo('Aditivos e líquidos', 'Proteção contra corrosão e fervura', [
      ['Aditivo de radiador orgânico concentrado', 'L', 'Tecnologia orgânica (OAT). Diluir em água desmineralizada na proporção do manual.', 'etilenoglicol anticongelante oat'],
      ['Aditivo de radiador inorgânico concentrado', 'L', 'Tecnologia com silicatos, para sistemas que a especificam. Não misturar tipos diferentes.', 'etilenoglicol iat'],
      ['Aditivo de radiador pronto para uso', 'L', 'Mistura já diluída.', 'liquido arrefecimento pronto'],
      ['Água desmineralizada', 'L', 'Usada na diluição do aditivo concentrado.', 'agua destilada deionizada'],
      ['Limpador do sistema de arrefecimento', 'fr', 'Remove ferrugem e resíduos antes da troca do líquido.', 'limpa radiador'],
    ]),
  ],
}
