import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Layout } from '../components/Layout';
import { api } from '../services/api';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { formatLongDate } from '../utils/date';
import { getBrowserLanguage, postsForLanguage } from '../utils/languagePreference';
import type { Post } from '../types';

const COPY = {
  en: {
    title: 'Search',
    placeholder: 'Search by title, summary, or tag',
    inputLabel: 'Search articles',
    button: 'Search',
    loading: 'Loading articles...',
    error: 'The articles could not be loaded. Please try again in a moment.',
    start: 'Enter a term to search the published articles.',
    noResults: 'No results for',
    oneResult: '1 result for',
    manyResults: 'results for',
  },
  pt: {
    title: 'Busca',
    placeholder: 'Busque por título, resumo ou tag',
    inputLabel: 'Buscar artigos',
    button: 'Buscar',
    loading: 'Carregando artigos...',
    error: 'Não foi possível carregar os artigos. Tente novamente em instantes.',
    start: 'Digite um termo para pesquisar nos artigos publicados.',
    noResults: 'Nenhum resultado para',
    oneResult: '1 resultado para',
    manyResults: 'resultados para',
  },
};

function searchableLanguage(post: Post): string {
  return post.language === 'pt' ? 'pt português portuguese' : 'en english inglês ingles';
}

export function Search() {
  const [params, setParams] = useSearchParams();
  const urlQuery = params.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  // Busca só nos posts do idioma do navegador (PT → português; demais → inglês).
  const language = getBrowserLanguage();
  const copy = COPY[language];

  useDocumentMeta({
    title: `${copy.title} | AdrianSantos.blog`,
    description: language === 'pt'
      ? 'Busque artigos por título, resumo ou tags no AdrianSantos.blog.'
      : 'Search AdrianSantos.blog articles by title, summary, or tags.',
    canonicalPath: '/search',
    language,
  });

  useEffect(() => setQuery(urlQuery), [urlQuery]);

  useEffect(() => {
    let active = true;
    api
      .getPublicPosts()
      .then((loadedPosts) => active && setPosts(loadedPosts))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const results = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return [];
    return postsForLanguage(posts, language).filter((post) => {
      const searchable = [
        post.title,
        post.excerpt,
        post.tags.join(' '),
        searchableLanguage(post),
      ].join(' ').toLocaleLowerCase();
      return searchable.includes(normalizedQuery);
    });
  }, [posts, language, query]);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextQuery = query.trim();
    setParams(nextQuery ? { q: nextQuery } : {});
  };

  const trimmed = query.trim();
  const resultSummary = results.length === 1
    ? `${copy.oneResult} “${trimmed}”`
    : `${results.length} ${copy.manyResults} “${trimmed}”`;

  return (
    <Layout language={language}>
      <div className="search">
        <header className="search__header">
          <h1 className="search__title">{copy.title}</h1>
        </header>

        <form className="search__form" role="search" onSubmit={onSubmit}>
          <label className="visually-hidden" htmlFor="article-search">{copy.inputLabel}</label>
          <input
            id="article-search"
            type="search"
            className="search__input"
            value={query}
            autoFocus
            placeholder={copy.placeholder}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button type="submit" className="btn btn--primary">{copy.button}</button>
        </form>

        {loading ? (
          <p className="search__state" role="status">{copy.loading}</p>
        ) : error ? (
          <p className="search__state search__state--error" role="alert">{copy.error}</p>
        ) : trimmed === '' ? (
          <p className="search__state">{copy.start}</p>
        ) : results.length === 0 ? (
          <p className="search__state">{copy.noResults} “{trimmed}”.</p>
        ) : (
          <>
            <p className="search__summary">{resultSummary}</p>
            <ul className="search__results">
              {results.map((post) => (
                <li key={post.id} className="search__result">
                  <div className="search__result-meta">
                    {post.published_at && (
                      <time dateTime={post.published_at}>{formatLongDate(post.published_at, language)}</time>
                    )}
                    <span className="post__lang">{post.language.toUpperCase()}</span>
                  </div>
                  <Link to={`/posts/${post.slug}`} className="search__result-title">
                    {post.title}
                  </Link>
                  {post.excerpt && <p className="search__result-excerpt">{post.excerpt}</p>}
                  {post.tags.length > 0 && (
                    <ul className="post__tags post__tags--compact" aria-label="Tags">
                      {post.tags.slice(0, 4).map((tag) => <li key={tag} className="post__tag">#{tag}</li>)}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Layout>
  );
}
