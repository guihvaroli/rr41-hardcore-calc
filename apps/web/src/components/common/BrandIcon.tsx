import type { AppTheme } from '../../hooks/useTheme';

interface BrandIconProps {
  theme: AppTheme;
  className?: string;
}

/**
 * Ícone exclusivo do RR 4.1 Hardcore Live Calc:
 * - Light: Game Boy clássico fundido com uma Pokébola (tampa vermelho pastel, linhas pretas, fundo neve)
 * - Dark: Game Boy preto fosco fundido com uma Ultra Ball (faixa H dourada, botão central, detalhes vermelhos)
 */
export function BrandIcon({ theme, className = 'h-9 w-9' }: BrandIconProps) {
  if (theme === 'light') {
    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="PokéBall Game Boy"
      >
        {/* Corpo do Game Boy com canto inferior direito chanfrado (clássico DMG-01) */}
        <path
          d="M8 3.5H32C33.38 3.5 34.5 4.62 34.5 6V30.5L28.5 36.5H8C6.62 36.5 5.5 35.38 5.5 34V6C5.5 4.62 6.62 3.5 8 3.5Z"
          fill="#FAF9F5"
          stroke="#18181B"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />

        {/* Metade superior da Pokébola integrada na área da tela */}
        <path
          d="M9.5 18.5V9.5C9.5 8.12 10.62 7 12 7H28C29.38 7 30.5 8.12 30.5 9.5V18.5H9.5Z"
          fill="#DF6B6B"
          stroke="#18181B"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Metade inferior da tela Pokébola */}
        <path
          d="M9.5 18.5H30.5V21C30.5 22.1 29.6 23 28.5 23H11.5C10.4 23 9.5 22.1 9.5 21V18.5Z"
          fill="#FFFFFF"
          stroke="#18181B"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Faixa central da Pokébola */}
        <line
          x1="9.5"
          y1="18.5"
          x2="30.5"
          y2="18.5"
          stroke="#18181B"
          strokeWidth="2.2"
        />
        {/* Botão central da Pokébola */}
        <circle
          cx="20"
          cy="18.5"
          r="3.2"
          fill="#FFFFFF"
          stroke="#18181B"
          strokeWidth="1.9"
        />
        <circle cx="20" cy="18.5" r="1.15" fill="#DF6B6B" />

        {/* D-Pad do Game Boy */}
        <path
          d="M12.5 26.8V32.2M9.8 29.5H15.2"
          stroke="#18181B"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* Botões A e B em vermelho pastel */}
        <circle cx="25.2" cy="30.6" r="1.75" fill="#DF6B6B" stroke="#18181B" strokeWidth="1.2" />
        <circle cx="29.4" cy="28.3" r="1.75" fill="#DF6B6B" stroke="#18181B" strokeWidth="1.2" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Ultra Ball Game Boy"
    >
      {/* Corpo do Game Boy preto fosco */}
      <path
        d="M8 3.5H32C33.38 3.5 34.5 4.62 34.5 6V30.5L28.5 36.5H8C6.62 36.5 5.5 35.38 5.5 34V6C5.5 4.62 6.62 3.5 8 3.5Z"
        fill="#1B1B1E"
        stroke="#52525B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Metade superior Ultra Ball (preto escuro com faixas H douradas) */}
      <path
        d="M9.5 18.5V9.5C9.5 8.12 10.62 7 12 7H28C29.38 7 30.5 8.12 30.5 9.5V18.5H9.5Z"
        fill="#111113"
        stroke="#52525B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Faixas características em H da Ultra Ball */}
      <path
        d="M13.5 7.5V14.5H16.5V11H23.5V14.5H26.5V7.5"
        stroke="#EAB308"
        strokeWidth="2.1"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />

      {/* Metade inferior da tela Ultra Ball */}
      <path
        d="M9.5 18.5H30.5V21C30.5 22.1 29.6 23 28.5 23H11.5C10.4 23 9.5 22.1 9.5 21V18.5Z"
        fill="#E4E4E7"
        stroke="#52525B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Divisória central */}
      <line
        x1="9.5"
        y1="18.5"
        x2="30.5"
        y2="18.5"
        stroke="#111113"
        strokeWidth="2.4"
      />
      {/* Botão central da Ultra Ball */}
      <circle
        cx="20"
        cy="18.5"
        r="3.2"
        fill="#F4F4F5"
        stroke="#111113"
        strokeWidth="1.9"
      />
      <circle cx="20" cy="18.5" r="1.2" fill="#EAB308" />

      {/* LED power amarelo */}
      <circle cx="7.7" cy="12" r="0.9" fill="#EAB308" />

      {/* D-Pad */}
      <path
        d="M12.5 26.8V32.2M9.8 29.5H15.2"
        stroke="#D4D4D8"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Botões A e B em amarelo Ultra Ball */}
      <circle cx="25.2" cy="30.6" r="1.8" fill="#EAB308" />
      <circle cx="29.4" cy="28.3" r="1.8" fill="#EAB308" />
    </svg>
  );
}
