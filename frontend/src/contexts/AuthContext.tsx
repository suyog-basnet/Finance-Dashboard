import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, setAccessToken } from "@/services/api";
import { authService, AuthUser } from "@/services/authService";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  login: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On first load, if a refresh token is stored, try to silently restore
  // the session by refreshing the access token and fetching the user.
  useEffect(() => {
    async function restoreSession() {
      const refreshToken = window.localStorage.getItem("refreshToken");
      if (!refreshToken) {
        setIsLoading(false);
        return;
      }

      try {
        // A 401 on any authenticated call triggers the axios interceptor's
        // refresh flow automatically, so just try the "me" call directly
        // once we know a refresh token exists.
        await api.post("/auth/refresh", { refreshToken }).then(({ data }) => {
          setAccessToken(data.accessToken);
          window.localStorage.setItem("refreshToken", data.refreshToken);
        });
        const { data } = await authService.getMe();
        setUser(data.user);
      } catch {
        window.localStorage.removeItem("refreshToken");
        setAccessToken(null);
      } finally {
        setIsLoading(false);
      }
    }

    restoreSession();
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await authService.login(email, password);
    setAccessToken(data.accessToken);
    window.localStorage.setItem("refreshToken", data.refreshToken);

    const me = await authService.getMe();
    setUser(me.data.user);
  };

  const logout = async () => {
    const refreshToken = window.localStorage.getItem("refreshToken");
    if (refreshToken) {
      try {
        await authService.logout(refreshToken);
      } catch {
        // Even if the server call fails, still clear the local session.
      }
    }
    window.localStorage.removeItem("refreshToken");
    setAccessToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    const { data } = await authService.getMe();
    setUser(data.user);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}
