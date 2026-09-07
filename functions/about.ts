import type { Env } from './_lib/db';
import { renderAboutBody, renderSiteError, renderSitePage } from './_lib/site-pages';

export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  const url = new URL(request.url);
  if (url.pathname.endsWith('/')) {
    url.pathname = '/about';
    return Response.redirect(url.toString(), 308);
  }

  try {
    return await renderSitePage(env, request, {
      title: 'Sobre | AdrianSantos.blog',
      description: 'Sobre Adrian Santos, seus estudos em Engenharia de Software, artigos técnicos e projetos.',
      canonicalPath: '/about',
      language: 'pt-BR',
      body: renderAboutBody(),
    });
  } catch {
    return renderSiteError();
  }
};
