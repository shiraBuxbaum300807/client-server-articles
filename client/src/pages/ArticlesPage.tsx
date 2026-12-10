import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { articlesApi } from "../api/articles";
import { describeError } from "../api/client";
import { useAuth } from "../auth/useAuth";
import { ErrorState } from "../components/ErrorState";
import { PermissionGate } from "../components/PermissionGate";

const dateFormatter = new Intl.DateTimeFormat("he-IL", { dateStyle: "short", timeStyle: "short" });

export function ArticlesPage() {
  const { can } = useAuth();
  const queryClient = useQueryClient();
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const articlesQuery = useQuery({ queryKey: ["articles"], queryFn: articlesApi.list });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => articlesApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["articles"] }),
    onSettled: () => setPendingDeleteId(null),
  });

  if (articlesQuery.isPending) {
    return (
      <div className="page-center">
        <div className="spinner" aria-label="טוען" />
      </div>
    );
  }

  if (articlesQuery.isError) {
    return <ErrorState message={describeError(articlesQuery.error)} onRetry={() => articlesQuery.refetch()} />;
  }

  const articles = articlesQuery.data;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>מאמרים</h1>
          <p className="muted">{articles.length} מאמרים במערכת</p>
        </div>
        <PermissionGate permission="article:create">
          <Link to="/articles/new" className="btn btn-primary">
            + מאמר חדש
          </Link>
        </PermissionGate>
      </div>

      {deleteMutation.isError && (
        <div className="notice notice-error" role="alert">
          {describeError(deleteMutation.error)}
        </div>
      )}

      {articles.length === 0 ? (
        <div className="state-box">
          <p>אין עדיין מאמרים.</p>
          <PermissionGate permission="article:create">
            <Link to="/articles/new" className="btn btn-primary">
              צרו את המאמר הראשון
            </Link>
          </PermissionGate>
        </div>
      ) : (
        <ul className="article-list">
          {articles.map((article) => (
            <li key={article.id} className="card article-row">
              <div className="article-main">
                <Link to={`/articles/${article.id}`} className="article-title">
                  {article.title}
                </Link>
                <p className="article-excerpt">{article.content.slice(0, 140) || "—"}</p>
                <span className="small muted">עודכן: {dateFormatter.format(new Date(article.updated_at))}</span>
              </div>

              <div className="article-actions">
                <Link to={`/articles/${article.id}`} className="btn btn-ghost">
                  צפייה
                </Link>

                <PermissionGate permission="article:update">
                  <Link to={`/articles/${article.id}/edit`} className="btn btn-ghost">
                    עריכה
                  </Link>
                </PermissionGate>

                {can("article:delete") && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={deleteMutation.isPending && pendingDeleteId === article.id}
                    onClick={() => {
                      if (window.confirm(`למחוק את המאמר "${article.title}"?`)) {
                        setPendingDeleteId(article.id);
                        deleteMutation.mutate(article.id);
                      }
                    }}
                  >
                    מחיקה
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
