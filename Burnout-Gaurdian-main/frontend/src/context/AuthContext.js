import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "@/api";

const AuthContext = createContext(null);

const DEMO_USER = {
  id: "demo",
  email: "demo@burnoutguardian.app",
  display_name: "Demo User",
  team_id: null,
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) { setLoading(false); return; }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch {
      // fallback to stored user
      const stored = localStorage.getItem("user");
      if (stored) setUser(JSON.parse(stored));
      else {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => { checkAuth(); }, [checkAuth]);

  const login = async (email, password) => {
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data));
      setUser(data);
      return data;
    } catch (err) {
      // Demo account offline fallback
      if (
        email === "demo@burnoutguardian.app" &&
        password === "HacktriX2025!"
      ) {
        const fakeToken = "demo-token-local";
        localStorage.setItem("token", fakeToken);
        localStorage.setItem("user", JSON.stringify(DEMO_USER));
        setUser(DEMO_USER);
        return DEMO_USER;
      }
      throw err;
    }
  };

  const register = async (email, password, display_name) => {
    const { data } = await api.post("/auth/register", { email, password, display_name });
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data));
    setUser(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}