import { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../api";
import { disableTaskPushNotifications } from "../services/pushNotifications";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  // True when the saved session could not be checked because the server was unreachable.
  const [offline, setOffline] = useState(false);

  // Checks the saved session. Only a real "not authorised" answer signs the user out;
  // a network blip or a server restart is retried and keeps the session.
  const verify = useCallback(async () => {
    const token = localStorage.getItem("arp_admin_token");
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setOffline(false);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const res = await api.get("/auth/verify");
      if (res?.success) {
        setAdmin(res.admin);
        setLoading(false);
        return;
      }
      if (res?.httpStatus === 401 || res?.httpStatus === 403) {
        localStorage.removeItem("arp_admin_token");
        setAdmin(null);
        setLoading(false);
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 800 * 2 ** attempt));
    }
    setOffline(true);
    setLoading(false);
  }, []);

  useEffect(() => {
    verify();
  }, [verify]);

  // Any API call answered with 401 while signed in: the session has ended.
  useEffect(() => {
    const onEnded = () => {
      localStorage.removeItem("arp_admin_token");
      setAdmin(null);
    };
    window.addEventListener("arp:session-ended", onEnded);
    return () => window.removeEventListener("arp:session-ended", onEnded);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    if (res.success) {
      localStorage.setItem("arp_admin_token", res.token);
      setAdmin(res.admin);
    }
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await disableTaskPushNotifications();
      await api.post("/auth/logout", {});
    } catch {
      // Logout should still clear local state if the server is unreachable.
    }
    localStorage.removeItem("arp_admin_token");
    setAdmin(null);
  }, []);

  return (
    <AuthContext.Provider value={{ admin, loading, offline, retry: verify, login, logout, setAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
