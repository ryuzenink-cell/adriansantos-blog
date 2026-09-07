import type { Env } from './_lib/db';
import {
  loadPublishedPosts,
  renderHomeBody,
  renderSiteError,
  renderSitePage,
} from './_lib/site-pages';

export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const posts = await loadPublishedPosts(env);
    return await renderSitePage(env, request, {
      title: 'AdrianSantos.blog',
      description: 'Artigos técnicos de Adrian Santos sobre Engenharia de Software, estudos, carreira e projetos.',
      canonicalPath: '/',
      language: 'pt-BR',
      body: renderHomeBody(posts),
    });
  } catch {
    return renderSiteError();
  }
};
