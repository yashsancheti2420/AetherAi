"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, getToken, setToken } from "@/lib/api";

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: "student" | "teacher" | "admin";
  preferred_language?: string;
  theme?: "dark" | "light";
  profile?: Record<string, any>;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  theme: "dark" | "light";
  toggleTheme: () => void;
  login: (email: string, password: string, expectedRole?: string) => Promise<AuthUser>;
  registerStudent: (payload: Record<string, any>) => Promise<AuthUser>;
  registerTeacher: (payload: Record<string, any>) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const savedTheme = (localStorage.getItem("aether_theme") as "dark" | "light") || "dark";
    setTheme(savedTheme);
    document.documentElement.setAttribute("data-theme", savedTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("aether_theme", next);
      document.documentElement.setAttribute("data-theme", next);
      return next;
    });
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<AuthUser>("/auth/me");
      setUser(me);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null);
      setUser(null);
      setLoading(false);
    };
    window.addEventListener("aether:unauthorized", onUnauthorized);
    return () => window.removeEventListener("aether:unauthorized", onUnauthorized);
  }, []);

  const login = useCallback(async (email: string, password: string, expectedRole?: string) => {
    const res = await apiFetch<{ access_token: string; user: AuthUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, expected_role: expectedRole }),
    });
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  }, []);

  const registerStudent = useCallback(async (payload: Record<string, any>) => {
    const res = await apiFetch<{ access_token: string; user: AuthUser }>("/auth/register/student", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  }, []);

  const registerTeacher = useCallback(async (payload: Record<string, any>) => {
    const res = await apiFetch<{ access_token: string; user: AuthUser }>("/auth/register/teacher", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, theme, toggleTheme, login, registerStudent, registerTeacher, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
