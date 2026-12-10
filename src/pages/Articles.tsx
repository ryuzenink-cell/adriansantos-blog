import { useEffect, useMemo, useState } from 'react';
import { Layout } from '../components/Layout';
import { PostArchive } from '../components/PostArchive';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { api } from '../services/api';
import { getBrowserLanguage, postsForLanguage } from '../utils/languagePreference';
import type { Post } from '../types';

const PER_PAGE = 15;

export function Articles() {
  const language = getBrowserLanguage();
  const isPt = language === 'pt';
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const visiblePosts = useMemo(() => postsForLanguage(posts, language), [posts, language]);
  const { page, totalPages, pageItems, setPage } = usePagination(visiblePosts, PER_PAGE);

  useDocumentMeta({
    title: isPt ? 'Artigos | AdrianSantos.blog' : 'Articles | AdrianSantos.blog',
    description: isPt
      ? 'Arquivo completo de artigos de Adrian Santos sobre Engenharia de Software, projetos e carreira.'
      : 'Complete archive of Adrian Santos articles about software engineering, projects, and career.',
    canonicalPath: '/posts',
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

  return (
    <Layout language={language}>
      <section className="home-section" aria-labelledby="articles-title">
        <div className="section-heading">
          <h1 id="articles-title">{isPt ? 'Todos os artigos' : 'All articles'}</h1>
          {!loading && !error && <span>{visiblePosts.length}</span>}
        </div>
        {loading ? (
          <p className="archive__empty" role="status">
            {isPt ? 'Carregando artigos...' : 'Loading articles...'}
          </p>
        ) : error ? (
          <p className="archive__empty archive__empty--error" role="alert">
            {isPt ? 'Não foi possível carregar os artigos.' : 'The articles could not be loaded.'}
          </p>
        ) : (
          <>
            <PostArchive posts={pageItems} language={language} />
            <Pagination page={page} totalPages={totalPages} language={language} onChange={setPage} />
          </>
        )}
      </section>
    </Layout>
  );
}
