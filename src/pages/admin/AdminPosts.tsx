import { Link, useLocation, useNavigate } from 'react-router';
import { AdminLayout } from '../../components/AdminLayout';
import { usePosts } from '../../hooks/usePosts';
import { formatShortDateTime, isScheduled } from '../../utils/date';
import type { Post } from '../../types';

interface SavedState {
  saved: Post;
  action: 'created' | 'updated';
}

/** Aviso exibido após salvar/publicar, com link para o post no blog. */
function SavedNotice({ notice, onDismiss }: { notice: SavedState; onDismiss: () => void }) {
  const { saved, action } = notice;
  const verb = action === 'created' ? 'created' : 'updated';
  let message: string;
  if (saved.status !== 'published') {
    message = `Draft "${saved.title}" ${verb}.`;
  } else if (isScheduled(saved)) {
    message = `"${saved.title}" is scheduled for ${formatShortDateTime(saved.published_at)}.`;
  } else {
    message = action === 'created' ? `"${saved.title}" is live.` : `"${saved.title}" updated.`;
  }

  return (
    <div className="admin-notice" role="status">
      <span>{message}</span>
      {saved.status === 'published' && !isScheduled(saved) && (
        <a href={`/posts/${saved.slug}`} target="_blank" rel="noopener">
          View post ↗
        </a>
      )}
      <button type="button" className="admin-notice__close" onClick={onDismiss} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}

/** Lista de posts com ações: ver, editar, publicar/despublicar, excluir. */
export function AdminPosts() {
  const { posts, loading, error, deletePost, togglePublish } = usePosts();
  const location = useLocation();
  const navigate = useNavigate();
  const notice = (location.state as SavedState | null) ?? null;

  const dismissNotice = () => navigate(location.pathname, { replace: true, state: null });

  const handleDelete = (post: Post) => {
    // Confirmação antes de excluir.
    const ok = window.confirm(`Delete "${post.title}"? This cannot be undone.`);
    if (ok) void deletePost(post.id);
  };

  // Mais recentes primeiro (por criação).
  const ordered = [...posts].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <AdminLayout>
      <div className="admin-page">
        <div className="admin-page__head">
          <h1>Posts</h1>
          <Link to="/admin/posts/new" className="btn btn--primary">
            + New post
          </Link>
        </div>

        {notice?.saved && <SavedNotice notice={notice} onDismiss={dismissNotice} />}

        {error && <p className="form-error">{error}</p>}

        {loading ? (
          <p className="muted">Loading…</p>
        ) : ordered.length === 0 ? (
          <p className="muted">No posts yet. Create your first one.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Slug</th>
                  <th>Lang</th>
                  <th>Status</th>
                  <th>Published</th>
                  <th className="table__actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {ordered.map((post) => (
                  <tr key={post.id}>
                    <td>{post.title}</td>
                    <td><code>{post.slug}</code></td>
                    <td>{post.language.toUpperCase()}</td>
                    <td>
                      {isScheduled(post) ? (
                        <span className="badge badge--scheduled">scheduled</span>
                      ) : (
                        <span className={`badge badge--${post.status}`}>{post.status}</span>
                      )}
                    </td>
                    <td>{post.published_at ? formatShortDateTime(post.published_at) : '—'}</td>
                    <td className="table__actions">
                      {post.status === 'published' && !isScheduled(post) ? (
                        <a href={`/posts/${post.slug}`} className="link-btn" target="_blank" rel="noopener">
                          View ↗
                        </a>
                      ) : (
                        <a href={`/posts/${post.slug}?preview`} className="link-btn" target="_blank" rel="noopener">
                          Preview ↗
                        </a>
                      )}
                      <Link to={`/admin/posts/edit/${post.id}`} className="link-btn">
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => void togglePublish(post)}
                      >
                        {post.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        className="link-btn link-btn--danger"
                        onClick={() => handleDelete(post)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
