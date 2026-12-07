import { useEffect, useState } from 'react';

/**
 * Quantos cards cabem em uma tela, conforme a grade do CSS (.post-cards):
 *   desktop (> 1024px): 3 colunas x 2 linhas = 6
 *   tablet  (769–1024px): 2 colunas x 2 linhas = 4
 *   celular (<= 768px): 1 coluna x 3 linhas = 3
 */
const QUERIES: Array<[string, number]> = [
  ['(max-width: 768px)', 3],
  ['(max-width: 1024px)', 4],
];
const DESKTOP = 6;

function compute(): number {
  if (typeof window === 'undefined' || !window.matchMedia) return DESKTOP;
  for (const [query, perPage] of QUERIES) {
    if (window.matchMedia(query).matches) return perPage;
  }
  return DESKTOP;
}

export function useCardsPerPage(): number {
  const [perPage, setPerPage] = useState(compute);

  useEffect(() => {
    const lists = QUERIES.map(([query]) => window.matchMedia(query));
    const update = () => setPerPage(compute());
    lists.forEach((list) => list.addEventListener('change', update));
    return () => lists.forEach((list) => list.removeEventListener('change', update));
  }, []);

  return perPage;
}
