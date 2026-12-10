// טיפוסים המשותפים בין הקליינט ל-API של השרת

export type Role = "admin" | "editor" | "viewer";

export type Permission =
  | "article:read"
  | "article:create"
  | "article:update"
  | "article:delete"
  | "user:manage";

export interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  roles: Role[];
  permissions: Permission[];
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  /** שניות עד לפקיעת ה-access token */
  expires_in: number;
  user: User;
}

export interface Article {
  id: number;
  title: string;
  content: string;
  author_id: number;
  created_at: string;
  updated_at: string;
}

export interface ArticleInput {
  title: string;
  content: string;
}

/** תשובת שגיאה סטנדרטית של FastAPI */
export interface ApiErrorBody {
  detail?: string | { msg: string; loc: (string | number)[] }[];
}
