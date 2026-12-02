import { createContext, useContext, useState, type ReactNode } from "react";
import { api, unwrap } from "../services/api";
import type { User } from "../types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  googleLogin: (credential: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("atlas_token"));
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("atlas_user");
    return saved ? JSON.parse(saved) as User : null;
  });

  const login = async (email: string, password: string) => {
    const result = await unwrap<{ token: string; user: User }>(
      api.post("/auth/login", { email, password }),
    );
    localStorage.setItem("atlas_token", result.token);
    localStorage.setItem("atlas_user", JSON.stringify(result.user));
    setToken(result.token);
    setUser(result.user);
  };

  const logout = () => {
    localStorage.removeItem("atlas_token");
    localStorage.removeItem("atlas_user");
    setToken(null);
    setUser(null);
  };

  const googleLogin = async (credential: string) => {
    const result = await unwrap<{ token: string; user: User }>(api.post("/auth/google", { credential }));
    localStorage.setItem("atlas_token", result.token);
    localStorage.setItem("atlas_user", JSON.stringify(result.user));
    setToken(result.token);
    setUser(result.user);
  };

  return <AuthContext.Provider value={{ user, token, login, googleLogin, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
