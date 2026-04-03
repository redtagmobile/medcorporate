import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { base44 } from "@/api/base44Client";
import { appParams } from "@/lib/app-params";
import { getDataBackend } from "@/lib/dataBackend";

export type AuthErrorState = {
  type: string;
  message: string;
};

type AppPublicSettings = { id: string; public_settings: Record<string, unknown> };

type AuthContextValue = {
  user: unknown;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  isLoadingPublicSettings: boolean;
  authError: AuthErrorState | null;
  appPublicSettings: AppPublicSettings | null;
  logout: (shouldRedirect?: boolean) => void;
  navigateToLogin: () => void;
  checkAppState: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type AxiosLikeError = {
  status?: number;
  data?: { extra_data?: { reason?: string } };
  message?: string;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<unknown>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingPublicSettings, setIsLoadingPublicSettings] = useState(true);
  const [authError, setAuthError] = useState<AuthErrorState | null>(null);
  const [appPublicSettings, setAppPublicSettings] =
    useState<AppPublicSettings | null>(null);

  const checkUserAuth = useCallback(async () => {
    try {
      setIsLoadingAuth(true);
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      setIsAuthenticated(true);
      setIsLoadingAuth(false);
    } catch (error: unknown) {
      console.error("User auth check failed:", error);
      setIsLoadingAuth(false);
      setIsAuthenticated(false);

      const err = error as AxiosLikeError;
      if (err.status === 401 || err.status === 403) {
        setAuthError({
          type: "auth_required",
          message: "Authentication required",
        });
      }
    }
  }, []);

  const checkAppState = useCallback(async () => {
    try {
      setIsLoadingPublicSettings(true);
      setAuthError(null);

      const backend = getDataBackend();
      if (backend === "local" || backend === "supabase") {
        setAppPublicSettings({
          id: backend,
          public_settings: {},
        });
        setIsLoadingPublicSettings(false);
        setIsLoadingAuth(false);
        setAuthError(null);
        return;
      }

      const { createAxiosClient } = await import("@base44/sdk/dist/utils/axios-client");

      const appClient = createAxiosClient({
        baseURL: `${appParams.serverUrl ?? ""}/api/apps/public`,
        headers: {
          "X-App-Id": appParams.appId ?? "",
        },
        token: appParams.token ?? undefined,
        interceptResponses: true,
      });

      try {
        const res = await appClient.get(
          `/prod/public-settings/by-id/${appParams.appId ?? ""}`
        );
        setAppPublicSettings(res as unknown as AppPublicSettings);

        if (appParams.token) {
          await checkUserAuth();
        } else {
          setIsLoadingAuth(false);
          setIsAuthenticated(false);
        }
        setIsLoadingPublicSettings(false);
      } catch (appError: unknown) {
        console.error("App state check failed:", appError);
        const err = appError as AxiosLikeError;

        if (err.status === 403 && err.data?.extra_data?.reason) {
          const reason = err.data.extra_data.reason;
          if (reason === "auth_required") {
            setAuthError({
              type: "auth_required",
              message: "Authentication required",
            });
          } else if (reason === "user_not_registered") {
            setAuthError({
              type: "user_not_registered",
              message: "User not registered for this app",
            });
          } else {
            setAuthError({
              type: reason,
              message: err.message ?? "Error",
            });
          }
        } else {
          setAuthError({
            type: "unknown",
            message: err.message || "Failed to load app",
          });
        }
        setIsLoadingPublicSettings(false);
        setIsLoadingAuth(false);
      }
    } catch (error: unknown) {
      console.error("Unexpected error:", error);
      const e = error as Error;
      setAuthError({
        type: "unknown",
        message: e.message || "An unexpected error occurred",
      });
      setIsLoadingPublicSettings(false);
      setIsLoadingAuth(false);
    }
  }, [checkUserAuth]);

  useEffect(() => {
    void checkAppState();
  }, [checkAppState]);

  const logout = (shouldRedirect = true) => {
    setUser(null);
    setIsAuthenticated(false);

    if (shouldRedirect) {
      base44.auth.logout(window.location.href);
    } else {
      base44.auth.logout();
    }
  };

  const navigateToLogin = () => {
    base44.auth.redirectToLogin(window.location.href);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoadingAuth,
        isLoadingPublicSettings,
        authError,
        appPublicSettings,
        logout,
        navigateToLogin,
        checkAppState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
