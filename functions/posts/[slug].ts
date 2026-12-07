// ============================================================================
// /posts/:slug — renderização server-side do post para crawlers e leitores
// sem JavaScript.
//
// Busca o post publicado direto no D1 (mesma query de functions/api/public/
// post.ts), pega o index.html compilado via env.ASSETS e o transforma com
// HTMLRewriter (ver functions/_lib/post-html.ts) para embutir título,
// conteúdo, data, tags, meta description, canonical, Open Graph, Twitter
// Cards e JSON-LD antes de qualquer JS rodar.
// ============================================================================

import type { Env, PostRow } from '../_lib/db';
import { publicPostFilter, toPostDTO, translationJoin } from '../_lib/db';
import { getSessionUser } from '../_lib/auth';
import { formatDisplayDate } from '../_lib/seo';
import { fetchIndexShell } from '../_lib/pages-shell';
import { getPostTags } from '../_lib/tags';
import {
  renderErrorDocument,
  renderFallbackErrorPage,
  renderPostDocument,
  type ErrorPageOptions,
  type PostLink,
} from '../_lib/post-html';

const NOT_FOUND: ErrorPageOptions = {
  status: 404,
  title: 'Post not found | AdrianSantos.blog',
  heading: 'Post not found',
  message: "The post you're looking for doesn't exist or was unpublished.",
};

const SERVICE_UNAVAILABLE: ErrorPageOptions = {
  status: 503,
  title: 'Service unavailable | AdrianSantos.blog',
  heading: 'Something went wrong',
  message: 'We had trouble loading this page. Please try again in a moment.',
};

async function renderError(
  env: Env,
  request: Request,
  options: ErrorPageOptions,
): Promise<Response> {
  try {
    const shell = await fetchIndexShell(env, request);
    if (!shell.ok) return renderFallbackErrorPage(options);
    return renderErrorDocument(shell, options);
  } catch {
    return renderFallbackErrorPage(options);
  }
}

/** Texto do aviso da prévia, conforme o estado do post. */
function describePreview(row: PostRow): string {
  if (row.status !== 'published') return 'Rascunho — visitantes não veem esta página.';
  const publishedAt = row.published_at ? new Date(row.published_at) : null;
  if (publishedAt && publishedAt.getTime() > Date.now()) {
    const date = formatDisplayDate(row.published_at!, 'pt');
    return `Agendado para ${date || row.published_at} — ainda não está visível ao público.`;
  }
  return 'Este post já está publicado e visível para todos.';
}

export const onRequestGet: PagesFunction<Env> = async ({ env, request, params }) => {
  const requestedUrl = new URL(request.url);
  if (requestedUrl.pathname.endsWith('/')) {
    requestedUrl.pathname = requestedUrl.pathname.replace(/\/+$/, '');
    return Response.redirect(requestedUrl.toString(), 308);
  }

  const rawSlug = params.slug;
  const slug = Array.isArray(rawSlug) ? rawSlug[0] : rawSlug;
  if (!slug) return renderError(env, request, NOT_FOUND);

  // ?preview: com sessão de admin, mostra também rascunhos e posts agendados.
  // Sem sessão, o parâmetro é ignorado e vale a regra pública normal.
  let isPreview = false;
  if (requestedUrl.searchParams.has('preview')) {
    try {
      isPreview = (await getSessionUser(request, env)) !== null;
    } catch {
      isPreview = false;
    }
  }

  let row: PostRow | null;
  try {
    row = await env.DB.prepare(
      `SELECT p.id, p.title, p.slug, p.excerpt, p.content_html, p.language, p.status,
              p.published_at, p.created_at, p.updated_at, p.translation_id,
              t.slug AS translation_slug, t.language AS translation_language
         FROM posts p
         ${translationJoin()}
        WHERE p.slug = ?${isPreview ? '' : ` AND ${publicPostFilter('p')}`}`,
    )
      .bind(slug)
      .first<PostRow>();
  } catch {
    return renderError(env, request, SERVICE_UNAVAILABLE);
  }

  if (!row) return renderError(env, request, NOT_FOUND);

  const previewNote = isPreview ? describePreview(row) : '';

  let tags: string[] = [];
  try {
    tags = await getPostTags(env, row.id);
  } catch {
    tags = [];
  }

  const post = toPostDTO(row, tags);

  let relatedPosts: PostLink[] = [];
  try {
    const { results } = await env.DB.prepare(
      `SELECT p.title, p.slug, p.language,
              (SELECT COUNT(*)
                 FROM post_tags candidate_tags
                 JOIN post_tags source_tags ON source_tags.tag_id = candidate_tags.tag_id
                WHERE candidate_tags.post_id = p.id AND source_tags.post_id = ?) AS shared_tags
         FROM posts p
        WHERE ${publicPostFilter('p')} AND p.id <> ? AND p.language = ?
        ORDER BY shared_tags DESC, COALESCE(p.published_at, p.created_at) DESC
        LIMIT 3`,
    )
      .bind(row.id, row.id, row.language)
      .all<PostLink & { shared_tags: number }>();
    relatedPosts = results.map(({ title, slug: relatedSlug, language }) => ({
      title,
      slug: relatedSlug,
      language,
    }));
  } catch {
    relatedPosts = [];
  }

  try {
    const shell = await fetchIndexShell(env, request);
    if (!shell.ok) return renderError(env, request, SERVICE_UNAVAILABLE);
    return renderPostDocument(shell, post, relatedPosts, { previewNote });
  } catch {
    return renderError(env, request, SERVICE_UNAVAILABLE);
  }
};
