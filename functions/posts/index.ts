import type { Env } from '../_lib/db';
import {
  loadPublishedPosts,
  renderArticlesBody,
  renderSiteError,
  renderSitePage,
} from '../_lib/site-pages';

export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  const url = new URL(request.url);
  if (url.pathname.endsWith('/')) {
    url.pathname = '/posts';
    return Response.redirect(url.toString(), 308);
  }

  try {
    const posts = await loadPublishedPosts(env);
    return await renderSitePage(env, request, {
      title: 'Artigos | AdrianSantos.blog',
      description: 'Arquivo completo de artigos de Adrian Santos sobre Engenharia de Software, projetos e carreira.',
      canonicalPath: '/posts',
      language: 'pt-BR',
      body: renderArticlesBody(posts),
    });
  } catch {
    return renderSiteError();
  }
};
