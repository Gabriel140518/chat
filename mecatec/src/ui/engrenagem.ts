/** Contorno de engrenagem em grade de 24 unidades, com furo central. */
export function caminhoDeEngrenagem(dentes = 8, externo = 10.2, interno = 7.4, furo = 3.2): string {
  const passo = (Math.PI * 2) / dentes
  const ponto = (r: number, a: number) => `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`
  const contorno = Array.from({ length: dentes }, (_, i) => i * passo).flatMap((a) => [
    ponto(interno, a - passo * 0.3), ponto(externo, a - passo * 0.17), ponto(externo, a + passo * 0.17), ponto(interno, a + passo * 0.3),
  ])
  const circulo = furo ? `M${12 + furo} 12a${furo} ${furo} 0 1 0-${2 * furo} 0a${furo} ${furo} 0 1 0 ${2 * furo} 0` : ''
  return `M${contorno.join('L')}Z${circulo}`
}
