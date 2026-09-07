import type { Env } from '../_lib/db';
import { renderAppsBody, renderSiteError, renderSitePage } from '../_lib/site-pages';

export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  const url = new URL(request.url);
  if (url.pathname.endsWith('/')) {
    url.pathname = '/apps';
    return Response.redirect(url.toString(), 308);
  }

  try {
    return await renderSitePage(env, request, {
      title: 'Apps | AdrianSantos.blog',
      description: 'Simple, practical tools for freelancers, creators, and independent professionals.',
      canonicalPath: '/apps',
      language: 'en',
      body: renderAppsBody(),
    });
  } catch {
    return renderSiteError();
  }
};
