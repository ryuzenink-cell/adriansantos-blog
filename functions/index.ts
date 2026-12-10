import type { Env } from './_lib/db';
import {
  loadPublishedPosts,
  renderHomeBody,
  renderSiteError,
  renderSitePage,
  requestLanguage,
} from './_lib/site-pages';

export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  const language = requestLanguage(request);
  const isPt = language === 'pt';
  try {
    const posts = await loadPublishedPosts(env);
    return await renderSitePage(env, request, {
      title: 'AdrianSantos.blog',
      description: isPt
        ? 'Artigos técnicos de Adrian Santos sobre Engenharia de Software, estudos, carreira e projetos.'
        : 'Technical articles by Adrian Santos on software engineering, study, career, and projects.',
      canonicalPath: '/',
      language: isPt ? 'pt-BR' : 'en',
      body: renderHomeBody(posts, language),
    });
  } catch {
    return renderSiteError();
  }
};
