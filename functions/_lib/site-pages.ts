import type { Env } from './db';
import { publicPostFilter } from './db';
import { fetchIndexShell } from './pages-shell';
import {
  AUTHOR_NAME,
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGE_ALT,
  SITE_NAME,
  SITE_URL,
  escapeAttr,
  escapeHtml,
  formatDisplayDate,
} from './seo';

export interface ArchivePost {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  language: string;
  published_at: string | null;
  created_at: string;
}

interface PageOptions {
  title: string;
  description: string;
  canonicalPath: string;
  language: 'en' | 'pt-BR';
  body: string;
  structuredData?: Record<string, unknown>;
}

export type SiteLanguage = 'pt' | 'en';

/**
 * Idioma do visitante pelo cabeçalho Accept-Language (o mesmo que o navegador
 * expõe em navigator.languages): o primeiro idioma listado começando com "pt"
 * → português; qualquer outro (ou ausente, como em robôs) → inglês.
 */
export function requestLanguage(request: Request): SiteLanguage {
  const first = (request.headers.get('accept-language') ?? '').split(',')[0]?.trim().toLowerCase() ?? '';
  return first.startsWith('pt') ? 'pt' : 'en';
}

/** Posts no idioma escolhido; se não houver nenhum, todos (página nunca vazia). */
export function postsForLanguage(posts: ArchivePost[], language: SiteLanguage): ArchivePost[] {
  const matching = posts.filter((post) => post.language === language);
  return matching.length > 0 ? matching : posts;
}

export async function loadPublishedPosts(env: Env): Promise<ArchivePost[]> {
  const { results } = await env.DB.prepare(
    `SELECT id, title, slug, excerpt, language, published_at, created_at
       FROM posts
      WHERE ${publicPostFilter()}
      ORDER BY COALESCE(published_at, created_at) DESC`,
  ).all<ArchivePost>();
  return results;
}

function renderHeader(language: 'pt' | 'en' = 'pt'): string {
  const articles = language === 'en' ? 'Articles' : 'Artigos';
  const about = language === 'en' ? 'About' : 'Sobre';
  const search = language === 'en' ? 'Search' : 'Busca';
  return (
    `<header class="site-header"><div class="site-header__inner">` +
    `<a href="/" class="site-brand">${escapeHtml(SITE_NAME)}</a>` +
    `<nav class="site-nav site-nav--server" aria-label="${language === 'en' ? 'Primary navigation' : 'Navegação principal'}">` +
    `<a href="/apps" class="site-nav__link">Apps</a>` +
    `<a href="/posts" class="site-nav__link">${articles}</a>` +
    `<a href="/about" class="site-nav__link">${about}</a>` +
    `<a href="/search" class="site-nav__link">${search}</a>` +
    `</nav></div></header>`
  );
}

function renderFooter(language: 'pt' | 'en' = 'pt'): string {
  return (
    `<footer class="site-footer"><p>© ${new Date().getFullYear()} ${escapeHtml(AUTHOR_NAME)}</p>` +
    `<nav class="site-footer__links" aria-label="${language === 'en' ? 'Footer navigation' : 'Navegação do rodapé'}">` +
    `<a href="/apps">Apps</a><a href="/posts">${language === 'en' ? 'Articles' : 'Artigos'}</a><a href="/about">${language === 'en' ? 'About' : 'Sobre'}</a>` +
    `</nav></footer>`
  );
}

function renderPostList(posts: ArchivePost[], language: 'pt' | 'en'): string {
  const selected = posts.filter((post) => post.language === language);
  if (selected.length === 0) return '<p class="archive__empty">Nenhum artigo publicado.</p>';
  return (
    `<ul class="archive__list">` +
    selected.map((post) => {
      const date = post.published_at || post.created_at;
      const displayDate = formatDisplayDate(date, language);
      return (
        `<li class="archive__item">` +
        `<a href="/posts/${encodeURIComponent(post.slug)}" class="archive__link">${escapeHtml(post.title)}</a>` +
        (displayDate
          ? `<time datetime="${escapeAttr(date)}">${escapeHtml(displayDate)}</time>`
          : '') +
        `</li>`
      );
    }).join('') +
    `</ul>`
  );
}

