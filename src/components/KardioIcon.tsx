/**
 * Ícone do Kardio (quadro Kanban com três colunas). SVG inline para não
 * depender de rede e herdar a cor do texto via currentColor.
 */
export function KardioIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="kardio-icon"
    >
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M8 7.5v7" />
      <path d="M12 7.5v4" />
      <path d="M16 7.5v9" />
    </svg>
  );
}
