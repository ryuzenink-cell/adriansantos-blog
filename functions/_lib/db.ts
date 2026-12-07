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
  translation_id?: number | null;
  /** Preenchidos por LEFT JOIN quando a consulta busca a tradução publicada. */
  translation_slug?: string | null;
  translation_language?: string | null;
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
  translation_id: number | null;
  translation_slug: string;
  translation_language: string;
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
    translation_id: row.translation_id ?? null,
    translation_slug: row.translation_slug ?? '',
    translation_language: row.translation_language ?? '',
  };
}

/**
 * Colunas da tradução publicada de um post (alias "p" para o post, "t" para a
 * tradução). Use junto com translationJoin().
 */
export const TRANSLATION_COLUMNS = 't.slug AS translation_slug, t.language AS translation_language';
export function translationJoin(): string {
  return `LEFT JOIN posts t ON t.id = p.translation_id AND ${publicPostFilter('t')}`;
}

/**
 * Liga (ou desliga) a tradução de um post, sempre de forma simétrica:
 * A <-> B. Ligações antigas de A ou de B com outros posts são desfeitas.
 * translationId: number = liga; null = desliga; undefined = não mexe.
 * Retorna uma mensagem de erro, ou null se deu certo.
 */
export async function setTranslation(
  env: Env,
  postId: number,
  translationId: number | null | undefined,
): Promise<string | null> {
  if (translationId === undefined) return null;

  if (translationId !== null) {
    if (!Number.isInteger(translationId) || translationId <= 0) return 'Invalid translation.';
    if (translationId === postId) return 'A post cannot be its own translation.';
    const [self, other] = await Promise.all([
      env.DB.prepare('SELECT language FROM posts WHERE id = ?').bind(postId).first<{ language: string }>(),
      env.DB.prepare('SELECT language FROM posts WHERE id = ?').bind(translationId).first<{ language: string }>(),
    ]);
    if (!self || !other) return 'Translation post not found.';
    if (self.language === other.language) return 'The translation must be in the other language.';
  }

  const ids = translationId === null ? [postId] : [postId, translationId];
  const placeholders = ids.map(() => '?').join(', ');
  const statements = [
    // Desfaz qualquer ligação existente envolvendo estes posts.
    env.DB.prepare(
      `UPDATE posts SET translation_id = NULL WHERE id IN (${placeholders}) OR translation_id IN (${placeholders})`,
    ).bind(...ids, ...ids),
  ];
  if (translationId !== null) {
    statements.push(
      env.DB.prepare('UPDATE posts SET translation_id = ? WHERE id = ?').bind(translationId, postId),
      env.DB.prepare('UPDATE posts SET translation_id = ? WHERE id = ?').bind(postId, translationId),
    );
  }
  await env.DB.batch(statements);
  return null;
}

/**
 * Valida a tradução ANTES de gravar o post (evita salvar e depois falhar).
 * Retorna uma mensagem de erro, ou null se estiver tudo certo.
 */
export async function validateTranslationTarget(
  env: Env,
  language: string,
  translationId: number | null | undefined,
  selfId?: number,
): Promise<string | null> {
  if (translationId === undefined || translationId === null) return null;
  if (selfId !== undefined && translationId === selfId) return 'A post cannot be its own translation.';
  const other = await env.DB.prepare('SELECT language FROM posts WHERE id = ?')
    .bind(translationId)
    .first<{ language: string }>();
  if (!other) return 'Translation post not found.';
  if (other.language === language) return 'The translation must be in the other language.';
  return null;
}

/** Lê translation_id do corpo da requisição: número, null ou ausente. */
export function readTranslationId(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === '' || value === 0) return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}