function pageFrame(content: string, language: 'pt' | 'en' = 'pt', wide = false): string {
  return (
    `<div class="page"><a href="#main-content" class="skip-link">${language === 'en' ? 'Skip to content' : 'Pular para o conteúdo'}</a>` +
    renderHeader(language) +
    `<div class="page__body"><main id="main-content" class="page__main${wide ? ' page__main--wide' : ''}" tabindex="-1">${content}</main></div>` +
    renderFooter(language) +
    `</div>`
  );
}

const HOME_PER_PAGE = 6;

function renderLatest(posts: ArchivePost[], language: SiteLanguage): string {
  const isPt = language === 'pt';
  const latest = posts.slice(0, HOME_PER_PAGE);
  const items = latest.map((post) => {
    const date = post.published_at || post.created_at;
    const lang = post.language === 'en' ? 'en' : 'pt';
    const displayDate = formatDisplayDate(date, lang);
    return (
      `<article class="post-card">` +
      `<div class="post-card__meta">` +
      (displayDate ? `<time datetime="${escapeAttr(date)}">${escapeHtml(displayDate)}</time>` : '') +
      `<span class="post__lang">${escapeHtml(post.language.toUpperCase())}</span></div>` +
      `<h3 class="post-card__title"><a href="/posts/${encodeURIComponent(post.slug)}">${escapeHtml(post.title)}</a></h3>` +
      (post.excerpt ? `<p class="post-card__excerpt">${escapeHtml(post.excerpt)}</p>` : '') +
      `</article>`
    );
  }).join('');
  const more = posts.length > HOME_PER_PAGE
    ? `<nav class="pagination"><a class="pagination__button" href="/posts">${isPt ? 'Ver todos os artigos →' : 'See all articles →'}</a></nav>`
    : '';
  return (
    `<section class="home-section home-section--first" aria-labelledby="server-articles-title">` +
    `<div class="section-heading"><h2 id="server-articles-title">${isPt ? 'Artigos' : 'Articles'}</h2><span>${posts.length}</span></div>` +
    (latest.length > 0
      ? `<div class="post-cards">${items}</div>${more}`
      : `<p class="archive__empty">${isPt ? 'Ainda não há artigos publicados.' : 'No articles published yet.'}</p>`) +
    `</section>`
  );
}

export function renderHomeBody(posts: ArchivePost[], language: SiteLanguage = 'pt'): string {
  return pageFrame(
    `<h1 class="visually-hidden">Adrian Santos — ${escapeHtml(SITE_NAME)}</h1>` +
    renderLatest(postsForLanguage(posts, language), language),
    language,
    true,
  );
}

export function renderArticlesBody(posts: ArchivePost[], language: SiteLanguage = 'pt'): string {
  const visible = postsForLanguage(posts, language);
  const isPt = language === 'pt';
  const listLanguage: SiteLanguage = visible.some((post) => post.language === language) ? language : (isPt ? 'en' : 'pt');
  return pageFrame(
    `<section class="home-section" aria-labelledby="server-archive-title">` +
    `<div class="section-heading"><h1 id="server-archive-title">${isPt ? 'Todos os artigos' : 'All articles'}</h1>` +
    `<span>${visible.length}</span></div>` +
    renderPostList(visible, listLanguage) +
    `</section>`,
    language,
  );
}

export function renderAboutBody(): string {
  return pageFrame(
    `<article class="prose prose--page profile-page">` +
    `<h1>Sobre</h1>` +
    `<p class="profile-page__lead">Sou Adrian Santos. Estudo e trabalho com Engenharia de Software, desenvolvo projetos e escrevo sobre o que aprendo durante esse processo.</p>` +
    `<p>Uso este blog como um registro prático de estudos, decisões técnicas, desenvolvimento de carreira e projetos que transformam ideias em software funcional.</p>` +
    `<h2>O que você encontra aqui</h2>` +
    `<ul><li>Engenharia de Software e arquitetura</li><li>Estudos técnicos e aprendizados</li>` +
    `<li>Projetos e decisões de implementação</li><li>Carreira e prática profissional</li></ul>` +
    `</article>`,
  );
}

export function renderAppsBody(): string {
  return pageFrame(
    `<header class="apps-header"><p class="apps-header__eyebrow">Practical tools</p>` +
    `<h1>Apps</h1><p>Small tools built to make everyday business decisions clearer.</p></header>` +
    `<section class="apps-list" aria-label="Available apps"><article class="app-card">` +
    `<div class="app-card__body"><p class="app-card__status">Available</p>` +
    `<h2>Freelance Project Pricing Calculator</h2>` +
    `<p>Estimate a sustainable project price from your income goal, costs, capacity, fees, and target margin.</p></div>` +
    `<a href="/apps/pricing-calculator" class="app-card__link">Open calculator →</a>` +
    `</article></section>`,
    'en',
  );
}

