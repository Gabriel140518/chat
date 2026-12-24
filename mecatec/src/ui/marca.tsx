/** Símbolo oficial da MECATEC, em malha de 240 por 120 (o mesmo desenho de brand/simbolo-prata.svg). */
export const SIMBOLO = {
  corpo: 'M30 0L74 0L120 46L120 90L93.75 63.75L18.75 45ZM15.84 56.642L49.722 65.112L36 120L0 120ZM210 0L166 0L120 46L120 90L146.25 63.75L221.25 45ZM224.16 56.642L190.278 65.112L204 120L240 120Z',
  farois: 'M17.906 48.376L90.082 66.42L88.86 71.31L16.684 53.266ZM222.094 48.376L149.918 66.42L151.14 71.31L223.316 53.266Z',
}

/** Símbolo em marca-d'água, na cor do texto. */
export const MarcaDagua = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 240 120" className={className} fill="currentColor" aria-hidden>
    <path d={SIMBOLO.corpo + SIMBOLO.farois} />
  </svg>
)
