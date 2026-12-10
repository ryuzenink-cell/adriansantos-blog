import type { Language } from '../types';

/**
 * Idioma do blog = idioma do navegador/sistema do visitante.
 * Português (pt, pt-BR, pt-PT…) → posts em português; qualquer outro → inglês.
 * Não há mais seletor de idioma nem preferência salva.
 */
export function getBrowserLanguage(): Language {
  if (typeof navigator === 'undefined') return 'en';
  const preferred = navigator.languages?.[0] ?? navigator.language ?? '';
  return preferred.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

/**
 * Posts no idioma do visitante. Se ainda não houver nenhum post nesse idioma,
 * mostra todos, para a página não ficar vazia.
 */
export function postsForLanguage<T extends { language: string }>(posts: T[], language: Language): T[] {
  const matching = posts.filter((post) => post.language === language);
  return matching.length > 0 ? matching : posts;
}

// Limpa as chaves do antigo seletor de idioma (best-effort, uma vez por carga).
if (typeof window !== 'undefined') {
  try {
    ['adriansantos.blog.languageFilter', 'adriansantos.blog.interfaceLanguage', 'adriansantos_blog_lang']
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage indisponível (modo privado estrito): nada a limpar.
  }
}
