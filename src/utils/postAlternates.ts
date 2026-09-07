import type { Language } from '../types';
import { POST_ALTERNATE_PAIRS } from '../../shared/post-alternates';

export interface ClientPostAlternate {
  language: Language;
  hreflang: 'en' | 'pt-BR';
  slug: string;
  path: string;
}

export function getPostAlternates(slug: string): ClientPostAlternate[] {
  const pair = POST_ALTERNATE_PAIRS.find((candidate) => candidate.en === slug || candidate.pt === slug);
  if (!pair) return [];
  return [
    { language: 'pt', hreflang: 'pt-BR', slug: pair.pt, path: `/posts/${pair.pt}` },
    { language: 'en', hreflang: 'en', slug: pair.en, path: `/posts/${pair.en}` },
  ];
}
