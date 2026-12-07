import type { Env, PostRow } from '../../_lib/db';
import { publicPostFilter, toPostDTO, translationJoin } from '../../_lib/db';
import { json, error } from '../../_lib/http';
import { getPostTags } from '../../_lib/tags';

// GET /api/public/post?slug=...
// Retorna um post publicado pelo slug (com content_html já sanitizado no save).
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  const slug = new URL(request.url).searchParams.get('slug');
  if (!slug) return error('Missing slug.', 400);

  try {
    const row = await env.DB.prepare(
      `SELECT p.id, p.title, p.slug, p.excerpt, p.content_html, p.language, p.status,
              p.published_at, p.created_at, p.updated_at, p.translation_id,
              t.slug AS translation_slug, t.language AS translation_language
         FROM posts p
         ${translationJoin()}
        WHERE p.slug = ? AND ${publicPostFilter('p')}`,
    )
      .bind(slug)
      .first<PostRow>();

    if (!row) return error('Post not found.', 404);

    const tags = await getPostTags(env, row.id);
    return json(toPostDTO(row, tags));
  } catch (e) {
    return error('Failed to load post.', 500);
  }
};
