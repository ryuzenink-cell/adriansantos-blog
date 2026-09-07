import { postUrl } from './seo';
import { POST_ALTERNATE_PAIRS, type PostAlternatePair } from '../../shared/post-alternates';

export type AlternateLanguage = 'en' | 'pt-BR';

export interface PostAlternate {
  language: AlternateLanguage;
  slug: string;
  url: string;
}

const PAIR_BY_SLUG = new Map<string, PostAlternatePair>();
for (const pair of POST_ALTERNATE_PAIRS) {
  PAIR_BY_SLUG.set(pair.en, pair);
  PAIR_BY_SLUG.set(pair.pt, pair);
}

export function getPostAlternates(slug: string): PostAlternate[] {
  const pair = PAIR_BY_SLUG.get(slug);
  if (!pair) return [];
  return [
    { language: 'pt-BR', slug: pair.pt, url: postUrl(pair.pt) },
    { language: 'en', slug: pair.en, url: postUrl(pair.en) },
  ];
}

export function getTranslatedPost(slug: string): PostAlternate | undefined {
  return getPostAlternates(slug).find((alternate) => alternate.slug !== slug);
}
