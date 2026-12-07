// Tipos do ambiente e do domínio no lado do servidor (Functions).

export interface Env {
  // Binding do D1 configurado no wrangler.toml / painel do Pages.
  DB: D1Database;
  // Binding automático do Cloudflare Pages para os assets estáticos do build
  // (usado para buscar o index.html compilado e transformá-lo com HTMLRewriter).
  ASSETS: Fetcher;
}

/** Linha crua da tabela posts. */
export interface PostRow {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content_html: string;
  language: string;
  status: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Post serializado para o front (null -> '', tags incluídas). */
export interface PostDTO {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content_html: string;
  language: string;
  status: string;
  published_at: string;
  created_at: string;
  updated_at: string;
  tags: string[];
}

/** "Agora" no mesmo formato ISO (UTC, com Z) que gravamos em published_at. */
export const NOW_ISO_SQL = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

/**
 * Condição SQL de "post visível ao público": publicado E com data de
 * publicação já alcançada. Posts publicados com data futura ficam agendados
 * e só aparecem quando a data chega (sem precisar de deploy nem cron).
 */
export function publicPostFilter(alias = ''): string {
  const p = alias ? `${alias}.` : '';
  return (
    `${p}status = 'published' AND ` +
    `(${p}published_at IS NULL OR ${p}published_at = '' OR ${p}published_at <= ${NOW_ISO_SQL})`
  );
}

/** Normaliza uma data recebida para ISO UTC (ou null se vazia/inválida). */
export function normalizeIsoDate(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Converte uma linha do D1 em DTO, normalizando nulos. */
export function toPostDTO(row: PostRow, tags: string[] = []): PostDTO {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt ?? '',
    content_html: row.content_html,
    language: row.language,
    status: row.status,
    published_at: row.published_at ?? '',
    created_at: row.created_at,
    updated_at: row.updated_at,
    tags,
  };
}
