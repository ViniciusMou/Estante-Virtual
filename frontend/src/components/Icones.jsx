// Ícones em SVG inline: herdam a cor do texto (currentColor) e são decorativos,
// porque o botão ou link que os contém sempre tem texto ou aria-label.
function Svg({ children, tamanho = 20 }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export function IconeLivros() {
  return (
    <Svg>
      <path d="M5 4h3v16H5z" />
      <path d="M10 4h3v16h-3z" />
      <path d="m15.5 4.8 2.9-.8 3.6 15.4-2.9.8z" />
    </Svg>
  )
}

export function IconePilha() {
  return (
    <Svg>
      <path d="M4 7h16" />
      <path d="M6 12h13" />
      <path d="M4 17h15" />
    </Svg>
  )
}

export function IconeLupa() {
  return (
    <Svg>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </Svg>
  )
}

export function IconeVoltar() {
  return (
    <Svg tamanho={18}>
      <path d="m14.5 6-6 6 6 6" />
    </Svg>
  )
}

export function IconeMais({ tamanho = 22 }) {
  return (
    <Svg tamanho={tamanho}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  )
}

export function IconeCheck({ tamanho = 22 }) {
  return (
    <Svg tamanho={tamanho}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Svg>
  )
}

export function IconeFechar({ tamanho = 20 }) {
  return (
    <Svg tamanho={tamanho}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  )
}
