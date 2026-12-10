import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { articlesApi } from "../api/articles";
import { describeError } from "../api/client";
import { useAuth } from "../auth/useAuth";
import { ErrorState } from "../components/ErrorState";

const TITLE_MAX = 200;
const CONTENT_MAX = 20_000;

/** דף אחד גם ליצירה (/articles/new) וגם לעריכה (/articles/:id/edit) */
export function ArticleEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = id !== undefined;
  const articleId = isEdit ? Number(id) : null;
  const { can } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);

  const existingQuery = useQuery({
    queryKey: ["article", articleId],
    queryFn: () => articlesApi.get(articleId!),
    enabled: isEdit && Number.isInteger(articleId),
  });

  // מעתיקים את המאמר הקיים לטופס ברגע שהנתונים מגיעים
  const loadedArticle = existingQuery.data;
  useEffect(() => {
    if (loadedArticle) {
      setTitle(loadedArticle.title);
      setContent(loadedArticle.content);
    }
  }, [loadedArticle]);

  const saveMutation = useMutation({
    mutationFn: () =>
      isEdit
        ? articlesApi.update(articleId!, { title, content })
        : articlesApi.create({ title, content }),
    onSuccess: (article) => {
      void queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.setQueryData(["article", article.id], article);
      navigate(`/articles/${article.id}`, { replace: true });
    },
    onError: (err) => setError(describeError(err)),
  });

  // הגנת הרשאה: גם אם מישהו הקליד את הכתובת ידנית
  const requiredPermission = isEdit ? "article:update" : "article:create";
  if (!can(requiredPermission)) {
    return <ErrorState message="אין לך הרשאה לפעולה זו." />;
  }

  if (isEdit && existingQuery.isError) {
    return <ErrorState message={describeError(existingQuery.error)} onRetry={() => existingQuery.refetch()} />;
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (title.trim().length === 0) {
      setError("יש להזין כותרת למאמר.");
      return;
    }
    saveMutation.mutate();
  }

  return (
    <section className="card editor-card">
      <h1>{isEdit ? "עריכת מאמר" : "מאמר חדש"}</h1>

      <form onSubmit={handleSubmit} className="form">
        <label className="field">
          <span>כותרת</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={TITLE_MAX}
            required
            disabled={saveMutation.isPending}
          />
        </label>

        <label className="field">
          <span>תוכן</span>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={12}
            maxLength={CONTENT_MAX}
            disabled={saveMutation.isPending}
          />
          <span className="small muted">
            {content.length} / {CONTENT_MAX} תווים
          </span>
        </label>

        {error && (
          <div className="notice notice-error" role="alert">
            {error}
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "שומר…" : "שמירה"}
          </button>
          <Link to="/articles" className="btn btn-ghost">
            ביטול
          </Link>
        </div>
      </form>
    </section>
  );
}
