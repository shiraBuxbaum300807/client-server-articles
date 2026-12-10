import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { GuestOnly, RequireAuth, RequirePermission } from "./auth/guards";
import { Layout } from "./components/Layout";
import { ArticleEditorPage } from "./pages/ArticleEditorPage";
import { ArticlePage } from "./pages/ArticlePage";
import { ArticlesPage } from "./pages/ArticlesPage";
import { ForbiddenPage, NotFoundPage, UnauthorizedPage } from "./pages/ErrorPages";
import { LoginPage } from "./pages/LoginPage";
import { UsersPage } from "./pages/UsersPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        // לא מנסים שוב על שגיאות הרשאה/התחברות
        const status = (error as { response?: { status?: number } }).response?.status;
        if (status && status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* דף כניסה — רק למי שעוד לא מחובר */}
            <Route element={<GuestOnly />}>
              <Route path="/login" element={<LoginPage />} />
            </Route>

            {/* כל האפליקציה דורשת התחברות */}
            <Route element={<RequireAuth />}>
              <Route element={<Layout />}>
                <Route index element={<Navigate to="/articles" replace />} />
                <Route path="/articles" element={<ArticlesPage />} />
                <Route path="/articles/new" element={<ArticleEditorPage />} />
                <Route path="/articles/:id" element={<ArticlePage />} />
                <Route path="/articles/:id/edit" element={<ArticleEditorPage />} />

                {/* דף מנהל בלבד — הגנה ברמת נתיב */}
                <Route element={<RequirePermission permission="user:manage" />}>
                  <Route path="/users" element={<UsersPage />} />
                </Route>

                {/* דפי שגיאה בתוך האפליקציה (עם תפריט עליון) */}
                <Route path="/401" element={<UnauthorizedPage />} />
                <Route path="/403" element={<ForbiddenPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
