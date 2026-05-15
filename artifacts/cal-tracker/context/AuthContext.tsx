import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { setAuthTokenGetter, setBaseUrl } from "@workspace/api-client-react";

const domain = process.env["EXPO_PUBLIC_DOMAIN"];
if (domain) setBaseUrl(`https://${domain}`);

interface UserProfile {
  id: number;
  email: string;
  name: string;
  dailyCalorieGoal: number;
  dailyProteinGoal: number;
  dailyCarbsGoal: number;
  dailyFatGoal: number;
  createdAt: string;
}

interface AuthContextType {
  token: string | null;
  user: UserProfile | null;
  isLoading: boolean;
  login: (token: string, user: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: UserProfile) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const storedToken = await AsyncStorage.getItem("@cal_tracker_token");
        const storedUser = await AsyncStorage.getItem("@cal_tracker_user");
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser) as UserProfile);
          setAuthTokenGetter(() => Promise.resolve(storedToken));
        }
      } catch {
        // ignore
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (newToken: string, newUser: UserProfile) => {
    await AsyncStorage.setItem("@cal_tracker_token", newToken);
    await AsyncStorage.setItem("@cal_tracker_user", JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setAuthTokenGetter(() => Promise.resolve(newToken));
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem("@cal_tracker_token");
    await AsyncStorage.removeItem("@cal_tracker_user");
    setToken(null);
    setUser(null);
    setAuthTokenGetter(() => Promise.resolve(null));
  }, []);

  const updateUser = useCallback((updatedUser: UserProfile) => {
    setUser(updatedUser);
    AsyncStorage.setItem("@cal_tracker_user", JSON.stringify(updatedUser)).catch(() => {});
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, isLoading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
