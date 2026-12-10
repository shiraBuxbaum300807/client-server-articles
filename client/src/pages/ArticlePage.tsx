import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { articlesApi } from "../api/articles";
import { describeError } from "../api/client";
import { ErrorState } from "../components/ErrorState";
import { PermissionGate } from "../components/PermissionGate";

export function ArticlePage() {
  const { id } = useParams<{ id: string }>();
  const articleId = Number(id);

  const query = useQuery({
    queryKey: ["article", articleId],
    queryFn: () => articlesApi.get(articleId),
    enabled: Number.isInteger(articleId) && articleId > 0,
  });

  if (!Number.isInteger(articleId) || articleId <= 0) {
    return <ErrorState message="מזהה מאמר אינו תקין." />;
  }
  if (query.isPending) {
    return (
      <div className="page-center">
        <div className="spinner" aria-label="טוען" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div>
        <ErrorState message={describeError(query.error)} onRetry={() => query.refetch()} />
        <Link to="/articles" className="btn btn-ghost">
          חזרה לרשימה
        </Link>
      </div>
    );
  }

  const article = query.data;

  return (
    <article className="card article-view">
      <div className="page-head">
        <h1>{article.title}</h1>
        <PermissionGate permission="article:update">
          <Link to={`/articles/${article.id}/edit`} className="btn btn-primary">
            עריכה
          </Link>
        </PermissionGate>
      </div>
      <p className="whitespace-pre-wrap">{article.content}</p>
      <footer className="small muted">
        נוצר: {new Date(article.created_at).toLocaleString("he-IL")} · עודכן:{" "}
        {new Date(article.updated_at).toLocaleString("he-IL")}
      </footer>
      <Link to="/articles" className="btn btn-ghost">
        ← חזרה לרשימה
      </Link>
    </article>
  );
}
