import type { Language } from '../types';
import { POST_ALTERNATE_PAIRS } from '../../shared/post-alternates';

export interface ClientPostAlternate {
  language: Language;
  hreflang: 'en' | 'pt-BR';
  slug: string;
  path: string;
}

interface AlternateSource {
  slug: string;
  language: Language;
  translation_slug?: string;
  translation_language?: string;
}

const toAlternate = (language: Language, slug: string): ClientPostAlternate => ({
  language,
  hreflang: language === 'pt' ? 'pt-BR' : 'en',
  slug,
  path: `/posts/${slug}`,
});

/** Versões PT/EN do post: ligação do admin (translation_slug) ou pares antigos fixos. */
export function getPostAlternates(post: AlternateSource): ClientPostAlternate[] {
  if (post.translation_slug) {
    const other: Language = post.translation_language === 'pt' || post.translation_language === 'en'
      ? post.translation_language
      : post.language === 'pt' ? 'en' : 'pt';
    return [toAlternate(post.language, post.slug), toAlternate(other, post.translation_slug)];
  }
  const pair = POST_ALTERNATE_PAIRS.find((candidate) => candidate.en === post.slug || candidate.pt === post.slug);
  if (!pair) return [];
  return [toAlternate('pt', pair.pt), toAlternate('en', pair.en)];
}
