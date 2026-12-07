import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Layout } from '../components/Layout';
import { Pagination } from '../components/Pagination';
import { api } from '../services/api';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { formatLongDate } from '../utils/date';
import { usePagination } from '../hooks/usePagination';
import { useCardsPerPage } from '../hooks/useCardsPerPage';
import {
  getLanguagePreference,
  preferenceAfterSelection,
  saveLanguagePreference,
  type LanguageFilter,
  type LanguagePreference,
} from '../utils/languagePreference';
import type { Language, Post } from '../types';

const COPY = {
  en: {
    articles: 'Articles',
    all: 'All',
    loading: 'Loading articles...',
    error: 'The articles could not be loaded. Please try again in a moment.',
    empty: 'No published articles match this language yet.',
    viewAll: 'View articles in all languages',
  },
  pt: {
    articles: 'Artigos',
    all: 'Todos',
    loading: 'Carregando artigos...',
    error: 'Não foi possível carregar os artigos. Tente novamente em instantes.',
    empty: 'Ainda não há artigos publicados neste idioma.',
    viewAll: 'Ver artigos em todos os idiomas',
  },
} satisfies Record<Language, Record<string, string>>;

export function Home() {
  const [preference, setPreference] = useState<LanguagePreference>(getLanguagePreference);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const copy = COPY[preference.interfaceLanguage];

  useDocumentMeta({
    title: 'AdrianSantos.blog',
    description: preference.interfaceLanguage === 'pt'
      ? 'Artigos técnicos de Adrian Santos sobre Engenharia de Software, estudos, carreira e projetos.'
      : 'Technical articles by Adrian Santos on software engineering, study, career, and projects.',
    canonicalPath: '/',
    language: preference.interfaceLanguage,
  });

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


  const filtered = useMemo(
    () => preference.filter === 'all'
      ? posts
      : posts.filter((post) => post.language === preference.filter),
    [posts, preference.filter],
  );
  const perPage = useCardsPerPage();
  const { page, totalPages, pageItems, setPage } = usePagination(filtered, perPage);
  const counts = useMemo(() => ({
    all: posts.length,
    pt: posts.filter((post) => post.language === 'pt').length,
    en: posts.filter((post) => post.language === 'en').length,
  }), [posts]);

  const changeLanguage = (filter: LanguageFilter) => {
    const next = preferenceAfterSelection(preference, filter);
    setPreference(next);
    saveLanguagePreference(next);
    setPage(1);
  };

  return (
    <Layout language={preference.interfaceLanguage} mainClassName="page__main--wide">
      <h1 className="visually-hidden">Adrian Santos — AdrianSantos.blog</h1>

      <div className="language-filter" role="group" aria-label={preference.interfaceLanguage === 'pt' ? 'Filtrar por idioma' : 'Filter by language'}>
        {(['all', 'pt', 'en'] as const).map((filter) => (
          <button
            key={filter}
            type="button"
            className={`language-filter__button${preference.filter === filter ? ' language-filter__button--active' : ''}`}
            aria-pressed={preference.filter === filter}
            onClick={() => changeLanguage(filter)}
          >
            <span>{filter === 'all' ? copy.all : filter.toUpperCase()}</span>
            {!loading && <span className="language-filter__count">{counts[filter]}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="archive__empty" role="status">{copy.loading}</p>
      ) : error ? (
        <p className="archive__empty archive__empty--error" role="alert">{copy.error}</p>
      ) : filtered.length === 0 ? (
        <div className="archive__empty">
          <p>{copy.empty}</p>
          {preference.filter !== 'all' && (
            <button type="button" className="text-button" onClick={() => changeLanguage('all')}>
              {copy.viewAll}
            </button>
          )}
        </div>
      ) : (
        <section id="articles" className="home-section home-section--first" aria-labelledby="articles-title">
          <div className="section-heading">
            <h2 id="articles-title">{copy.articles}</h2>
            <span>{filtered.length}</span>
          </div>
          <div className="post-cards">
            {pageItems.map((post) => (
              <article key={post.id} className="post-card">
                <div className="post-card__meta">
                  {post.published_at && <time dateTime={post.published_at}>{formatLongDate(post.published_at, preference.interfaceLanguage)}</time>}
                  <span className="post__lang">{post.language.toUpperCase()}</span>
                </div>
                <h3 className="post-card__title">
                  <Link to={`/posts/${post.slug}`}>{post.title}</Link>
                </h3>
                {post.excerpt && <p className="post-card__excerpt">{post.excerpt}</p>}
                {post.tags.length > 0 && (
                  <ul className="post__tags post__tags--compact post-card__tags" aria-label="Tags">
                    {post.tags.slice(0, 3).map((tag) => <li key={tag} className="post__tag">#{tag}</li>)}
                  </ul>
                )}
              </article>
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            language={preference.interfaceLanguage}
            onChange={setPage}
          />
        </section>
      )}
    </Layout>
  );
}
