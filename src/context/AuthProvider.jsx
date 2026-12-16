import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./auth";
import { clearToken, getCurrentUser, getToken, saveToken } from "../services/api";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only "loading" if there is a saved token that still needs checking
  const [initializing, setInitializing] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return undefined;
    let cancelled = false;

    getCurrentUser()
      .then((data) => !cancelled && setUser(data.user))
      .catch(() => {
        clearToken();
      })
      .finally(() => !cancelled && setInitializing(false));

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback((token, nextUser) => {
    saveToken(token);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  // The API client fires this when the server says the session is invalid
  useEffect(() => {
    window.addEventListener("evolvo:unauthorized", logout);
    return () => window.removeEventListener("evolvo:unauthorized", logout);
  }, [logout]);

  const value = useMemo(
    () => ({ user, setUser, login, logout, initializing, isAdmin: user?.role === "admin" }),
    [user, login, logout, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
