import { request } from "./client";
import type { AuthTokens, User } from "../types";

export const authApi = {
  login: (username: string, password: string) =>
    request<AuthTokens>({ method: "POST", url: "/auth/login", data: { username, password } }),

  logout: (refreshToken: string) =>
    request<void>({ method: "POST", url: "/auth/logout", data: { refresh_token: refreshToken } }),

  me: () => request<User>({ method: "GET", url: "/auth/me" }),
};
