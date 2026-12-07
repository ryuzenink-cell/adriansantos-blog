import { postUrl } from './seo';
import { POST_ALTERNATE_PAIRS, type PostAlternatePair } from '../../shared/post-alternates';

export type AlternateLanguage = 'en' | 'pt-BR';

export interface PostAlternate {
  language: AlternateLanguage;
  slug: string;
  url: string;
}

/** O mínimo que precisamos saber de um post para montar as versões PT/EN. */
export interface AlternateSource {
  slug: string;
  language: string;
  /** Slug da tradução PUBLICADA (vem do LEFT JOIN em posts.translation_id). */
  translation_slug?: string | null;
  translation_language?: string | null;
}

const PAIR_BY_SLUG = new Map<string, PostAlternatePair>();
for (const pair of POST_ALTERNATE_PAIRS) {
  PAIR_BY_SLUG.set(pair.en, pair);
  PAIR_BY_SLUG.set(pair.pt, pair);
}

const toAlternateLanguage = (language: string): AlternateLanguage => (language === 'pt' ? 'pt-BR' : 'en');

/**
 * Versões PT/EN de um post. A fonte principal é a ligação feita no admin
 * (posts.translation_id). Os pares fixos em shared/post-alternates.ts ficam só
 * como reserva, para o caso de a migração ainda não ter rodado.
 */
export function getPostAlternates(post: AlternateSource): PostAlternate[] {
  if (post.translation_slug) {
    const translationLanguage = post.translation_language || (post.language === 'pt' ? 'en' : 'pt');
    return [
      { language: toAlternateLanguage(post.language), slug: post.slug, url: postUrl(post.slug) },
      { language: toAlternateLanguage(translationLanguage), slug: post.translation_slug, url: postUrl(post.translation_slug) },
    ];
  }
  const pair = PAIR_BY_SLUG.get(post.slug);
  if (!pair) return [];
  return [
    { language: 'pt-BR', slug: pair.pt, url: postUrl(pair.pt) },
    { language: 'en', slug: pair.en, url: postUrl(pair.en) },
  ];
}

export function getTranslatedPost(post: AlternateSource): PostAlternate | undefined {
  return getPostAlternates(post).find((alternate) => alternate.slug !== post.slug);
}
