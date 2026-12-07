import type { Env } from './_lib/db';
import { publicPostFilter, translationJoin } from './_lib/db';
import { getPostAlternates } from './_lib/post-alternates';
import { postUrl } from './_lib/seo';

// ============================================================================
// /sitemap.xml — gerado dinamicamente a partir do Cloudflare D1.
//
// Pages Functions: o arquivo `functions/sitemap.xml.ts` responde na rota
// `/sitemap.xml` (a extensão .ts é removida do caminho). As Functions têm
// precedência sobre o fallback SPA do _redirects, então isto sempre vence.
//
// Estrutura real das rotas públicas do projeto (ver src/App.tsx):
//   /            -> home
//   /about       -> página About
//   /posts/:slug -> post individual (um slug por post; idioma é um campo,
//                   NÃO há prefixo /en ou /pt-br nas URLs)
//
// Só entram posts com status = 'published'. Rotas /admin, /api etc. ficam fora.
// ============================================================================

const SITE = 'https://adriansantos.blog';

interface SitemapRow {
  slug: string;
  language: string;
  updated_at: string | null;
  published_at: string | null;
  created_at: string | null;
  translation_slug: string | null;
  translation_language: string | null;
}

interface UrlEntry {
  loc: string;
  lastmod?: string;
  alternates?: Array<{ language: string; url: string }>;
}

/** Escapa os 5 caracteres especiais do XML. */
function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Primeira data válida -> 'YYYY-MM-DD'. Se nenhuma for confiável, undefined. */
function toLastmod(...candidates: (string | null | undefined)[]): string | undefined {
  for (const c of candidates) {
    if (!c) continue;
    // Aceita ISO ('2026-06-06T10:00:00.000Z') e 'YYYY-MM-DD HH:MM:SS' do D1.
    const normalized = c.includes('T') ? c : c.replace(' ', 'T') + 'Z';
    const d = new Date(normalized);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  return undefined;
}

function renderUrl({ loc, lastmod, alternates = [] }: UrlEntry): string {
  const parts = [`    <loc>${xmlEscape(loc)}</loc>`];
  for (const alternate of alternates) {
    parts.push(
      `    <xhtml:link rel="alternate" hreflang="${xmlEscape(alternate.language)}" href="${xmlEscape(alternate.url)}" />`,
    );
  }
  if (lastmod) parts.push(`    <lastmod>${lastmod}</lastmod>`);
  return `  <url>\n${parts.join('\n')}\n  </url>`;
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  let posts: SitemapRow[] = [];
  try {
    const { results } = await env.DB.prepare(
      `SELECT p.slug, p.language, p.updated_at, p.published_at, p.created_at,
              t.slug AS translation_slug, t.language AS translation_language
         FROM posts p
         ${translationJoin()}
        WHERE ${publicPostFilter('p')}
        ORDER BY COALESCE(p.published_at, p.created_at) DESC`,
    ).all<SitemapRow>();
    posts = results;
  } catch {
    return new Response('Sitemap temporarily unavailable.\n', {
      status: 503,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex',
      },
    });
  }

  // lastmod da home = data do post mais recente (se houver).
  const homeLastmod = posts.length
    ? toLastmod(posts[0].updated_at, posts[0].published_at, posts[0].created_at)
    : undefined;

  const urls: UrlEntry[] = [
    { loc: `${SITE}/`, lastmod: homeLastmod },
    { loc: `${SITE}/posts`, lastmod: homeLastmod },
    { loc: `${SITE}/about` },
    { loc: `${SITE}/apps` },
    { loc: `${SITE}/apps/pricing-calculator` },
  ];

  const publishedSlugs = new Set(posts.map((post) => post.slug));
  for (const post of posts) {
    if (!post.slug) continue;
    urls.push({
      loc: postUrl(post.slug),
      lastmod: toLastmod(post.updated_at, post.published_at, post.created_at),
      alternates: getPostAlternates(post)
        .filter((alternate) => publishedSlugs.has(alternate.slug))
        .map((alternate) => ({ language: alternate.language, url: alternate.url })),
    });
  }

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    urls.map(renderUrl).join('\n') +
    `\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      // Cache leve no edge; posts novos aparecem em até 1h.
      'cache-control': 'public, max-age=3600',
    },
  });
};
