import type { Language } from '../types';

interface PaginationProps {
  page: number;
  totalPages: number;
  language: Language;
  onChange: (page: number) => void;
}

/**
 * Paginação simples (Anterior · Página X de Y · Próxima).
 * Some quando há só uma página.
 */
export function Pagination({ page, totalPages, language, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;
  const isPt = language === 'pt';

  return (
    <nav className="pagination" aria-label={isPt ? 'Paginação' : 'Pagination'}>
      <button
        type="button"
        className="pagination__button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
      >
        ← {isPt ? 'Anterior' : 'Previous'}
      </button>
      <span className="pagination__status" aria-live="polite">
        {isPt ? `Página ${page} de ${totalPages}` : `Page ${page} of ${totalPages}`}
      </span>
      <button
        type="button"
        className="pagination__button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
      >
        {isPt ? 'Próxima' : 'Next'} →
      </button>
    </nav>
  );
}
