import type { Env } from '../_lib/db';
import {
  loadPublishedPosts,
  renderArticlesBody,
  renderSiteError,
  renderSitePage,
  requestLanguage,
} from '../_lib/site-pages';

export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  const url = new URL(request.url);
  if (url.pathname.endsWith('/')) {
    url.pathname = '/posts';
    return Response.redirect(url.toString(), 308);
  }

  const language = requestLanguage(request);
  const isPt = language === 'pt';
  try {
    const posts = await loadPublishedPosts(env);
    return await renderSitePage(env, request, {
      title: isPt ? 'Artigos | AdrianSantos.blog' : 'Articles | AdrianSantos.blog',
      description: isPt
        ? 'Arquivo completo de artigos de Adrian Santos sobre Engenharia de Software, projetos e carreira.'
        : 'Complete archive of Adrian Santos articles about software engineering, projects, and career.',
      canonicalPath: '/posts',
      language: isPt ? 'pt-BR' : 'en',
      body: renderArticlesBody(posts, language),
    });
  } catch {
    return renderSiteError();
  }
};
