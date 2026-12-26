const canal = (valor: number) => {
  const c = valor / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function luminancia(cor: string) {
  const partes = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(cor)
  if (!partes) throw new Error(`Cor fora do formato #rrggbb: ${cor}`)
  const [r, g, b] = partes.slice(1).map((parte) => canal(parseInt(parte, 16))) as [
    number,
    number,
    number,
  ]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Razão de contraste da WCAG 2.2, de 1 a 21. */
export function contraste(a: string, b: string) {
  const [clara, escura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number]
  return (clara + 0.05) / (escura + 0.05)
}
