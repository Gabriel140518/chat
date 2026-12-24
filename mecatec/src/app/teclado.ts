/** Acompanha o teclado do iPhone, que cobre a página em vez de redimensioná-la. */
export function acompanharTeclado() {
  const visivel = window.visualViewport
  if (!visivel) return
  const raiz = document.documentElement
  let quadro = 0
  const medir = () => {
    cancelAnimationFrame(quadro)
    quadro = requestAnimationFrame(() => {
      // O zoom de pinça também muda estas medidas, mas não é teclado.
      if (visivel.scale > 1.01) return
      const coberto = Math.max(0, Math.round(window.innerHeight - visivel.height - visivel.offsetTop))
      raiz.style.setProperty('--teclado', `${coberto}px`)
      raiz.style.setProperty('--altura-visivel', `${Math.round(visivel.height)}px`)
      raiz.toggleAttribute('data-teclado', window.innerHeight - visivel.height > 120)
    })
  }
  visivel.addEventListener('resize', medir)
  visivel.addEventListener('scroll', medir)
  medir()
}
