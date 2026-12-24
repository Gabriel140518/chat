/** Reduz fotos antes de gravar, para o banco local continuar leve. */
export async function reduzirImagem(arquivo: Blob, maximo: number, tipo: 'image/jpeg' | 'image/png'): Promise<string> {
  const url = URL.createObjectURL(arquivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const escala = Math.min(1, maximo / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * escala))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * escala))
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const dados = canvas.toDataURL(tipo, 0.84)
    canvas.width = canvas.height = 0
    return dados
  } finally {
    URL.revokeObjectURL(url)
  }
}