export function renderPricingCalculatorBody(): string {
  return pageFrame(
    `<article class="pricing-app"><a href="/apps" class="apps-back">← All apps</a>` +
    `<header class="pricing-app__header"><p class="apps-header__eyebrow">Free calculator</p>` +
    `<h1>Freelance Project Pricing Calculator</h1>` +
    `<p>Find a sustainable price based on your business costs, available time, fees, and profit target.</p></header>` +
    `<div class="pricing-workspace"><form class="pricing-form"><div class="pricing-panel__heading"><h2>Your numbers</h2></div>` +
    `<div class="pricing-fields">` +
    `<label class="pricing-field"><span>Desired monthly income</span><input type="number" value="5000"></label>` +
    `<label class="pricing-field"><span>Monthly business expenses</span><input type="number" value="500"></label>` +
    `<label class="pricing-field"><span>Billable hours per month</span><input type="number" value="80"></label>` +
    `<label class="pricing-field"><span>Estimated project hours</span><input type="number" value="20"></label>` +
    `<label class="pricing-field"><span>Fees and taxes (%)</span><input type="number" value="5"></label>` +
    `<label class="pricing-field"><span>Target profit margin (%)</span><input type="number" value="20"></label>` +
    `</div></form><section class="pricing-results"><p class="pricing-results__label">Recommended project price</p>` +
    `<p class="pricing-results__total">$1,809.21</p><p class="pricing-results__note">USD · before any project-specific costs</p></section></div>` +
    `<aside class="pricing-toolkit"><div><p class="pricing-toolkit__eyebrow">Go beyond the cost formula</p>` +
    `<h2>Build a complete pricing strategy</h2><p>Compare market benchmarks, customer value, break-even, and Safe, Target, and Premium scenarios.</p></div>` +
    `<a href="https://adriansantosbfx.gumroad.com/l/pricing-toolkit?utm_source=adriansantos_blog&amp;utm_medium=pricing_calculator&amp;utm_campaign=pricing_toolkit" class="btn btn--primary">Get the Pricing Toolkit ↗</a></aside>` +
    `</article>`,
    'en',
  );
}

export async function renderSitePage(
  env: Env,
  request: Request,
  options: PageOptions,
): Promise<Response> {
  const shell = await fetchIndexShell(env, request);
  if (!shell.ok) throw new Error('Unable to load the application shell.');

  const canonical = `${SITE_URL}${options.canonicalPath}`;
  const structuredData = options.structuredData
    ? JSON.stringify(options.structuredData).replace(/</g, '\\u003c')
    : null;
  const rewriter = new HTMLRewriter()
    .on('head', {
      element(el) {
        if (structuredData) {
          el.append(`<script type="application/ld+json">${structuredData}</script>`, { html: true });
        }
      },
    })
    .on('html', {
      element(el) {
        el.setAttribute('lang', options.language);
      },
    })
    .on('title', {
      element(el) {
        el.setInnerContent(options.title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute('content', options.description);
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute('href', canonical);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute('content', options.title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute('content', options.description);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute('content', canonical);
      },
    })
    .on('meta[property="og:locale"]', {
      element(el) {
        el.setAttribute('content', options.language === 'pt-BR' ? 'pt_BR' : 'en_US');
      },
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute('content', DEFAULT_OG_IMAGE);
      },
    })
    .on('meta[property="og:image:alt"]', {
      element(el) {
        el.setAttribute('content', DEFAULT_OG_IMAGE_ALT);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute('content', options.title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute('content', options.description);
      },
    })
    .on('#root', {
      element(el) {
        el.setInnerContent(options.body, { html: true });
      },
    });

  const transformed = rewriter.transform(shell);
  return new Response(transformed.body, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
      // O conteúdo da home e de /posts depende do idioma do visitante.
      vary: 'Accept-Language',
    },
  });
}

export function renderSiteError(): Response {
  return new Response(
    '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="robots" content="noindex"><title>Service unavailable</title></head><body><h1>Service unavailable</h1></body></html>',
    {
      status: 503,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex',
      },
    },
  );
}
