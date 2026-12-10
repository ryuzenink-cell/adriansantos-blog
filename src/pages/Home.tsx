import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Layout } from '../components/Layout';
import { Pagination } from '../components/Pagination';
import { api } from '../services/api';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { formatLongDate } from '../utils/date';
import { usePagination } from '../hooks/usePagination';
import { useCardsPerPage } from '../hooks/useCardsPerPage';
import { getBrowserLanguage, postsForLanguage } from '../utils/languagePreference';
import type { Language, Post } from '../types';

const COPY = {
  en: {
    articles: 'Articles',
    loading: 'Loading articles...',
    error: 'The articles could not be loaded. Please try again in a moment.',
    empty: 'No articles published yet.',
  },
  pt: {
    articles: 'Artigos',
    loading: 'Carregando artigos...',
    error: 'Não foi possível carregar os artigos. Tente novamente em instantes.',
    empty: 'Ainda não há artigos publicados.',
  },
} satisfies Record<Language, Record<string, string>>;

export function Home() {
  // Idioma do navegador decide quais posts aparecem (PT → português; demais → inglês).
  const language = getBrowserLanguage();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const copy = COPY[language];

  useDocumentMeta({
    title: 'AdrianSantos.blog',
    description: language === 'pt'
      ? 'Artigos técnicos de Adrian Santos sobre Engenharia de Software, estudos, carreira e projetos.'
      : 'Technical articles by Adrian Santos on software engineering, study, career, and projects.',
    canonicalPath: '/',
    language,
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


  const filtered = useMemo(() => postsForLanguage(posts, language), [posts, language]);
  const perPage = useCardsPerPage();
  const { page, totalPages, pageItems, setPage } = usePagination(filtered, perPage);

  return (
    <Layout language={language} mainClassName="page__main--wide">
      <h1 className="visually-hidden">Adrian Santos — AdrianSantos.blog</h1>

      {loading ? (
        <p className="archive__empty" role="status">{copy.loading}</p>
      ) : error ? (
        <p className="archive__empty archive__empty--error" role="alert">{copy.error}</p>
      ) : filtered.length === 0 ? (
        <p className="archive__empty">{copy.empty}</p>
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
                  {post.published_at && <time dateTime={post.published_at}>{formatLongDate(post.published_at, language)}</time>}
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
            language={language}
            onChange={setPage}
          />
        </section>
      )}
    </Layout>
  );
}
