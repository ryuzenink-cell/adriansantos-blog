import type { Env } from '../_lib/db';
import { renderPricingCalculatorBody, renderSiteError, renderSitePage } from '../_lib/site-pages';

export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  const url = new URL(request.url);
  if (url.pathname.endsWith('/')) {
    url.pathname = '/apps/pricing-calculator';
    return Response.redirect(url.toString(), 308);
  }

  try {
    return await renderSitePage(env, request, {
      title: 'Freelance Project Pricing Calculator | AdrianSantos.blog',
      description: 'Calculate a sustainable freelance project price in USD from your income goal, expenses, billable hours, fees, and target profit margin.',
      canonicalPath: '/apps/pricing-calculator',
      language: 'en',
      body: renderPricingCalculatorBody(),
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Freelance Project Pricing Calculator',
        url: 'https://adriansantos.blog/apps/pricing-calculator',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        author: {
          '@type': 'Person',
          name: 'Adrian Santos',
        },
      },
    });
  } catch {
    return renderSiteError();
  }
};
