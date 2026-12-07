import { useMemo } from 'react';
import { Link } from 'react-router';
import { AdminLayout } from '../../components/AdminLayout';
import { usePosts } from '../../hooks/usePosts';
import { formatShortDateTime, isScheduled } from '../../utils/date';
import type { Post } from '../../types';

/** Rascunhos sem edição há mais que isso aparecem como "parados". */
const STALE_DRAFT_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const QUICK_LINKS = [
  { label: 'Google Analytics', href: 'https://analytics.google.com/' },
  { label: 'Search Console', href: 'https://search.google.com/search-console' },
  { label: 'Cloudflare', href: 'https://dash.cloudflare.com/' },
];

function daysSince(iso: string): number {
  const time = new Date(iso).getTime();
  return Number.isNaN(time) ? 0 : Math.floor((Date.now() - time) / DAY_MS);
}

function isLive(post: Post): boolean {
  return post.status === 'published' && !isScheduled(post);
}

function StatusBadge({ post }: { post: Post }) {
  if (isScheduled(post)) return <span className="badge badge--scheduled">scheduled</span>;
  return <span className={`badge badge--${post.status}`}>{post.status}</span>;
}

/** Link para o post no blog: publicado abre normal; rascunho/agendado abre a prévia. */
function PostLinks({ post }: { post: Post }) {
  return (
    <span className="dash-list__actions">
      <Link to={`/admin/posts/edit/${post.id}`}>Edit</Link>
      <a href={isLive(post) ? `/posts/${post.slug}` : `/posts/${post.slug}?preview`} target="_blank" rel="noopener">
        {isLive(post) ? 'View ↗' : 'Preview ↗'}
      </a>
    </span>
  );
}

/** Dashboard: contadores, o que precisa de atenção e atalhos. */
export function AdminDashboard() {
  const { posts, loading } = usePosts();

  const data = useMemo(() => {
    const scheduled = posts
      .filter((p) => isScheduled(p))
      .sort((a, b) => a.published_at.localeCompare(b.published_at));
    const live = posts.filter(isLive);
    const drafts = posts.filter((p) => p.status !== 'published');
    const staleDrafts = drafts
      .filter((p) => daysSince(p.updated_at) >= STALE_DRAFT_DAYS)
      .sort((a, b) => a.updated_at.localeCompare(b.updated_at));
    const recent = [...posts]
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .slice(0, 5);
    const withoutTranslation = live.filter((p) => !p.translation_id);
    const lastPublished = [...live].sort((a, b) => b.published_at.localeCompare(a.published_at))[0];
    return {
      total: posts.length,
      live: live.length,
      scheduled,
      drafts: drafts.length,
      staleDrafts,
      recent,
      withoutTranslation,
      daysSinceLastPost: lastPublished ? daysSince(lastPublished.published_at) : null,
    };
  }, [posts]);

  return (
    <AdminLayout>
      <div className="admin-page">
        <div className="admin-page__head">
          <h1>Dashboard</h1>
          <Link to="/admin/posts/new" className="btn btn--primary">
            + New post
          </Link>
        </div>

        {loading ? (
          <p className="muted">Loading…</p>
        ) : (
          <>
            <div className="stats stats--four">
              <div className="stat">
                <span className="stat__value">{data.live}</span>
                <span className="stat__label">Published</span>
              </div>
              <div className="stat">
                <span className="stat__value">{data.scheduled.length}</span>
                <span className="stat__label">Scheduled</span>
              </div>
              <div className="stat">
                <span className="stat__value">{data.drafts}</span>
                <span className="stat__label">Drafts</span>
              </div>
              <div className="stat">
                <span className="stat__value">
                  {data.daysSinceLastPost === null ? '—' : `${data.daysSinceLastPost}d`}
                </span>
                <span className="stat__label">Since last post</span>
              </div>
            </div>

            <div className="dash-grid">
              <section className="dash-card">
                <h2>Recently edited</h2>
                {data.recent.length === 0 ? (
                  <p className="muted">No posts yet.</p>
                ) : (
                  <ul className="dash-list">
                    {data.recent.map((post) => (
                      <li key={post.id}>
                        <div className="dash-list__main">
                          <span className="dash-list__title">{post.title}</span>
                          <span className="dash-list__meta">
                            <StatusBadge post={post} /> {post.language.toUpperCase()} · edited {formatShortDateTime(post.updated_at)}
                          </span>
                        </div>
                        <PostLinks post={post} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="dash-card">
                <h2>Coming up</h2>
                {data.scheduled.length === 0 ? (
                  <p className="muted">Nothing scheduled. Set a future date when publishing to queue a post.</p>
                ) : (
                  <ul className="dash-list">
                    {data.scheduled.map((post) => (
                      <li key={post.id}>
                        <div className="dash-list__main">
                          <span className="dash-list__title">{post.title}</span>
                          <span className="dash-list__meta">goes live {formatShortDateTime(post.published_at)}</span>
                        </div>
                        <PostLinks post={post} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="dash-card">
                <h2>Needs attention</h2>
                {data.staleDrafts.length === 0 && data.withoutTranslation.length === 0 ? (
                  <p className="muted">All good. 🎉</p>
                ) : (
                  <ul className="dash-list">
                    {data.staleDrafts.map((post) => (
                      <li key={`stale-${post.id}`}>
                        <div className="dash-list__main">
                          <span className="dash-list__title">{post.title}</span>
                          <span className="dash-list__meta">draft untouched for {daysSince(post.updated_at)} days</span>
                        </div>
                        <PostLinks post={post} />
                      </li>
                    ))}
                    {data.withoutTranslation.map((post) => (
                      <li key={`tr-${post.id}`}>
                        <div className="dash-list__main">
                          <span className="dash-list__title">{post.title}</span>
                          <span className="dash-list__meta">
                            {post.language.toUpperCase()} only · no {post.language === 'pt' ? 'EN' : 'PT'} translation linked
                          </span>
                        </div>
                        <PostLinks post={post} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="dash-card">
                <h2>Shortcuts</h2>
                <ul className="dash-shortcuts">
                  <li><Link to="/admin/posts">All posts ({data.total})</Link></li>
                  <li><a href="/" target="_blank" rel="noopener">View blog ↗</a></li>
                  {QUICK_LINKS.map((link) => (
                    <li key={link.href}>
                      <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
