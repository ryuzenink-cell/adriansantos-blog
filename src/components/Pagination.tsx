import type { Language } from '../types';

interface PaginationProps {
  page: number;
  totalPages: number;
  language: Language;
  onChange: (page: number) => void;
}

/** Números a exibir: sempre a primeira, a última e as vizinhas da atual. */
function pageItems(page: number, totalPages: number): Array<number | 'gap'> {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const items: Array<number | 'gap'> = [];
  sorted.forEach((n, index) => {
    if (index > 0 && n - sorted[index - 1] > 1) items.push('gap');
    items.push(n);
  });
  return items;
}

/**
 * Paginação numerada: ← 1 2 3 … 8 →. Some quando há só uma página.
 */
export function Pagination({ page, totalPages, language, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;
  const isPt = language === 'pt';

  return (
    <nav className="pagination" aria-label={isPt ? 'Paginação' : 'Pagination'}>
      <button
        type="button"
        className="pagination__button pagination__button--arrow"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label={isPt ? 'Página anterior' : 'Previous page'}
      >
        ←
      </button>
      <ol className="pagination__pages">
        {pageItems(page, totalPages).map((item, index) => (
          <li key={item === 'gap' ? `gap-${index}` : item}>
            {item === 'gap' ? (
              <span className="pagination__gap" aria-hidden="true">…</span>
            ) : (
              <button
                type="button"
                className={`pagination__button${item === page ? ' pagination__button--current' : ''}`}
                onClick={() => onChange(item)}
                aria-current={item === page ? 'page' : undefined}
                aria-label={isPt ? `Página ${item}` : `Page ${item}`}
              >
                {item}
              </button>
            )}
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="pagination__button pagination__button--arrow"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        aria-label={isPt ? 'Próxima página' : 'Next page'}
      >
        →
      </button>
    </nav>
  );
}
