import { request } from "./client";
import type { Article, ArticleInput } from "../types";

export const articlesApi = {
  list: () => request<Article[]>({ method: "GET", url: "/articles" }),

  get: (id: number) => request<Article>({ method: "GET", url: `/articles/${id}` }),

  create: (data: ArticleInput) => request<Article>({ method: "POST", url: "/articles", data }),

  update: (id: number, data: Partial<ArticleInput>) =>
    request<Article>({ method: "PUT", url: `/articles/${id}`, data }),

  remove: (id: number) => request<void>({ method: "DELETE", url: `/articles/${id}` }),
};
