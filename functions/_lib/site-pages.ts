import type { Env } from './db';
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
}

export async function loadPublishedPosts(env: Env): Promise<ArchivePost[]> {
  const { results } = await env.DB.prepare(
    `SELECT id, title, slug, excerpt, language, published_at, created_at
       FROM posts
      WHERE status = 'published'
      ORDER BY COALESCE(published_at, created_at) DESC`,
  ).all<ArchivePost>();
  return results;
}

function renderHeader(): string {
  return (
    `<header class="site-header"><div class="site-header__inner">` +
    `<a href="/" class="site-brand">${escapeHtml(SITE_NAME)}</a>` +
    `<nav class="site-nav site-nav--server" aria-label="Navegação principal">` +
    `<a href="/posts" class="site-nav__link">Artigos</a>` +
    `<a href="/about" class="site-nav__link">Sobre</a>` +
    `<a href="/search" class="site-nav__link">Busca</a>` +
    `</nav></div></header>`
  );
}

function renderFooter(): string {
  return (
    `<footer class="site-footer"><p>© ${new Date().getFullYear()} ${escapeHtml(AUTHOR_NAME)}</p>` +
    `<nav class="site-footer__links" aria-label="Navegação do rodapé">` +
    `<a href="/posts">Artigos</a><a href="/about">Sobre</a>` +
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

function renderArchive(posts: ArchivePost[], heading: string): string {
  return (
    `<section class="home-section" aria-labelledby="server-archive-title">` +
    `<div class="section-heading"><h2 id="server-archive-title">${escapeHtml(heading)}</h2>` +
    `<span>${posts.length}</span></div>` +
    `<section lang="pt-BR"><h3>Em português</h3>${renderPostList(posts, 'pt')}</section>` +
    `<section lang="en"><h3>In English</h3>${renderPostList(posts, 'en')}</section>` +
    `</section>`
  );
}

function pageFrame(content: string): string {
  return (
    `<div class="page"><a href="#main-content" class="skip-link">Pular para o conteúdo</a>` +
    renderHeader() +
    `<div class="page__body"><main id="main-content" class="page__main" tabindex="-1">${content}</main></div>` +
    renderFooter() +
    `</div>`
  );
}

export function renderHomeBody(posts: ArchivePost[]): string {
  return pageFrame(
    `<section class="home-intro" aria-labelledby="server-home-title">` +
    `<p class="home-intro__eyebrow">Engenharia de Software</p>` +
    `<h1 id="server-home-title" class="home-title">Adrian Santos</h1>` +
    `<p class="home-intro__description">Artigos técnicos sobre software, estudos, carreira e projetos.</p>` +
    `</section>` +
    renderArchive(posts, 'Todos os artigos'),
  );
}

export function renderArticlesBody(posts: ArchivePost[]): string {
  return pageFrame(
    `<article class="prose prose--page">` +
    `<h1>Todos os artigos</h1>` +
    `<p>Arquivo completo de artigos em português e inglês.</p>` +
    `</article>` +
    renderArchive(posts, 'Arquivo'),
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

export async function renderSitePage(
  env: Env,
  request: Request,
  options: PageOptions,
): Promise<Response> {
  const shell = await fetchIndexShell(env, request);
  if (!shell.ok) throw new Error('Unable to load the application shell.');

  const canonical = `${SITE_URL}${options.canonicalPath}`;
  const rewriter = new HTMLRewriter()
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
